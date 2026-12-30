import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const ROOT = process.cwd();
const I18N_DIR = join(ROOT, "lib", "i18n");
const SRC = join(I18N_DIR, "en.ts");
const OUT = join(ROOT, "docs", "i18n-strings.csv");

const ENTRY_RE = /^\s*"([^"]+)":\s*"((?:[^"\\]|\\.)*)",?\s*$/;

function parseDict(filePath) {
  const map = new Map();
  const content = readFileSync(filePath, "utf8");
  for (const line of content.split(/\r?\n/)) {
    const match = line.match(ENTRY_RE);
    if (!match) continue;
    map.set(match[1], JSON.parse(`"${match[2]}"`));
  }
  return map;
}

function csvCell(value) {
  const s = String(value ?? "");
  return s ? `"${s.replaceAll('"', '""')}"` : "";
}

function placeholders(value) {
  return [...String(value ?? "").matchAll(/\{(\w+)\}/g)]
    .map((m) => m[1])
    .sort()
    .join(",");
}

const mai = parseDict(join(I18N_DIR, "mai.ts"));
const bho = parseDict(join(I18N_DIR, "bho.ts"));
const mag = parseDict(join(I18N_DIR, "mag.ts"));

const content = readFileSync(SRC, "utf8");
const rows = [];
const warnings = [];
let currentSection = "";

for (const line of content.split(/\r?\n/)) {
  const commentMatch = line.match(/^\s*\/\/\s*(.+?)\s*$/);
  if (commentMatch) {
    currentSection = commentMatch[1];
    continue;
  }

  const entryMatch = line.match(ENTRY_RE);
  if (!entryMatch) continue;

  const key = entryMatch[1];
  const enValue = JSON.parse(`"${entryMatch[2]}"`);
  const enVars = placeholders(enValue);

  const maiVal = mai.get(key) ?? "";
  const bhoVal = bho.get(key) ?? "";
  const magVal = mag.get(key) ?? "";

  for (const [loc, val] of [
    ["mai", maiVal],
    ["bho", bhoVal],
    ["mag", magVal],
  ]) {
    if (!val) {
      warnings.push(`missing ${loc}: ${key}`);
    } else if (placeholders(val) !== enVars) {
      warnings.push(
        `placeholder mismatch ${loc} for ${key}: expected {${enVars}} got {${placeholders(val)}}`
      );
    }
  }

  rows.push(
    [
      csvCell(key),
      csvCell(currentSection),
      csvCell(enValue),
      csvCell(maiVal),
      csvCell(bhoVal),
      csvCell(magVal),
    ].join(",")
  );
}

mkdirSync(join(ROOT, "docs"), { recursive: true });
writeFileSync(
  OUT,
  "\uFEFFkey,section,en,mai,bho,mag\r\n" + rows.join("\r\n") + "\r\n",
  "utf8"
);

console.log(`export-i18n-csv: wrote docs/i18n-strings.csv (${rows.length} strings)`);
if (warnings.length > 0) {
  console.error("export-i18n-csv warnings:");
  for (const w of warnings) console.error("  - " + w);
  process.exitCode = 1;
} else {
  console.log("export-i18n-csv: all keys & placeholders verified across en/mai/bho/mag");
}
