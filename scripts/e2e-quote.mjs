/**
 * Quote roundtrip regression test (Bug: "quote→paragraph revert doesn't persist").
 *
 * Drives the REAL ArticleForm/TiptapEditor via /editor-harness (dev only):
 *   1. types a paragraph
 *   2. selects it, toggles blockquote ON via the bubble menu
 *   3. asserts doc JSON contains blockquote
 *   4. toggles OFF again
 *   5. asserts doc JSON has NO blockquote and the paragraph survived
 *
 * Run: node scripts/e2e-quote.mjs   (expects dev server on :3000)
 */
import { chromium } from "playwright";

const BASE = process.env.BASE_URL ?? "http://localhost:3000";
let failures = 0;

function check(name, ok, extra = "") {
  console.log(`${ok ? "PASS" : "FAIL"} · ${name}${extra ? ` — ${extra}` : ""}`);
  if (!ok) failures++;
}

const browser = await chromium.launch();
const page = await browser.newPage();
await page.goto(`${BASE}/editor-harness`, { waitUntil: "networkidle" });

await page.waitForSelector('#harness-ready-marker[data-editor="ok"]', { timeout: 20000, state: "attached" });

const prose = page.locator(".pj-prose");
await prose.click();
await prose.type("Persistence probe paragraph for the quote roundtrip.");

async function docJson() {
  return JSON.parse(await page.locator("#harness-doc-json").textContent());
}

// Select the whole paragraph (triple-click)
await prose.locator("p").first().click({ clickCount: 3 });

const bubbleQuote = page.locator('.pj-bubble button[title="Quote"]');
await bubbleQuote.waitFor({ state: "visible", timeout: 8000 });
await bubbleQuote.click();

let json = await docJson();
const hasQuoteAfterOn = JSON.stringify(json).includes('"blockquote"');
check("toggle ON → doc contains blockquote", hasQuoteAfterOn);

// Toggle back off (selection may collapse after first toggle; reselect inside quote)
const quoteP = prose.locator("blockquote p").first();
if (await quoteP.count()) {
  await quoteP.click({ clickCount: 3 });
} else {
  await prose.locator("p").first().click({ clickCount: 3 });
}
await bubbleQuote.click();

json = await docJson();
const s = JSON.stringify(json);
const noQuote = !s.includes('"blockquote"');
const textKept = s.includes("Persistence probe paragraph");
check("toggle OFF → no blockquote remains", noQuote);
check("toggle OFF → paragraph text intact", textKept);

// Also exercise the SLASH-MENU creation path then bubble-off (user's likely flow)
await prose.locator("p").last().click();
await prose.type(""); // ensure focus
await page.keyboard.type("/quote");
await page.keyboard.press("Enter");
await page.keyboard.type("Slash created quote");

json = await docJson();
const slashCreatedQuote = JSON.stringify(json).includes('"blockquote"');
check("slash-menu creates blockquote", slashCreatedQuote);

const lastP = prose.locator("blockquote p", { hasText: "Slash created quote" }).first();
if (await lastP.count()) {
  await lastP.click({ clickCount: 3 });
  const bq = page.locator('.pj-bubble button[title="Quote"]');
  await bq.click();
  json = await docJson();
  const revertedOk =
    JSON.stringify(json).includes("Slash created quote") &&
    !(JSON.stringify(json).match(/"blockquote"/g) || []).length;
  check("slash-quote reverts to paragraph via bubble", revertedOk);
} else {
  check("slash-quote reverts to paragraph via bubble", false, "quote paragraph not found");
}

await browser.close();

if (failures > 0) {
  console.log(`\n${failures} check(s) failed`);
  process.exit(1);
}
console.log("\nAll quote-roundtrip checks passed.");
