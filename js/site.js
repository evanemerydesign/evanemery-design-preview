(() => {
  const root = document.documentElement, opts = [...document.querySelectorAll(".review button")], first = { palette: "m1", type: "plex", title: "spacemono", photos: "built" }, picks = [...document.querySelectorAll(".review select")];
  const mark = () => { opts.forEach(b => b.setAttribute("aria-pressed", b.dataset.v === (root.dataset.palette || first.palette))); picks.forEach(p => { p.value = root.dataset[p.dataset.k] || first[p.dataset.k]; }); };
  const set = (k, v) => {
    root.dataset[k] = v; try { localStorage.setItem(k, v); } catch (e) {}
    const q = new URLSearchParams(location.search); if (q.has(k)) { q.delete(k); history.replaceState(null, "", location.pathname + (q.size ? "?" + q : "") + location.hash); }
    mark();
  };
  opts.forEach(b => b.addEventListener("click", () => set("palette", b.dataset.v)));
  picks.forEach(p => p.addEventListener("change", () => set(p.dataset.k, p.value)));
  mark();
  /* no hover on a phone: the project crossing the middle of the screen takes its colour.
     A framed group of pictures lights as one, because it is one project. */
  if (matchMedia("(hover:none), (max-width:700px)").matches) {
    const eye = new IntersectionObserver(es => es.forEach(e => e.target.classList.toggle("lit", e.isIntersecting)), { rootMargin: "-38% 0px -38% 0px" });
    document.querySelectorAll(".bento>*").forEach(t => eye.observe(t));
    const row = new IntersectionObserver(es => es.forEach(e => e.target.classList.toggle("lit", e.isIntersecting)), { rootMargin: "-49% 0px -50% 0px" });
    document.querySelectorAll(".shapes li").forEach(t => row.observe(t));
  }
  const filters = [...document.querySelectorAll(".filters button")];
  if (filters.length) {
    const cards = document.querySelectorAll(".group");
    const apply = () => {
      const was = { robotics:"research", experiments:"research", product:"fabrication", teaching:"academic", visualization:"media" }, g = location.hash.slice(1), h = was[g] || g, f = filters.some(b => b.dataset.f === h) ? h : "all";
      filters.forEach(b => b.setAttribute("aria-pressed", b.dataset.f === f));
      cards.forEach(c => { c.hidden = c.dataset.cat !== f; });
    };
    filters.forEach(b => b.addEventListener("click", () => { history.replaceState(null, "", "#" + b.dataset.f); apply(); }));
    addEventListener("hashchange", apply); apply();
  }
  document.querySelectorAll(".video button").forEach(b => b.addEventListener("click", () => {
    const v = b.parentElement, f = document.createElement("iframe");
    f.src = v.dataset.src; f.allow = "autoplay; fullscreen; picture-in-picture"; f.title = "Project video";
    v.replaceChildren(f);
  }));
  /* opening: the progress bar under the current name drives the change-over */
  const hero = document.querySelector(".hero");
  if (hero) {
    const all = q => [...hero.querySelectorAll(q)], slides = all(".stage a"), picks = all(".picks button"), forms = all(".h-forms i"), clips = all("[data-clip]"), hold = hero.querySelector(".hold");
    let at = 0, form = 0, seen = true, held = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const show = n => {
      if (n === at) return;
      slides.forEach((s, i) => { s.className = i === n ? "on" : i === at ? "was" : ""; s.tabIndex = i === n ? 0 : -1; s.toggleAttribute("aria-hidden", false); if (i !== n) s.setAttribute("aria-hidden", "true"); });
      picks.forEach((b, i) => b.setAttribute("aria-pressed", i === n)); at = n;
    };
    const sync = () => {
      hero.classList.toggle("paused", held || !seen); hold.textContent = held ? "Play" : "Pause"; hold.setAttribute("aria-pressed", held);
      clips.forEach(c => { c.dataset.held = held ? 1 : ""; if (held) c.src = c.dataset.clip + "-sm.webp"; else if (c.dataset.ready) c.src = c.dataset.clip + ".webp"; });
    };
    slides[0].classList.add("still");
    picks.forEach((b, i) => { b.addEventListener("click", () => show(i)); b.addEventListener("animationend", () => show((i + 1) % slides.length)); });
    hold.addEventListener("click", () => { held = !held; sync(); });
    setInterval(() => { if (held || !seen || document.hidden) return; forms[form].classList.remove("on"); form = (form + 1) % forms.length; forms[form].classList.add("on"); }, 900);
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
