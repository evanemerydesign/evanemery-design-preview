/* Site editor. Runs only on this computer: node tools/editor.mjs, or double-click "Edit Site.command".
 * Pictures are kept in content/photos.json; hidden projects, words, order and home page picks in
 * content/pages.json. build.mjs lays both over the other content files, so originals stay as they
 * were. The About lists are edited in content/resume.json itself. Removed pictures move to _removed/ (not in git) and can be put back. */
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
const PFILE = "content/pages.json", pages = () => Object.assign({ hidden: [], projects: {}, order: {}, home: {}, about: {} }, json(PFILE, {}));
let site;
async function state() {                                  // the build says what the site holds, so there is one source
  const t = path.join(tmpdir(), `site-${process.pid}.json`); await run("node", ["tools/build.mjs"], { env: { ...process.env, LIST: t } });
  site = json(t); rmSync(t); return site.projects;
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
const body = async req => JSON.parse(Buffer.concat(await req.toArray()));
/* words: trimmed, plain text, empty lines dropped */
const str = (v, max = 4000) => { v = String(v ?? "").replace(/\s+/g, " ").trim(); if (v.length > max) fail(`That text is too long (limit ${max} characters).`); return v; };
const lines = (v, max) => (Array.isArray(v) ? v : []).map(x => str(x, max)).filter(Boolean);
const pairs = v => (Array.isArray(v) ? v : []).map(([a, b]) => [str(a, 200), str(b, 1500)]).filter(([a, b]) => a || b);
const block = b => b.h !== undefined ? { h: str(b.h, 200) } : b.p !== undefined ? { p: str(b.p) } : b.ul ? { ul: lines(b.ul, 600) } : { steps: pairs(b.steps) };
const ids = (v, st) => { if (!Array.isArray(v) || new Set(v).size !== v.length || v.some(i => !Object.hasOwn(st, i))) fail("The list of projects is out of date. Reload this page."); return v; };
async function keep(g, st) {                              // save, rebuild, and go back if the site will not build
  const was = existsSync(PFILE) ? readFileSync(PFILE) : null; save(PFILE, g);
  try { await build(); return view(await state()); } catch (e) { was ? writeFileSync(PFILE, was) : rmSync(PFILE); await build(); throw e; }
}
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
    const b = await body(req), st = await state(), p = project(st, b.project), d = load(), o = d.projects[b.project] ||= {};
    if (b.images) {
      if (!b.images.length) fail("A project needs at least one picture. Add the new one first, then remove this.");
      if (new Set(b.images).size !== b.images.length || b.images.some(i => !p.images.includes(i))) fail("The list of pictures is out of date. Reload this page.");
      const gone = p.images.filter(i => !b.images.includes(i)); o.images = b.images;
      if (b.images[0] !== p.images[0] || gone.includes(p.cover)) o.cover = b.images[0];
      save(FILE, d); await build();
      const needed = i => p.hidden || onPages(i).length || Object.values(st).some(x => x.id !== p.id && (x.images.includes(i) || x.cover === i));
      for (const i of gone) shelve(b.project, i, needed(i) ? copyFileSync : renameSync, p.dims[i], p.captions[i]);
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
  async words(q, req) {
    const b = await body(req), st = await state(), g = pages(); project(st, b.project);
    if (b.reset) { delete g.projects[b.project]; return keep(g); }
    const links = pairs(b.links).map(([t, u]) => { if (!u) fail(`The link "${t}" needs an address.`); if (/^[\w-]+(\.[\w-]+)+(\/|$)/.test(u)) u = "https://" + u; if (!/^(https?:\/\/|mailto:|(\.\.\/)+)[^\s"<>]+$/.test(u)) fail(`"${u}" is not a web address. It should start with https://`); return [t || u, u]; });
    const o = { title: str(b.title, 90), line: str(b.line, 90), body: (b.body || []).map(block).filter(x => Object.values(x)[0].length), facts: pairs(b.facts).map(([k, v]) => { if (!k || !v) fail(`The detail "${k || v}" needs both a name and a value.`); return [k, v]; }), links };
    if (!o.title) fail("A project needs a title."); g.projects[b.project] = o; return keep(g);
  },
  async hide(q) {
    const st = await state(), g = pages(), p = project(st, q.project), h = new Set(g.hidden);
    if (q.on === "1") { if (Object.values(st).filter(x => !x.hidden).length <= 12) fail("Keep at least 12 projects showing. The home page is built around that many."); h.add(p.id); } else h.delete(p.id);
    g.hidden = [...h]; return keep(g);
  },
  async order(q, req) {                                   // one group on the All work page: who is in it, and in what order
    const b = await body(req), st = await state(), g = pages(), grp = site.groups.find(x => x.k === b.group) || fail("No such group."), l = ids(b.ids, st);
    for (const i of grp.ids) if (!l.includes(i) && !site.groups.some(x => x !== grp && x.ids.includes(i))) fail(`${st[i].title} is only in this group. Add it to another group first, or hide the project.`);
    if (!l.some(i => !st[i].hidden)) fail("A group needs at least one project."); g.order[b.group] = l; return keep(g);
  },
  async home(q, req) {
    const b = await body(req), st = await state(), g = pages();
    for (const k of ["lead", "robotics", "experiments", "fabrication", "academic"]) if (b[k]) { const l = ids(b[k], st), n = l.filter(i => !st[i].hidden).length; if (k === "lead" && (n < 3 || l.length > 6)) fail("The opening needs three to six projects."); if (!n) fail("A section needs at least one project."); g.home[k] = l; }
    if (b.title !== undefined) { g.home.title = str(b.title, 90); g.home.text = str(b.text, 400); } return keep(g);
  },
  async about(q, req) {
    const b = await body(req), st = await state(), g = pages(), old = json("content/resume.json"), R = {};
    for (const k of ["roles", "teaching", "shows", "press", "schools"]) R[k] = (b.resume[k] || []).map(e => { const o = { when: str(e.when, 80), title: str(e.title, 200), org: str(e.org, 200), text: str(e.text, 1500) }; if (!o.title) fail("Every entry needs a title."); if (k === "roles") { if (e.now) o.now = true; o.points = lines(e.points, 400); } else if (e.points?.length) o.points = lines(e.points, 400); if (e.link) { project(st, e.link); o.link = e.link; } return o; });
    if (R.roles.filter(r => r.now).length > 2) fail('Only two roles can be marked as current.'); R.tools = Object.fromEntries(pairs(b.tools.map(([k, v]) => [k, v.join("\n")])).map(([k], i) => [k, lines(b.tools[i][1], 100)]));
    g.about = { lead: str(b.lead, 500), text: lines(b.text) }; if (!g.about.lead) fail("The About page needs an opening line."); save("content/resume.json", { ...old, ...R });
    try { return await keep(g); } catch (e) { save("content/resume.json", old); await build(); throw e; }
  },
  async publish() {
    await build(); const st = await state(), d = load();
    for (const p of Object.values(st)) for (const i of p.images) if (!existsSync(`assets/img/${i}.webp`)) fail(`${p.title} is missing a picture file (${i}). Nothing was published.`);
    const cards = Object.fromEntries(Object.keys(d.projects).filter(k => st[k] && !d.cards[k] && d.shared[k] !== st[k].cover).map(k => [k, st[k].cover]));   // link previews follow the main picture
    if (Object.keys(cards).length) { await card(d, cards); save(FILE, d); await build(); }
    const changed = await pending(); if (!changed) return { ...(await view(st)), note: "Nothing new to publish." };
    await run("git", ["add", "-A", "--", ...OURS.filter(existsSync), "assets", "work", "about", "index.html", "robots.txt"]);
    if ((await run("git", ["diff", "--cached", "--name-only"])).stdout.trim()) await run("git", ["commit", "-m", "Update site content"]);
    try { await run("git", ["push"], { timeout: 280000 }); } catch { fail("Saved on this computer, but it could not be sent to GitHub. Check the internet connection and press Publish again."); }
    return { ...(await view(await state())), note: "Published. The site updates in about two minutes." };
  },
};
const OURS = [FILE, PFILE, "content/resume.json"];
async function pending() {
  const a = (await run("git", ["status", "--porcelain", "--", ...OURS, "assets"])).stdout.trim(), b = (await run("git", ["rev-list", "--count", "@{u}..HEAD"])).stdout.trim();
  return !!a || b !== "0";
}
async function view(st) {
  for (const p of Object.values(st)) { p.info = Object.fromEntries(p.images.map(i => [i, { dims: p.dims[i], v: Math.round(statSync(`assets/img/${i}.webp`, { throwIfNoEntry: false })?.mtimeMs || 0), clip: existsSync(`assets/video/${i}.mp4`) || !!p.dims[i]?.[2], elsewhere: onPages(i).filter(f => f !== `work/${p.id}/index.html`).map(f => ({ "index.html": "home page", "work/index.html": "All work", "about/index.html": "About" })[f] || "another project") }])); delete p.dims; }
  return { projects: Object.values(st), groups: site.groups, home: site.home, about: site.about, cards: load().cards, cardv: Date.now(), removed: bin(), pending: await pending() };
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
  let rel = u.pathname === "/" ? "tools/editor.html" : decodeURIComponent(u.pathname).replace(/^\/site\//, "").replace(/^\/+/, ""); if (rel === "" || rel.endsWith("/")) rel += "index.html";
  const f = path.resolve(ROOT, rel), type = TYPES[path.extname(f)];
  if (!f.startsWith(ROOT + path.sep) || rel.split("/").some(s => s.startsWith(".")) || !type || !existsSync(f)) { res.writeHead(404); return res.end("Not found"); }
  const size = statSync(f).size, r = /^bytes=(\d+)-(\d*)$/.exec(req.headers.range || ""), a = r ? +r[1] : 0, b = r && r[2] ? Math.min(+r[2], size - 1) : size - 1;
  res.writeHead(r ? 206 : 200, { "content-type": type, "content-length": b - a + 1, "accept-ranges": "bytes", "cache-control": "no-store", ...(r ? { "content-range": `bytes ${a}-${b}/${size}` } : {}) }); createReadStream(f, { start: a, end: b }).pipe(res);
});
const here = `http://127.0.0.1:${PORT}/`;
server.on("error", e => { if (e.code === "EADDRINUSE") { console.log("The site editor is already open."); if (process.argv.includes("--open")) open(here); } else throw e; });
server.listen(PORT, "127.0.0.1", () => { console.log(`Site editor: ${here}\nClose this window when you are done.`); if (process.argv.includes("--open")) open(here); });
