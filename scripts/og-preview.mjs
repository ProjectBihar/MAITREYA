/*
 * Renders the share cards locally so the layout can actually be looked at.
 *   node scripts/og-preview.mjs [port]
 * Writes PNGs to .og-preview/.
 */
import { mkdirSync, writeFileSync } from "node:fs";

const PORT = process.argv[2] || "3111";
const OUT = ".og-preview";
mkdirSync(OUT, { recursive: true });

const TARGETS = [
  ["article-short.png", "/api/og/institutions"],
  ["article-medium.png", "/api/og/new-homes-in-bihar"],
  ["article-long.png", "/api/og/paracetamol-therapeutic-utility-and-pharmacological-significance"],
  ["article-nodeck.png", "/api/og/carvings-on-the-wall-makes"],
  ["site.png", "/api/og/site"],
  ["unknown.png", "/api/og/no-such-article"],
];

for (const [name, path] of TARGETS) {
  const res = await fetch(`http://localhost:${PORT}${path}`);
  const bytes = Buffer.from(await res.arrayBuffer());
  writeFileSync(`${OUT}/${name}`, bytes);
  console.log(
    `${name.padEnd(22)} ${res.status}  ${String(bytes.length).padStart(8)} bytes  ${
      res.headers.get("content-type") || ""
    }`
  );
}
