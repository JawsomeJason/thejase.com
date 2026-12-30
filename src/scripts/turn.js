(() => {
  const root = document.documentElement;
  const { order, place, here } = _pages;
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
    for (const { style } of touched) style.viewTransitionName = style.translate = "";
    touched = [];
  };

  const moveToTopEdge = (block) => {
    const { bottom } = block.getBoundingClientRect();
    if (bottom < 0) block.style.translate = `0 ${-bottom}px`;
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

  const pours = (way) => way === "open" || way === "close";
  const dress = (way, other) => {
    for (const still of all("[data-still]")) name(still, `still-${still.dataset.still}`);
    const grows = cover() ?? tileFor(other);
    if (!pours(way) || !grows) return;
    name(grows, "pour");
    name(grows.querySelector("[data-logo]"), "logo");
    if (cover()) moveToTopEdge(cover());
  };

  const LEFT = "transitions:left";
  const AIM = "transitions:aim";
  const AIM_LASTS = 1500;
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

  const placeAimedAt = () => {
    const aim = read(AIM);
    return aim && Date.now() - aim.at < AIM_LASTS ? place(aim.url) : -1;
  };
  const goOn = () => {
    const aim = placeAimedAt();
    if (aim < 0 || aim === here) return sessionStorage.removeItem(AIM);
    _pages.go(aim);
  };

  const quiet = (transition) => {
    for (const step of ["ready", "finished", "updateCallbackDone"]) transition?.[step]?.catch(() => {});
  };
  addEventListener("pageswap", ({ viewTransition, activation }) => {
    quiet(viewTransition);
    forget();
    if (activation?.navigationType === "traverse") sessionStorage.removeItem(AIM);
    const way = viewTransition && activation?.entry && wayBetween(location.href, activation.entry.url);
    if (way) dress(way, activation.entry.url);
  });
  addEventListener("pagehide", leave);

  /* Chromium copies the pictures of the old page when it draws the window the next time, and takes the page down without waiting for that. Then the move begins on white, on this site in 27 of 176 moves.
     So the page stays for two frames. This can go when about 200 moves in a row begin without white and without it. */
  const TWO_FRAMES = 34;
  let hasMove = false;
  addEventListener("pageswap", ({ viewTransition }) => {
    hasMove = Boolean(viewTransition) && "prerendering" in document;   // only Chromium can prerender
    viewTransition?.ready.catch(() => { hasMove = false; });   // the page itself skips the move, as with less motion
  });
  addEventListener("pagehide", () => {
    const start = performance.now();
    while (hasMove && performance.now() - start < TWO_FRAMES);
    hasMove = false;
  });

  const arrive = ({ viewTransition }) => {
    quiet(viewTransition);
    forget();
    moving = viewTransition;
    if (viewTransition) viewTransition.finished.finally(() => { moving = null; }).catch(() => {});
    const left = read(LEFT);
    goOn();
    setTimeout(goOn, 100);
    const from = window.navigation?.activation?.from?.url ?? left?.url;
    const way = from && wayBetween(from, location.href);
    if (!way) return;
    const tile = way === "close" && tileFor(from);
    if (tile) show(tile);
    if (left && place(left.url) === place(from)) placeFocus(way, left);
    if (!viewTransition) return;
    dress(way, from);
    const grows = cover() ?? tile;
    if (pours(way) && grows) {
      const [color, corner] = [getComputedStyle(grows).backgroundColor, tile && getComputedStyle(tile).borderRadius];   // read before the first write, or the browser works out the page twice
      root.style.setProperty("--_pour", color);
      if (tile) root.style.setProperty("--_tile-corner", corner);
      viewTransition.types.add("pour");
      viewTransition.types.add(way);
    } else {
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

  addEventListener("click", (event) => {
    const link = event.target.closest?.("a[rel~=next], a[rel~=prev]");
    if (!link || here < 0) {
      if (event.isTrusted && event.target !== root) sessionStorage.removeItem(AIM);
      return;
    }
    if (event.defaultPrevented || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const aim = placeAimedAt();
    const start = aim < 0 ? here : aim;
    const end = Math.min(Math.max(start + (link.relList.contains("next") ? 1 : -1), 0), order.length - 1);
    write(AIM, { url: new URL(order[end], location.href).href, at: Date.now() });
    if (start === here) return;
    event.preventDefault();
    _pages.go(end);
  });

  const scrollsSideways = (element) => {
    for (let at = element; at && at !== root && at !== document.body; at = at.parentElement) {
      if (at.scrollWidth > at.clientWidth && /auto|scroll/.test(getComputedStyle(at).overflowX)) return true;
    }
    return false;
  };
  const follow = (rel) => document.querySelector(`a[rel~=${rel}]`)?.click();
  addEventListener("keydown", (event) => {
    if (event.key === "Escape") sessionStorage.removeItem(AIM);
    const rel = { ArrowRight: "next", ArrowLeft: "prev" }[event.key];
    if (!rel || event.defaultPrevented || event.repeat || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
    if (event.target.closest?.(OWN_ARROWS) || document.querySelector("dialog:modal, [popover]:popover-open") || scrollsSideways(event.target)) return;
    if (document.readyState === "loading" && _pages.wallBehind()) return addEventListener("DOMContentLoaded", () => follow(rel), { once: true });
    if (!_pages.wallBehind() || !document.querySelector(`a[rel~=${rel}]`)) return;
    event.preventDefault();
    follow(rel);
  });
})();
