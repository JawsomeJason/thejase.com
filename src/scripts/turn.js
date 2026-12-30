(() => {
  const root = document.documentElement;
  const { place } = _pages;
  const OWN_ARROWS = [
    "input", "textarea", "select", "video", "audio", "dialog", "[contenteditable]", "[popover]", "[data-own-arrows]",
    ...["slider", "spinbutton", "menu", "menubar", "tablist", "listbox", "combobox", "radiogroup", "tree", "grid", "toolbar"].map((role) => `[role=${role}]`),
  ].join();

  const all = (query, from = document) => [...from.querySelectorAll(query)];
  const linkOf = (tile) => tile.querySelector("a[href]");
  const tileFor = (url) => all(".tile[data-brand]").find((tile) => place(linkOf(tile).href) === place(url));
  const cover = () => document.querySelector("[data-cover]");

  const wayBetween = (from, to) => {
    const [start, end] = [place(from), place(to)];
    if (start < 0 || end < 0 || start === end) return null;
    return start === 0 ? "open" : end === 0 ? "close" : end > start ? "next" : "prev";
  };

  let touched = [];
  const name = (element, value) => {
    if (!element) return;
    element.style.viewTransitionName = value;
    touched.push(element);
  };
  const forget = () => {
    for (const { style } of touched) style.viewTransitionName = "";
    touched = [];
  };

  /* While a page loads, the browser brings back its old place, and would do so after this. */
  const show = (tile) => {
    const { top, bottom, height } = tile.getBoundingClientRect();
    if (Math.min(bottom, innerHeight) - Math.max(top, 0) >= height / 2) return;
    if (document.readyState !== "complete") {
      history.scrollRestoration = "manual";
      addEventListener("load", () => setTimeout(() => { history.scrollRestoration = "auto"; }), { once: true });
    }
    tile.scrollIntoView({ block: "center", behavior: "instant" });
  };

  const dress = () => {
    for (const still of all("[data-still]")) name(still, `still-${still.dataset.still}`);
  };

  const LEFT = "transitions:left";
  const read = (key) => JSON.parse(sessionStorage.getItem(key) ?? "null");
  const write = (key, value) => sessionStorage.setItem(key, JSON.stringify(value));
  let byKeys = null;
  let moving = null;
  let pressedWhileMoving = false;
  addEventListener("keydown", () => { byKeys = true; }, true);
  addEventListener("pointerdown", () => {
    byKeys = false;
    pressedWhileMoving = Boolean(moving);
  }, true);

  const leave = () => {
    write(LEFT, {
      url: location.href,
      byKeys: byKeys ?? read(LEFT)?.byKeys,
      rel: document.activeElement?.closest?.("a[rel]")?.rel,
    });
  };
  const placeFocus = (way, left) => {
    if (document.activeElement && document.activeElement !== document.body) return;
    const target = way === "close" ? tileFor(left.url) && linkOf(tileFor(left.url))
      : left.byKeys && left.rel ? document.querySelector(`a[rel~="${left.rel}"]`) : null;
    target?.focus({ preventScroll: true });
    if (!left.byKeys) target?.blur();
  };

  const quiet = (transition) => {
    for (const step of ["ready", "finished", "updateCallbackDone"]) transition?.[step]?.catch(() => {});
  };
  addEventListener("pageswap", ({ viewTransition, activation }) => {
    quiet(viewTransition);
    forget();
    const way = viewTransition && activation?.entry && wayBetween(location.href, activation.entry.url);
    if (way) dress();
  });
  addEventListener("pagehide", leave);

  /* Chromium copies the pictures of the old page when it draws the window the next time, and takes the page down without waiting for that. Then the move begins on white, on this site in 27 of 176 moves.
     So the page stays for two frames. This can go when about 200 moves in a row begin without white and without it. */
  const TWO_FRAMES = 34;
  let picturesPending = false;
  addEventListener("pageswap", ({ viewTransition }) => {
    picturesPending = Boolean(viewTransition) && "prerendering" in document;   // only Chromium can prerender
    viewTransition?.ready.catch(() => { picturesPending = false; });
  });
  addEventListener("pagehide", () => {
    const start = performance.now();
    while (picturesPending && performance.now() - start < TWO_FRAMES);
    picturesPending = false;
  });

  const arrive = ({ viewTransition }) => {
    quiet(viewTransition);
    forget();
    moving = viewTransition;
    if (viewTransition) viewTransition.finished.finally(() => { moving = null; }).catch(() => {});
    const left = read(LEFT);
    const from = window.navigation?.activation?.from?.url ?? left?.url;
    const way = from && wayBetween(from, location.href);
    if (!way) return;
    const tile = way === "close" && tileFor(from);
    if (tile) show(tile);
    if (left && place(left.url) === place(from)) placeFocus(way, left);
    if (!viewTransition) return;
    dress();
    const isTile = tile || way === "open" && cover();
    if (isTile) viewTransition.types.add(way);
    else {
      name(cover()?.querySelector("[data-logo]"), "logo");
      viewTransition.types.add("repaint");
      viewTransition.types.add({ open: "next", close: "prev" }[way] ?? way);
    }
    viewTransition.finished.finally(forget).catch(() => {});
  };
  addEventListener("onpagereveal" in window ? "pagereveal" : "pageshow", arrive);

  /* During a move the browser hands every press to the root, so pass it on to what lies under the pointer. */
  addEventListener("click", async (event) => {
    if (event.target !== root || !pressedWhileMoving || !event.isTrusted) return;
    const { clientX, clientY, ctrlKey, metaKey, shiftKey, altKey } = event;
    moving?.skipTransition();
    await moving?.finished.catch(() => {});
    document.elementFromPoint(clientX, clientY)?.dispatchEvent(
      new MouseEvent("click", { bubbles: true, cancelable: true, composed: true, clientX, clientY, ctrlKey, metaKey, shiftKey, altKey }));
  });

  const scrollsSideways = (element) => {
    for (let at = element; at && at !== root && at !== document.body; at = at.parentElement) {
      if (at.scrollWidth > at.clientWidth && /auto|scroll/.test(getComputedStyle(at).overflowX)) return true;
    }
    return false;
  };
  const follow = (rel) => document.querySelector(`a[rel~=${rel}]`)?.click();
  addEventListener("keydown", (event) => {
    const rel = { ArrowRight: "next", ArrowLeft: "prev" }[event.key];
    if (!rel || event.defaultPrevented || event.repeat || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
    if (event.target.closest?.(OWN_ARROWS) || document.querySelector("dialog:modal, [popover]:popover-open") || scrollsSideways(event.target)) return;
    if (document.readyState === "loading" && _pages.wallBehind()) return addEventListener("DOMContentLoaded", () => follow(rel), { once: true });
    if (!_pages.wallBehind() || !document.querySelector(`a[rel~=${rel}]`)) return;
    event.preventDefault();
    follow(rel);
  });
})();
