/**
 * Headless editor verification (dev server only).
 * Run:  node scripts/e2e-editor.mjs [port]
 */
import { chromium } from "playwright";

const port = process.argv[2] || "3331";
const base = `http://127.0.0.1:${port}`;

const results = [];
function check(name, ok, detail = "") {
  results.push({ name, ok, detail });
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? "  — " + detail : ""}`);
}

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });

page.on("pageerror", (err) => console.log("PAGE ERROR:", err.message));

try {
  await page.goto(`${base}/editor-harness`, { waitUntil: "networkidle" });
  await page.waitForSelector('#harness-ready-marker[data-editor="ok"]', {
    state: "attached",
    timeout: 30000,
  });
  check("editor mounts", true);
} catch (e) {
  check("editor mounts", false, e.message);
  await browser.close();
  process.exit(1);
}

const prose = page.locator(".pj-prose");
await prose.click();

/* 1. Plain typing */
await prose.pressSequentially("Bihar begins with its rivers.", { delay: 12 });
let html = await prose.innerHTML();
check("typing lands in paragraph", /rivers\./.test(html) && html.includes("<p"));

/* 2b. Disambiguation: does the blockquote blockStart rule fire?
       Same machinery as heading — isolates systemic vs per-rule failure. */
await prose.press("Control+a");
await prose.press(">");
await prose.press("Space");
await prose.type("probe", { delay: 8 });
html = await prose.innerHTML();
const quoteRuleWorks = /<blockquote/.test(html);
check("blockquote '>' rule fires (diagnostic)", quoteRuleWorks);

/* retry heading from a clean empty paragraph */
await prose.press("Control+a");
await prose.press("Backspace");
await prose.type("# ", { delay: 60 });
await prose.type("River Republic", { delay: 8 });
html = await prose.innerHTML();
check(
  "markdown '# ' creates heading",
  /<h[12][^>]*>/.test(html) && !/^<p[^>]*># /.test(html),
  html.slice(0, 140)
);

/* 3. Markdown bold inside paragraph */
await prose.press("End");
await prose.press("Enter");
await prose.type("The **Ganga** carries more than water.", { delay: 6 });
html = await prose.innerHTML();
check("markdown '**' creates strong", /<strong>Ganga<\/strong>/.test(html));

/* 4. Slash menu: open, keyboard-nav to quote */
await prose.press("Enter");
await prose.type("/", { delay: 50 });
const slashVisible = await page.locator(".pj-slashmenu").isVisible().catch(() => false);
check("slash menu opens on '/'", slashVisible);

if (slashVisible) {
  const count = await page.locator(".pj-slashmenu button").count();
  check("slash menu lists commands", count >= 5, `${count} items`);
  const labels = await page.locator(".pj-slashmenu button strong").allTextContents();
  const hasQuote = labels.some((l) => /quote/i.test(l));
  check("slash menu contains pull-quote", hasQuote, labels.join(", "));

  /* click the pull-quote item */
  await page.locator(".pj-slashmenu button", { hasText: /pull quote/i }).click();
  await prose.type("What the river remembers, the state forgets.", { delay: 8 });
  html = await prose.innerHTML();
  check("slash-inserted blockquote works", /<blockquote[\s\S]*river remembers/.test(html));
}

/* 5. Bubble menu on selection + link popover */
const ganga = page.locator(".pj-prose strong", { hasText: "Ganga" });
await ganga.dblclick();
await page.waitForTimeout(900);
let bubbleVisible = await page.locator(".pj-bubble").isVisible().catch(() => false);

if (!bubbleVisible) {
  /* fallback: select the whole last paragraph */
  const para = page.locator(".pj-prose p").last();
  await para.click({ clickCount: 3 });
  await page.waitForTimeout(900);
  bubbleVisible = await page.locator(".pj-bubble").isVisible().catch(() => false);
}
check("bubble menu appears on selection", bubbleVisible);

if (bubbleVisible) {
  await page.locator(".pj-bubble button[title='Link (⌘K)']").click();
  await page.locator(".pj-bubble-linkpop input").fill("example.com/river");
  await page.locator(".pj-bubble-linkpop button", { hasText: "Apply" }).click();
  html = await prose.innerHTML();
  check(
    "link applied via bubble popover",
    /<a[^>]*href="https:\/\/example\.com\/river"/.test(html)
  );
}

/* 6. Sample image node + metadata panel */
await page.locator("#insert-sample-image").click();
await page.waitForSelector('.pj-prose figure[data-type="article-image"]', { timeout: 8000 });
check("image node inserts as figure", true);

await page.locator('.pj-prose figure[data-type="article-image"]').click();
await page.waitForSelector(".pj-image-panel", { timeout: 5000 });
check("image metadata panel opens on select", true);

await page.locator(".pj-image-panel input").nth(0).fill("Flood plains near Patna at dawn");
await page.locator(".pj-image-panel input").nth(1).fill("Test caption for the record");
await page.waitForTimeout(250);
const figText = await page
  .locator('.pj-prose figure[data-type="article-image"]')
  .innerText();
check(
  "caption edits reflect in node",
  /Test caption for the record/.test(figText),
  figText.replace(/\s+/g, " ").slice(0, 90)
);

/* 7. Word-count statusbar updates */
const status = await page.locator(".pj-editor-statusbar").innerText();
check("statusbar shows word count", /words/.test(status) && !/^0 words/.test(status.trim()), status.replace(/\s+/g, " "));

/* 8. Save pipeline boundary: Ctrl+S triggers persist; the earlier
      "Sample image inserted." toast must not be mistaken for the save result. */
await page.keyboard.press("Control+s");
let saveToast = "";
try {
  await page.waitForFunction(
    () => {
      const toasts = [...document.querySelectorAll(".pj-toast")];
      return toasts.some((t) => !/Sample image/i.test(t.textContent || ""));
    },
    { timeout: 12000 }
  );
  const texts = await page.locator(".pj-toast").allTextContents();
  saveToast = texts.find((t) => !/Sample image/i.test(t)) ?? "";
} catch {
  saveToast = "(no new toast within 12s)";
}
const pipelineOk =
  /Draft saved|published|failed|Could not|headline|slug|policy|permission|row-level|401|403|JWT|logged/i.test(
    saveToast
  );
check("save pipeline reaches API boundary", pipelineOk, saveToast);

/* 8b. With headline filled, Ctrl+S reaches the actual Supabase boundary.
       Either outcome is informative:
         "Draft saved."        -> anon insert permitted by RLS (SECURITY FINDING)
         explicit error toast  -> RLS correctly blocks anonymous writes */
await page.locator(".pj-title-input").fill("E2E Test Piece");
await page.keyboard.press("Control+s");
let dbToast = "";
try {
  await page.waitForFunction(
    (prev) => {
      const toasts = [...document.querySelectorAll(".pj-toast")];
      return toasts.some((t) => {
        const txt = t.textContent || "";
        return !/Sample image/.test(txt) && txt !== prev;
      });
    },
    saveToast,
    { timeout: 15000 }
  );
  const texts = await page.locator(".pj-toast").allTextContents();
  dbToast = texts.reverse().find((t) => !/Sample image/i.test(t)) ?? "";
} catch {
  dbToast = "(no result toast within 15s)";
}
const reachedDb = /Draft saved|Could not|policy|permission|row-level|failed|401|403/i.test(dbToast);
check("save crosses into Supabase layer", reachedDb, dbToast);
if (/Draft saved/i.test(dbToast)) {
  console.log(
    "!! SECURITY FINDING: anonymous article INSERT succeeded — RLS on `articles` is open. Log as TD and remediate."
  );
}

/* 9. Autosave state pill exists and reacts (edit-mode-only autosave means
      new mode stays 'Unsaved edits'/'Up to date'; just verify pill renders). */
const pill = await page.locator(".pj-save-pill").innerText();
check("save-status pill renders", pill.length > 0, pill);

/* Screenshot for records */
await page.screenshot({ path: "scripts/e2e-editor-final.png", fullPage: true });
console.log("\nScreenshot saved: scripts/e2e-editor-final.png");

await browser.close();

const failed = results.filter((r) => !r.ok);
console.log(`\n${results.length - failed.length}/${results.length} checks passed`);
process.exit(failed.length ? 1 : 0);
