import { chromium } from "playwright";
import { resolve } from "path";
import { writeFileSync } from "fs";
import { deflateSync } from "zlib";
import { readFileSync } from "fs";

const BASE = "http://localhost:3000";
const TITLE = `Flow Test ${Date.now()}`;
const AUTHOR_NAME = `Flow Author ${Date.now()}`;

/* ── DB client (authenticated — RLS lets admins see drafts) ── */
const dbEnv = Object.fromEntries(
  readFileSync(".env.local", "utf8").split("\n")
    .filter((l) => l && !l.startsWith("#") && l.includes("="))
    .map((l) => { const [k, ...v] = l.split("="); return [k.trim(), v.join("=").trim()]; })
);
const EMAIL = dbEnv.QA_EMAIL;
const PASSWORD = dbEnv.QA_PASSWORD;
if (!EMAIL || !PASSWORD) {
  console.error("Missing QA_EMAIL / QA_PASSWORD in .env.local");
  process.exit(1);
}
const { createClient } = await import("@supabase/supabase-js");
const db = createClient(dbEnv.NEXT_PUBLIC_SUPABASE_URL, dbEnv.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY);
await db.auth.signInWithPassword({ email: EMAIL, password: PASSWORD });

/* ── Dependency-free PNG writer ── */
function crc32(buf) {
  let c, crc = 0xffffffff;
  for (let n = 0; n < buf.length; n++) {
    c = (crc ^ buf[n]) & 0xff;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    crc = (crc >>> 8) ^ c;
  }
  return (crc ^ 0xffffffff) >>> 0;
}
function chunk(type, data) {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type), data]);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(td));
  return Buffer.concat([len, td, crc]);
}
function makePng(w, h, [r, g, b]) {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8; ihdr[9] = 2; // 8-bit RGB
  const row = Buffer.alloc(1 + w * 3);
  const raw = Buffer.concat(Array.from({ length: h }, () => {
    for (let x = 0; x < w; x++) {
      row[1 + x * 3] = r; row[2 + x * 3] = g; row[3 + x * 3] = b;
    }
    return row;
  }));
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", ihdr),
    chunk("IDAT", deflateSync(raw)),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

const WIDE_PNG = resolve("flow-wide.png");   writeFileSync(WIDE_PNG, makePng(2000, 500, [200, 120, 40]));
const TALL_PNG = resolve("flow-tall.png");   writeFileSync(TALL_PNG, makePng(500, 2000, [40, 120, 200]));
const TINY_PNG = resolve("flow-tiny.png");   writeFileSync(TINY_PNG, makePng(24, 24, [90, 90, 90]));
const HUGE_PNG = resolve("flow-huge.png");   writeFileSync(HUGE_PNG, makePng(4000, 2500, [150, 150, 150]));

let pass = 0, fail = 0; const failures = [];
function check(label, ok) {
  if (ok) { pass++; console.log(`PASS · ${label}`); }
  else { fail++; failures.push(label); console.log(`FAIL · ${label}`); }
}

/* Toasts STACK — a bare .pj-toast locator hits strict-mode violations.
   Always read via evaluateAll. */
async function readToasts(p) {
  return p.locator(".pj-toast").evaluateAll((els) =>
    els.map((e) => e.textContent || "").join(" | ")
  ).catch(() => "");
}

async function attach(page, file, mime) {
  for (let attempt = 0; attempt < 4; attempt++) {
    const chooser = await Promise.all([
      page.waitForEvent("filechooser", { timeout: 6000 }),
      page.locator(".pj-cover-dropzone").click(),
    ]).then(([c]) => c).catch(() => null);
    if (!chooser) {
      console.log(`  [attach retry ${attempt + 1}] url=${page.url()} dropzone=${await page.locator(".pj-cover-dropzone").count()}`);
      await page.waitForTimeout(900);
      continue;
    }
    await chooser.setFiles(
      file
        ? [{ name: file.name ?? "img.png", mimeType: mime ?? "image/png", buffer: file.buffer }]
        : []
    );
    await page.waitForTimeout(1200);
    return true;
  }
  return false;
}

const browser = await chromium.launch();
const context = await browser.newContext();
const page = await context.newPage();

console.log("\n── LOGIN ──");
await page.goto(`${BASE}/admin/login`, { waitUntil: "networkidle" });
await page.locator("input[type=email]").fill(EMAIL);
await page.locator("input[type=password]").fill(PASSWORD);
await page.locator("button[type=submit]").click();
await page.waitForURL(/\/admin($|\?)/, { timeout: 30000 }).catch(() => {});
check("logged in", !page.url().includes("/login"));

/* ══ A. CREATE DRAFT WITH EXTREME COVER SIZES/FORMATS ══ */
console.log("\n── A. IMAGE SIZES & FORMAT VALIDATION ──");
await page.goto(`${BASE}/admin/new`, { waitUntil: "networkidle" });
await page.waitForTimeout(2500);
await page.locator("input[placeholder='Headline']").fill(TITLE);
await page.waitForTimeout(400);

// Non-image rejection
const rejAttached = await attach(page, { name: "payload.txt", mimeType: "text/plain", buffer: Buffer.from("not an image") });
let rejToast = "";
for (let i = 0; i < 12; i++) {
  rejToast = await readToasts(page);
  if (rejToast.includes("image file")) break;
  await page.waitForTimeout(250);
}
check("non-image shows rejection toast", rejToast.includes("image file"));
check("non-image not attached", (await page.locator(".pj-cover-preview img").count()) === 0);

// Extreme dimensions — each attaches, saves, verifies server truth
let slug = "";
for (const [label, path] of [["wide 2000×500", WIDE_PNG], ["tall 500×2000", TALL_PNG], ["tiny 24×24", TINY_PNG], ["huge 4000×2500", HUGE_PNG]]) {
  const ok = await attach(page, { name: path.split(/[\\/]/).pop(), mimeType: "image/png", buffer: readFileSync(path) });
  if (!ok) { check(`attach ${label}`, false); continue; }
  check(`attach ${label}`, (await page.locator(".pj-cover-preview img").count()) > 0);
  await page.locator(".pj-actionbar button[type=submit]").click();
  let saved = false;
  for (let i = 0; i < 20; i++) {
    const t = await readToasts(page);
    if (t.length > 0) { saved = true; break; }
    await page.waitForTimeout(500);
  }
  check(`save with ${label}`, saved);
  await page.waitForTimeout(1500);
  slug = page.url().split("/").pop();
  const { data: art } = await db.from("articles").select("cover_image_id").eq("slug", slug).single();
  if (art?.cover_image_id) {
    const { data: m } = await db.from("media").select("storage_path").eq("id", art.cover_image_id).single();
    const url = db.storage.from("article-images").getPublicUrl(m.storage_path).data.publicUrl;
    const res = await fetch(url);
    check(`storage serves ${label}`, res.status === 200 && (res.headers.get("content-type") || "").startsWith("image/"));
  } else check(`storage serves ${label}`, false);
}

/* ══ B. AUTHOR E2E: create → assign → public page ══ */
console.log("\n── B. AUTHOR END-TO-END ──");
// still on edit page; switch author via inline create on a NEW form instead
await page.goto(`${BASE}/admin/new`, { waitUntil: "networkidle" });
await page.waitForTimeout(2000);
await page.locator("button:has-text('+ New')").first().click();
await page.locator("input[placeholder='Author name']").fill(AUTHOR_NAME);
await page.locator("button:has-text('Add')").first().click();
await page.waitForTimeout(1200);
const opts = await page.locator("select").first().locator("option").allTextContents();
check("author created + listed", opts.some((o) => o.includes(AUTHOR_NAME)));
const selectedName = await page.locator("select").first().locator("option:checked").textContent();
check("new author auto-selected", selectedName?.includes(AUTHOR_NAME));

await page.locator("input[placeholder='Headline']").fill(TITLE);
await page.locator(".pj-prose").click();
await page.keyboard.type("Author attribution flow body.");
await page.locator(".pj-actionbar button[type=submit]").click();
for (let i = 0; i < 24; i++) {
  if (/\/admin\/edit\//.test(page.url())) break;
  await page.waitForTimeout(500);
}
check("draft saved under new author", /\/admin\/edit\//.test(page.url()));
slug = page.url().split("/").pop();

// Publish it
await page.locator(".pj-actionbar button.btn-primary").click();
let pubd = false;
for (let i = 0; i < 20; i++) {
  const t = await readToasts(page);
  if (t.includes("published")) { pubd = true; break; }
  await page.waitForTimeout(500);
}
check("publish succeeds", pubd);

const authorPage = await context.newPage();
await authorPage.goto(`${BASE}/authors/${AUTHOR_NAME.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}`, { waitUntil: "networkidle" });
await authorPage.waitForTimeout(1500);
const apBody = await authorPage.locator("body").textContent();
check("author page lists their article", apBody.includes(TITLE));
await authorPage.close();

/* ══ C. SCHEDULED PUBLICATION → REAL PROMOTION ══ */
console.log("\n── C. SCHEDULE PROMOTION TIMING ──");
await page.goto(`${BASE}/admin/new`, { waitUntil: "networkidle" });
await page.waitForTimeout(2000);
const schedTitle = `Sched Test ${Date.now()}`;
await page.locator("input[placeholder='Headline']").fill(schedTitle);
await page.locator(".pj-prose").click();
await page.keyboard.type("Scheduled promotion verification body.");

const due = new Date(Date.now() + 65 * 1000);
const p2 = (n) => String(n).padStart(2, "0");
const localVal = `${due.getFullYear()}-${p2(due.getMonth() + 1)}-${p2(due.getDate())}T${p2(due.getHours())}:${p2(due.getMinutes())}`;
await page.locator("input[type='datetime-local']").fill(localVal);
await page.waitForTimeout(400);
check("button becomes Schedule", ((await page.locator(".pj-actionbar button.btn-primary").textContent()) || "").includes("Schedule"));
await page.locator(".pj-actionbar button.btn-primary").click();
let schedToast = false;
for (let i = 0; i < 20; i++) {
  const t = await readToasts(page);
  if (t.includes("Scheduled")) { schedToast = true; break; }
  await page.waitForTimeout(500);
}
check("scheduled toast", schedToast);

const { data: srow } = await db.from("articles").select("id,status,publish_at,slug").eq("title", schedTitle).single();
check("stored as draft with publish_at", srow?.status === "draft" && Boolean(srow?.publish_at));

const waitMs = Math.max(0, new Date(srow.publish_at).getTime() - Date.now()) + 2500;
await page.waitForTimeout(waitMs);
await page.goto(`${BASE}/admin`, { waitUntil: "networkidle" }); // lazy promoter runs on visit
let promoted = false;
for (let i = 0; i < 12; i++) {
  const { data: r } = await db.from("articles").select("status,published_at,slug").eq("id", srow.id).single();
  if (r?.status === "published" && r.published_at) { promoted = true; Object.assign(srow, r); break; }
  await page.waitForTimeout(700);
}
check("auto-promoted at due time", promoted);
if (promoted) {
  const pr = await fetch(`${BASE}/journal/${srow.slug}`);
  check("promoted article live publicly", pr.status === 200);
}

/* ══ D. SHARE HREFS ON ARTICLE PAGE ══ */
console.log("\n── D. SOCIAL SHARE INTENTS ──");
const sharePage = await context.newPage();
await sharePage.goto(`${BASE}/journal/${srow.slug}`, { waitUntil: "networkidle" });
const hrefs = await sharePage.locator(".share-btn").evaluateAll((els) => els.map((a) => a.href));
check("4 share buttons render", hrefs.length === 4);
check("X intent", hrefs.some((h) => h.startsWith("https://twitter.com/intent/tweet") && decodeURIComponent(h).includes(`/journal/${srow.slug}`)));
check("Facebook intent", hrefs.some((h) => h.startsWith("https://www.facebook.com/sharer/sharer.php")));
check("WhatsApp intent", hrefs.some((h) => h.startsWith("https://wa.me/")));
check("LinkedIn intent", hrefs.some((h) => h.startsWith("https://www.linkedin.com/sharing/share-offsite")));
await sharePage.close();

/* ══ E. CATEGORY FILTERING — every category ══ */
console.log("\n── E. CATEGORY PAGES ──");
const { data: cats } = await db.from("categories").select("name,slug").order("name");
for (const c of cats ?? []) {
  if (!c.slug) continue;
  const r = await fetch(`${BASE}/journal/category/${c.slug}`);
  const html = r.status === 200 ? await r.text() : "";
  check(`category ${c.slug} → 200 + heading`, r.status === 200 && html.includes(c.name));
}

/* ══ F. INTERNAL LINK CRAWL (home + archive seeds) ══ */
console.log("\n── F. INTERNAL LINK CRAWL ──");
const seen = new Set(); const bad = [];
async function harvest(url) {
  const res = await fetch(url);
  if (!res.ok) return;
  const html = await res.text();
  for (const m of html.matchAll(/href="(\/[^"#]*)"/g)) {
    const link = m[1].split("?")[0];
    if (!seen.has(link) && !link.startsWith("/api") && !/\.(png|jpg|svg|ico|xml|txt|webmanifest)$/.test(link)) seen.add(link);
  }
}
await harvest(`${BASE}/`); await harvest(`${BASE}/journal`);
const links = [...seen].slice(0, 80);
for (const l of links) {
  const r = await fetch(`${BASE}${l}`);
  if (r.status >= 400) bad.push(`${r.status} ${l}`);
}
check(`all ${links.length} internal routes respond`, bad.length === 0);
if (bad.length) console.log("  broken:", bad.join(", "));

/* ══ G. NEWSLETTER API (valid · duplicate · invalid) ══ */
console.log("\n── G. NEWSLETTER SUBSCRIPTIONS ──");
const em = `flow-${Date.now()}@example.com`;
const n1 = await fetch(`${BASE}/api/newsletter`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email: em }) });
check("subscribe OK", n1.status === 200);
const n2 = await fetch(`${BASE}/api/newsletter`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email: em }) });
check("duplicate handled gracefully", n2.status === 200);
const n3 = await fetch(`${BASE}/api/newsletter`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email: "nope" }) });
check("invalid rejected", n3.status === 400 || n3.status === 422);

