/* evanemery.design page generator.
 *   node tools/build.mjs            review build (noindex)
 *   PROD=1 node tools/build.mjs     production build
 * Reads content/projects.json (from tools/extract.py) and the edits below;
 * writes index.html, work/index.html and work/<id>/index.html. */
import { readFileSync, writeFileSync, mkdirSync, rmSync, existsSync } from "node:fs";
const { projects: base, dims } = JSON.parse(readFileSync("content/projects.json", "utf8"));
/* New work (Guild and later) goes in content/added.json, same shape as a project
   in projects.json; `dims` there holds [width, height, animated] per image. */
const added = existsSync("content/added.json") ? JSON.parse(readFileSync("content/added.json", "utf8")) : { projects: [], dims: {} };
Object.assign(dims, added.dims);
const PROD = process.env.PROD === "1", V = Date.now().toString(36);
const EMAIL = "hello@evanemery.design", EMAIL_LIVE = false;   // set true once the mailbox exists

/* evanemery.art is not connected yet: review builds link to the artwork preview. */
const ART_URL = PROD ? "https://evanemery.art" : "https://evanemerydesign.github.io/evanemery-preview/";

/* Order is priority: robotics and experiments lead, product closes. */
const CATS = [["robotics","Robotics and tools"],["experiments","Experiments"],["fabrication","Fabrication"],["teaching","Teaching"],["visualization","Visualization"],["media","Media"],["product","Furniture and product"]];
const CAT = Object.fromEntries(CATS);
const ORDER = {
  robotics: "fuzzy-robots fin0 robox beetle",
  experiments: "swarmal-morphology workshop-02 incongruous-figures the-promiscuous-cube mute-form whole-dichotomy kaledoscope asteriskos-light-diffusion-panel rose-window expressive-morphologies manufactured-materiality-01 fabric-form workshop-01 manufactured-materiality-02 manufactured-materiality-03 manufactured-materiality-04 fashion-museum dynamic-spatial-configuration house-xi design-documentation",
  fabrication: "yeasayer-crystalline-stage moca-pavilion memorial-transit-shelter immuring manifold-tectonics",
};
const pool = new Map([...base, ...added.projects].map(p => [p.id, p])), projects = [];
pool.get("erosion-table").cat = "product";
for (const [c] of CATS) {
  for (const id of (ORDER[c] || "").split(" ").filter(Boolean)) { const p = pool.get(id); p.cat = c; projects.push(p); pool.delete(id); }
  for (const p of [...pool.values()]) if (p.cat === c || (c === "experiments" && p.cat === "research")) { p.cat = c; projects.push(p); pool.delete(p.id); }
}
const by = Object.fromEntries(projects.map(p => [p.id, p]));
/* One pop colour. Each field is yellow, ink or white; a project can override. */
const TINT = { robotics:"yellow", experiments:"ink", fabrication:"white", teaching:"white", visualization:"ink", media:"white", product:"white" };
const TINTS = { "workshop-02":"white", "incongruous-figures":"yellow", "mute-form":"yellow", "whole-dichotomy":"white", "swarmal-morphology":"ink", "the-promiscuous-cube":"white", "fuzzy-robots":"yellow", "fin0":"ink", "robox":"white", "beetle":"white", "workshop-01":"white" };
const tint = p => TINTS[p.id] || TINT[p.cat];
/* Covers that print as ink on colour (light-ground or greyscale pictures). */
const INKED = new Set("fuzzy-robots beetle workshop-02 incongruous-figures the-promiscuous-cube mute-form whole-dichotomy workshop-01".split(" "));
const COVER = { "swarmal-morphology":"swarmal-morphology-01", "incongruous-figures":"incongruous-figures-01", "mute-form":"mute-form-01", "whole-dichotomy":"whole-dichotomy-00", "the-promiscuous-cube":"the-promiscuous-cube-00", "workshop-02":"workshop-02-00", "workshop-01":"workshop-01-00", "kaledoscope":"kaledoscope-05", "asteriskos-light-diffusion-panel":"asteriskos-light-diffusion-panel-03", "fuzzy-robots":"fuzzy-robots-00", "fin0":"fin0-05", "robox":"robox-05", "beetle":"beetle-05" };
for (const [k,v] of Object.entries(COVER)) by[k].cover = v;
INKED.add("swarmal-morphology");

