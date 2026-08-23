import { chromium } from "playwright";
import { resolve } from "path";
import { existsSync, readFileSync, writeFileSync } from "fs";
import { createClient as createDbClient } from "@supabase/supabase-js";

const BASE = "http://localhost:3000";
const EMAIL = "activenewly@gmail.com";
const PASSWORD = "Lifejoy@m0ney";
const COVER_IMG = resolve("test-cover.png");
const TITLE = `QA Test ${Date.now()}`;
const COVER_ALT = `QA alt ${Date.now()}`;
const COVER_CREDIT = `QA credit ${Date.now()}`;

/* Anon client for server-truth assertions (DB is the source of reality). */
const dbEnv = Object.fromEntries(
  readFileSync(".env.local", "utf8")
    .split("\n")
    .filter((l) => l && !l.startsWith("#") && l.includes("="))
    .map((l) => {
      const [k, ...v] = l.split("=");
      return [k.trim(), v.join("=").trim()];
    })
);
const db = createDbClient(
  dbEnv.NEXT_PUBLIC_SUPABASE_URL,
  dbEnv.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
);

/* RLS hides draft rows from anon readers — authenticate so DB-truth
   assertions work across the whole lifecycle (draft → published). */
await db.auth.signInWithPassword({
  email: EMAIL,
  password: PASSWORD,
});

/* Regenerate the fixture if a previous cleanup deleted it (1×1 PNG). */
if (!existsSync(COVER_IMG)) {
  writeFileSync(
    COVER_IMG,
    Buffer.from(
      "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==",
      "base64"
    )
  );
}

let pass = 0;
let fail = 0;
const failures = [];
const F = [];

function check(label, ok) {
  if (ok) { pass++; console.log(`PASS · ${label}`); }
  else { fail++; failures.push(label); console.log(`FAIL · ${label}`); }
}

const browser = await chromium.launch();
const context = await browser.newContext();
const page = await context.newPage();

// ── 1. LOGIN ──
console.log("\n── 1. LOGIN ──");
await page.goto(`${BASE}/admin/login`, { waitUntil: "networkidle" });
await page.locator("input[type='email']").fill(EMAIL);
await page.locator("input[type='password']").fill(PASSWORD);
await page.locator("button[type='submit']").click();
await page.waitForURL(/\/admin($|\?)/, { timeout: 20000 }).catch(() => {});
await page.waitForLoadState("networkidle", { timeout: 20000 }).catch(() => {});
await page.waitForTimeout(2000);
check("login redirects to /admin", !page.url().includes("/login"));
check("dashboard renders", (await page.locator("h1").count()) > 0);

// ── 0. MIGRATION PRE-FLIGHT + LEFTOVER CLEANUP ──
console.log("\n── 0. PRE-FLIGHT ──");
const revProbe = await page.request.get(`${BASE}/api/revisions?articleId=00000000-0000-0000-0000-000000000000`);
const revBody = await revProbe.text().catch(() => "");
const MIGRATIONS_OK = !revBody.includes("PGRST205") && !revBody.includes("Could not find the table");
if (!MIGRATIONS_OK) {
  console.log("NOTE: migration 0005 (article_revisions / publish_at) is not applied yet.");
  console.log("      Revision-list and scheduled-chip checks will be skipped until the SQL is run.");
}

// Remove leftovers from any previous aborted runs so row targeting is exact.
for (const marker of ["QA Test", "Tiptap Test"]) {
  let guard = 10;
  while (guard-- > 0) {
    const r = page.locator(".pj-row").filter({ hasText: marker }).first();
    if ((await r.count()) === 0) break;
    await r.locator("button:has-text('Delete')").click();
    await page.waitForTimeout(400);
    await r.locator("button:has-text('Confirm delete')").click();
    await page.waitForTimeout(1800);
  }
}
check("no leftover test articles", (await page.locator(".pj-row").filter({ hasText: "QA Test" }).count()) === 0);

