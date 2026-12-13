// Bundles dist/ into one self-contained HTML file (dist-share/index.html) for hosting in a
// sandboxed viewer: JS and CSS inlined, woff2 fonts as data URIs, no separate file requests.
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const dist = join(root, "dist");
let html = readFileSync(join(dist, "index.html"), "utf8");

html = html.replace(/<link rel="stylesheet"[^>]*href="\.\/([^"]+)"[^>]*>/, (_, p) => {
  let css = readFileSync(join(dist, p), "utf8");
  // keep only the woff2 source of each @font-face (every target browser supports it)
  css = css.replace(/,\s*url\([^)]+\.woff\)\s*format\(["']woff["']\)/g, "");
  css = css.replace(/url\(\.?\/?([^)"']+\.woff2)\)/g, (_m, f) =>
    `url(data:font/woff2;base64,${readFileSync(join(dist, "assets", f.replace(/^assets\//, ""))).toString("base64")})`);
  return `<style>${css}</style>`;
});
html = html.replace(/<script type="module" crossorigin src="\.\/([^"]+)"><\/script>/, (_, p) => {
  const js = readFileSync(join(dist, p), "utf8").replace(/<\/script/gi, "<\\/script");
  return `<script type="module">${js}</script>`;
});
html = html.replace(/<link rel="icon"[^>]*>/, `<link rel="icon" type="image/svg+xml" href="data:image/svg+xml;base64,${readFileSync(join(dist, "favicon.svg")).toString("base64")}" />`);

mkdirSync(join(root, "dist-share"), { recursive: true });
writeFileSync(join(root, "dist-share", "index.html"), html);
console.log(`dist-share/index.html ${(html.length / 1024).toFixed(0)} KB`);
