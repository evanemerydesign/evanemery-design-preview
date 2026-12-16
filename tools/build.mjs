/* evanemery.design page generator.
 *   node tools/build.mjs            review build (noindex)
 *   PROD=1 node tools/build.mjs     production build
 * Reads content/projects.json (from tools/extract.py) and the edits below;
 * writes index.html, work/index.html and work/<id>/index.html. */
import { readFileSync, writeFileSync, mkdirSync, rmSync } from "node:fs";
const { projects, dims } = JSON.parse(readFileSync("content/projects.json", "utf8"));
const PROD = process.env.PROD === "1", V = Date.now().toString(36);
const by = Object.fromEntries(projects.map(p => [p.id, p]));

const CATS = [["fabrication","Digital fabrication"],["product","Product development"],["visualization","Visualization"],["research","Research"],["media","Media"],["teaching","Teaching"]];
const CAT = Object.fromEntries(CATS);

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

/* Model / built pairs for the opening comparison. Image ids from assets/img. */
const PAIRS = [
  ["memorial-transit-shelter","memorial-transit-shelter-07","memorial-transit-shelter-02","contain"],
  ["moca-pavilion","moca-pavilion-04","moca-pavilion-cover","cover"],
  ["expressive-morphologies","expressive-morphologies-07","expressive-morphologies-cover","cover"],
  ["manufactured-materiality-01","manufactured-materiality-01-08","manufactured-materiality-01-00","cover"],
  ["robox","robox-03","robox-05","contain"],
  ["faceted-console","faceted-console-07","faceted-console-01","contain"],
];
const SELECTED = ["yeasayer-crystalline-stage","memorial-transit-shelter","fuzzy-robots","voronoi-stool","moca-pavilion","fin0","faceted-console","kaledoscope"];
const CAPS = [
  ["product","Product development","cap-product","Full-service product development that allows clients to take their ideas and bring them to market. Design Bits develops products with design, engineering, and manufacturing taken into consideration, so you can go from concept to full product release."],
  ["fabrication","Digital fabrication","cap-fabrication","Real-world knowledge of both traditional and digital methods of making, working in conjunction with new and emerging digital software and technologies."],
  ["visualization","Visualization","cap-visualization","Sales, marketing, and training materials in the form of images, animations, interactive applications, and immersive virtual reality experiences."],
  [null,"Architecture","cap-architecture","Working with the architecture, construction and interior design industries, we develop creative design and manufacturing solutions while facilitating cost-saving workflow advancements."],
];
const CLIENTS = [["best-western","Best Western"],["intel","Intel"],["vice","VICE"],["creators-project","The Creators Project"],["moca","MOCA"],["tempe","City of Tempe"],["aeg","AEG"],["architekton","Architekton"],["180","180 Degrees"],["red-bull","Red Bull"]];