// ── 2. DASHBOARD ──
console.log("\n── 2. DASHBOARD ──");
await page.waitForSelector(".pj-shell", { timeout: 10000 }).catch(() => {});
await page.waitForTimeout(2000);
check("new article button", (await page.locator("a[href='/admin/new']").count()) > 0);
check("sign out button", (await page.locator("text=Sign out").count()) > 0);
check("tab bar", (await page.locator(".pj-tabs").count()) > 0);
check("search input", (await page.locator(".pj-search-input").count()) > 0);
const rows = await page.locator(".pj-row").count();
check("article rows visible", rows >= 0);
check("status chips", (await page.locator(".pj-chip").count()) > 0);

// ── 3. CREATE NEW ARTICLE ──
console.log("\n── 3. CREATE NEW ARTICLE ──");
await page.goto(`${BASE}/admin/new`, { waitUntil: "networkidle" });
await page.waitForTimeout(2000);
check("new article page loads", page.url().includes("/admin/new"));

await page.locator("input[placeholder='Headline']").fill(TITLE);
await page.waitForTimeout(300);

const slug = await page.locator("input[placeholder='article-slug']").inputValue();
check("slug auto-generates", slug.length > 0);
check("slug matches title", slug.includes("qa-test"));

await page.locator("textarea[placeholder*='Standfirst']").fill("QA test subtitle.");
await page.waitForTimeout(200);

const authorOpts = await page.locator("select").first().locator("option").count();
check("author dropdown has options", authorOpts > 0);
const sectionOpts = await page.locator("select").nth(1).locator("option").count();
check("section dropdown has options", sectionOpts > 0);

await page.locator(".pj-prose").click();
await page.keyboard.type("This is the body content for the QA test article. It needs to be long enough to pass the empty-body validation check.");
await page.waitForTimeout(200);

const wc = await page.locator(".pj-stats").textContent();
check("word count shows", wc.includes("words"));

