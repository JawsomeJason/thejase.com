(() => {
  const root = document.documentElement;
  const still = matchMedia("(prefers-reduced-motion: reduce)");

  /* Back from the page of the blank tile, the keyboard is on the blank tile. The link has a #, which takes the focus away once more while the page loads. */
  const land = () => {
    const { from, navigationType } = window.navigation?.activation ?? {};
    if (navigationType === "reload" || !from?.url || new URL(from.url).pathname !== "/contact/") return;
    if (document.activeElement === document.body) document.querySelector(".yours textarea")?.focus({ preventScroll: true });
  };
  for (const moment of ["pagereveal", "pageshow"]) addEventListener(moment, land);

  const zoom = (tile) => {
    const HASH = "#your-idea";
    const text = tile.querySelector("textarea");
    const shut = tile.querySelector(".close");
    const answer = tile.querySelector("[role=status]");
    const others = document.querySelectorAll("body > header, .wall > :not(.yours), main > :not(.wall), body > footer");
    const title = document.title;
    const isOpen = () => "open" in tile.dataset;
    const turn = (open) => {
      tile.toggleAttribute("data-open", open);
      tile.classList.toggle("formed", !open);   // open it is a page with a ground of its own, and .formed would take that ground away
      for (const part of others) part.inert = open;
      document.title = open ? tile.querySelector("h2").textContent : title;
      if (!answer.querySelector("a")) answer.replaceChildren();
      if (open || matchMedia("(hover: hover)").matches) text.focus({ preventScroll: true });
      else tile.querySelector(".fields").focus({ preventScroll: true });
    };
    const aim = () => {
      const { x, y, width, height } = tile.getBoundingClientRect();
      root.style.setProperty("--thejase-form-from-x", `${x + width / 2}px`);
      root.style.setProperty("--thejase-form-from-y", `${y + height / 2}px`);
    };
    const show = (open) => {
      if (open === isOpen()) return;
      if (!document.startViewTransition || still.matches) return turn(open);
      const way = open ? "going-in" : "going-out";
      root.classList.add(way);
      if (open) aim();
      document.startViewTransition(() => { turn(open); if (!open) aim(); }).finished.finally(() => root.classList.remove(way));
    };
    const enter = () => {
      if (isOpen()) return;
      history.pushState({ yours: true }, "", HASH);
      show(true);
    };
    const leave = () => isOpen() && history.back();
    tile.addEventListener("click", ({ target }) => { if (!target.closest(".close")) enter(); });
    text.addEventListener("input", enter);
    shut.addEventListener("click", leave);
    addEventListener("keydown", ({ key }) => key === "Escape" && leave());
    addEventListener("popstate", () => show(location.hash === HASH));
    for (const link of document.querySelectorAll('body > :is(header, footer) a[href="/contact/"]')) link.addEventListener("click", (event) => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      enter();
    });
    tile.addEventListener("sent", () => shut.focus());
    if (location.hash === HASH) turn(true);
  };

  addEventListener("DOMContentLoaded", () => zoom(document.querySelector(".yours")));
})();
