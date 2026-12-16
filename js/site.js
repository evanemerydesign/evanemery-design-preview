(() => {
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
  const loops = document.querySelectorAll("video[data-loop]");
  if (loops.length && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
    const io = new IntersectionObserver(es => es.forEach(e => e.isIntersecting ? e.target.play().catch(() => {}) : e.target.pause()));
    loops.forEach(v => io.observe(v));
  } else loops.forEach(v => { v.controls = true; });
})();
