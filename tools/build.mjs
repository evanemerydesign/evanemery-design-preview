/* evanemery.design page generator.
 *   node tools/build.mjs            review build (noindex)
 *   PROD=1 node tools/build.mjs     production build
 * Reads content/projects.json (from tools/extract.py) and the edits below;
 * writes index.html, work/index.html and work/<id>/index.html. */
import { readFileSync, writeFileSync, mkdirSync, rmSync, existsSync, statSync } from "node:fs";
const { projects: base, dims } = JSON.parse(readFileSync("content/projects.json", "utf8"));
/* New work (Guild and later) goes in content/added.json, same shape as a project
   in projects.json; `dims` there holds [width, height, animated] per image. */
const added = existsSync("content/added.json") ? JSON.parse(readFileSync("content/added.json", "utf8")) : { projects: [], dims: {} };
Object.assign(dims, added.dims);
const PROD = process.env.PROD === "1", V = Date.now().toString(36);
const SOCIAL = [["Instagram","https://www.instagram.com/evanemerydesign/"],["LinkedIn","https://www.linkedin.com/in/evan-emery-2021/"],["GitHub","https://github.com/evanemerydesign"]];
const EMAIL = "hello@evanemery.design", EMAIL_LIVE = false;   // set true once the mailbox exists

/* evanemery.art is not connected yet: review builds link to the artwork preview. */
const ART_LIVE = true;    // evanemery.art is live
const ART_URL = ART_LIVE ? "https://evanemery.art" : "https://evanemerydesign.github.io/evanemery-preview/";

/* Order is priority: robotics and experiments lead, product closes. */
const CATS = [["robotics","Robotics and tools"],["experiments","Experiments"],["fabrication","Fabrication"],["teaching","Teaching"],["visualization","Visualization"],["media","Media"],["product","Furniture and product"]];
const CAT = Object.fromEntries(CATS);
const ORDER = {
  robotics: "asu-robot-lab fuzzy-robots fin0 robox pika",
  experiments: "workshop-02 swarmal-morphology incongruous-figures the-promiscuous-cube mute-form whole-dichotomy kaledoscope asteriskos-light-diffusion-panel expressive-morphologies manufactured-materiality-01 fabric-form workshop-01 manufactured-materiality-02 manufactured-materiality-03 manufactured-materiality-04",
  fabrication: "the-weave wrights-office-roof parametric-concrete-wall the-burrow printed-concrete-landscape parametric-steel-sink twisted-screen-wall folded-steel-breeze-blocks yeasayer-crystalline-stage topo-line-pipe-wall ceiling-dome moca-pavilion folded-aluminum-trellis memorial-transit-shelter salvaged-precast-facade elliptical-concrete-spa lister-ranch-pool lister-ranch-trellis oregon-street-trellis perforated-steel-trellis modern-manor kiva-craft-center steel-plaster-fireplace",
};
const pool = new Map([...base, ...added.projects].map(p => [p.id, p])), projects = [];
pool.get("erosion-table").cat = "product";
for (const [c] of CATS) {
  for (const id of (ORDER[c] || "").split(" ").filter(Boolean)) { const p = pool.get(id); p.cat = c; projects.push(p); pool.delete(id); }
  for (const p of [...pool.values()]) if (p.cat === c || (c === "experiments" && p.cat === "research")) { p.cat = c; projects.push(p); pool.delete(p.id); }
}
const by = Object.fromEntries(projects.map(p => [p.id, p]));
/* Three sections. A project has one home section and can also appear in others;
   each section is split into named groups. */
const SECTIONS = [["research","Research"],["fabrication","Fabrication"],["academic","Academic"],["media","Visualization and media"]];
const SECTION = Object.fromEntries(SECTIONS);
const HOME_OF = { robotics:"research", experiments:"research", fabrication:"fabrication", product:"fabrication", teaching:"academic", visualization:"media", media:"media" };
const GROUPS = [
  ["research","robotics","Robotics and software"],["research","experiments","Experiments"],
  ["research","built","Research in built work","wrights-office-roof parametric-concrete-wall printed-concrete-landscape memorial-transit-shelter"],
  ["fabrication","fabrication","Architecture and installations"],
  ["fabrication","made","Tools, panels and light","robox pika kaledoscope asteriskos-light-diffusion-panel expressive-morphologies manufactured-materiality-01 manufactured-materiality-02 manufactured-materiality-03 manufactured-materiality-04 taliesin"],
  ["fabrication","product","Furniture and product"],
  ["academic","teaching","Lab and teaching","asu-robot-lab asu-421 taliesin asu-rhino-spring-2022"],
  ["academic","studio","Studio work","fin0 fuzzy-robots swarmal-morphology"],
  ["media","visualization","Visualization"],["media","media","Branding, print and photography"],
].map(([s, k, n, ids]) => ({ s, k, n, list: ids ? ids.split(" ").map(id => by[id]) : projects.filter(p => p.cat === k) }));
/* Edits made in the site editor (tools/editor.mjs): hidden projects, words, order, home page. */
const PAGES = Object.assign({ hidden: [], projects: {}, order: {}, home: {}, about: {} }, existsSync("content/pages.json") ? JSON.parse(readFileSync("content/pages.json", "utf8")) : {});
const HIDDEN = new Set(PAGES.hidden), on = id => !!by[id] && !HIDDEN.has(id);
for (const g of GROUPS) if (PAGES.order[g.k]) g.list = PAGES.order[g.k].map(id => by[id]).filter(Boolean);
if (Object.keys(PAGES.order).length) {                  // "All" and "Next" follow the groups
  const seq = [...new Set([...CATS.map(c => c[0]), ...GROUPS.map(g => g.k)].flatMap(k => GROUPS.find(g => g.k === k)?.list || []).concat(projects))]; projects.splice(0, projects.length, ...seq);
}
for (const p of projects) p.in = PAGES.order && GROUPS.some(g => PAGES.order[g.k] && g.k === p.cat && !g.list.includes(p)) ? SECTIONS.map(s => s[0]).filter(s => GROUPS.some(g => g.s === s && g.list.includes(p))) : [...new Set([HOME_OF[p.cat], ...SECTIONS.map(s => s[0]).filter(s => GROUPS.some(g => g.s === s && g.list.includes(p)))])];
/* One pop colour per palette. Tones are named in css/palettes.css: field, pop, ink, white.
   Pop is about one accent per screen: two tiles on the home page, the current
   name in the opening, the ruler edge, the footer address, controls and hover. */
