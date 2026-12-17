(() => {
  const root = document.documentElement, opts = [...document.querySelectorAll(".review button")], first = { palette: "a6", type: "plex" }, pick = document.querySelector(".review select");
  const mark = () => { opts.forEach(b => b.setAttribute("aria-pressed", b.dataset.v === (root.dataset.palette || first.palette))); if (pick) pick.value = root.dataset.type || first.type; };
  const set = (k, v) => {
    root.dataset[k] = v; try { localStorage.setItem(k, v); } catch (e) {}
    const q = new URLSearchParams(location.search); if (q.has(k)) { q.delete(k); history.replaceState(null, "", location.pathname + (q.size ? "?" + q : "") + location.hash); }
    mark();
  };
  opts.forEach(b => b.addEventListener("click", () => set("palette", b.dataset.v)));
  pick?.addEventListener("change", () => set("type", pick.value));
  mark();
  const filters = [...document.querySelectorAll(".filters button")];
  if (filters.length) {
    const cards = document.querySelectorAll(".group");
    const apply = () => {
      const h = location.hash.slice(1), f = filters.some(b => b.dataset.f === h) ? h : "all";
      filters.forEach(b => b.setAttribute("aria-pressed", b.dataset.f === f));
      cards.forEach(c => { c.hidden = f !== "all" && c.dataset.cat !== f; });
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
      clips.forEach(c => { const src = c.dataset.clip + (held ? "-sm.webp" : ".webp"); if (c.getAttribute("src") !== src) c.src = src; });
    };
    slides[0].classList.add("still");
    picks.forEach((b, i) => { b.addEventListener("click", () => show(i)); b.addEventListener("animationend", () => show((i + 1) % slides.length)); });
    hold.addEventListener("click", () => { held = !held; sync(); });
    setInterval(() => { if (held || !seen || document.hidden) return; forms[form].classList.remove("on"); form = (form + 1) % forms.length; forms[form].classList.add("on"); }, 900);
    new IntersectionObserver(e => { seen = e[0].isIntersecting; sync(); }).observe(hero); sync();
  }
  const loops = document.querySelectorAll("video[data-loop]");
  if (loops.length && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
    const io = new IntersectionObserver(es => es.forEach(e => e.isIntersecting ? e.target.play().catch(() => {}) : e.target.pause()));
    loops.forEach(v => io.observe(v));
  } else loops.forEach(v => { v.controls = true; });
})();