/* ══ CLEANUP ══ */
console.log("\n── CLEANUP ──");
await page.goto(`${BASE}/admin`, { waitUntil: "networkidle" });
await page.waitForTimeout(1500);
for (const t of [TITLE, schedTitle]) {
  let guard = 6;
  while (guard-- > 0) {
    const r = page.locator(".pj-row").filter({ hasText: t }).first();
    if ((await r.count()) === 0) break;
    await r.locator("button:has-text('Delete')").click();
    await page.waitForTimeout(400);
    await r.locator("button:has-text('Confirm delete')").click();
    await page.waitForTimeout(1800);
  }
}
check("flow articles removed",
  !(await page.locator(".pj-row").filter({ hasText: TITLE }).count()) &&
  !(await page.locator(".pj-row").filter({ hasText: schedTitle }).count()));

for (const f of [WIDE_PNG, TALL_PNG, TINY_PNG, HUGE_PNG]) { try { await import("fs").then((fs) => fs.unlinkSync(f)); } catch {} }

console.log(`\n${"═".repeat(50)}`);
console.log(`FLOWS: ${pass} passed · ${fail} failed`);
if (failures.length) console.log(`FAILURES: ${failures.join(", ")}`);
await browser.close();
process.exit(fail > 0 ? 1 : 0);
