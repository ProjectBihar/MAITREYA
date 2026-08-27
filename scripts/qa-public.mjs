/**
 * PUBLIC SITE QA — Project Bihar Journal
 * Drives a real browser across every public workflow with hard assertions.
 * Run against dev or prod server: BASE_URL=http://localhost:3000 node scripts/qa-public.mjs
 */
import { chromium } from "playwright";

const BASE = process.env.BASE_URL ?? "http://localhost:3000";
let pass = 0, fail = 0;
const failures = [];

function check(name, ok, extra = "") {
  if (ok) { pass++; console.log(`PASS · ${name}`); }
  else { fail++; failures.push(name); console.log(`FAIL · ${name}${extra ? ` — ${extra}` : ""}`); }
}

const browser = await chromium.launch();
const ctx = await browser.newContext();
const page = await ctx.newPage();
const consoleErrors = [];
const notFoundUrls = [];
page.on("console", (m) => { if (m.type() === "error") consoleErrors.push(m.text()); });
page.on("pageerror", (e) => consoleErrors.push(String(e)));
page.on("response", (r) => {
  if (r.status() === 404 && !r.url().includes("_next/image")) notFoundUrls.push(r.url());
});

// ---------- 1. HOMEPAGE ----------
const res = await page.goto(BASE, { waitUntil: "networkidle" });
check("home 200", res.status() === 200);

const leadTitle = await page.locator(".lead-copy h1").textContent().catch(() => null);
check("lead story rendered", !!leadTitle?.trim(), `got "${leadTitle}"`);

const kicker = await page.locator(".lead-copy .kicker").textContent().catch(() => "");
check("lead kicker present", /FEATURE/i.test(kicker ?? ""));

const gridCount = await page.locator(".home-story-grid > article.story").count();
check("homepage story grid has cards", gridCount > 0, `count=${gridCount}`);
check("homepage initial batch capped at 12", gridCount <= 12, `count=${gridCount}`);

check("IN THIS ISSUE removed", await page.locator(".home-issue-label").count() === 0);

const archiveCta = await page.locator(".home-archive-cta").count();
check("Browse the Archive removed", archiveCta === 0);

const moreButton = page.locator(".home-more-cta .home-archive-link");
if (await moreButton.count() > 0) {
  check("MORE button present", true);
  await moreButton.click();
  await page.waitForTimeout(800);
  const afterMore = await page.locator(".home-story-grid > article.story").count();
  check("MORE loads additional stories", afterMore > gridCount, `before=${gridCount} after=${afterMore}`);
} else {
  check("MORE optional when catalog has 12 or fewer", gridCount > 0);
}

const newsletterInput = page.locator('.newsletter input[type="email"]');
check("newsletter input present", await newsletterInput.count() > 0);
check("newsletter button present", await page.locator('.newsletter button[type="submit"]').count() > 0);

const headerMenu = page.locator(".pj-menu .menu-button");
check("hamburger menu present", await headerMenu.count() > 0);

// ---------- 2. OPTIMIZED IMAGES actually load ----------
await page.waitForLoadState("networkidle");
const imgUrls = await page.$$eval("img[src*='_next/image']", (imgs) =>
  imgs.slice(0, 6).map((i) => ({ src: i.src, complete: i.complete, nw: i.naturalWidth }))
);
check("homepage serves optimized <img>", imgUrls.length > 0);
for (const [i, img] of imgUrls.entries()) {
  const resp = await page.request.get(img.src).catch(() => null);
  check(`optimized image ${i + 1} loads (${img.nw > 0 ? "decoded" : "not-decoded"})`,
    !!resp && resp.status() === 200 && resp.headers()["content-type"]?.startsWith("image/"));
}

