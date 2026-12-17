/* Photo manager. Runs only on this computer: node tools/photos.mjs, or double-click Photos.command.
 * Everything it changes is kept in content/photos.json, which build.mjs lays over the other
 * content files. Removed pictures move to _removed/ (not in git) and can be put back. */
import http from "node:http";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { createReadStream, createWriteStream, existsSync, mkdirSync, readdirSync, readFileSync, renameSync, copyFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { pipeline } from "node:stream/promises";
import { tmpdir } from "node:os";
import path from "node:path";
const run = promisify(execFile), ROOT = path.resolve(import.meta.dirname, ".."), PORT = +process.env.PORT || 8973, FILE = "content/photos.json", BIN = "_removed";
process.chdir(ROOT);
const json = (f, d) => existsSync(f) ? JSON.parse(readFileSync(f, "utf8")) : d, save = (f, o) => writeFileSync(f, JSON.stringify(o, null, 1) + "\n");
const load = () => Object.assign({ projects: {}, dims: {}, shared: {}, cards: {} }, json(FILE, {}));
const bin = () => json(`${BIN}/list.json`, []);
const open = u => run("open", [u]).catch(() => {});
async function state() {                                  // the build says what the site holds, so there is one source
  const { stdout } = await run("node", ["tools/build.mjs"], { env: { ...process.env, LIST: "1" }, maxBuffer: 3e7 });
  return JSON.parse(stdout);
}
const build = () => run("node", ["tools/build.mjs"]).catch(e => { throw new Error("The site could not be rebuilt: " + (e.stderr || "").split("\n").find(l => /Error/.test(l))); });
const files = id => [`assets/img/${id}.webp`, `assets/img/${id}-sm.webp`, `assets/video/${id}.mp4`].filter(existsSync);
function onPages(id, dir = ".") {                         // is the picture still on any built page?
  const re = new RegExp(`assets/(img|video|print)/${id}(-sm)?\\.`), pages = ["index.html", "about/index.html", "work/index.html", ...readdirSync("work").filter(d => existsSync(`work/${d}/index.html`)).map(d => `work/${d}/index.html`)];
  return pages.filter(f => re.test(readFileSync(f, "utf8")));
}
function shelve(p, id, how, dims, caption) {              // move (or copy) a picture's files to _removed/
  const key = `${id}~${Date.now().toString(36)}`; mkdirSync(`${BIN}/${key}`, { recursive: true });
  for (const f of files(id)) how(f, `${BIN}/${key}/${path.basename(f).replace(id, "p")}`);
  save(`${BIN}/list.json`, [{ key, id, project: p, dims, caption: caption || "", when: new Date().toISOString().slice(0, 10) }, ...bin()]);
}
function freshId(st, pid) {
  const used = [...Object.values(st).flatMap(p => p.images), ...bin().map(b => b.id), ...readdirSync("assets/img").map(f => f.replace(/(-sm)?\.webp$/, ""))];
  const n = Math.max(-1, ...used.filter(i => i.startsWith(pid + "-")).map(i => i.slice(pid.length + 1)).filter(t => /^\d+$/.test(t)).map(Number));
  return `${pid}-${String(n + 1).padStart(2, "0")}`;
}
const fail = m => { throw Object.assign(new Error(m), { plain: true }); };
async function convert(req, name, id, ...more) {
  const ext = path.extname(name).toLowerCase(); if (!/^\.(jpe?g|png|webp|gif|tiff?|heic|heif|mp4|mov|m4v)$/.test(ext)) fail(`${name} is not a picture or video this can use.`);
  const tmp = path.join(tmpdir(), `photo-${process.pid}-${Date.now()}${ext}`);
  try { await pipeline(req, createWriteStream(tmp)); const r = JSON.parse((await run("python3", ["tools/photo.py", tmp, id, ...more])).stdout); if (r.error) fail(`${name}: ${r.error}`); return r.dims; }
  finally { rmSync(tmp, { force: true }); }
}
async function card(d, cards) { const t = path.join(tmpdir(), `share-${process.pid}.json`); save(t, cards); await run("python3", ["tools/share.py", t]); rmSync(t); Object.assign(d.shared, cards); }
const project = (st, id) => st[id] || fail("No such project.");
const api = {
  async list() { return view(await state()); },
  async add(q, req) {
    const st = await state(), p = project(st, q.project), id = freshId(st, q.project), dims = await convert(req, q.name, id), d = load();
    d.dims[id] = dims; d.projects[q.project] = { ...d.projects[q.project], images: [...p.images, id] }; save(FILE, d); await build(); return view(await state());
  },
  async replace(q, req) {                                 // same place on every page, new picture
    const st = await state(), p = project(st, q.project); if (!p.images.includes(q.id)) fail("That picture is not in this project.");
    shelve(q.project, q.id, copyFileSync, p.dims[q.id], p.captions[q.id]);
    const dims = await convert(req, q.name, q.id), d = load(), o = d.projects[q.project] ||= {};
    d.dims[q.id] = dims; (o.alts ||= {})[q.id] = ""; delete d.shared[q.project]; save(FILE, d); await build(); return view(await state());
  },
  async set(q, req) {
    const b = JSON.parse(Buffer.concat(await req.toArray())), st = await state(), p = project(st, b.project), d = load(), o = d.projects[b.project] ||= {};
    if (b.images) {
      if (!b.images.length) fail("A project needs at least one picture. Add the new one first, then remove this.");
      if (new Set(b.images).size !== b.images.length || b.images.some(i => !p.images.includes(i))) fail("The list of pictures is out of date. Reload this page.");
      const gone = p.images.filter(i => !b.images.includes(i)); o.images = b.images;
      if (b.images[0] !== p.images[0] || gone.includes(p.cover)) o.cover = b.images[0];
      save(FILE, d); await build();
      for (const i of gone) shelve(b.project, i, onPages(i).length ? copyFileSync : renameSync, p.dims[i], p.captions[i]);
    }
    if (b.caption) { (o.captions ||= {})[b.caption.id] = String(b.caption.text).trim(); save(FILE, d); await build(); }
    return view(await state());
  },
  async restore(q) {
    const st = await state(), e = bin().find(b => b.key === q.key) || fail("That picture is no longer in the removed list."), p = project(st, e.project), d = load();
    const id = p.images.includes(e.id) ? freshId(st, e.project) : e.id;
    for (const f of readdirSync(`${BIN}/${e.key}`)) renameSync(`${BIN}/${e.key}/${f}`, `${f.endsWith(".mp4") ? "assets/video" : "assets/img"}/${f.replace(/^p/, id)}`);
    rmSync(`${BIN}/${e.key}`, { recursive: true }); save(`${BIN}/list.json`, bin().filter(b => b.key !== e.key));
    d.dims[id] = e.dims; const o = d.projects[e.project] ||= {}; o.images = [...p.images, id]; if (e.caption) (o.captions ||= {})[id] = e.caption;
    save(FILE, d); await build(); return view(await state());
  },
  async card(q, req) {                                    // link preview: "home" is the site itself
    const st = await state(), d = load(); if (q.id !== "home") project(st, q.id);
    if (q.name) { await convert(req, q.name, "--card", q.id); d.cards[q.id] = true; }
    else { delete d.cards[q.id]; if (q.id === "home") copyFileSync("tools/share-home.jpg", "assets/share/home.jpg"); else await card(d, { [q.id]: st[q.id].cover }); }
    save(FILE, d); await build(); return view(await state());
  },
  async publish() {
    await build(); const st = await state(), d = load();
    for (const p of Object.values(st)) for (const i of p.images) if (!existsSync(`assets/img/${i}.webp`)) fail(`${p.title} is missing a picture file (${i}). Nothing was published.`);
    const cards = Object.fromEntries(Object.keys(d.projects).filter(k => st[k] && !d.cards[k] && d.shared[k] !== st[k].cover).map(k => [k, st[k].cover]));   // link previews follow the main picture
    if (Object.keys(cards).length) { await card(d, cards); save(FILE, d); await build(); }
    const changed = await pending(); if (!changed) return { ...(await view(st)), note: "Nothing new to publish." };
    await run("git", ["add", "-A", "--", FILE, "assets", "work", "about", "index.html", "robots.txt"]);
    if ((await run("git", ["diff", "--cached", "--name-only"])).stdout.trim()) await run("git", ["commit", "-m", "Update pictures"]);
    try { await run("git", ["push"], { timeout: 280000 }); } catch { fail("Saved on this computer, but it could not be sent to GitHub. Check the internet connection and press Publish again."); }
    return { ...(await view(await state())), note: "Published. The site updates in about two minutes." };
  },
};
async function pending() {
  const a = (await run("git", ["status", "--porcelain", "--", FILE, "assets"])).stdout.trim(), b = (await run("git", ["rev-list", "--count", "@{u}..HEAD"])).stdout.trim();
  return !!a || b !== "0";
}
async function view(st) {
  for (const p of Object.values(st)) { p.info = Object.fromEntries(p.images.map(i => [i, { dims: p.dims[i], v: Math.round(statSync(`assets/img/${i}.webp`, { throwIfNoEntry: false })?.mtimeMs || 0), clip: existsSync(`assets/video/${i}.mp4`) || !!p.dims[i]?.[2], elsewhere: onPages(i).filter(f => f !== `work/${p.id}/index.html`).map(f => ({ "index.html": "home page", "work/index.html": "All work", "about/index.html": "About" })[f] || "another project") }])); delete p.dims; }
  return { projects: Object.values(st), cards: load().cards, cardv: Date.now(), removed: bin(), pending: await pending() };
}
const TYPES = { ".html": "text/html; charset=utf-8", ".css": "text/css", ".js": "text/javascript", ".svg": "image/svg+xml", ".webp": "image/webp", ".jpg": "image/jpeg", ".mp4": "video/mp4", ".pdf": "application/pdf" };
let line = Promise.resolve();                             // one change at a time
const server = http.createServer(async (req, res) => {
  const u = new URL(req.url, "http://x"), send = (c, o) => { res.writeHead(c, { "content-type": "application/json", "cache-control": "no-store" }); res.end(JSON.stringify(o)); };
  if (![`127.0.0.1:${PORT}`, `localhost:${PORT}`].includes(req.headers.host)) return send(403, { error: "Not allowed." });
  if (u.pathname.startsWith("/api/")) {
    if (req.method !== "POST" || req.headers["x-photos"] !== "1") return send(403, { error: "Not allowed." });   // other websites cannot send this header
    const f = Object.hasOwn(api, u.pathname.slice(5)) && api[u.pathname.slice(5)]; if (!f) return send(404, { error: "Not found." });
    const job = line.then(() => f(Object.fromEntries(u.searchParams), req)); line = job.catch(() => {});
    try { send(200, await job); } catch (e) { if (!e.plain) console.error(e); req.resume(); send(400, { error: e.message || "Something went wrong." }); }
    return;
  }
  let rel = u.pathname === "/" ? "tools/photos.html" : decodeURIComponent(u.pathname).replace(/^\/site\//, "").replace(/^\/+/, ""); if (rel === "" || rel.endsWith("/")) rel += "index.html";
  const f = path.resolve(ROOT, rel), type = TYPES[path.extname(f)];
  if (!f.startsWith(ROOT + path.sep) || rel.split("/").some(s => s.startsWith(".")) || !type || !existsSync(f)) { res.writeHead(404); return res.end("Not found"); }
  const size = statSync(f).size, r = /^bytes=(\d+)-(\d*)$/.exec(req.headers.range || ""), a = r ? +r[1] : 0, b = r && r[2] ? Math.min(+r[2], size - 1) : size - 1;
  res.writeHead(r ? 206 : 200, { "content-type": type, "content-length": b - a + 1, "accept-ranges": "bytes", "cache-control": "no-store", ...(r ? { "content-range": `bytes ${a}-${b}/${size}` } : {}) }); createReadStream(f, { start: a, end: b }).pipe(res);
});
const here = `http://127.0.0.1:${PORT}/`;
server.on("error", e => { if (e.code === "EADDRINUSE") { console.log("The photo manager is already open."); if (process.argv.includes("--open")) open(here); } else throw e; });
server.listen(PORT, "127.0.0.1", () => { console.log(`Photo manager: ${here}\nClose this window when you are done.`); if (process.argv.includes("--open")) open(here); });