const esc = s => String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");
function img(root, id, alt, sizes, o = {}) {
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
${["colors","effects","spacing","typography","fonts"].map(t => `<link rel="stylesheet" href="${root}css/tokens/${t}.css">`).join("\n")}
<link rel="stylesheet" href="${root}css/site.css?v=${V}">
</head>
<body${cls ? ` class="${cls}"` : ""}>
<a class="skip" href="#main">Skip to content</a>
<header class="top">
  <a class="brand" href="${root}index.html">Evan Emery</a>
  <nav aria-label="Main"><a href="${root}work/index.html">Work</a><a href="${root}index.html#capabilities">Capabilities</a><a href="#contact">Contact</a></nav>
</header>
<main id="main">
${body}
</main>
<footer id="contact">
  <p class="foot-lead">Have something to build?</p>
  <a class="foot-mail" href="mailto:info@designbits.org">info@designbits.org</a>
  <p class="foot-meta"><span>Design Bits, Phoenix, AZ</span><a href="https://evanemery.art">Artwork at evanemery.art</a></p>
</footer>
<script src="${root}js/site.js?v=${V}" defer></script>
</body>
</html>
`;
}
const card = (root, p, sizes, cls = "") => `<a class="card${cls}" href="${root}work/${p.id}/index.html" data-cat="${p.cat}">
  <span class="card-img">${img(root, p.cover, "", sizes)}</span>
  <span class="card-title">${esc(p.title)}</span><span class="card-sub">${esc(p.client ? `For ${p.client}` : CAT[p.cat])}</span>
</a>`;

/* ---- home ---- */
const pair = ([id,m,b,fit], i) => `<div class="pair" data-fit="${fit}"${i ? " hidden" : ""} data-id="${id}">
    <div class="pair-built">${img("", b, `${by[id].title}, finished`, "100vw", { eager: !i })}</div>
    <div class="pair-model">${img("", m, `${by[id].title}, digital model`, "100vw", { eager: !i })}</div>
  </div>`;
const home = `<section class="intro">
  <h1>Bridging the gap between designer and fabricator</h1>
  <p>Design Bits is a collaborative design firm that focuses on design, workflow optimization and manufacturing solutions in architecture, visualization, manufacturing and product development.</p>
</section>
<section class="compare" aria-label="Digital model and finished piece, compared">
  <div class="stage" style="--split:50%">
  ${PAIRS.map(pair).join("\n  ")}
  <span class="tag tag-l" aria-hidden="true">Model</span><span class="tag tag-r" aria-hidden="true">Built</span>
  <span class="handle" aria-hidden="true"><svg width="22" height="12" viewBox="0 0 22 12" fill="none" stroke="currentColor" stroke-width="1.75"><path d="M6 1 1 6l5 5M16 1l5 5-5 5"/></svg></span>
  <input class="range" type="range" min="0" max="100" value="50" aria-label="Reveal the model or the built piece">
  </div>
  <div class="picker" role="group" aria-label="Choose a project">
    ${PAIRS.map(([id],i) => `<button type="button" data-id="${id}" aria-pressed="${!i}">${esc(by[id].title)}</button>`).join("\n    ")}
  </div>
</section>
<section class="sec">
  <div class="sec-head"><h2>Selected work</h2><a class="more" href="work/index.html">All ${projects.length} projects</a></div>
  <div class="selected">
  ${SELECTED.map((id,i) => card("", by[id], i % 4 === 0 || i % 4 === 3 ? "(max-width:700px) 100vw, 60vw" : "(max-width:700px) 100vw, 40vw")).join("\n  ")}
  </div>
</section>
<section class="sec" id="capabilities">
  <h2>Capabilities</h2>
  ${CAPS.map(([c,t,im,tx]) => `<div class="cap">
    <div class="cap-img">${img("", im, "", "(max-width:700px) 100vw, 45vw")}</div>
    <div class="cap-txt"><h3>${t}</h3><p>${tx}</p>${c ? `<a class="more" href="work/index.html#${c}">See ${t.toLowerCase()}</a>` : ""}</div>
  </div>`).join("\n  ")}
</section>
<section class="sec clients"><h2>Clients and collaborators</h2>
  <ul>${CLIENTS.map(([k,n]) => `<li>${img("", "client-"+k, n, "140px")}</li>`).join("")}</ul>
</section>`;
writeFileSync("index.html", page("", "Evan Emery, design and fabrication", "Product development, digital fabrication, visualization and research by Evan Emery and Design Bits, Phoenix, AZ.", home, "home"));

/* ---- work index ---- */
rmSync("work", { recursive: true, force: true }); mkdirSync("work");
writeFileSync("work/index.html", page("../", "Work, Evan Emery", "Fabrication, product, visualization, research, media and teaching projects.", `<section class="sec index">
  <h1>Work</h1>
  <div class="filters" role="group" aria-label="Filter projects"><button type="button" data-f="all" aria-pressed="true">All</button>${CATS.map(([k,n]) => `<button type="button" data-f="${k}" aria-pressed="false">${n}</button>`).join("")}</div>
  <div class="grid">
  ${projects.map(p => card("../", p, "(max-width:700px) 50vw, 33vw")).join("\n  ")}
  </div>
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
  <h1>${esc(p.title)}</h1>
  <figure class="lead${tall ? " tall" : ""}">${img(R, lead, p.title, "100vw", { eager: true })}</figure>
  <div class="about"><dl>${facts.map(([k,v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join("")}</dl>
  <div class="prose">${body.map(b => b.h ? `<h2>${esc(b.h)}</h2>` : `<p>${esc(b.p)}</p>`).join("")}${list}</div></div>
  ${vids ? `<div class="videos">${vids}</div>` : ""}
  <div class="gallery">${rows(rest).map(r => { const s = r.reduce((t,x) => t+x[1],0); return `<div class="row" data-n="${r.length}" style="--fill:${Math.min(1, s/2.2).toFixed(3)}">${r.map(([id,a]) => `<figure style="--ar:${a.toFixed(4)}">${img(R, id, `${p.title}, image ${p.images.indexOf(id)+1}`, "(max-width:700px) 100vw, 50vw")}</figure>`).join("")}</div>`; }).join("\n  ")}</div>
  <nav class="next" aria-label="More projects"><a href="${R}work/index.html#${p.cat}">All ${CAT[p.cat].toLowerCase()}</a><a href="../${next.id}/index.html">Next: ${esc(next.title)}</a></nav>
</article>`));
});
writeFileSync("robots.txt", PROD ? "User-agent: *\nAllow: /\n" : "User-agent: *\nDisallow: /\n");
console.log(`built ${projects.length} projects`);
