(() => {
  const root = document.documentElement, first = { type: "plex", title: "saira", sub: "label", sep: "triple", photos: "scroll", hover: "spring" }, picks = [...document.querySelectorAll(".review select")];
  const mark = () => { picks.forEach(p => { p.value = root.dataset[p.dataset.k] || first[p.dataset.k]; }); };
  const set = (k, v) => {
    root.dataset[k] = v; try { localStorage.setItem(k, v); } catch (e) {}
    const q = new URLSearchParams(location.search); if (q.has(k)) { q.delete(k); history.replaceState(null, "", location.pathname + (q.size ? "?" + q : "") + location.hash); }
    mark();
  };
  picks.forEach(p => p.addEventListener("change", () => set(p.dataset.k, p.value)));
  mark();
  /* Every thumbnail is black and white until it crosses the middle of the screen, then it takes its color.
     A framed group of pictures lights as one, because it is one project. */
  {
    const eye = new IntersectionObserver(es => es.forEach(e => e.target.classList.toggle("lit", e.isIntersecting)), { rootMargin: "-36% 0px -36% 0px" });
    document.querySelectorAll(".bento>*,.thumbs li,.art-tile").forEach(t => eye.observe(t));
  }
  /* phones: the menu button opens the quiet links; a pick, a tap elsewhere or Escape closes them */
  {
    const burger = document.querySelector(".burger"), more = document.querySelector(".more"), open = on => burger.setAttribute("aria-expanded", on);
    burger.addEventListener("click", () => open(burger.getAttribute("aria-expanded") !== "true"));
    more.addEventListener("click", e => { if (e.target.closest("a")) open(false); });
    addEventListener("click", e => { if (!e.target.closest(".burger,.more")) open(false); });
    addEventListener("keydown", e => { if (e.key === "Escape" && burger.getAttribute("aria-expanded") === "true") { open(false); burger.focus(); } });
  }
  /* the work page: the main menu picks the section, and marks the one you are in */
  if (document.querySelector(".index .group")) {
    const tabs = [...document.querySelectorAll(".top nav [data-f]")], groups = [...document.querySelectorAll(".group")];
    const apply = () => {
      const was = { robotics:"research", experiments:"research", product:"fabrication", teaching:"academic", visualization:"media" }, g = location.hash.slice(1), h = was[g] || g, f = groups.some(c => c.dataset.cat === h) ? h : "all";
      tabs.forEach(a => a.dataset.f === f ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current"));
      groups.forEach(c => { c.hidden = c.dataset.cat !== f; c.classList.remove("opener"); }); groups.find(c => !c.hidden)?.classList.add("opener");
    };
    addEventListener("hashchange", () => { apply(); scrollTo(0, 0); }); apply();
  }
  let bump = null;
  /* Rubber-band names. Scrolling pulls on every name in view; a spring brings it back with a little overshoot.
     The project on the middle line of the screen is marked, unless several share that line. */
  {
    const touch = matchMedia("(hover:none)").matches, calm = matchMedia("(prefers-reduced-motion: reduce)").matches, name = document.querySelector(".project .name"), foot = document.querySelector(".review");
    const items = [...document.querySelectorAll(".bento>*")].map(el => ({ el, b: el.querySelector(".cap b"), y: 0, v: 0, k: 170 + Math.random() * 60 })).filter(i => i.b);
    const head = name && { el: name, b: name.querySelector("h1"), y: 0, v: 0, k: 200 };
    const seen = new Set(), size = () => { if (foot) root.style.setProperty("--foot", foot.offsetHeight + "px"); if (name) name.style.setProperty("--nameh", name.offsetHeight + "px"); };
    size(); addEventListener("resize", size); addEventListener("load", size); document.fonts?.ready.then(size);
    const io = new IntersectionObserver(es => es.forEach(e => { const i = items.find(x => x.el === e.target); e.isIntersecting ? seen.add(i) : (seen.delete(i), i.y = i.v = 0, paint(i)); }));
    items.forEach(i => io.observe(i.el));
    const paint = i => { i.b.style.setProperty("--y", (i.y * .16).toFixed(2) + "px"); };
    const where = () => {
      const mid = innerHeight / 2, on = [...seen].filter(i => { const r = i.el.getBoundingClientRect(); return r.top <= mid && r.bottom >= mid; });
      items.forEach(i => i.el.classList.toggle("here", (touch || on.length === 1) && on.includes(i)));
      if (head) { const bar = parseFloat(getComputedStyle(name).top), stuck = name.getBoundingClientRect().top <= bar + 1; name.classList.toggle("stuck", stuck); }
    };
    let last = scrollY, t0 = 0, busy = false;
    const step = t => {
      const dt = Math.min(.032, (t - t0) / 1000 || .016), d = scrollY - last; t0 = t; last = scrollY; if (Math.abs(d) > .5) root.style.setProperty("--from", d > 0 ? "100%" : "0%"); let alive = Math.abs(d) > .1;
      where();
      for (const i of head ? [...seen, head] : seen) {
        if (calm) { i.y = 0; paint(i); continue; }
        i.v -= Math.max(-70, Math.min(70, d)) * 9;                         // the pull
        i.v += (-i.k * i.y - 13 * i.v) * dt; i.y += i.v * dt;               // the spring
        if (Math.abs(i.y) > 26) { i.y = Math.sign(i.y) * 26; i.v *= .4; }
        if (Math.abs(i.y) + Math.abs(i.v) > .3) alive = true; else i.y = i.v = 0;
        paint(i);
      }
      busy = alive; if (alive) requestAnimationFrame(step);
    };
    const wake = () => { if (!busy) { busy = true; t0 = performance.now(); requestAnimationFrame(step); } };
    addEventListener("scroll", wake, { passive: true }); addEventListener("load", wake); wake();
    bump = el => { const i = !calm && el && items.find(x => x.el === el); if (i) { i.v -= 130; seen.add(i); wake(); } };
  }
  /* Pictures under a mouse or trackpad grow from their center on a soft spring: no sliding, no turning.
     The review bar offers a slow zoom and drafting effects on top (css/site.css, "Hover effects"). A picture never uncovers the edge of its frame. */
  if (matchMedia("(hover:hover) and (pointer:fine)").matches && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
    const FRAME = ".pic,.row figure,.lead,.stage a,.h-forms,.h-draw,.h-punch,.me figure", live = new Map();
    // swell: how much it grows; lean: how far it follows the pointer; k, c: spring stiffness and damping; tilt, kick: the hand's speed
    const MODES = { zoom: { swell: .04, lean: 0, k: 30, c: 11, tilt: 0, kick: 0 }, spring: { swell: .04, lean: 0, k: 110, c: 13, tilt: 0, kick: 1 } };
    const mode = () => { const h = root.dataset.hover || "spring"; return h === "none" ? null : MODES[h] || MODES.spring; };   // the effects (marks, scan, grid, outline) spring too
    let over = null, px = 0, py = 0, t0 = 0, busy = false, host = null;
    const frameOf = t => { const f = t.closest?.(FRAME); if (f) return f; const c = t.closest?.(".tile,.thumbs a,.art-tile"); return c ? c.querySelector(".pic") : null; };
    const get = f => { let o = live.get(f); if (!o) { const m = f.querySelector("img,video"); if (!m) return null; o = { f, m, s: 0, vs: 0, x: 0, vx: 0, y: 0, vy: 0, a: 0, va: 0 }; live.set(f, o); m.style.willChange = "transform"; } return o; };
    const pull = (o, key, vel, to, k, c, dt) => { o[vel] += (k * (to - o[key]) - c * o[vel]) * dt; o[key] += o[vel] * dt; };
    const step = t => {
      const dt = Math.min(.032, (t - t0) / 1000 || .016) / 2; t0 = t;
      const M = mode() || { swell: 0, lean: 0, k: 60, c: 16, tilt: 0 };
      for (const [f, o] of live) {
        const on = f === over && M.swell > 0, w = o.m.offsetWidth, h = o.m.offsetHeight, b = f.getBoundingClientRect(), big = Math.min(1, 620 / Math.max(w, 1));
        const nx = on ? Math.max(-1, Math.min(1, (px - b.left) / b.width * 2 - 1)) : 0, ny = on ? Math.max(-1, Math.min(1, (py - b.top) / b.height * 2 - 1)) : 0, grow = Math.max(.001, M.swell * (.55 + .45 * big));
        for (let n = 0; n < 2; n++) {                                      // two short steps keep the spring steady on slow screens
          pull(o, "s", "vs", on ? grow : 0, M.k, M.c, dt);
          pull(o, "x", "vx", -nx * grow * M.lean / 2, M.k * .8, M.c * .9, dt); pull(o, "y", "vy", -ny * grow * M.lean / 2, M.k * .8, M.c * .9, dt);
          pull(o, "a", "va", 0, 110, 11, dt);
          if (o.s < 0) { o.s = 0; o.vs *= -.3; }
        }
        const tip = Math.max(-M.tilt, Math.min(M.tilt, o.a)) * Math.min(1, o.s / grow), rad = Math.abs(tip) * Math.PI / 180;
        const rx = Math.max(0, o.s / 2 - rad * h / w / 2 - 1 / w), ry = Math.max(0, o.s / 2 - rad * w / h / 2 - 1 / h), keep = Math.min(1, o.s / 2 / Math.max(1e-6, rad * Math.max(w / h, h / w) / 2));
        const x = Math.max(-rx, Math.min(rx, o.x)) * w, y = Math.max(-ry, Math.min(ry, o.y)) * h;
        o.m.style.transform = `translate(${x.toFixed(2)}px,${y.toFixed(2)}px) rotate(${(tip * keep).toFixed(3)}deg) scale(${(1 + o.s).toFixed(4)})`;
        if (!on && o.s < .0006 && Math.abs(o.vs) < .01) { o.m.style.transform = o.m.style.willChange = ""; live.delete(f); }
        else if (on && Math.abs(o.vs) + Math.abs(o.vx) + Math.abs(o.vy) < .0008 && Math.abs(o.va) + Math.abs(o.a) < .02) o.rest = true; else o.rest = false;
      }
      busy = [...live.values()].some(o => !o.rest); if (busy) requestAnimationFrame(step);
    };
    const wake = () => { if (!busy && live.size) { busy = true; t0 = performance.now(); requestAnimationFrame(step); } };
    addEventListener("pointermove", e => {
      if (e.pointerType === "touch") return;
      const f = frameOf(e.target); px = e.clientX; py = e.clientY;
      const block = e.target.closest?.(".bento>*") || null; if (block !== host) { host = block; bump?.(block); }
      if (f !== over) { over = f; const o = f && mode() && get(f); if (o) o.vs += .12 * mode().kick; }
      wake();
    }, { passive: true });
    const off = () => { over = host = null; live.forEach(o => o.rest = false); wake(); };
    document.documentElement.addEventListener("pointerleave", off); addEventListener("blur", off);
    addEventListener("scroll", () => { const f = over && frameOf(document.elementFromPoint(px, py) || document.body); if (f !== over) { over = f; f && get(f); live.forEach(o => o.rest = false); } wake(); }, { passive: true });
  }
  document.querySelectorAll(".video button").forEach(b => b.addEventListener("click", () => {
    const v = b.parentElement, f = document.createElement("iframe");
    f.src = v.dataset.src; f.allow = "autoplay; fullscreen; picture-in-picture"; f.title = "Project video";
    v.replaceChildren(f);
  }));
  /* opening: the progress bar under the current name drives the change-over */
  const hero = document.querySelector(".hero");
  if (hero) {
    const all = q => [...hero.querySelectorAll(q)], slides = all(".stage a"), picks = all(".picks button"), forms = all(".h-forms img"), clips = all("[data-clip]");
    let at = 0, form = 0, seen = true, held = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const show = n => {
      if (n === at) return;
      hero.querySelector(".picks").classList.toggle("back", n < at && !(n === 0 && at === slides.length - 1));
      slides.forEach((s, i) => { s.className = i === n ? "on" : i === at ? "was" : ""; s.tabIndex = i === n ? 0 : -1; s.toggleAttribute("aria-hidden", false); if (i !== n) s.setAttribute("aria-hidden", "true"); });
      picks.forEach((b, i) => b.setAttribute("aria-pressed", i === n)); at = n;
    };
    const sync = () => {
      hero.classList.toggle("paused", held || !seen);
      clips.forEach(c => { c.dataset.held = held ? 1 : ""; if (held) c.src = c.dataset.clip + "-sm.webp"; else if (c.dataset.ready) c.src = c.dataset.clip + ".webp"; });
    };
    slides[0].classList.add("still");
    picks.forEach((b, i) => { b.addEventListener("click", () => show(i)); b.addEventListener("animationend", () => show((i + 1) % slides.length)); });
    forms.length && setInterval(() => { if (held || !seen || document.hidden) return; forms[form].classList.remove("on"); form = (form + 1) % forms.length; forms[form].classList.add("on"); }, 900);
    new IntersectionObserver(e => { seen = e[0].isIntersecting; sync(); }).observe(hero); sync();
  }
  /* clips are large: show the still, and fetch the moving file once the page has loaded and the tile is near */
  const moving = document.querySelectorAll("[data-clip]");
  if (moving.length && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
    const near = new IntersectionObserver(es => es.forEach(({ isIntersecting, target: c }) => {
      if (!isIntersecting) return; near.unobserve(c);
      const f = new Image(); f.onload = () => { c.dataset.ready = 1; if (!c.dataset.held) c.src = f.src; }; f.src = c.dataset.clip + ".webp";
    }), { rootMargin: "100px" });
    const go = () => moving.forEach(c => near.observe(c));
    document.readyState === "complete" ? go() : addEventListener("load", go);
  }
  const loops = document.querySelectorAll("video[data-loop]");
  if (loops.length && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
    const io = new IntersectionObserver(es => es.forEach(e => e.isIntersecting ? e.target.play().catch(() => {}) : e.target.pause()));
    loops.forEach(v => io.observe(v));
  } else loops.forEach(v => { v.controls = true; });
})();
/* Viewer: tap a picture to see it full screen and step through them all; next and previous are always there and wrap around.
   Project pages: every picture and video of the project. Home page: every picture in Research, Fabrication and Academic, with the project's name and a link to the full project. */
(() => {
  const home = document.querySelector(".hero") && document.querySelector("#research");
  const heroMedia = home ? [...document.querySelectorAll(".hero a[href] > img")].filter(el => !el.previousElementSibling) : [];
  const media = home ? [...heroMedia, ...document.querySelectorAll(":is(#research,#fabrication,#academic) .pic :is(img,video)")]
                     : [...document.querySelectorAll(".project :is(.lead img,.gallery figure img,.gallery figure video)")];
  if (!media.length) return;
  const info = el => {
    if (!home) return null;
    if (el.closest(".hero")) { const a = el.closest("a[href]"), l = a.getAttribute("aria-label") || "", k = l.indexOf(":"); return { title: k < 0 ? l : l.slice(0, k), sub: k < 0 ? "" : l.slice(k + 1).trim(), href: a.getAttribute("href") }; }
    const box = el.closest(".proj") || el.closest("a.tile") || el.closest(".tile");
    const cap = box && (box.querySelector(".cap") || box.closest(".proj")?.querySelector(".cap"));
    const link = el.closest("a[href]") || (cap && (cap.matches("a") ? cap : cap.closest("a[href]"))) || box?.querySelector("a[href]");
    return { title: cap?.querySelector("b")?.textContent || link?.getAttribute("aria-label") || "", sub: cap?.querySelector("small")?.textContent || "", href: link?.getAttribute("href") || "" };
  };
  const items = media.map(el => ({ el, ...info(el) }));
  const d = document.createElement("dialog"); d.className = "viewer" + (home ? " v-home" : ""); d.setAttribute("aria-label", "Image viewer");
  d.innerHTML = `<div class="v-stage"></div><p class="v-count"></p><a class="v-proj" hidden><b></b><small></small><span>See project &rarr;</span></a><button class="v-close" aria-label="Close">&times;</button><button class="v-prev" aria-label="Previous">&larr;</button><button class="v-next" aria-label="Next">&rarr;</button>`;
  document.body.append(d);
  const stage = d.querySelector(".v-stage"), count = d.querySelector(".v-count"), proj = d.querySelector(".v-proj"), pad = n => String(n).padStart(2, "0");
  const big = el => { if (el.dataset.clip) return el.dataset.clip + ".webp"; const set = (el.getAttribute("srcset") || "").split(",").map(s => s.trim().split(/\s+/)).filter(p => p[0]); return set.length ? set.sort((a, b) => parseInt(b[1]) - parseInt(a[1]))[0][0] : el.currentSrc || el.src; };
  let i = 0;
  const show = n => {
    i = (n + items.length) % items.length; const it = items[i], el = it.el; let m;
    if (el.tagName === "VIDEO") { m = document.createElement("video"); m.src = el.currentSrc || el.src; m.poster = el.poster; m.muted = true; m.loop = true; m.playsInline = true; m.controls = true; m.autoplay = true; }
    else { m = document.createElement("img"); m.src = big(el); m.alt = el.alt; }
    stage.replaceChildren(m); count.textContent = `/// ${pad(i + 1)} / ${pad(items.length)}`;
    if (home && it.href) { proj.hidden = false; proj.href = it.href; proj.querySelector("b").textContent = it.title; proj.querySelector("small").textContent = it.sub; } else proj.hidden = true;
    [-1, 1].forEach(s => { const e = items[(i + s + items.length) % items.length].el; if (e.tagName === "IMG") new Image().src = big(e); });
  };
  const open = n => { show(n); d.showModal(); document.documentElement.classList.add("v-open"); };
  d.addEventListener("close", () => { stage.replaceChildren(); document.documentElement.classList.remove("v-open"); });
  const skip = e => e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button > 0;
  if (home) {
    document.querySelectorAll(":is(#research,#fabrication,#academic) :is(.tile,.whole,.proj > .cap)").forEach(t => {
      const first = t.matches(".cap") ? t.closest(".proj").querySelector(".pic :is(img,video)") : t.querySelector(".pic :is(img,video)");
      t.classList.add("v-can");
      t.addEventListener("click", e => { if (skip(e)) return; const hit = e.target.closest(".pic")?.querySelector("img,video") || first; const n = media.indexOf(hit); if (n < 0) return; e.preventDefault(); open(n); });
    });
    heroMedia.forEach(el => { const a = el.closest("a"); a.classList.add("v-can"); a.addEventListener("click", e => { if (skip(e)) return; e.preventDefault(); open(media.indexOf(el)); }); });
  } else items.forEach(({ el }, n) => { const f = el.closest("figure"); f.classList.add("v-can"); f.addEventListener("click", e => { e.preventDefault(); open(n); }); });
  d.querySelector(".v-prev").addEventListener("click", () => show(i - 1));
  d.querySelector(".v-next").addEventListener("click", () => show(i + 1));
  d.querySelector(".v-close").addEventListener("click", () => d.close());
  stage.addEventListener("click", e => { if (e.target === stage) d.close(); });
  d.addEventListener("keydown", e => { if (e.key === "ArrowRight") show(i + 1); else if (e.key === "ArrowLeft") show(i - 1); });
  let x0 = null, y0 = 0;
  d.addEventListener("touchstart", e => { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, { passive: true });
  d.addEventListener("touchend", e => { if (x0 === null) return; const dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0; x0 = null; if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) show(i + (dx < 0 ? 1 : -1)); }, { passive: true });
})();