/* Credits and facts, lifted out of the old site's running text. */
const FACTS = {
  "robox": [["Role","Developed while at Robox Metal Fabrication"]],
  "yeasayer-crystalline-stage": [["Design","Aranda/Lasch + Asteriskos"],["Prototyping and fabrication","Asteriskos"],["Sponsor","The Creators Project (Intel + VICE)"],["Debut","Jimmy Fallon Show, August 21, 2012"],["Tour","Nationally and internationally"],["Fabricated","July to August 2012"]],
  "erosion-table": [["Table","12 × 12 × 23 in"],["Base","30 × 30 in"]],
  "immuring": [["Credit","David Clovers, SCI-Arc Gallery, 2010"]],
  "memorial-transit-shelter": [["Place","City of Tempe, Arizona"],["Design","Asteriskos with Architekton"],["Material","Heat-formed HDPE"],["Donors","Family and friends of Mary O’Connor, Asteriskos, Architekton, NCounter, Alan Wulkan, Eric Iwersen, Tempe Tarts, Tempe Firefighters, City of Tempe, Urban Solar Corp., 180 Degrees"]],
  "sarajevo-table": [["Design and steel work","Benjamin Hall Design"]],
  "fin0": [["Students","Nicholas Barger, Evan Emery, Rangel Karaivanov, Andrew Kragness"],["Instructors","Peter Testa with Brandon Kruysman and Jonathan Proto"]],
  "beetle": [["Written in","IronPython, for Rhino 6"],["Interface","Eto"],["Commands","20"]],
  "swarmal-morphology": [["Course","SCI-Arc 3GBX Code Form"],["Professor","Satoru Sugihara"]],
  "the-promiscuous-cube": [["Team","Varouzhan Torosdamy and Evan Emery"],["Site","West Hollywood, California"]],
  "asu-rhino-spring-2022": [["Course","DSC 494/598, Intro to Rhino & Grasshopper"],["Brief","Form[al] Dictation"],["Featured project","Cheng Nam Ho"]],
  "asu-421": [["Course","ADE 421 Architectural Studio"],["Student work","Francisco Diaz, Real Fake; Sean Gaspar, Quarries; Michael Anaya, X-Wing; Xiaohan He, Nicole Bone and Megan Baker, Library Proposal"]],
  "taliesin": [["Course","Introduction to Digital Design and Fabrication"]],
  "mute-form": [["Quoted","Rodolfo Machado and Rodolphe el-Khoury, Monolithic Architecture"]],
};
const LISTS = { "beetle": "Key features", "asteriskos-branding": "Scope", "vintage-branding": "Scope" };
const NOHEADS = new Set(Object.keys(FACTS).filter(k => !["robox","beetle"].includes(k)).concat("formlabs","vine-stool","dadash-chair"));

const CLIENTS = [["best-western","Best Western"],["intel","Intel"],["vice","VICE"],["creators-project","The Creators Project"],["moca","MOCA"],["tempe","City of Tempe"],["aeg","AEG"],["architekton","Architekton"],["180","180 Degrees"],["red-bull","Red Bull"]];

