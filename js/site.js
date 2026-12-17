(() => {
  const root = document.documentElement, first = { type: "plex", title: "saira", photos: "scroll" }, picks = [...document.querySelectorAll(".review select")];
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
      groups.forEach(c => { c.hidden = c.dataset.cat !== f; });
    };
    addEventListener("hashchange", () => { apply(); scrollTo(0, 0); }); apply();
  }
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
