(() => {
  const root = document.documentElement;
  const one = (query, from = document) => from.querySelector(query);
  const isCalm = matchMedia("(prefers-reduced-motion: reduce)");
  const TYPED_IN = "input:not([type=range], [type=radio], [type=checkbox]), textarea, select";

  addEventListener("DOMContentLoaded", () => {
    for (const box of document.querySelectorAll(".window")) box.dataset.ownArrows = "";
  });
  const hasOpenMenu = () => Boolean(one("#menu:popover-open")) || [...document.querySelectorAll(".slot.old > .old-site")].some(({ shadowRoot }) => shadowRoot?.querySelector(":popover-open"));
  document.addEventListener("keydown", (event) => {
    if (event.key !== "Escape" || event.defaultPrevented || hasOpenMenu() || document.fullscreenElement || event.composedPath()[0].closest?.(TYPED_IN) || !_pages.wallBehind()) return;
    event.preventDefault();
    _pages.go(0);
  });

  /* From company to company: the strip somebody presses grows into the tab of the page that comes. */
  const NOTE = "nav:strip";
  const { order, place, here, isCompany } = _pages;
  const stops = Array.from({ length: 31 }, (_, i) => i / 30);
  const mix = (from, to, at) => from + (to - from) * at;
  const px = (number) => `${number.toFixed(2)}px`;
  const boxOf = (element) => {
    const { left, top, right, bottom } = element.getBoundingClientRect();
    return { left, top, right, bottom };
  };

  const isPlain = CSS.supports("-moz-appearance", "none"); // Firefox paints white pictures in the middle of a transition

  let named = [];
  const name = (element, value) => {
    element.style.viewTransitionName = value;
    named.push(element);
  };
  const undress = () => {
    for (const element of named) element.style.viewTransitionName = "";
    named = [];
  };

  addEventListener("pageswap", ({ viewTransition, activation }) => {
    sessionStorage.removeItem(NOTE);
    const there = activation?.entry?.url ? place(activation.entry.url) : -1;
    if (viewTransition && isCalm.matches && !isCompany(there)) {
      /* With less motion only the pages with a pager take part, and Chromium throws on a page that does not. */
      viewTransition.ready.catch(() => {});
      return viewTransition.skipTransition();
    }
    if (!viewTransition || !isCompany(here) || !isCompany(there) || here === there) return;
    if (isPlain) return viewTransition.skipTransition();
    const way = one(`.ways > [rel=${there > here ? "next" : "prev"}]`);
    const [flap, mark] = [way.firstElementChild, one("svg:not(.lucide)", way)];
    const strip = boxOf(flap);
    strip.left = Math.max(strip.left, 0);
    strip.right = Math.min(strip.right, innerWidth);
    sessionStorage.setItem(NOTE, JSON.stringify({ from: here, to: there, strip, corners: getComputedStyle(flap).borderRadius, mark: boxOf(mark ?? flap) }));
    if (isCalm.matches) return;
    way.style.viewTransitionName = "";
    name(flap, "_color");
    if (mark) name(mark, "_logo");
  });

  /* A key pressed in the moment between two pages reaches neither. So the first press goes at once, and while more follow, this page counts them and goes on in one step. What it has counted when it is replaced, the next page takes over. */
  const PRESSED = "nav:pressed";
  const COUNTED = "nav:counted";
  const [SERIES, PAUSE] = [500, 180];
  let [aim, going, moving] = [here, 0, null];
  const goSoon = () => {
    clearTimeout(going);
    going = setTimeout(() => {
      going = 0;
      if (aim !== here) _pages.go(aim);
    }, PAUSE);
  };
  const counted = sessionStorage.getItem(COUNTED);
  sessionStorage.removeItem(COUNTED);
  if (counted && here >= 0 && Date.now() - Number(sessionStorage.getItem(PRESSED)) < 2 * SERIES) {
    aim = Number(counted);
    goSoon();
  }
  document.addEventListener("click", (event) => {
    const way = event.target.closest?.(".ways > a");
    if (!way || here < 0 || event.defaultPrevented || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const isSeries = Date.now() - Number(sessionStorage.getItem(PRESSED)) < SERIES;
    sessionStorage.setItem(PRESSED, Date.now());
    aim = Math.min(Math.max(aim + (way.rel === "next" ? 1 : -1), 0), order.length - 1);
    if (!isSeries && !going) return;
    event.preventDefault();
    event.stopPropagation();
    moving?.skipTransition();
    goSoon();
  }, true);
  if (globalThis._early) {
    removeEventListener("keydown", _early.hear, true);
    addEventListener("DOMContentLoaded", () => {
      if (_pages.wallBehind()) for (const rel of _early.pressed) one(`.ways > [rel=${rel}]`)?.click();
    });
  }
  addEventListener("pagehide", () => {
    if (going) sessionStorage.setItem(COUNTED, aim);
    clearTimeout(going);
    [aim, going] = [here, 0];
  });

  const eased = () => {
    const curve = getComputedStyle(root).getPropertyValue("--thejase-ease-glide").match(/-?[\d.]+/g).map(Number);
    return (at) => {
      const spot = Math.min(Math.max(at, 0), 1) * (curve.length - 1);
      return mix(curve[Math.floor(spot)], curve[Math.ceil(spot)], spot % 1);
    };
  };
  const frames = (label, look) => `@keyframes ${label} { ${stops.map((at) => `${(at * 100).toFixed(2)}% { ${look(at)} }`).join(" ")} }`;
  const stand = ({ left, top, right, bottom }) =>
    `transform: translate(${px(left)}, calc(${px(top)} + var(--thejase-move-sky, 0px))); width: ${px(right - left)}; height: ${px(bottom - top)}`;
  /* The edge toward the middle of the window goes first and the other one follows, so the color stretches out of its side. */
  const between = (from, to, at, ease, isNext) => {
    const [first, last] = [ease(at / 0.8), ease((at - 0.2) / 0.8)];
    return {
      left: mix(from.left, to.left, isNext ? first : last),
      right: mix(from.right, to.right, isNext ? last : first),
      top: mix(from.top, to.top, ease(at)),
      bottom: mix(from.bottom, to.bottom, ease(at)),
    };
  };
  const inside = (box, ratio) => {
    const [middle, line] = [(box.left + box.right) / 2, (box.top + box.bottom) / 2];
    const width = Math.min(box.right - box.left, (box.bottom - box.top) * ratio);
    return { left: middle - width / 2, right: middle + width / 2, top: line - width / ratio / 2, bottom: line + width / ratio / 2 };
  };
  const tabInView = () => [...document.querySelectorAll(".sheet > .part .cap")].find((cap) => {
    const { top, bottom } = cap.getBoundingClientRect();
    return top >= 0 && bottom <= innerHeight;
  });

  addEventListener("pagereveal", async ({ viewTransition }) => {
    undress();
    moving = viewTransition;
    const note = JSON.parse(sessionStorage.getItem(NOTE) ?? "null");
    sessionStorage.removeItem(NOTE);
    if (isPlain) return viewTransition?.skipTransition();
    if (!viewTransition || note?.to !== here) return;
    const { types } = viewTransition;
    for (const old of ["repaint", "next", "prev"]) types.delete(old);
    /* A link can lead to one section. The browser goes there only after this moment, and the tab is measured now. */
    if (window.navigation?.activation?.navigationType === "push") document.getElementById(location.hash.slice(1).split("/")[0])?.scrollIntoView({ behavior: "instant" });
    const tab = tabInView();
    if (isCalm.matches || !tab) return types.add("_fade");

    const isNext = note.to > note.from;
    const [ease, look, to] = [eased(), getComputedStyle(tab), boxOf(tab)];
    const corners = ["TopLeft", "TopRight", "BottomRight", "BottomLeft"].map((corner) => look[`border${corner}Radius`]);
    const css = [
      `:root { --thejase-pager-color: ${look.backgroundColor}; --thejase-pager-from: ${isNext ? "0%" : "100%"} }`,
      frames("_color-moves", (at) => stand(between(note.strip, to, at, ease, isNext))),
      `@keyframes _color-rounds { from { border-radius: ${note.corners} } to { border-radius: ${corners.join(" ")} } }`,
    ];
    name(tab, "_color");
    const logo = one("[data-logo] > svg", tab);
    if (logo) {
      const end = boxOf(logo);
      const start = inside(note.mark, (end.right - end.left) / (end.bottom - end.top));
      css.push(frames("_logo-moves", (at) => stand(Object.fromEntries(Object.keys(end).map((side) => [side, mix(start[side], end[side], ease(at))])))));
      name(logo, "_logo");
    }
    const sheet = document.createElement("style");
    sheet.textContent = css.join("\n");
    document.head.append(sheet);
    types.add("_way");
    viewTransition.finished.catch(() => {}).then(() => {
      undress();
      sheet.remove();
      root.style.removeProperty("--thejase-move-sky");
    });
    /* Where a bar of the browser covers the top, the moving picture starts higher than the page. The header, which stands still, tells by how much. */
    await viewTransition.ready.catch(() => {});
    const { transform } = getComputedStyle(root, "::view-transition-group(still-top)");
    if (transform?.startsWith("matrix")) root.style.setProperty("--thejase-move-sky", px(new DOMMatrix(transform).m42));
  });

  if (CSS.supports("animation-timeline: view()")) return;
  addEventListener("DOMContentLoaded", () => {
    new IntersectionObserver((seen) => root.classList.toggle("logo-gone", !seen.at(-1).isIntersecting), {
      rootMargin: `-${one(".page-header").offsetHeight}px 0px 0px`,
    }).observe(one("h1[data-logo]"));
  });
})();
