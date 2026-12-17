// Makes before/: an earlier version of the pages, for comparing on the review link. It reuses the same pictures. Not part of the launch build.
//   node tools/before.mjs <commit>
import { execSync } from "node:child_process"; import { mkdirSync, rmSync, writeFileSync } from "node:fs"; import { dirname } from "node:path";
const at = process.argv[2] || "HEAD", git = a => execSync(`git ${a}`, { maxBuffer: 1 << 28, encoding: "utf8" });
rmSync("before", { recursive: true, force: true });
for (const f of git(`ls-tree -r --name-only ${at}`).split("\n").filter(f => /^(index\.html|about\/.*html|work\/.*html|css\/.*|js\/.*)$/.test(f))) {
  const up = "../".repeat(f.split("/").length - 1); let s = git(`show ${at}:${f}`);
  if (f.endsWith(".html")) { const R = up; s = s.replace(/((?:src|href|srcset|data-clip|data-src)="|url\(|, )((?:\.\.\/)*)(assets\/|favicon|apple-touch)/g, (m, a, r, b) => `${a}../${r}${b}`).replace(/(<div class="review"[^>]*>)/, `$1<div class="vs"><b>Before</b><a href="../${R}${f.replace(/index\.html$/, "")}">Now</a></div>`)
    .replace("</head>", `<style>.vs{display:flex;margin-right:auto}.vs>*{padding:0 16px;min-height:40px;display:flex;align-items:center;font:600 15px Arial;text-decoration:none;color:#0b0c0d}.vs b{background:#0b0c0d;color:#fff}@media(max-width:700px){.vs{grid-column:1/-1;border-bottom:1.5px solid #0b0c0d}.vs>*{flex:1;justify-content:center}}</style></head>`); }
  if (f.endsWith(".css")) s = s.replace(/url\((["']?)\.\.\/assets/g, "url($1../../assets");
  mkdirSync(dirname(`before/${f}`), { recursive: true }); writeFileSync(`before/${f}`, s);
}