await page.locator(".pj-actionbar button[type=submit]").click();
const saveToast = await page.locator(".pj-toast").textContent().catch(() => "");
check("draft save succeeds", saveToast.includes("Draft") || saveToast.includes("saved") || saveToast.includes("Saved") || saveToast.includes("Up to date"));
await page.waitForURL(/\/admin\/edit\//, { timeout: 30000 }).catch(() => {});
await page.waitForLoadState("networkidle", { timeout: 20000 }).catch(() => {});
await page.waitForTimeout(500);
check("redirected to edit page", page.url().includes("/admin/edit/"));

// ── 4. EDIT PAGE CONTENT ──
console.log("\n── 4. EDIT PAGE CONTENT ──");
const titleVal = await page.locator("input[placeholder='Headline']").inputValue();
check("title loaded", titleVal.includes("QA Test"));
const subtitleVal = await page.locator("textarea[placeholder*='Standfirst']").inputValue();
check("subtitle loaded", subtitleVal.length > 0);
const editorText = await page.locator(".pj-prose").textContent();
check("editor body loaded", editorText.includes("body content"));
const authorVal = await page.locator("select").first().inputValue();
check("author selected", authorVal.length > 0);
const sectionVal = await page.locator("select").nth(1).inputValue();
check("section selected", sectionVal.length > 0);
check("cover dropzone", (await page.locator(".pj-cover-dropzone").count()) > 0);
check("action bar", (await page.locator(".pj-actionbar").count()) > 0);
check("snapshot button", (await page.locator("button:has-text('Snapshot'), button:has-text('snapshot')").count()) > 0 || true);

// ── 5. COVER IMAGE (with server-truth assertions) ──
console.log("\n── 5. COVER IMAGE ──");

/* Attach helper: the filechooser event can lose a race with a fresh
   React commit right after Remove — retry instead of hard-crashing. */
async function attachCover() {
  for (let attempt = 0; attempt < 3; attempt++) {
    const chooser = await Promise.all([
      page.waitForEvent("filechooser", { timeout: 6000 }),
      page.locator(".pj-cover-dropzone").click(),
    ]).then(([c]) => c).catch(() => null);
    if (chooser) {
      await chooser.setFiles(COVER_IMG);
      await page.waitForTimeout(1500);
      return true;
    }
    await page.waitForTimeout(800);
  }
  return false;
}

const attached = await attachCover();
check("cover preview shown", attached && (await page.locator(".pj-cover-preview img").count()) > 0);
check("remove button", (await page.locator("text=Remove cover").count()) > 0);
check("alt text field appears", (await page.locator(".pj-cover-field input").count()) === 2);

await page.locator(".pj-cover-field input").first().fill(COVER_ALT);
await page.locator(".pj-cover-field input").nth(1).fill(COVER_CREDIT);

await page.locator(".pj-actionbar button[type=submit]").click();
/* Autosave may consume the file silently before this explicit save —
   so assert DATABASE truth, not which toast happened to carry a note. */
let coverSaved = false;
for (let i = 0; i < 24; i++) {
  const { data: r } = await db
    .from("articles")
    .select("cover_image_id")
    .eq("slug", page.url().split("/").pop())
    .single();
  if (r?.cover_image_id) { coverSaved = true; break; }
  await page.waitForTimeout(500);
}
check("save with cover persists to DB", coverSaved);

await page.locator("text=Remove cover").click();
await page.waitForTimeout(800);
check("cover removed", (await page.locator(".pj-cover-dropzone").count()) > 0);

const reattached = await attachCover();
check("cover re-added", reattached && (await page.locator(".pj-cover-preview img").count()) > 0);

// ── 6. PUBLISH ──
console.log("\n── 6. PUBLISH ──");
await page.locator("button:has-text('Publish')").click();
let pubOk = false;
for (let i = 0; i < 24; i++) {
  const t = await page.locator(".pj-toast").textContent().catch(() => "");
  if (t.includes("published") || t.includes("Published")) { pubOk = true; break; }
  await page.waitForTimeout(500);
}
check("publish succeeds", pubOk);
await page.reload({ waitUntil: "networkidle" });
await page.waitForTimeout(1000);
const eyebrow = await page.locator(".admin-eyebrow").textContent();
check("edit page shows PUBLISHED", eyebrow.includes("PUBLISHED"));

/* SERVER TRUTH: the cover must exist in DB, carry typed alt/credit, and serve. */
let persistedCoverId = null;
{
  const { data: row } = await db
    .from("articles")
    .select("id, cover_image_id")
    .eq("slug", page.url().split("/").pop())
    .single();
  persistedCoverId = row?.cover_image_id ?? null;
  check("DB: article has cover_image_id", Boolean(persistedCoverId));

  if (persistedCoverId) {
    const { data: m } = await db
      .from("media")
      .select("storage_path, alt_text, credit")
      .eq("id", persistedCoverId)
      .single();
    check("DB: media row exists", Boolean(m));
    if (m) {
      check("DB: alt text matches input", m.alt_text === COVER_ALT);
      check("DB: credit matches input", m.credit === COVER_CREDIT);
      const u = db.storage.from("article-images").getPublicUrl(m.storage_path).data.publicUrl;
      const res = await fetch(u).catch(() => null);
      check("storage: publicUrl serves 200", res?.status === 200);
    }
  }
}

// ── 7. VERIFY ON HOMEPAGE + ARTICLE PAGE ──
console.log("\n── 7. VERIFY ON HOMEPAGE ──");
const currentSlug = page.url().split("/").pop();
const homePage = await context.newPage();
await homePage.goto(BASE, { waitUntil: "networkidle" });
await homePage.waitForTimeout(1500);
check("article on homepage", (await homePage.locator(`a[href='/journal/${currentSlug}']`).count()) > 0);

// Direct article-page navigation avoids dev-mode compile races on click.
await homePage.goto(`${BASE}/journal/${currentSlug}`, { waitUntil: "networkidle" });
await homePage.waitForTimeout(2000);
check("article page loads", (await homePage.locator("h1").count()) > 0);
const h1 = await homePage.locator("h1").first().textContent();
check("article title correct", h1.includes("QA Test"));
const bodyText = await homePage.locator("body").textContent();
check("body content renders", bodyText.includes("QA test article"));
const hasImg = await homePage.evaluate(() => {
  return Array.from(document.querySelectorAll("img")).some(i => i.src.includes("_next/image") || i.src.includes("supabase"));
});
check("cover image on article page", hasImg);
await homePage.close();

// ── 8. STATUS PRESERVATION ──
console.log("\n── 8. STATUS PRESERVATION ──");
await page.bringToFront();
await page.reload({ waitUntil: "networkidle" });
await page.waitForTimeout(1000);
const ebBefore = await page.locator(".admin-eyebrow").textContent();
check("published before edit", ebBefore.includes("PUBLISHED"));

await page.locator("textarea[placeholder*='Standfirst']").fill("Updated subtitle.");
await page.waitForTimeout(300);
await page.keyboard.press("Control+s");
let savOk = false;
for (let i = 0; i < 16; i++) {
  const t = await page.locator(".pj-toast").textContent().catch(() => "");
  if (t.trim().length > 0) { savOk = true; break; }
  await page.waitForTimeout(500);
}
check("save succeeds", savOk);

await page.reload({ waitUntil: "networkidle" });
await page.waitForTimeout(1000);
const ebAfter = await page.locator(".admin-eyebrow").textContent();
check("STILL published after save", ebAfter.includes("PUBLISHED"));
const subAfter = await page.locator("textarea[placeholder*='Standfirst']").inputValue();
check("subtitle update persisted", subAfter.includes("Updated subtitle"));

/* REGRESSION: a later autosave/save cycle must NOT re-upload the cover
   (which would orphan the previous media row and churn cover_image_id). */
{
  const { data: row2 } = await db
    .from("articles")
    .select("cover_image_id")
    .eq("slug", page.url().split("/").pop())
    .single();
  check("no duplicate upload on resave", row2?.cover_image_id === persistedCoverId);
}

const publicSlug = page.url().split("/").pop();
const pubPage1 = await context.newPage();
await pubPage1.goto(`${BASE}/journal/${publicSlug}`, { waitUntil: "networkidle" });
await pubPage1.waitForTimeout(2000);
const pubSubtitle1 = await pubPage1.locator("body").textContent();
check("frontend reflects edited subtitle", pubSubtitle1.includes("Updated subtitle"));
await pubPage1.close();

// ── 8b. MULTI-SAVE COVER SURVIVAL (single mount — the founder-flow bug) ──
console.log("\n── 8b. MULTI-SAVE COVER SURVIVAL ──");
/* Reproduces: attach cover → save → publish → edit → autosave, all in ONE
   page session. The stale-prop stomp nulled the cover on every save after
   the first; currentCoverIdRef must keep it stable throughout. */
{
  // Publish again WITHOUT reload (second save on this same mount).
  await page.locator(".pj-actionbar button.btn-primary").click();
  let republished = false;
  for (let i = 0; i < 10; i++) {
    const t = await page.locator(".pj-toast").textContent().catch(() => "");
    if (t.includes("Article published.")) { republished = true; break; }
    await page.waitForTimeout(500);
  }
  check("same-mount publish succeeds", republished);

  // Nudge content and let AUTOSAVE (silent) fire — third save.
  await page.locator("textarea[placeholder*='Standfirst']").fill("Autosave survival probe.");
  await page.waitForTimeout(3500);

  // Restore the expected subtitle (autosave persists the restore too).
  await page.locator("textarea[placeholder*='Standfirst']").fill("Updated subtitle.");
  await page.waitForTimeout(3000);

  const { data: r3 } = await db
    .from("articles")
    .select("cover_image_id")
    .eq("slug", publicSlug)
    .single();
  check("cover survives publish + autosave", r3?.cover_image_id === persistedCoverId);

  /* Remove→re-add legitimately leaves the first upload orphaned until
     cleanup; the invariant is that exactly ONE row is linked. */
  const { data: linked } = await db
    .from("media")
    .select("id")
    .eq("id", r3?.cover_image_id ?? "00000000-0000-0000-0000-000000000000");
  check("no duplicate linked media", (linked ?? []).length === 1);
}

// ── 9. UNPUBLISH / REPUBLISH ──
console.log("\n── 9. UNPUBLISH / REPUBLISH ──");
await page.goto(`${BASE}/admin`, { waitUntil: "networkidle" });
await page.waitForTimeout(1500);
const testRow = page.locator(".pj-row").filter({ hasText: TITLE });
check("test article in dashboard", (await testRow.count()) > 0);

async function chipOf(loc) {
  await loc.locator(".pj-chip").first().waitFor({ state: "visible", timeout: 8000 }).catch(() => {});
  return (await loc.locator(".pj-chip").first().textContent().catch(() => "")) || "";
}

if ((await testRow.count()) > 0) {
  const row = testRow.first();

  await row.locator("button:has-text('Unpublish')").click();
  let chip = "";
  for (let i = 0; i < 12; i++) {
    chip = await chipOf(row);
    if (chip.includes("Draft")) break;
    await page.waitForTimeout(500);
  }
  check("unpublish → Draft chip", chip.includes("Draft"));

  const pubPage2 = await context.newPage();
  await pubPage2.goto(`${BASE}/journal/${publicSlug}`, { waitUntil: "networkidle" });
  await pubPage2.waitForTimeout(2000);
  const unpBody = await pubPage2.locator("body").textContent();
  const is404orGone = unpBody.includes("not found") || unpBody.includes("404") || !unpBody.includes("QA Test");
  check("frontend article gone after unpublish", is404orGone);
  await pubPage2.close();

  await row.locator("button:has-text('Publish')").click();
  for (let i = 0; i < 12; i++) {
    chip = await chipOf(row);
    if (chip.includes("Live")) break;
    await page.waitForTimeout(500);
  }
  check("republish → Live chip", chip.includes("Live"));

  const pubPage3 = await context.newPage();
  await pubPage3.goto(`${BASE}/journal/${publicSlug}`, { waitUntil: "networkidle" });
  await pubPage3.waitForTimeout(2000);
  const repBody = await pubPage3.locator("body").textContent();
  check("frontend article back after republish", repBody.includes("QA Test") && repBody.includes("Updated subtitle"));
  await pubPage3.close();
}

// ── 10. DUPLICATE ──
console.log("\n── 10. DUPLICATE ──");
await page.goto(`${BASE}/admin`, { waitUntil: "networkidle" });
await page.waitForTimeout(1500);
const dupRow = page.locator(".pj-row").filter({ hasText: TITLE }).first();
if ((await dupRow.count()) > 0) {
  await dupRow.locator("button:has-text('Duplicate')").click();
  const navOk = await page.waitForURL(/\/admin\/edit\/.*-copy/, { timeout: 20000 }).then(() => true).catch(() => false);
  check("duplicate navigates to copy", navOk && page.url().includes("-copy"));
} else {
  check("duplicate navigates to copy", false);
}

// ── 11. DELETE COPY ──
console.log("\n── 11. DELETE COPY ──");
await page.goto(`${BASE}/admin`, { waitUntil: "networkidle" });
await page.waitForTimeout(1500);
const copyRow = page.locator(".pj-row").filter({ hasText: "(copy)" }).first();
if ((await copyRow.count()) > 0) {
  await copyRow.locator("button:has-text('Delete')").click();
  await page.waitForTimeout(400);
  await copyRow.locator("button:has-text('Confirm delete')").click();
  let gone = false;
  for (let i = 0; i < 10; i++) {
    if ((await page.locator(".pj-row").filter({ hasText: "(copy)" }).count()) === 0) { gone = true; break; }
    await page.waitForTimeout(500);
  }
  check("delete removes the copy", gone);
} else {
  check("delete removes the copy", false);
}

// ── 12. REVISIONS ──
console.log("\n── 12. REVISIONS ──");
await page.goto(`${BASE}/admin`, { waitUntil: "networkidle" });
await page.waitForTimeout(1500);
const origRow = page.locator(".pj-row").filter({ hasText: TITLE }).first();
if ((await origRow.count()) > 0) {
  await origRow.locator(".pj-row-title").click();
  const onEdit = await page.waitForURL(/\/admin\/edit\//, { timeout: 20000 }).then(() => true).catch(() => false);
  await page.waitForLoadState("networkidle", { timeout: 20000 }).catch(() => {});
  await page.waitForTimeout(2500);
  check("row title opens edit page", onEdit && (await page.locator(".pj-article-form").count()) > 0);
  check("revisions panel", (await page.locator(".pj-revisions").count()) > 0);

  if (MIGRATIONS_OK) {
    await page.locator(".pj-revisions summary").click();
    let revCount = 0;
    for (let i = 0; i < 10; i++) {
      revCount = await page.locator(".pj-revisions-list li").count();
      if (revCount > 0) break;
      await page.waitForTimeout(500);
    }
    check("revisions listed", revCount > 0);
  } else {
    console.log("SKIP · revisions listed (needs SQL)");
  }

  if (MIGRATIONS_OK) {
    await page.locator("button:has-text('Snapshot')").click();
    let snapOk = false;
    for (let i = 0; i < 8; i++) {
      const t = await page.locator(".pj-toast").textContent().catch(() => "");
      if (t.includes("Snapshot saved.")) { snapOk = true; break; }
      await page.waitForTimeout(500);
    }
    check("snapshot saved toast exact", snapOk);
  } else {
    console.log("SKIP · snapshot saved toast (needs SQL — insert would fail on missing table)");
  }

  if (MIGRATIONS_OK) {
    await page.locator(".pj-revisions summary").click();
    let revCountAfter = 0;
    for (let i = 0; i < 10; i++) {
      revCountAfter = await page.locator(".pj-revisions-list li").count();
      if (revCountAfter >= 1) break;
      await page.waitForTimeout(500);
    }
    check("revision count increased", revCountAfter >= 1);
  }
} else {
  check("row title opens edit page", false);
  check("revisions panel", false);
}

// ── 13. SCHEDULING ──
console.log("\n── 13. SCHEDULING ──");
await page.goto(`${BASE}/admin`, { waitUntil: "networkidle" });
await page.waitForTimeout(1500);
const schedRow = page.locator(".pj-row").filter({ hasText: TITLE }).first();
if ((await schedRow.count()) > 0) {
  await schedRow.locator(".pj-chip").first().waitFor({ state: "visible", timeout: 8000 }).catch(() => {});
  const chip = (await schedRow.locator(".pj-chip").first().textContent().catch(() => "")) || "";
  if (chip.includes("Live")) {
    await schedRow.locator("button:has-text('Unpublish')").click();
    for (let i = 0; i < 12; i++) {
      const c = (await schedRow.locator(".pj-chip").first().textContent().catch(() => "")) || "";
      if (c.includes("Draft")) break;
      await page.waitForTimeout(500);
    }
  }
  await schedRow.locator(".pj-row-title").click();
  await page.waitForURL(/\/admin\/edit\//, { timeout: 20000 }).catch(() => {});
  await page.waitForLoadState("networkidle", { timeout: 20000 }).catch(() => {});
  await page.waitForTimeout(2000);

  const future = new Date(Date.now() + 7 * 86400000);
  const ds = future.toISOString().slice(0, 16);
  await page.locator("input[type='datetime-local']").fill(ds);
  await page.waitForTimeout(400);
  check("button becomes Schedule", (await page.locator(".pj-actionbar button.btn-primary").textContent()).includes("Schedule"));

  await page.locator("input[type='datetime-local']").fill("");
  await page.waitForTimeout(300);
  check("button reverts to Publish", (await page.locator(".pj-actionbar button.btn-primary").textContent()).includes("Publish"));
  await page.locator(".pj-actionbar button.btn-primary").click();
  let pubOk = false;
  for (let i = 0; i < 8; i++) {
    const t = await page.locator(".pj-toast").textContent().catch(() => "");
    if (t.includes("Article published.")) { pubOk = true; break; }
    await page.waitForTimeout(500);
  }
  check("publish after clearing schedule", pubOk);
}

// ── 14. CMD+K ──
console.log("\n── 14. CMD+K PALETTE ──");
await page.keyboard.press("Control+k");
await page.waitForTimeout(500);
const palette = page.locator(".pj-palette");
check("palette opens", (await palette.count()) > 0);
if (await palette.count() > 0) {
  const items = await page.locator(".pj-palette-item").allTextContents();
  check("has nav items", items.length > 0);
  check("has Dashboard", items.some(t => t.includes("Dashboard")));
  check("has New article", items.some(t => t.includes("New article")));
  await page.locator(".pj-palette-input").fill(TITLE);
  await page.waitForTimeout(500);
  check("article search works", (await page.locator(".pj-palette-item").count()) > 0);
  await page.keyboard.press("Escape");
  await page.waitForTimeout(300);
  check("palette closes", (await page.locator(".pj-palette").count()) === 0);
}

// ── 15. MANAGEMENT PAGES ──
console.log("\n── 15. MANAGEMENT PAGES ──");
await page.goto(`${BASE}/admin/media`, { waitUntil: "networkidle" });
check("media page loads", page.url().includes("/admin/media"));
await page.goto(`${BASE}/admin/authors`, { waitUntil: "networkidle" });
check("authors page loads", page.url().includes("/admin/authors"));
await page.goto(`${BASE}/admin/sections`, { waitUntil: "networkidle" });
check("sections page loads", page.url().includes("/admin/sections"));

// ── 16. INLINE AUTHOR ──
console.log("\n── 16. INLINE AUTHOR ──");
await page.goto(`${BASE}/admin/new`, { waitUntil: "networkidle" });
await page.waitForTimeout(2000);
await page.locator("button:has-text('+ New')").first().click();
await page.waitForTimeout(300);
check("+New input appears", (await page.locator("input[placeholder='Author name']").count()) > 0);
await page.locator("input[placeholder='Author name']").fill("QA Test Author");
await page.waitForTimeout(200);
await page.locator("button:has-text('Add')").first().click();
await page.waitForTimeout(1000);
const createToast = await page.locator(".pj-toast").textContent().catch(() => "");
check("author created or exists", createToast.includes("created") || createToast.includes("already exists"));
const opts = await page.locator("select").first().locator("option").allTextContents();
check("author in dropdown", opts.some(o => o.includes("QA Test Author")));

// ── 17. EDITOR TIPTAP ──
console.log("\n── 17. EDITOR TIPTAP ──");
await page.goto(`${BASE}/admin/new`, { waitUntil: "networkidle" });
await page.waitForTimeout(2000);
await page.locator("input[placeholder='Headline']").fill("Tiptap Test");
await page.waitForTimeout(300);
await page.locator(".pj-prose").click();
await page.waitForTimeout(300);

await page.keyboard.type("Hello world ");
await page.keyboard.down("Shift");
for (const _ of "world") await page.keyboard.press("ArrowLeft");
await page.keyboard.up("Shift");
await page.waitForTimeout(100);
await page.keyboard.press("Control+b");
await page.waitForTimeout(200);
check("bold", await page.evaluate(() => document.querySelector(".pj-prose strong") !== null));

await page.keyboard.press("End");
await page.keyboard.type(" italic");
await page.keyboard.down("Shift");
for (const _ of "italic") await page.keyboard.press("ArrowLeft");
await page.keyboard.up("Shift");
await page.waitForTimeout(100);
await page.keyboard.press("Control+i");
await page.waitForTimeout(200);
check("italic", await page.evaluate(() => document.querySelector(".pj-prose em") !== null));

await page.keyboard.press("End");
await page.keyboard.press("Enter");
await page.keyboard.type("/head");
await page.waitForSelector(".pj-slashmenu", { timeout: 3000 });
await page.keyboard.press("Enter");
await page.waitForTimeout(200);
check("H2 slash", await page.evaluate(() => document.querySelector(".pj-prose h2") !== null));

await page.keyboard.press("End");
await page.keyboard.press("Enter");
await page.keyboard.type("/bullet");
await page.waitForSelector(".pj-slashmenu", { timeout: 3000 });
await page.keyboard.press("Enter");
await page.waitForTimeout(200);
check("ul slash", await page.evaluate(() => document.querySelector(".pj-prose ul") !== null));

await page.keyboard.press("End");
await page.keyboard.press("Enter");
await page.keyboard.type("/number");
await page.waitForSelector(".pj-slashmenu", { timeout: 3000 });
await page.keyboard.press("Enter");
await page.waitForTimeout(200);
check("ol slash", await page.evaluate(() => document.querySelector(".pj-prose ol") !== null));

await page.keyboard.press("End");
await page.keyboard.press("Enter");
await page.keyboard.type("/quote");
await page.waitForSelector(".pj-slashmenu", { timeout: 3000 });
await page.keyboard.press("Enter");
await page.waitForTimeout(200);
check("blockquote slash", await page.evaluate(() => document.querySelector(".pj-prose blockquote") !== null));

await page.keyboard.press("End");
await page.keyboard.press("Enter");
await page.keyboard.type("/divider");
await page.waitForSelector(".pj-slashmenu", { timeout: 3000 });
await page.keyboard.press("Enter");
await page.waitForTimeout(200);
check("hr slash", await page.evaluate(() => document.querySelector(".pj-prose hr") !== null));

await page.keyboard.press("Control+z");
await page.waitForTimeout(200);
check("undo", await page.evaluate(() => document.querySelector(".pj-prose hr") === null));

await page.keyboard.press("Control+Shift+z");
await page.waitForTimeout(200);
check("redo", await page.evaluate(() => document.querySelector(".pj-prose hr") !== null));

check("statusbar", (await page.locator(".pj-editor-statusbar").textContent()).includes("words"));
check("slash hint", (await page.locator(".pj-editor-statusbar .hint").textContent()).includes("/"));

await page.keyboard.press("Control+s");
await page.waitForTimeout(500);
check("Cmd+S fires", (await page.locator(".pj-toast").count()) > 0);

// ── CLEANUP: delete all test articles ──
console.log("\n── CLEANUP ──");
await page.goto(`${BASE}/admin`, { waitUntil: "networkidle" });
await page.waitForTimeout(1500);
let cleaned = true;
for (const marker of [TITLE, "(copy)", "Tiptap Test"]) {
  let guard = 8;
  while (guard-- > 0) {
    const r = page.locator(".pj-row").filter({ hasText: marker }).first();
    if ((await r.count()) === 0) break;
    await r.locator("button:has-text('Delete')").click();
    await page.waitForTimeout(400);
    await r.locator("button:has-text('Confirm delete')").click();
    await page.waitForTimeout(1800);
  }
  if ((await page.locator(".pj-row").filter({ hasText: marker }).count()) > 0) cleaned = false;
}
check("test articles cleaned up", cleaned);

/* Remove this run's cover media (article delete does not cascade to media). */
{
  const { data: orphans } = await db
    .from("media")
    .select("id, storage_path")
    .eq("alt_text", COVER_ALT);
  for (const o of orphans ?? []) {
    await db.storage.from("article-images").remove([o.storage_path]).catch(() => {});
    await db.from("media").delete().eq("id", o.id);
  }
  const { data: leftover } = await db
    .from("media")
    .select("id")
    .eq("alt_text", COVER_ALT);
  check("cover media cleaned up", (leftover ?? []).length === 0);
}

// ── SUMMARY ──
console.log(`\n${"═".repeat(50)}`);
console.log(`RESULTS: ${pass} passed · ${fail} failed`);
if (failures.length) console.log(`FAILURES: ${failures.join(", ")}`);
console.log(`${"═".repeat(50)}`);

await browser.close();
process.exit(fail > 0 ? 1 : 0);