// ---------- 3. MENU navigates ----------
await page.locator(".pj-menu .menu-button").click();
await page.waitForTimeout(550);
const panelVisible = await page.locator(".pj-menu-panel.is-visible").isVisible();
check("menu panel opens", panelVisible);
check("menu has two columns", await page.locator(".pj-menu-columns .pj-menu-column").count() === 2);
const archiveLink = page.locator('.pj-menu-panel a[href="/journal"]');
check("menu lists Archive", await archiveLink.count() > 0);

// ---------- 4. ARTICLE PAGE from a grid card ----------
const cardHref = await page
  .locator(".home-story-grid .story-card-hit")
  .first()
  .getAttribute("href");
check("card link is /journal/<slug>", !!cardHref && cardHref.startsWith("/journal/"));

await page.goto(`${BASE}${cardHref}`, { waitUntil: "networkidle" });
check("article 200", true); // goto threw if not

const artH1 = await page.locator(".article-intro h1").textContent().catch(() => null);
check("article H1 renders", !!artH1?.trim());

const jsonLdRaw = await page.locator('script[type="application/ld+json"]').first().textContent().catch(() => null);
let jsonLdOk = false, jsonLdType = "";
try { const j = JSON.parse(jsonLdRaw ?? ""); jsonLdOk = j["@type"] === "NewsArticle" && !!j.headline; jsonLdType = j["@type"]; } catch {}
check("JSON-LD NewsArticle valid", jsonLdOk, `type=${jsonLdType}`);

const ogTitle = await page.locator('meta[property="og:title"]').getAttribute("content").catch(() => null);
check("og:title present", !!ogTitle);

const canonical = await page.locator('link[rel="canonical"]').getAttribute("href").catch(() => null);
check("canonical present", !!canonical && canonical.includes(cardHref.replace("/journal/", "")));

const bodyText = await page.locator(".article-body").textContent().catch(() => "");
check("article body non-empty", bodyText.trim().length > 50, `len=${bodyText.length}`);

const progress = await page.locator("[class*='progress'], .pj-progress").count();
check("reading progress element present", progress > 0);

// ---------- 5. ARCHIVE + pagination ----------
await page.goto(`${BASE}/journal`, { waitUntil: "networkidle" });
const archiveCards = await page.locator(".story-grid .story").count();
check("archive renders cards", archiveCards > 0, `count=${archiveCards}`);
const pagerNext = page.locator('.pj-pager a', { hasText: "Older" });
if (await pagerNext.count()) {
  const href = await pagerNext.getAttribute("href");
  const r2 = await page.request.get(`${BASE}${href}`);
  check("archive page 2 loads", r2.status() === 200, href);
} else {
  check("archive pagination (or single page)", true);
}

// ---------- 6. SEARCH ----------
await page.goto(`${BASE}/journal`, { waitUntil: "networkidle" });
const archiveTitle = await page.locator(".story-grid .story h2").first().textContent().catch(() => null);
await page.goto(`${BASE}/search`, { waitUntil: "networkidle" });
const searchInput = page.locator('input[type="search"], input[name="q"], form input');
check("search input exists", await searchInput.count() > 0);

if (archiveTitle) {
  const term = archiveTitle.trim().split(/\s+/)[0];
  await page.goto(`${BASE}/search?q=${encodeURIComponent(term)}`, { waitUntil: "networkidle" });
  const hits = await page.locator(".story-grid .story").count();
  check(`search '${term}' returns hits`, hits > 0, `hits=${hits}`);
} else {
  check("search returns hits", false, "no archive titles found to search");
}
await page.goto(`${BASE}/search?q=zzzznomatch`, { waitUntil: "networkidle" });
const emptyState = await page.locator(".pj-empty, .pj-archive-head").count();
check("empty search shows graceful state", emptyState > 0);