const esc = s => String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");
function img(root, id, alt, sizes, o = {}) {
  if (existsSync(`assets/video/${id}.mp4`)) return `<video src="${root}assets/video/${id}.mp4" poster="${root}assets/img/${id}-sm.webp" width="${dims[id][0]}" height="${dims[id][1]}" muted loop playsinline preload="none" data-loop aria-label="${esc(alt)}"></video>`;
  const [w,h,anim] = dims[id], src = `${root}assets/img/${id}`, sw = Math.round(Math.min(750, w, 1400*w/h));
  return `<img src="${src}.webp"${anim ? "" : ` srcset="${src}-sm.webp ${sw}w, ${src}.webp ${w}w" sizes="${sizes}"`} width="${w}" height="${h}" alt="${esc(alt)}"${o.eager ? ' fetchpriority="high"' : ' loading="lazy"'} decoding="${o.eager ? "sync" : "async"}"${o.cls ? ` class="${o.cls}"` : ""}>`;
}
function page(root, title, desc, body, cls = "") {
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">${PROD ? "" : '\n<meta name="robots" content="noindex">'}
<link rel="icon" href="${root}favicon.svg" type="image/svg+xml">
${["tokens","bundle"].map(t => `<link rel="stylesheet" href="${root}css/${t}.css">`).join("\n")}
<link rel="stylesheet" href="${root}css/site.css?v=${V}">
</head>
<body${cls ? ` class="${cls}"` : ""}>
<a class="skip" href="#main">Skip to content</a>
<header class="top">
  <a class="brand" href="${root}index.html">Evan Emery</a>
  <nav aria-label="Main"><a href="${root}work/index.html#robotics">Robotics</a><a href="${root}work/index.html#experiments">Experiments</a><a href="${root}work/index.html">Work</a><a href="${root}about/index.html">About</a><a href="#contact">Contact</a></nav>
</header>
<main id="main">
${body}
</main>
<div class="ee-hazard-yellow strip"></div>
<footer id="contact">
  <p class="foot-mail">${EMAIL_LIVE ? `<a href="mailto:${EMAIL}">${EMAIL}</a>` : EMAIL}</p>
  <p>Phoenix, Arizona</p><p><a href="${ART_URL}">Artwork: evanemery.art</a></p>
</footer>
<script src="${root}js/site.js?v=${V}" defer></script>
</body>
</html>
`;
}
const tile = (root, p, sizes, o = {}) => `<a class="tile t-${tint(p)}${(o.img ? o.ink : INKED.has(p.id)) ? " print" : ""}${o.cls ? " " + o.cls : ""}" href="${root}work/${p.id}/index.html" data-cat="${p.cat}">
  <span class="pic">${img(root, o.img || p.cover, "", sizes)}</span><span class="cap"><b>${esc(p.title)}</b>${o.text ? `<span>${esc(o.text)}</span>` : ""}</span></a>`;
const pic = (id, cls, alt) => `<div class="tile ${cls}"><span class="pic">${img("", id, alt, "(max-width:700px) 50vw, 25vw")}</span></div>`;

/* ---- about: from the October 2022 CV and the 2026 artist bio ---- */
Object.assign(dims, { "evan-emery-portrait":[1267,1900,false], "art-fracture-head":[1388,1800,false], "art-dazzle-dim":[1400,1795,false], "art-self-portrait":[1400,1772,false] });
const { roles, teaching, shows, press, schools, tools } = JSON.parse(readFileSync("content/resume.json", "utf8"));
const me = root => `<div class="me">
  <figure>${img(root, "evan-emery-portrait", "Evan Emery", "(max-width:700px) 100vw, 33vw")}</figure>
  <div class="me-text"><p class="lead-line">Evan Emery is director of The Guild, the fabrication division of 180 Degrees Design + Build, and adjunct faculty at ASU’s Design School, where he is developing the school’s robotics lab.</p>
  <p>He came to robotics through the Robot House at SCI-Arc in Los Angeles, where he earned his Master of Architecture and worked on <a href="${root}work/fin0/index.html">FIN.0</a> under Peter Testa. Since then he has built robot tools and operator software for a metal shop, run production, and led digital fabrication for architecture.</p>
  <p>He has taught Rhino and Grasshopper, architectural studio, and digital design and fabrication at Arizona State University and the School of Architecture at Taliesin.</p></div>
</div>`;
const ART = [["art-fracture-head","Fracture Head"],["art-dazzle-dim","Dazzle Dim"],["art-self-portrait","Self Portrait"]];
const art = root => `<section class="band last" id="artwork"><div class="band-head"><h2>Artwork</h2><a href="${ART_URL}">See the artwork</a></div>
<div class="art">${ART.map(([id, t]) => `<a class="art-tile" href="${ART_URL}"><span class="pic">${img(root, id, `${t}, artwork by Evan Emery`, "(max-width:700px) 33vw, 25vw")}</span><span class="cap"><b>${t}</b></span></a>`).join("")}<div class="art-text"><p>Evan is also a practicing artist. He makes generative portraits and figures, plotted and printed on paper, about how pattern and framing change the way a form is read.</p></div></div></section>`;
const entry = (R, e) => `<li><span class="when">${e.when}</span><div class="what"><h3>${e.link ? `<a href="${R}work/${e.link}/index.html">${esc(e.title)}</a>` : esc(e.title)}</h3><p>${esc(e.org)}</p></div><div class="how">${e.text ? `<p>${esc(e.text)}</p>` : ""}${e.points ? `<ul>${e.points.map(t => `<li>${esc(t)}</li>`).join("")}</ul>` : ""}</div></li>`;
const ledger = (name, list) => `<section class="band"><div class="band-head"><h2>${name}</h2></div><ol class="ledger">${list.map(e => entry("../", e)).join("")}</ol></section>`;
mkdirSync("about", { recursive: true });
writeFileSync("about/index.html", page("../", "About, Evan Emery", "Evan Emery directs The Guild at 180 Degrees Design + Build and leads the Robotics Lab at ASU’s Design School. Experience, teaching, exhibitions and education.", `<div class="index-head about-head"><h1>About</h1></div>
${me("../")}
<section class="band"><div class="band-head"><h2>Now</h2></div><div class="now">${roles.filter(r => r.now).map((r, i) => `<article class="${["t-yellow","t-ink"][i]}"><p class="when">${r.when}</p><h3>${esc(r.org)}</h3><p class="role">${esc(r.title)}</p><p>${esc(r.text)}</p><ul>${r.points.map(t => `<li>${esc(t)}</li>`).join("")}</ul></article>`).join("")}</div></section>
${ledger("Experience", roles.filter(r => !r.now))}
${ledger("Teaching", teaching)}
${ledger("Exhibitions", shows)}
${ledger("Publications", press)}
${ledger("Education", schools)}
<section class="band"><div class="band-head"><h2>Tools</h2></div><dl class="tools">${Object.entries(tools).map(([k, v]) => `<div><dt>${k}</dt>${v.map(t => `<dd>${esc(t)}</dd>`).join("")}</div>`).join("")}</dl></section>
${art("../")}`, "home"));

/* ---- home ---- */
const axis = (n, i) => `<div><dt>${n}</dt><dd data-axis>${["+000.0°","+000.0°","+000.0°"][i%3]}</dd></div>`;
const home = `<section class="hero">
  <div class="cell-title"><h1>Robotics, code and experimental fabrication</h1></div>
  <div class="cell-text"><p>Evan Emery writes toolpaths, builds robot tools and interfaces, and tests what machines can do to form, light and material.</p></div>
  <div class="cell-scene"><canvas aria-label="Two robot arms stretching one surface between them" role="img"></canvas><noscript>${img("", "fin0-05", "Robot arms stretching fabric in the FIN.0 project", "100vw")}</noscript></div>
  <dl class="axes" aria-hidden="true">${["A1","A2","A3"].map(axis).join("")}${["B1","B2","B3"].map(axis).join("")}</dl>
  <p class="cell-note"><span>Move or drag sideways to pose arm B. After <a href="work/fin0/index.html">FIN.0</a>, a two-robot surface interface.</span></p>
</section>

<section class="band" id="robotics"><div class="band-head"><h2>Robotics</h2><a href="work/index.html#robotics">All robotics and tools</a></div>
<div class="bento robo">
  ${tile("", by["fuzzy-robots"], "(max-width:700px) 100vw, 66vw", { cls:"r-a", text:"Image-driven toolpaths, swarmed onto a form and projected back over it, so print and projection slip out of register." })}
  ${pic("fuzzy-robots-10", "t-white print r-b", "Robot drawing a hatched toolpath")}
  ${pic("fuzzy-robots-12", "t-ink print r-c", "Robot tool punching a field of marks")}
  ${[4,5,6,7,8,9].map((n,i) => pic(`fuzzy-robots-0${n}`, `${["t-ink","t-white","t-yellow","t-white","t-ink","t-yellow"][i]} print r-s`, `Toolpath density study ${i+1}`)).join("\n  ")}
  ${tile("", by["fin0"], "(max-width:700px) 100vw, 66vw", { cls:"r-d", text:"Two arms, one stretched surface: a platform for designing with the motion of form." })}
  ${pic("fin0-06", "t-ink r-e", "Long exposure of robot motion in blue light")}
  ${pic("fin0-03", "t-ink r-f", "FIN.0 motion interface with several robots")}
  ${tile("", by["robox"], "(max-width:700px) 100vw, 50vw", { cls:"r-g", text:"A robotic saw for architectural containers, with a custom tool and cut control that operators run without programming." })}
  ${tile("", by["beetle"], "(max-width:700px) 100vw, 50vw", { cls:"r-h", text:"A 20-command Rhino plugin that halved shop-drawing labor." })}
</div></section>

<section class="band" id="experiments"><div class="band-head"><h2>Experiments</h2><a href="work/index.html#experiments">All experiments</a></div>
<div class="bento exp">
  ${[["swarmal-morphology","x-tall"],["incongruous-figures",""],["kaledoscope","x-wide"],["workshop-02",""],["the-promiscuous-cube",""],["asteriskos-light-diffusion-panel",""],["mute-form","x-tall"],["expressive-morphologies","x-wide"],["whole-dichotomy","x-wide"],["rose-window",""],["workshop-01",""],["manufactured-materiality-01","x-wide"],["fabric-form",""],["manufactured-materiality-02",""]].map(([id,c]) => tile("", by[id], "(max-width:700px) 50vw, 50vw", { cls: c })).join("\n  ")}
</div></section>

<section class="band"><div class="band-head"><h2>Built</h2><a href="work/index.html#fabrication">All fabrication</a></div>
<div class="bento built">
  ${["yeasayer-crystalline-stage","moca-pavilion","memorial-transit-shelter"].map(id => tile("", by[id], "(max-width:700px) 100vw, 50vw")).join("\n  ")}
</div></section>

<section class="band"><div class="band-head"><h2>Also</h2></div>
<ul class="also">${["teaching","visualization","media","product"].map(c => `<li><a href="work/index.html#${c}">${CAT[c]}</a></li>`).join("")}</ul></section>

<section class="band" id="about"><div class="band-head"><h2>About</h2><a href="about/index.html">Full resume</a></div>
${me("")}</section>

<section class="band"><div class="band-head"><h2>Worked with</h2></div>
  <ul class="logos">${CLIENTS.map(([k,n]) => `<li>${img("", "client-"+k, n, "140px")}</li>`).join("")}</ul>
</section>
<script src="assets/vendor/three.min.js" defer></script><script src="js/robots.js?v=${V}" defer></script>`;
writeFileSync("index.html", page("", "Evan Emery, robotics and experimental fabrication", "Robotic toolpaths, custom tools, interfaces and experimental fabrication by Evan Emery, Phoenix, Arizona.", home, "home"));

/* ---- work index ---- */
rmSync("work", { recursive: true, force: true }); mkdirSync("work");
writeFileSync("work/index.html", page("../", "Work, Evan Emery", "Robotics, experiments, fabrication, teaching, visualization, media and product work.", `<section class="index">
  <div class="index-head"><h1>Work</h1></div>
  <div class="filters" role="group" aria-label="Filter projects"><button type="button" data-f="all" aria-pressed="true">All</button>${CATS.map(([k,n]) => `<button type="button" data-f="${k}" aria-pressed="false">${n}</button>`).join("")}</div>
  ${CATS.map(([k,n]) => `<section class="group g-${k}" data-cat="${k}"><h2>${n}</h2><div class="bento list">
  ${projects.filter(p => p.cat === k).map(p => tile("../", p, "(max-width:700px) 50vw, 33vw")).join("\n  ")}</div></section>`).join("\n  ")}
</section>`));

/* ---- projects ---- */
function rows(ids) {                         // justified rows, nothing cropped
  const out = []; let r = [], s = 0;
  for (const id of ids) { const a = dims[id][0]/dims[id][1];
    if (r.length && s + a > 3.6) { out.push(r); r = []; s = 0; }
    r.push([id,a]); s += a; if (s >= 2.7) { out.push(r); r = []; s = 0; } }
  if (r.length) out.push(r);
  return out;
}
projects.forEach((p, i) => {
  const R = "../../", next = projects[(i+1) % projects.length];
  const facts = [["Field", CAT[p.cat]], ...(p.client ? [["Client", p.client]] : []), ...(FACTS[p.id] || [])];
  let body = p.body.filter(b => !(b.h && NOHEADS.has(p.id) && !b.h.startsWith("Francisco Diaz")));
  let list = "";
  if (LISTS[p.id]) { const hs = body.filter(b => b.h && !/^(Key Features|Beetle -|Asteriskos Brand Id|Vintage Industrial B)/.test(b.h)).map(b => b.h.replace(" : "," : "));
    body = body.filter(b => b.p); list = `<h2>${LISTS[p.id]}</h2><ul>${hs.map(h => `<li>${esc(h)}</li>`).join("")}</ul>`; }
  if (p.id === "memorial-transit-shelter") body = body.filter(b => !/^Family &|^"The transit/.test(b.p));
  if (p.id === "fin0") body = body.filter(b => !/^Students:/.test(b.p));
  body = body.map(b => b.p ? { p: b.p.replace(/\s*\(Developed while at Robox Metal Fabrication\)/, ".") } : { h: b.h.replace(" | ", ", ") });
  const [lead, ...rest] = p.images;
  const vids = p.videos.map((v,n) => `<div class="video" data-src="${v.type === "vimeo" ? `https://player.vimeo.com/video/${v.id}?autoplay=1${v.h ? `&amp;h=${v.h}` : ""}` : `https://www.youtube-nocookie.com/embed/${v.id}?autoplay=1`}">${img(R, p.cover, "", "(max-width:700px) 100vw, 50vw")}<button type="button">Play video${p.videos.length > 1 ? ` ${n+1}` : ""}</button></div>`).join("");
  mkdirSync(`work/${p.id}`);
  const tall = dims[lead][1] > dims[lead][0];
  writeFileSync(`work/${p.id}/index.html`, page(R, `${p.title}, Evan Emery`, (body.find(b => b.p)?.p || `${p.title}, ${CAT[p.cat].toLowerCase()} project by Evan Emery.`).slice(0,155), `<article class="project">
  <div class="open t-${tint(p)}"><h1>${esc(p.title)}</h1><figure class="lead${tall ? " tall" : ""}">${img(R, lead, p.title, "100vw", { eager: true })}</figure></div>
  <div class="about"><dl>${facts.map(([k,v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join("")}</dl>
  <div class="prose">${body.map(b => b.h ? `<h2>${esc(b.h)}</h2>` : `<p>${esc(b.p)}</p>`).join("")}${list}</div></div>
  ${vids ? `<div class="videos">${vids}</div>` : ""}
  <div class="gallery">${rows(rest).map(r => { const s = r.reduce((t,x) => t+x[1],0); return `<div class="row" data-n="${r.length}" style="--fill:${Math.min(1, s/2.2).toFixed(3)}">${r.map(([id,a]) => `<figure style="--ar:${a.toFixed(4)}">${img(R, id, `${p.title}, image ${p.images.indexOf(id)+1}`, "(max-width:700px) 100vw, 50vw")}</figure>`).join("")}</div>`; }).join("\n  ")}</div>
  <nav class="next t-${tint(next)}" aria-label="More projects"><a href="${R}work/index.html#${p.cat}">All ${CAT[p.cat].toLowerCase()}</a><a href="../${next.id}/index.html">Next: ${esc(next.title)}</a></nav>
</article>`));
});
writeFileSync("robots.txt", PROD ? "User-agent: *\nAllow: /\n" : "User-agent: *\nDisallow: /\n");
console.log(`built ${projects.length} projects`);
