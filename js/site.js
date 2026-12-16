(() => {
  const stage = document.querySelector(".stage");
  if (stage) {
    const range = stage.querySelector(".range");
    range.addEventListener("input", () => stage.style.setProperty("--split", range.value + "%"));
    const btns = [...document.querySelectorAll(".picker button")];
    btns.forEach(b => b.addEventListener("click", () => {
      btns.forEach(x => x.setAttribute("aria-pressed", x === b));
      stage.querySelectorAll(".pair").forEach(p => { p.hidden = p.dataset.id !== b.dataset.id; });
      range.value = 50; stage.style.setProperty("--split", "50%");
    }));
  }
  const filters = [...document.querySelectorAll(".filters button")];
  if (filters.length) {
    const cards = document.querySelectorAll(".grid .card");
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
})();