const TINT = { robotics:"field", experiments:"ink", fabrication:"white", teaching:"white", visualization:"ink", media:"white", product:"white" };
const TINTS = { "workshop-02":"white", "incongruous-figures":"white", "mute-form":"white", "whole-dichotomy":"white", "swarmal-morphology":"ink", "the-promiscuous-cube":"white", "fuzzy-robots":"white", "fin0":"ink", "asu-robot-lab":"white", "robox":"white", "the-weave":"white", "workshop-01":"white" };
const tint = p => TINTS[p.id] || TINT[p.cat];
/* Covers that print as ink on colour (light-ground or greyscale pictures). */
const INKED = new Set("workshop-02 incongruous-figures the-promiscuous-cube mute-form whole-dichotomy workshop-01".split(" "));
const COVER = { "swarmal-morphology":"swarmal-morphology-01", "incongruous-figures":"incongruous-figures-01", "mute-form":"mute-form-01", "whole-dichotomy":"whole-dichotomy-00", "the-promiscuous-cube":"the-promiscuous-cube-00", "workshop-02":"workshop-02-00", "workshop-01":"workshop-01-00", "kaledoscope":"kaledoscope-05", "asteriskos-light-diffusion-panel":"asteriskos-light-diffusion-panel-03", "fuzzy-robots":"fuzzy-robots-00", "fin0":"fin0-05", "robox":"robox-05",  };
for (const [k,v] of Object.entries(COVER)) by[k].cover = v;
/* Picture changes made in the photo manager (tools/editor.mjs) sit on top of everything above. */
const PHOTO = existsSync("content/photos.json") ? JSON.parse(readFileSync("content/photos.json", "utf8")) : { projects: {}, dims: {} };
Object.assign(dims, PHOTO.dims);
for (const [k, o] of Object.entries(PHOTO.projects)) { const p = by[k]; if (!p) continue;
  if (o.images) p.images = o.images; if (o.cover) { p.cover = o.cover; delete p.share; }
  p.captions = { ...p.captions, ...o.captions }; p.alts = { ...p.alts, ...o.alts }; }
INKED.add("swarmal-morphology");

/* Credits and facts, lifted out of the old site's running text. */
const FACTS = {
  "robox": [["Role","Offline robotic programming development and end-of-arm tool design"],["Made at","Robox Metal Fabrication"]],
  "yeasayer-crystalline-stage": [["Design","Aranda/Lasch + Asteriskos"],["Prototyping and fabrication","Asteriskos"],["Sponsor","The Creators Project (Intel + VICE)"],["Debut","Jimmy Fallon Show, August 21, 2012"],["Tour","Nationally and internationally"],["Fabricated","July to August 2012"]],
  "erosion-table": [["Table","12 × 12 × 23 in"],["Base","30 × 30 in"]],
  "memorial-transit-shelter": [["Place","City of Tempe, Arizona"],["Design","Asteriskos with Architekton"],["Material","Heat-formed HDPE"],["Donors","Family and friends of Mary O’Connor, Asteriskos, Architekton, NCounter, Alan Wulkan, Eric Iwersen, Tempe Tarts, Tempe Firefighters, City of Tempe, Urban Solar Corp., 180 Degrees"]],
  "sarajevo-table": [["Design and steel work","Benjamin Hall Design"]],
  "fin0": [["Team","Nicholas Barger, Evan Emery, Rangel Karaivanov, Andrew Kragness"],["Instructors","Peter Testa with Brandon Kruysman and Jonathan Proto"]],
  "swarmal-morphology": [["Course","SCI-Arc 3GBX Code Form"],["Professor","Satoru Sugihara"]],
  "the-promiscuous-cube": [["Team","Varouzhan Torosdamy and Evan Emery"],["Site","West Hollywood, California"]],
  "asu-rhino-spring-2022": [["Course","DSC 494/598, Intro to Rhino & Grasshopper"],["Brief","Form[al] Dictation"],["Featured project","Cheng Nam Ho"]],
  "asu-421": [["Course","ADE 421 Architectural Studio"],["Student work","Francisco Diaz, Real Fake; Sean Gaspar, Quarries; Michael Anaya, X-Wing; Xiaohan He, Nicole Bone and Megan Baker, Library Proposal"]],
  "taliesin": [["Course","Introduction to Digital Design and Fabrication"]],
  "mute-form": [["Quoted","Rodolfo Machado and Rodolphe el-Khoury, Monolithic Architecture"]],
};
const LISTS = { "asteriskos-branding": "Scope", "vintage-branding": "Scope" };
const NOHEADS = new Set(Object.keys(FACTS).filter(k => !["robox"].includes(k)).concat("formlabs","vine-stool","dadash-chair"));