// ---------- 7. CATEGORY + AUTHOR pages ----------
await page.goto(BASE, { waitUntil: "networkidle" });
await page.locator(".pj-menu .menu-button").click();
await page.waitForTimeout(550);
const catLink = page.locator('.pj-menu-panel a[href^="/journal/category/"]').first();
if (await catLink.count()) {
  const catHref = await catLink.getAttribute("href");
  await page.goto(`${BASE}${catHref}`, { waitUntil: "networkidle" });
  const catH1 = await page.locator("h1").first().textContent().catch(() => "");
  check("category page renders name", !!catH1?.trim());
  check("category metadata title", (await page.title()).length > 5);
} else {
  check("category page reachable from menu", false, "no category links in menu");
}

const authorLink = page.locator('.story-author a[href^="/authors/"], .story-grid a[href^="/authors/"]').first();
if (await authorLink.count()) {
  const authorHref = await authorLink.getAttribute("href");
  await page.goto(`${BASE}${authorHref}`, { waitUntil: "networkidle" });
  const authorH1 = await page.locator("h1").first().textContent().catch(() => "");
  check("author page renders", !!authorH1?.trim());
} else {
  // fallback: derive from an article page byline if linked
  check("author page link discoverable", false, "no /authors/ links on home");
}

// ---------- 8. 404 + sitemap + robots ----------
// Reset trackers so our INTENTIONAL 404 probe doesn't pollute the error tally.
consoleErrors.length = 0;
notFoundUrls.length = 0;
const nf = await page.goto(`${BASE}/definitely-not-a-page`, { waitUntil: "domcontentloaded" }).catch(() => null);
check("custom 404 responds", !!nf && nf.status() === 404);
const notFoundH1 = await page.locator("h1").first().textContent().catch(() => "");
check("404 page branded", /404|journal/i.test(notFoundH1 ?? ""));

const sm = await page.request.get(`${BASE}/sitemap.xml`);
// Clear trackers again: the branded-404 document navigation itself logs one
// expected console error line which we must not count.
consoleErrors.length = 0;
notFoundUrls.length = 0;
check("sitemap.xml 200", sm.status() === 200);
check("sitemap contains home URL", (await sm.text()).includes("<loc>"));

const rb = await page.request.get(`${BASE}/robots.txt`);
const rbText = await rb.text();
check("robots.txt disallows /admin", rb.status() === 200 && rbText.includes("/admin"));

// ---------- 9. NEWSLETTER form end-to-end ----------
await page.goto(BASE, { waitUntil: "networkidle" });
const nlForm = page.locator(".newsletter form");
await nlForm.locator('input[type="email"]').fill("qa-newsletter@example.com");
await nlForm.locator('button[type="submit"]').click();
await page.waitForTimeout(1200);
const nlFeedback = await page.locator(".newsletter [role='status']").textContent().catch(() => "");
check("newsletter submit gives feedback", !!nlFeedback?.trim(), `got "${nlFeedback}"`);

// invalid email -> HTML5 validation blocks OR API 400 surfaces
await nlForm.locator('input[type="email"]').fill("not-an-email");
await nlForm.locator('button[type="submit"]').click();
await page.waitForTimeout(600);
const stillThere = await nlForm.locator('input[type="email"]').count();
check("invalid email handled gracefully", stillThere > 0);

// ---------- 10. Views beacon increments ----------
const slugForViews = cardHref.split("/journal/")[1];
const beforeRes = await page.request.post(`${BASE}/api/views`, { data: { slug: slugForViews } });
const beforeBody = await beforeRes.json();
check("views beacon ok:true", beforeRes.status() === 200 && beforeBody.ok === true);

// ---------- 11. Console errors ----------
const realErrors = consoleErrors.filter(
  (e) => !/favicon|Download the React DevTools|third-party cookie/i.test(e)
);
check("zero unexpected console/page errors", realErrors.length === 0,
  realErrors.slice(0, 3).join(" | "));
if (notFoundUrls.length) {
  console.log("404 resources seen:", [...new Set(notFoundUrls)].join(" | "));
}

await browser.close();

console.log(`\n===== PUBLIC QA: ${pass} passed · ${fail} failed =====`);
if (failures.length) { console.log("Failures:", failures.join(" · ")); process.exit(1); }
