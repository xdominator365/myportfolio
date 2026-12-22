// Runs after `vite build`. Each version's import() in main.jsx must preload that
// version's own stylesheet. If both imports share one list (as happened when they
// sat in one `a ? import(x) : import(y)`), the Dominator's version goes live unstyled
// while the dev server still looks fine. This fails the build before that can ship.
import { readFileSync, rmSync } from "node:fs";

const dist = new URL("../dist/", import.meta.url);
const manifest = JSON.parse(readFileSync(new URL(".vite/manifest.json", dist), "utf8"));
rmSync(new URL(".vite", dist), { recursive: true }); // not needed on the live site

const entry = Object.values(manifest).find((c) => c.isEntry);
const js = readFileSync(new URL(entry.file, dist), "utf8");
// Vite's internal preload format. If an upgrade changes it, say so plainly instead of
// failing with a TypeError that looks like a broken script.
const formatChanged = () => {
  console.error("check-build: Vite's preload format changed. Update scripts/check-build.mjs.");
  process.exit(1);
};
const listMatch = js.match(/m\.f=(\[[^\]]*\])/);
if (!listMatch || !js.includes("__vite__mapDeps")) formatChanged();
const list = JSON.parse(listMatch[1]); // the preload file list

const byFile = Object.fromEntries(Object.values(manifest).map((c) => [c.file.split("/").pop(), c]));

let failed = false;
let checked = 0;
// Every import() in the entry file (the two versions) must preload that chunk's own CSS.
for (const [, name] of js.matchAll(/import\("\.\/([^"]+\.js)"\)/g)) {
  const css = byFile[name]?.css ?? [];
  if (!css.length) continue;
  checked++;
  // The preload call that follows this import, and the files it names.
  const call = js.slice(js.indexOf(`import("./${name}")`)).match(/__vite__mapDeps\(\[([\d,]*)\]\)/);
  if (!call) formatChanged();
  const files = call[1].split(",").map((i) => list[+i]);
  for (const file of css) {
    if (!files.includes(file)) {
      console.error(`check-build: ${name} does not preload its own ${file}`);
      failed = true;
    }
  }
}
if (checked < 2) {
  console.error(`check-build: expected both versions' imports in the entry, found ${checked}`);
  failed = true;
}
if (failed) process.exit(1);
console.log("check-build: each version preloads its own styles");