/* The phrase beside each name, three or four words that repeat nothing in the title, under 30 letters: content/subtitles.json, or the subtitle typed in Edit Site. */
const SUBS = JSON.parse(readFileSync("content/subtitles.json", "utf8"));
/* Final words for each project: the old site's text tidied up, unless it was rewritten in the editor. */
for (const p of projects) {
  let body = p.body.filter(b => !(b.h && NOHEADS.has(p.id) && !b.h.startsWith("Francisco Diaz")));
  if (LISTS[p.id]) { const hs = body.filter(b => b.h && !/^(Key Features|Beetle -|Asteriskos Brand Id|Vintage Industrial B)/.test(b.h)).map(b => b.h.replace(" : "," : "));
    body = [...body.filter(b => b.p), { h: LISTS[p.id] }, { ul: hs }]; }
  if (p.id === "memorial-transit-shelter") body = body.filter(b => !/^Family &|^"The transit/.test(b.p));
  if (p.id === "fin0") body = body.filter(b => !/^Students:/.test(b.p));
  body = body.map(b => b.steps || b.ul ? b : b.p ? { p: b.p.replace(/\s*\(Developed while at Robox Metal Fabrication\)/, ".") } : { h: b.h.replace(" | ", ", ") });
  p.text = body; p.rows = [...(p.client ? [["Client", p.client]] : []), ...(FACTS[p.id] || p.facts || [])]; p.links ||= [];
  const was = p.line || ""; p.line = SUBS[p.id] || was;
  const o = PAGES.projects[p.id]; if (o) { p.title = o.title; if (o.line !== was) p.line = o.line; p.text = o.body; p.rows = o.facts; p.links = o.links; }
}

/* ---- what the home page shows, in order. The editor can replace any of these lists. ---- */
const LEAD = [
  ["asu-robot-lab","asu-robot-lab-34","KUKA robot arm layered in several positions as it scans an object"],
  ["fuzzy-robots","fuzzy-robots-00","Swarm-generated toolpaths, extruded onto a mandrel"],
  ["fin0","fin0-05","Live motion interface for two robots and one surface"],
  ["robox","robox-00","Person and robot cutting steel side by side"],
  ["the-weave","the-weave-01","Competition winner: 5,797 ft of colored cable in a steel box"],
];
const GRID = {
  experiments: [["workshop-02","x-big"],["swarmal-morphology","x-tall"],["mute-form","x-tall"],["incongruous-figures",""],["the-promiscuous-cube",""],["asteriskos-light-diffusion-panel",""],["workshop-01",""],["whole-dichotomy","x-wide"],["expressive-morphologies",""],["fabric-form",""],["manufactured-materiality-01","x-wide"],["manufactured-materiality-02","x-wide"]],
  fabrication: [["the-weave","x-big"],["wrights-office-roof","x-big"],["parametric-concrete-wall","x-wide"],["the-burrow",""],["parametric-steel-sink",""],["twisted-screen-wall",""],["folded-steel-breeze-blocks",""],["printed-concrete-landscape","x-wide"],["yeasayer-crystalline-stage","x-wide"],["moca-pavilion",""],["memorial-transit-shelter",""]],
  academic: [["asu-robot-lab","x-big","asu-robot-lab-35"],["taliesin","x-wide"],["asu-421","x-wide"],["asu-rhino-spring-2022","x-wide"],["fin0",""],["swarmal-morphology",""]],
};
const HOMES = { lead: LEAD.map(l => l[0]), robotics: ["asu-robot-lab","fuzzy-robots","fin0","robox","pika"], ...Object.fromEntries(Object.entries(GRID).map(([k, v]) => [k, v.map(x => x[0])])) };
for (const k in HOMES) if (PAGES.home[k]) HOMES[k] = PAGES.home[k].filter(id => by[id]);
const WORDS = { title: PAGES.home.title || "Robotics and digital fabrication", text: PAGES.home.text || "Evan Emery is faculty at ASU’s Design School, developing the ASU Robot Lab, and fabrication studio director at The Guild, a Phoenix-based architectural fabrication studio." };
const RESUME = JSON.parse(readFileSync("content/resume.json", "utf8"));
const ABOUT = { lead: PAGES.about.lead || "Evan Emery works in robotics, digital fabrication, and analog to digital workflows.", text: PAGES.about.text || ["He directs The Guild, the fabrication studio of 180 Degrees Design + Build, and is faculty at ASU’s Design School, where he is developing the school’s robotics lab.", "He came to robotics through the Robot House at SCI-Arc in Los Angeles, where he earned his Master of Architecture and worked on FIN.0 under Peter Testa. Since then he has built robot tools and operator software for a metal shop, run production, and led digital fabrication for architecture.", "He has taught Rhino and Grasshopper, architectural studio, and digital design and fabrication at Arizona State University and the School of Architecture at Taliesin."] };
if (process.env.LIST) {                                  // everything the editor needs, as JSON
  writeFileSync(process.env.LIST, JSON.stringify({ projects: Object.fromEntries(projects.map(p => [p.id, { id: p.id, title: p.title, line: p.line || "", body: p.text, facts: p.rows, links: p.links, hidden: HIDDEN.has(p.id), edited: !!PAGES.projects[p.id], images: p.images, cover: p.cover, captions: p.captions || {}, dims: Object.fromEntries(p.images.map(i => [i, dims[i]])) }])),
    groups: GROUPS.map(g => ({ k: g.k, section: SECTION[g.s], name: g.n, ids: g.list.map(p => p.id) })), home: { ...HOMES, ...WORDS }, about: { lead: ABOUT.lead, text: ABOUT.text, resume: RESUME } })); process.exit(0);
}
for (const g of GROUPS) g.list = g.list.filter(p => on(p.id));
for (let i = projects.length; i--;) if (HIDDEN.has(projects[i].id)) projects.splice(i, 1);

const CLIENTS = [["best-western","Best Western"],["intel","Intel"],["vice","VICE"],["creators-project","The Creators Project"],["moca","MOCA"],["tempe","City of Tempe"],["aeg","AEG"],["architekton","Architekton"],["180","180 Degrees"],["red-bull","Red Bull"]];

const esc = s => String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");
function img(root, id, alt, sizes, o = {}) {
  if (existsSync(`assets/video/${id}.mp4`)) return `<video src="${root}assets/video/${id}.mp4" poster="${root}assets/img/${id}-sm.webp" width="${dims[id][0]}" height="${dims[id][1]}" muted loop playsinline preload="none" data-loop aria-label="${esc(alt)}"></video>`;
  const [w,h,anim] = dims[id], src = `${root}assets/img/${id}`, sw = Math.round(Math.min(750, w, 1400*w/h));
  if (anim && existsSync(`assets/img/${id}-sm.webp`)) return `<img data-clip="${src}" src="${src}-sm.webp" width="${w}" height="${h}" alt="${esc(alt)}" loading="lazy" decoding="async"${o.cls ? ` class="${o.cls}"` : ""}>`;   // still first, site.js loads the clip
  return `<img src="${src}.webp"${anim ? "" : ` srcset="${src}-sm.webp ${sw}w, ${src}.webp ${w}w" sizes="${sizes}"`} width="${w}" height="${h}" alt="${esc(alt)}"${o.eager ? ' fetchpriority="high"' : ' loading="lazy"'} decoding="${o.eager ? "sync" : "async"}"${o.cls ? ` class="${o.cls}"` : ""}>`;
}
/* Review bar: the first of each list is the default and is what production ships. */
const PALETTES = [["m1","Red-orange, concrete and ledger","#ff4a1f","#dce0e2"],["a6","Milled aluminium","#b9c0c4","#f2602a"],["c2","Rodchenko kiosk","#d8301f","#1f6f78"]];
const TYPES = [
  ["plex","IBM Plex Sans",["IBM+Plex+Sans:wght@400;500;600;700","IBM+Plex+Sans+Condensed:wght@300;700","IBM+Plex+Mono:wght@300;400;700"]],
  ["inter","Inter",["Inter:wght@400..700","JetBrains+Mono:wght@400;700"]],
  ["geist","Geist",["Geist:wght@400..700","Geist+Mono:wght@400;700"]],
  ["barlow","Barlow",["Barlow:wght@400;500;600;700","Roboto+Mono:wght@400;700"]],
  ["mono","Space Mono",["Space+Mono:wght@400;700"]],
  ["b612","B612",["B612:wght@400;700","B612+Mono:wght@400;700"]],
  ["jost","Jost",["Jost:wght@400..700","DM+Mono:wght@400;500"]],
  ["sofia","Sofia Sans",["Sofia+Sans:wght@400..700","Sofia+Sans+Extra+Condensed:wght@600..800","Sometype+Mono:wght@400;700"]],
];
/* faces for the big titles; "same" follows the text face */
const TITLES = [
  ["saira","Saira Black",[]],["sofia","Sofia Black",[]],["spacemono","Space Mono",["Space+Mono:wght@400;700"]],
  ["plexmono","IBM Plex Mono",["IBM+Plex+Mono:wght@300;400;700"]],
  ["plexcond","Plex Condensed",["IBM+Plex+Sans+Condensed:wght@300;700"]],
  ["same","Same as text",[]],
];
/* the phrase beside each title; the first is what the public site uses */
const PHRASES = [["label","Plex Mono caps",[]],["mono","Plex Mono",[]],["cond300","Plex Condensed Light",[]],["cond400","Plex Condensed Regular",[]],["sans","Plex Sans",[]],["barlow","Barlow Semi Cond.",["Barlow+Semi+Condensed:wght@400"]]];
/* what divides the phrase from the title */
const SEPS = [["triple","/// comment",[]],["dbl","// comment",[]],["hash","# comment",[]],["dash","-- comment",[]],["semi",";; comment",[]],["block","/* comment */",[]],["html","&lt;!-- comment --&gt;",[]],["krl","KRL ; comment",[]],["fold","KRL ;FOLD",[]],["krldash","KRL ;--",[]],["lin","KRL LIN ;",[]],["ptp","KRL PTP HOME ;",[]],["line","Baseline rule",[]],["none","Nothing",[]]];
/* how photographs take colour. Phones have no hover, so each needs a rule of its own */
const PHOTOS = [["scroll","Color on scroll"],["toned","Soft color"],["full","Full color"],["bw","Black and white"]];
const FONTS = [...new Set((PROD ? [TYPES[0], TITLES[0]] : [...TYPES, ...TITLES, ...PHRASES]).flatMap(t => t[2]))].map(f => "family=" + f).join("&amp;");
/* how a picture answers the mouse; the first is what the public site uses */
const HOVERS = [["spring","Soft spring"],["marks","Spring + crop marks"],["scan","Spring + scan line"],["grid","Spring + grid"],["outline","Spring + orange frame"],["zoom","Slow zoom"],["none","No motion"]];
const REVIEW = PROD ? "" : `<div class="review" role="region" aria-label="Review options">${[["hover","Hover",HOVERS],["photos","Photos",PHOTOS],["title","Titles",TITLES],["sub","Subtitles",PHRASES],["sep","Divider",SEPS],["type","Text",TYPES]].map(([k, name, list]) => `<label><span>${name}</span><select data-k="${k}" aria-label="${{ photos: "Photo color", hover: "Picture hover", sep: "Subtitle divider" }[k] || name + " font"}">${list.map(([id, n]) => `<option value="${id}">${n}</option>`).join("")}</select></label>`).join("")}</div>`;
/* Link previews: what messages, Slack and LinkedIn show when a page is pasted. They need full
   addresses. Pictures come from tools/share.py (projects) and tools/share-home.html. */
const SITE = PROD ? "https://evanemery.design/" : "https://evanemerydesign.github.io/evanemery-design-preview/";
const trim = t => t.length <= 155 ? t : t.slice(0, 155).replace(/[\s,;:.]+\S*$/, "") + "…";
function page(root, title, desc, body, cls = "", path = "", card = "home", alt = "Evan Emery, robotics and digital fabrication") {
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">${PROD ? "" : '\n<meta name="robots" content="noindex">'}
<link rel="canonical" href="${SITE}${path}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Evan Emery">
<meta property="og:title" content="${esc(title.replace(/, Evan Emery$/, ""))}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${SITE}${path}">
<meta property="og:image" content="${SITE}assets/share/${card}.jpg?v=${statSync(`assets/share/${card}.jpg`, { throwIfNoEntry: false })?.size || 0}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${esc(alt)}">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="${root}favicon.ico?v=5" sizes="32x32">
<link rel="icon" href="${root}favicon.svg?v=5" type="image/svg+xml">
<link rel="apple-touch-icon" href="${root}apple-touch-icon.png?v=5">
${PROD ? "" : `<script>(()=>{const q=new URLSearchParams(location.search),d=document.documentElement.dataset;for(const [k,r] of [["palette",/^(a6|m1|c2)$/],["type",/^(${TYPES.map(t => t[0]).join("|")})$/],["photos",/^(${PHOTOS.map(t => t[0]).join("|")})$/],["hover",/^(${HOVERS.map(t => t[0]).join("|")})$/],["title",/^(${TITLES.map(t => t[0]).join("|")})$/],["sub",/^(${PHRASES.map(t => t[0]).join("|")})$/],["sep",/^(${SEPS.map(t => t[0]).join("|")})$/]]){let v=q.get(k);try{v=v||(k!="palette"&&localStorage.getItem(k))}catch(e){}if(r.test(v))d[k]=v}})()</script>\n`}<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?${FONTS}&amp;display=swap">
${["tokens","bundle"].map(t => `<link rel="stylesheet" href="${root}css/${t}.css">`).join("\n")}
<link rel="stylesheet" href="${root}css/palettes.css?v=${V}">
<link rel="stylesheet" href="${root}css/site.css?v=${V}">
</head>
<body${cls ? ` class="${cls}"` : ""}>
<a class="skip" href="#main">Skip to content</a>
<header class="top">
  <a class="brand" href="${root}index.html"><span>Evan</span> <span>Emery</span></a>
  <nav aria-label="Main">${SECTIONS.slice(0, 3).map(([k, n]) => `<a class="sec" data-f="${k}" href="${root}work/index.html#${k}">${n}</a>`).join("")}<button class="burger" type="button" aria-expanded="false" aria-controls="more" aria-label="More pages"><i></i></button><div class="more" id="more"><a data-f="all" href="${root}work/index.html">All work</a><a class="extra" data-f="media" href="${root}work/index.html#media">Visualization</a><a${path === "about/" ? ' aria-current="page"' : ""} href="${root}about/index.html">About</a><a href="${ART_URL}">Art</a></div></nav>
</header>
<main id="main">
${body}
</main>
<div class="strip" aria-hidden="true"></div>
<footer id="contact">
  <p class="foot-mail">${EMAIL_LIVE ? `<a href="mailto:${EMAIL}">${EMAIL}</a>` : EMAIL}</p>
  <p class="social">${SOCIAL.map(([n, u]) => `<a href="${u}" rel="me">${n}</a>`).join("")}</p>
  <p>Phoenix, Arizona</p><p><a href="${ART_URL}">${ART_LIVE ? "Artwork: evanemery.art" : "Artwork"}</a></p>
</footer>
${REVIEW}
<script src="${root}js/site.js?v=${V}" defer></script>
</body>
</html>
`;
}
/* Pictures first: no text sits on a picture, a tile says only its title, and a
   project page shows pictures before words.
   Icon rule: every project has one solid icon (tools/icons.py), shown only while you point at that project; the name leads. Photographs stay photographs: no halftone. */
/* A project's icon. It sits at the right end of the title bar and shows only while the bar is lit. */
const mark = (root, id) => `<i class="mark" style="-webkit-mask-image:url(${root}assets/shape/${id}.svg);mask-image:url(${root}assets/shape/${id}.svg)"></i>`;
/* Small picture thumbnails. Stills only, so a page of them stays light. */
const thumbs = (root, list) => `<ul class="thumbs">${list.map(p => { const [w, h] = dims[p.cover], sm = `assets/img/${p.cover}-sm.webp`; return `<li${p.in[0] === "fabrication" ? ' class="built-c"' : ""}><a href="${root}work/${p.id}/index.html"><span class="pic"><img src="${root}${existsSync(sm) ? sm : `assets/img/${p.cover}.webp`}" width="${w}" height="${h}" alt="" loading="lazy" decoding="async"></span>${fit("b", short(p))}</a></li>`; }).join("")}</ul>`;
/* A name is always one line: --n is its length, and css/site.css sizes it to the width it has. Tiles use the part before a comma. */
/* Names on screen are two words at most. content/short-names.json holds the short form of a longer title; without one, the first two words are used. */
const SHORT = JSON.parse(readFileSync("content/short-names.json", "utf8"));
const short = p => SHORT[p.title] || (p.title.split(/\s+/).length < 3 ? p.title : p.title.split(/\s+/).slice(0, 2).join(" ").replace(/,$/, ""));
/* letter widths of the title face, in em, so a name with wide letters (M, W) is measured and not guessed */
const EM = {" ":.14,A:.427,B:.408,C:.321,D:.415,E:.338,F:.312,G:.41,H:.432,I:.222,J:.27,K:.416,L:.311,M:.634,N:.437,O:.416,P:.407,Q:.416,R:.42,S:.369,T:.352,U:.422,V:.418,W:.679,X:.431,Y:.404,Z:.37,".":.243,",":.243,"’":.238,"&":.471,"-":.262,1:.287};
const ems = s => [...s.toUpperCase()].reduce((a, c) => a + (EM[c] ?? .4), 0)/.39;
const fit = (tag, s, n = ems(s)) => `<${tag} style="--n:${Math.max(6, n).toFixed(2)}">${esc(s)}</${tag}>`;
const titled = p => `<span class="ttl">${fit("b", short(p))}${p.line ? `<small>${esc(p.line)}</small>` : ""}</span>`;
const tile = (root, p, sizes, o = {}) => { const id = o.img || p.cover;
  return `<a class="tile t-${tint(p)}${(o.img ? o.ink : INKED.has(p.id)) ? " print" : ""}${o.cls ? " " + o.cls : ""}" href="${root}work/${p.id}/index.html" data-cat="${p.cat}">
  <span class="pic">${img(root, id, "", sizes)}</span><span class="cap">${titled(p)}${mark(root, p.id)}</span></a>`; };
const pic = (id, cls, alt) => `<div class="tile ${cls}"><span class="pic">${img("", id, alt, "(max-width:700px) 50vw, 25vw")}</span></div>`;

/* ---- about: from the October 2022 CV and the 2026 artist bio ---- */
Object.assign(dims, { "evan-emery-portrait":[1267,1900,false], "art-fracture-head":[1388,1800,false], "art-dazzle-dim":[1400,1795,false], "art-self-portrait":[1400,1772,false] });
const { roles, teaching, shows, press, schools, tools } = RESUME;
const me = root => `<div class="me">
  <figure>${img(root, "evan-emery-portrait", "Evan Emery", "(max-width:700px) 100vw, 33vw", { eager: true })}</figure>
  <div class="me-text" data-n="${ABOUT.text.length}"><p class="lead-line">${esc(ABOUT.lead)}</p>
  ${ABOUT.text.map(s => `<p>${on("fin0") ? esc(s).replace("FIN.0", `<a href="${root}work/fin0/index.html">FIN.0</a>`) : esc(s)}</p>`).join("\n  ")}</div>
</div>`;
const ART = [["art-fracture-head","Fracture Head"],["art-dazzle-dim","Dazzle Dim"],["art-self-portrait","Self Portrait"]];
const art = root => `<section class="band last" id="artwork"><div class="band-head"><h2>Artwork</h2><a href="${ART_URL}">See the artwork</a></div>
<div class="art">${ART.map(([id, t]) => `<a class="art-tile" href="${ART_URL}"><span class="pic">${img(root, id, `${t}, artwork by Evan Emery`, "(max-width:700px) 33vw, 25vw")}</span><span class="cap"><b>${t}</b></span></a>`).join("")}<div class="art-text"><p>Evan is also a practicing artist. He makes generative portraits and figures, plotted and printed on paper, about how pattern and framing change the way a form is read.</p></div></div></section>`;
const entry = (R, e) => `<li><span class="when">${esc(e.when)}</span><div class="what"><h3>${e.link && on(e.link) ? `<a href="${R}work/${e.link}/index.html">${esc(e.title)}</a>` : esc(e.title)}</h3><p>${esc(e.org)}</p></div><div class="how">${e.text ? `<p>${esc(e.text)}</p>` : ""}${e.points ? `<ul>${e.points.map(t => `<li>${esc(t)}</li>`).join("")}</ul>` : ""}</div></li>`;
const ledger = (name, list) => `<section class="band"><div class="band-head"><h2>${name}</h2></div><ol class="ledger">${list.map(e => entry("../", e)).join("")}</ol></section>`;
mkdirSync("about", { recursive: true });
writeFileSync("about/index.html", page("../", "About, Evan Emery", "Evan Emery directs The Guild at 180 Degrees Design + Build and leads the robot lab at ASU’s Design School. Experience, teaching, exhibitions and education.", `<div class="index-head about-head"><h1>About</h1></div>
${me("../")}
<section class="band"><div class="band-head"><h2>Now</h2></div><div class="now">${roles.filter(r => r.now).map((r, i) => `<article class="${["t-field","t-ink"][i]}"><p class="when">${esc(r.when)}</p><h3>${esc(r.org)}</h3><p class="role">${esc(r.title)}</p><p>${esc(r.text)}</p><ul>${r.points.map(t => `<li>${esc(t)}</li>`).join("")}</ul></article>`).join("")}</div></section>
${ledger("Experience", roles.filter(r => !r.now))}
${ledger("Teaching", teaching)}
${ledger("Exhibitions", shows)}
${ledger("Publications", press)}
${ledger("Education", schools)}
<section class="band"><div class="band-head"><h2>Tools</h2></div><dl class="tools">${Object.entries(tools).map(([k, v]) => `<div><dt>${esc(k)}</dt>${v.map(t => `<dd>${esc(t)}</dd>`).join("")}</div>`).join("")}</dl></section>
${art("../")}`, "home", "about/"));

/* ---- home ---- */
/* Opening: the work itself. Lead pictures change over with a hatch, like a toolpath
   filling in; beside them run two robot clips and the Folded Beasts forms. */
/* the lab renders, side by side at their own shape: never cropped */
const whole = list => `<a class="whole" href="work/asu-robot-lab/index.html">${list.map(([n, a]) => `<span class="pic" style="--ar:${(dims["asu-robot-lab-" + n][0] / dims["asu-robot-lab-" + n][1]).toFixed(4)}">${img("", "asu-robot-lab-" + n, a, "(max-width:700px) 100vw, 60vw")}</span>`).join("")}</a>`;
const ROBO = {
  "asu-robot-lab": () => `  <div class="proj">
  ${tile("", by["asu-robot-lab"], "(max-width:700px) 100vw, 66vw", { img:"asu-robot-lab-20", cls:"r-d" })}
  ${pic("asu-robot-lab-08", "t-ink r-e", "Pen held at an angle on the robot, over an orange touch-off post")}
  ${pic("asu-robot-lab-22", "t-white r-f", "Drawing toolpath up close")}
  ${[["24","Robot hotwire cutting a folded surface, simulated"],["28","Webcam mount on the robot flange"],["03","Robot and drawing sheet, simulated"]].map(([n, a]) => pic(`asu-robot-lab-${n}`, "t-white r-t", a)).join("\n  ")}
  ${whole([["29","Lab design, outside"],["30","Lab design, front wall removed"]])}
  ${whole([["32","Lab design, inside"],["31","Lab design, front elevation"]])}
  </div>`,
  "fuzzy-robots": () => `  <div class="proj">
  ${tile("", by["fuzzy-robots"], "(max-width:700px) 100vw, 66vw", { img:"fuzzy-robots-02", cls:"r-a" })}
  ${pic("fuzzy-robots-13", "t-ink r-b", "Dense hatch drawn by the robot")}
  ${pic("fuzzy-robots-03", "t-ink r-c", "Printed toolpath lines up close")}
  ${pic("fuzzy-robots-01", "t-white r-t", "Faceted form with printed toolpath lines")}
  ${pic("fuzzy-robots-08", "t-white r-t", "Toolpath density study")}
  ${pic("fuzzy-robots-14", "t-white r-t", "Field of robot pen marks up close")}
  </div>`,
  "fin0": () => `  <div class="proj">
  ${tile("", by["fin0"], "(max-width:700px) 100vw, 66vw", { img:"fin0-04", cls:"r-d" })}
  ${pic("fin0-06", "t-ink r-e", "Long exposure of robot motion in blue light")}
  ${pic("fin0-03", "t-ink r-f", "FIN.0 motion interface with several robots")}
  </div>`,
  "robox": () => `  <div class="proj">
  ${tile("", by["robox"], "(max-width:700px) 100vw, 66vw", { img:"robox-00", cls:"r-d" })}
  ${pic("robox-05", "t-ink r-e", "Custom robot saw mounted on the robot")}
  ${pic("robox-03", "t-white r-f", "Robot cutting openings in a shipping container, simulated")}
  </div>`,
  "pika": () => `  <div class="proj">
  ${tile("", by["pika"], "(max-width:700px) 100vw, 66vw", { cls:"r-d" })}
  ${pic("pika-01", "t-white r-e", "Steel parts drawn flat beside the cut list")}
  ${pic("pika-wood-03-cabinet-editor", "t-ink r-f", "Pika cabinet editor with front and side previews")}
  </div>`,
};
/* any other project in that section: its main picture and the next two */
const roboAny = id => { const p = by[id], more = p.images.filter(i => i !== p.cover).slice(0, 2), alt = i => p.alts?.[i] || p.captions?.[i] || p.title;
  return more.length < 2 ? `  ${tile("", p, "100vw", { cls:"r-g" })}` : `  <div class="proj">\n  ${tile("", p, "(max-width:700px) 100vw, 66vw", { cls:"r-d" })}\n  ${pic(more[0], "t-ink r-e", alt(more[0]))}\n  ${pic(more[1], "t-white r-f", alt(more[1]))}\n  </div>`; };
/* Home grids are four columns. The standard lists have set sizes; once a list changes, the first
   project is large, then as many wide ones as it takes for every row to fill. */
function homeGrid(k) {
  const ids = HOMES[k].filter(on), n = ids.length, same = n === GRID[k].length && ids.every((id, i) => GRID[k][i][0] === id), wide = (4 - (n - 1) % 4) % 4;
  return ids.map((id, i) => { const std = GRID[k].find(g => g[0] === id), cls = same ? std[1] : n === 1 ? "x-all" : !i || n === 2 ? "x-big" : i <= wide ? "x-wide" : "";
    return tile("", by[id], "(max-width:700px) 100vw, 50vw", { cls, img: std?.[2] }); }).join("\n  ");
}
/* the opening: three to six projects; the picture is the project's main one if that was changed */
const leads = [...new Set([...HOMES.lead.filter(on), ...projects.map(p => p.id)])].slice(0, Math.min(6, Math.max(3, HOMES.lead.filter(on).length))).map(id => { const l = LEAD.find(x => x[0] === id); return [id, PHOTO.projects[id]?.cover || l?.[1] || by[id].cover, l?.[2] || by[id].title]; });
const spare = projects.filter(p => !leads.some(l => l[0] === p.id));
const FORMS = ["00","02","05","01","03","07"].map(n => "workshop-02-" + n);
const side = cls => { const p = spare.shift() || projects[0]; return `<a class="${cls}" href="work/${p.id}/index.html" aria-label="${esc(p.title)}">${img("", p.cover, "", "(max-width:700px) 50vw, 33vw")}</a>`; };   // stands in when a project is hidden
const clip = (cls, id, p, alt) => !on(p) ? side(cls) : `<a class="${cls}" href="work/${p}/index.html" aria-label="${esc(by[p].title)}"><img data-clip="assets/img/${id}" src="assets/img/${id}-sm.webp" width="${dims[id][0]}" height="${dims[id][1]}" alt="${alt}"></a>`;
/* a framed project carries one name for the whole block, so it can stay in view until the block ends */
const frame = html => { const cap = html.match(/<span class="cap">[\s\S]*?<\/span>(?=<\/a>)/)?.[0], href = html.match(/href="([^"]+)"/)?.[1]; if (!cap || !html.includes('<div class="proj">')) return html;
  const name = cap.match(/<b[^>]*>(.*?)<\/b>/)[1];
  return html.replace(cap, "").replace('<a class="tile', `<a aria-label="${name}" tabindex="-1" class="tile`).replace('<div class="proj">', '<div class="proj"><div class="mosaic">').replace(/<\/div>\s*$/, `</div><a class="cap" href="${href}">${cap.slice(18, -7)}</a></div>`); };
// the words on the Scan Hero picture, set live so they stay whole and sharp at every screen size
const SCAN = `<span class="scan"><i><b>[ ]</b> <b>Robot Lab · 3D Scan</b></i><strong>Physical<br><em>to</em> <br class="w">Digital</strong></span><img class="scan-logo" src="assets/asu-robot-lab-logo.webp" alt="">`;
const home = `<section class="hero">
  <div class="stage">${leads.map(([p, id, spec], i) => `<a href="work/${p}/index.html"${i ? ' tabindex="-1" aria-hidden="true"' : ' class="on"'} aria-label="${esc(by[p].title)}: ${esc(spec)}">${img("", id, "", "(max-width:700px) 100vw, 67vw", { eager: !i })}${p === "asu-robot-lab" && id === "asu-robot-lab-34" ? SCAN : ""}</a>`).join("")}</div>
  ${clip("h-draw", "fuzzy-robots-10", "fuzzy-robots", "Robot arm drawing a hatched toolpath on paper")}
  ${!on("workshop-02") ? side("h-forms") : `<a class="h-forms" href="work/workshop-02/index.html" aria-label="Folded Beasts, folded paper forms">${FORMS.map((id, i) => `<img src="assets/img/${id}-sm.webp" width="${dims[id][0]}" height="${dims[id][1]}" alt=""${i ? "" : ' class="on"'}>`).join("")}</a>`}
  ${clip("h-punch", "fuzzy-robots-12", "fuzzy-robots", "Robot tool punching a field of marks")}
  <div class="picks" style="--m:${Math.max(...leads.map(([p]) => ems(short(by[p])))).toFixed(2)};--sum:${leads.reduce((t, [p]) => t + ems(short(by[p])), 0).toFixed(2)}" data-n="${leads.length}" role="group" aria-label="Featured projects">${leads.map(([p], i) => `<button type="button" aria-pressed="${!i}">${fit("span", short(by[p]))}</button>`).join("")}</div>
  <div class="h-head">${fit("h1", WORDS.title)}<p class="h-tag">Post-digital, neo-analog workflows</p></div>
  <p class="h-text">${esc(WORDS.text)}</p>
</section>
<div class="strip" aria-hidden="true"></div>

<section id="research"><div class="band"><div class="band-head sec" style="--n:12.5"><h2>Research</h2><a href="work/index.html#research">All research</a></div>
<h3 class="sub" style="--n:25.5">Robotics and software</h3>
<div class="bento robo">
${HOMES.robotics.filter(on).map(id => frame((ROBO[id] || roboAny)(id))).join("\n")}
</div></div>
<div class="band dark"><h3 class="sub" style="--n:15.5">Experiments</h3>
<div class="bento exp">
  ${homeGrid("experiments")}
</div></div></section>

<section class="band" id="fabrication"><div class="band-head sec" style="--n:15.5"><h2>Fabrication</h2><a href="work/index.html#fabrication">All fabrication</a></div>
<div class="bento exp">
  ${homeGrid("fabrication")}
</div></section>

<section class="band" id="academic"><div class="band-head sec" style="--n:12.5"><h2>Academic</h2><a href="work/index.html#academic">All academic</a></div>
<div class="bento exp">
  ${homeGrid("academic")}
</div></section>

<section class="band" id="index"><div class="band-head sec" style="--n:9.5"><h2>Index</h2><a href="work/index.html">All ${projects.length} projects</a></div>
${thumbs("", [...projects.filter(p => p.id !== "kaledoscope" && !Object.values(HOMES).some(l => l.includes(p.id))), ...projects.filter(p => p.id !== "kaledoscope")].slice(0, 12))}</section>

<section class="band" id="about"><div class="band-head sec" style="--n:9.5"><h2>About</h2><a href="about/index.html">Full resume</a></div>
${me("")}</section>

<section class="band"><div class="band-head sec" style="--n:15.5"><h2>Worked with</h2></div>
  <ul class="logos">${CLIENTS.map(([k,n]) => `<li>${img("", "client-"+k, n, "140px")}</li>`).join("")}</ul>
</section>`;
writeFileSync("index.html", page("", "Evan Emery, robotics and digital fabrication", "Evan Emery directs a fabrication studio in Phoenix, Arizona, focused on robotics, digital fabrication, and analog to digital workflows.", home, "home"));

/* ---- work index ---- */
rmSync("work", { recursive: true, force: true }); mkdirSync("work");
writeFileSync("work/index.html", page("../", "Work, Evan Emery", "Research and robotics, fabrication, and academic work by Evan Emery.", `<section class="index">
  <h1 class="vh">Work</h1>
  <section class="group all" data-cat="all"><div class="band-head"><h2>${projects.length} projects</h2></div>${thumbs("../", projects)}</section>
  ${GROUPS.map(g => { const c = { robotics:2, product:5, media:4, visualization:3, studio:3, teaching:2 }[g.k] || 3, wide = (c - g.list.length % c) % c;   // the first few span two, so every row is full
    return `<section class="group g-${g.k}" data-cat="${g.s}" style="--c:${c}"><div class="band-head" style="--n:${g.n.length + 4.5}"><h2>${g.n}</h2></div><div class="bento list">
  ${g.list.map((p, i) => tile("../", p, "(max-width:700px) 100vw, 33vw", { cls: (i < wide ? "w2" : "") + (!i && g.list.length % 2 ? " p2" : "") })).join("\n  ")}</div></section>`; }).join("\n  ")}
</section>`, "", "work/"));

/* ---- projects ---- */
/* Sharpness rule: on a 1440 px screen no picture is shown larger than about its own pixels.
   Small ones share a row with others; a last row that still cannot fill stays narrower. */
const ratio = id => dims[id][0] / dims[id][1], SCREEN = 1440, crisp = id => dims[id][0] * 1.1 / ratio(id);      // tallest sharp height
const tallest = r => Math.min(...r.map(x => crisp(x[0]))), sum = r => r.reduce((t, x) => t + x[1], 0);
function rows(ids) {                         // justified rows, nothing cropped
  const out = []; let r = [];
  for (const id of ids) { const a = ratio(id), soft = r.length && SCREEN / sum(r) > tallest(r);
    if (r.length && sum(r) + a > (soft ? 6.2 : 3.6)) { out.push(r); r = []; }
    r.push([id, a]); if (sum(r) >= 2.7 && SCREEN / sum(r) <= tallest(r)) { out.push(r); r = []; } }
  if (r.length) { const last = out.at(-1); if (last && SCREEN / sum(r) > tallest(r) * 1.05 && sum(last) + sum(r) <= 6) last.push(...r); else out.push(r); }
  return out;
}
/* words in columns: each heading starts a block, short blocks stay whole */
const block = b => b.steps ? `<ol class="steps">${b.steps.map(([t, s]) => `<li><b>${esc(t)}</b><span>${esc(s)}</span></li>`).join("")}</ol>` : b.ul ? `<ul>${b.ul.map(s => `<li>${esc(s)}</li>`).join("")}</ul>` : b.h ? `<h2>${esc(b.h)}</h2>` : `<p>${esc(b.p)}</p>`;
function prose(body, links) {
  const parts = []; for (const b of body) { if (b.h || !parts.length) parts.push([]); parts.at(-1).push(b); }
  if (links.length && !parts.length) parts.push([]);
  const size = bs => JSON.stringify(bs).length, all = size(body), cls = all < 520 ? " one" : all < 1000 ? " few" : "";
  return parts.length ? `<div class="prose${cls}">${parts.map((bs, i) => `<section${size(bs) < 900 && !bs.some(b => b.ul?.length > 5) ? ' class="keep"' : ""}>${bs.map(block).join("")}${i === parts.length - 1 ? links.map(([t, u]) => `<p><a href="${esc(u)}">${esc(t)}</a></p>`).join("") : ""}</section>`).join("")}</div>` : "";
}
/* optional picture-led sections (content/added.json "sections"): words beside or above large screens; on a phone the screens swipe */
const features = (R, p) => (p.sections || []).map(s => { const tall = s.shots.every(r => r.every(([i]) => ratio(`${p.id}-${i}`) < 1));
  return `<section class="feat${tall ? " side" : ""}"><div class="feat-text"><header>${s.tag ? `<small>${esc(s.tag)}</small>` : ""}<h2>${esc(s.h)}</h2></header><div>${(s.p || []).map(t => `<p>${esc(t)}</p>`).join("")}${s.list ? `<dl>${s.list.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join("")}</dl>` : ""}</div></div>
  <div class="feat-shots">${s.shots.map(r => `<div class="shots" tabindex="0" role="group" aria-label="${esc(s.h)}, screens" style="--sum:${r.reduce((t, [i]) => t + ratio(`${p.id}-${i}`), 0).toFixed(3)};--n:${r.length}">${r.map(([i, c]) => `<figure style="--ar:${ratio(`${p.id}-${i}`).toFixed(4)}">${img(R, `${p.id}-${i}`, c, "(max-width:700px) 90vw, 50vw")}<figcaption>${esc(c)}</figcaption></figure>`).join("")}</div>`).join("")}</div></section>`; }).join("\n  ");
projects.forEach((p, i) => {
  const R = "../../", next = projects[(i+1) % projects.length];
  const facts = [...(short(p) === p.title ? [] : [["Full name", p.title]]), ["Field", p.in.map(k => SECTION[k]).join(", ")], ...p.rows], body = p.text;
  /* a page opens on a sharp picture: if the first is small, the first large one takes its place */
  const big = i => dims[i][0] >= 1200 && ratio(i) > 1.1, lead = PHOTO.projects[p.id] || !(crisp(p.images[0]) < 560 || (ratio(p.images[0]) > 1.1 && dims[p.images[0]][0] < 1000)) ? p.images[0] : p.images.find(big) || p.images[0], rest = p.images.filter(i => i !== lead);
  if (process.env.SAY && lead !== p.images[0]) console.log("opens on", lead, "not", p.images[0]);
  const vids = p.videos.map((v,n) => `<div class="video" data-src="${v.type === "vimeo" ? `https://player.vimeo.com/video/${v.id}?autoplay=1${v.h ? `&amp;h=${v.h}` : ""}` : `https://www.youtube-nocookie.com/embed/${v.id}?autoplay=1`}">${img(R, dims[p.cover][0] < 1000 ? rest.find(x => dims[x][0] >= 1200 && ratio(x) > 1.2) || lead : p.cover, "", "(max-width:700px) 100vw, 50vw")}<button type="button">Play video${p.videos.length > 1 ? ` ${n+1}` : ""}</button></div>`).join("");
  mkdirSync(`work/${p.id}`);
  const tall = dims[lead][1] > dims[lead][0];
  const all = rows(rest), cut = all.length > 4 ? 3 : all.length;   // long sets pause for the words after three rows
  const gallery = rs => rs.length ? `<div class="gallery">${rs.map(r => { const fill = tallest(r)*sum(r)/SCREEN; return `<div class="row${fill < .95 ? " part" : ""}" data-n="${r.length}"${fill < .95 ? ` style="--part:${(fill*100).toFixed(1)}%"` : ""}>${r.map(([id,a]) => `<figure style="--ar:${a.toFixed(4)}">${img(R, id, p.alts?.[id] || p.captions?.[id] || `${p.title}, image ${p.images.indexOf(id)+1}`, "(max-width:700px) 100vw, 50vw")}${p.captions?.[id] ? `<figcaption>${esc(p.captions[id])}</figcaption>` : ""}</figure>`).join("")}</div>`; }).join("\n  ")}</div>` : "";
  writeFileSync(`work/${p.id}/index.html`, page(R, `${p.title}, Evan Emery`, trim(body.find(b => b.p)?.p || `${p.title}, ${p.in.map(k => SECTION[k].toLowerCase()).join(" and ")} work by Evan Emery.`), `<article class="project">
  <figure class="lead${tall ? " tall" : dims[lead][0] < 1300 ? " small" : ""}" style="--w:${Math.round(dims[lead][0]*1.1)}px">${img(R, lead, p.alts?.[lead] || p.captions?.[lead] || p.title, "100vw", { eager: true }).replace(/^<img[^]*$/, t => p.phone && lead === "pika-hero" ? `<picture><source media="(max-width:700px)" srcset="${R}assets/img/${p.phone}.webp" width="${dims[p.phone][0]}" height="${dims[p.phone][1]}">${t}</picture>` : t)}</figure>
  <div class="name">${fit("h1", short(p))}${p.line ? `<p>${esc(p.line)}</p>` : ""}${mark(R, p.id)}</div>
  ${vids ? `<div class="videos">${vids}</div>` : ""}
  ${gallery(all.slice(0, cut))}
  <div class="about"><dl>${facts.map(([k,v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join("")}</dl>
  ${prose(body, p.links || [])}</div>
  ${features(R, p)}
  ${gallery(all.slice(cut))}
  <nav class="next t-${tint(next)}" aria-label="More projects"><a href="${R}work/index.html#${p.in[0]}">All ${SECTION[p.in[0]].toLowerCase()}</a><a class="on" href="../${next.id}/index.html"><small>Next</small>${fit("span", short(next))}${mark(R, next.id)}</a></nav>
</article>`, "", `work/${p.id}/`, p.id, p.title));
});
writeFileSync("robots.txt", PROD ? "User-agent: *\nAllow: /\n" : "User-agent: *\nDisallow: /\n");
if (process.env.SHARE) writeFileSync(process.env.SHARE, JSON.stringify(Object.fromEntries(projects.map(p => [p.id, p.share || p.cover]))));
console.log(`built ${projects.length} projects`);
