/* The move between a tile and its company page, both ways. It is one color, one line, one logo and one picture, that change their place and shape.
   The page somebody leaves writes down where these stand. The page that comes measures its own, and the browser moves from the one to the other.
   The shape between a tile with a bite and the page with its bay is worked out for every stop of the spring, so its corners are round all the way. */
(() => {
  const root = document.documentElement;
  const NOTE = "wall:move";
  const LEFT = "transitions:left";
  const FINE = { tip: 7, bay: 20 };   // points for each arc
  const LINE = 1.5;                   // how thick the line of a tile is
  const read = (key) => JSON.parse(sessionStorage.getItem(key) ?? "null");
  const { place, here, isCompany } = _pages;
  const one = (query, from = document) => from.querySelector(query);
  const all = (query) => [...document.querySelectorAll(query)];
  const px = (length) => parseFloat(length) || 0;
  const linkOf = (tile) => one("a", tile);
  const tileOf = (at) => all(".tile[data-brand]").find((tile) => place(linkOf(tile).href) === at);
  const boxOf = (element) => {
    const { x, y, width, height } = element.getBoundingClientRect();
    return { x, y, width, height };
  };

  /* ---------------------------------------------------------------- shapes */
  const arc = (x, y, r, from, to, points) => Array.from({ length: points }, (_, i) => {
    const turn = (from + (to - from) * i / (points - 1)) * Math.PI / 180;
    return [x + r * Math.cos(turn), y + r * Math.sin(turn)];
  });
  const mix = (from, to, at) => from + (to - from) * at;
  const mixAll = (from, to, at) => from.map((part, i) => mix(part, to[i], at));
  /* Every corner is three arcs that run into one another: a tip, the bay, a tip. It is measured from the corner itself, x and y into the shape:
     [middle of the bay x, y, its radius, radius of the first tip, how far the tips lean, radius of the last tip]. A plain corner is one arc in two halves, with a bay of nothing between them. */
  const plain = (R) => [R * (1 - Math.SQRT1_2), R * (1 - Math.SQRT1_2), 0, R, 135, R];
  const bite = (R, { width, height, inner, tip }) => [width - inner, height - inner, inner, R, 90, tip];
  const corner = ([x, y, bay, first, lean, last], d) => {
    const [cos, sin] = [Math.cos(lean * Math.PI / 180), Math.sin(lean * Math.PI / 180)];
    const far = (middle, tip) => (bay + tip) * sin - Math.max(middle - tip - (bay + tip) * cos, 0) / sin * cos;   // from the middle of the bay to the middle of a tip, along the edge
    const [start, end] = [first, last].map((tip) => Math.max(tip, d));   // a tip smaller than d is a sharp corner on the line
    return [...arc(start, y + far(x, start), start - d, 180, 360 - lean, FINE.tip), ...arc(x, y, bay + d, 180 - lean, lean - 90, FINE.bay), ...arc(x + far(y, end), end, end - d, 90 + lean, 270, FINE.tip)];
  };
  const sizeOf = (cut, other) => {
    return cut ?? { ...sizeOf(other), width: 0, height: 0 };
  };
  /* A bite gets smaller with its corners as they are. Only when they no longer fit, it closes into a plain corner. */
  const cornerAt = (from, to, R, at) => {
    if (!from && !to) return plain(R);
    const [start, end] = [sizeOf(from, to), sizeOf(to, from)];
    const [width, height, inner] = ["width", "height", "inner"].map((side) => mix(start[side], end[side], at));
    const tip = R * mix(start.grown ?? 1, end.grown ?? 1, at);   // the frame's own corner
    const least = { width: R + inner, height: tip + inner };
    const room = Math.min(width / least.width, height / least.height, 1);
    return mixAll(plain(R), bite(R, { width: Math.max(width, least.width), height: Math.max(height, least.height), inner, tip }), room);
  };
  const shapeAt = (from, to, at) => {
    const [width, height, R] = ["width", "height", "R"].map((side) => mix(from[side], to[side], at));
    const [top, bottom] = [mix(from.top ?? 0, to.top ?? 0, at), mix(from.bottom ?? from.height, to.bottom ?? to.height, at)];
    const [under, over] = [mix(from.round ? from.top : 0, to.round ? to.top : 0, at), mix(from.round ? from.height - from.bottom : 0, to.round ? to.height - to.bottom : 0, at)];
    return [width, height, top, bottom, under, over, ...["tl", "tr", "br", "bl"].map((name) => cornerAt(from.cuts?.[name], to.cuts?.[name], R, at))];
  };
  /* The edge of a shape, moved in by d, and cut off above its top and under its bottom. Where the shape is round there, its corners stand at that top and bottom. */
  const outline = ([width, height, top, bottom, under, over, ...corners], d = 0) => ["tl", "tr", "br", "bl"].flatMap((name, at) => {
    const [down, right] = [name[0] === "b", name[1] === "r"];
    const found = corner(corners[at], d).map(([x, y]) => [right ? width - x : x, Math.min(Math.max(down ? height - over - y : under + y, top), bottom)]);
    return down === right ? found : found.reverse();
  });
  const said = (points) => points.map(([x, y]) => `${x.toFixed(1)}px ${y.toFixed(1)}px`).join(",");
  const solid = (shape, d) => `polygon(${said(outline(shape, d))})`;
  const ring = (shape, inset, width) => {
    const [outer, inner] = [outline(shape, inset), outline(shape, inset + width)];
    return `polygon(evenodd,${said([...outer, outer[0], ...inner, inner[0]])})`;
  };

  /* ---------------------------------------------------------------- where things stand */
  const cutsOf = (tile) => {
    const [box, space] = [tile.getBoundingClientRect(), px(getComputedStyle(one(".wall")).columnGap)];
    const cuts = {};
    for (const other of all(".wall .tile")) {
      const its = other.getBoundingClientRect();
      const apart = its.right <= box.left || its.left >= box.right || its.bottom <= box.top || its.top >= box.bottom;
      const larger = its.width * its.height - box.width * box.height;
      const isUnder = Math.abs(larger) < 50 ? tile.compareDocumentPosition(other) & Node.DOCUMENT_POSITION_PRECEDING : larger > 0;   // as wall/places.ts has it: of two equal tiles the later one stands on the other
      if (other === tile || apart || isUnder) continue;
      const [left, top] = [its.left < box.left + 1, its.top < box.top + 1];
      cuts[(top ? "t" : "b") + (left ? "l" : "r")] = {
        width: (left ? its.right - box.left : box.right - its.left) + space,
        height: (top ? its.bottom - box.top : box.bottom - its.top) + space,
        inner: px(getComputedStyle(tile).borderTopLeftRadius) + space,
      };
    }
    return cuts;
  };
  const within = (box, top, bottom) => ({ top: top - box.y, bottom: bottom - box.y });
  const onWall = (tile) => {
    const [face, sheet] = [one(".face", tile), one(".screen", tile)];
    const inset = px(getComputedStyle(face).getPropertyValue("--thejase-tile-inset"));
    const color = { ...boxOf(tile), R: px(getComputedStyle(tile).borderTopLeftRadius), cuts: cutsOf(tile) };
    const [picture, frame] = [boxOf(sheet.firstElementChild), boxOf(sheet)];
    const held = within(frame, color.y + inset, color.y + color.height - inset);
    return {
      ground: getComputedStyle(tile).getPropertyValue("--thejase-color-brand"),   // at rest a tile is paper, and its color comes with the move
      color,
      line: { inset, width: LINE, ink: "#0000", strength: 0 },
      logo: boxOf(one("svg", tile)),
      work: { ...frame, ...held, R: color.R - inset, d: 0 },
      frame: color,
      away: [(picture.x - frame.x) / frame.width, (picture.y - frame.y) / frame.height],   // how much of the picture is still outside
    };
  };
  const seen = ({ x, y, width, height }) => Math.max(Math.min(x + width, innerWidth) - Math.max(x, 0), 0) * Math.max(Math.min(y + height, innerHeight) - Math.max(y, 0), 0);
  /* The section somebody looks at: the first while its tab with the logo is in view, and further down whichever fills most of the view. */
  const sectionInView = () => {
    const first = one(".part");
    if (one(".cap", first).getBoundingClientRect().top >= 0) return first;
    return all(".part").map((element) => [element, seen(boxOf(element))]).reduce((best, next) => (next[1] > best[1] ? next : best), [first, 0])[0];
  };
  const onPage = () => {
    const section = sectionInView();
    const [cap, ground, sheet, edge, foot, view] = [".cap", ".ground", ".sheet", ".edge", ".play", ".frame > .window"].map((part) => one(part, part === ".sheet" ? document : section));
    const [block, whole, stands, holds] = [cap, sheet, view, edge.parentElement].map((part) => part && boxOf(part));
    const line = getComputedStyle(cap, "::before");
    const inset = px(line.top);
    const R = px(getComputedStyle(ground).borderBottomRightRadius);
    const isNarrow = getComputedStyle(ground).display === "none";
    /* The frame as somebody sees it: from its edge, which stands still with the tab, to its foot or its end. Far outside the view nothing is drawn. */
    const top = boxOf(edge).y;
    const end = foot?.offsetHeight ? foot.getBoundingClientRect().bottom - px(getComputedStyle(foot).borderBottomWidth) : holds.y + holds.height;
    const bottom = Math.min(end, innerHeight + 2 * R);
    const side = sheet.matches(".turned") ? "r" : "l";
    /* At the end of its way the hollow under the tab closes, and the frame's corner beside it, as in page.css.
       That is worked out here, because a page that just comes has not drawn its scroll animations yet. */
    const cut = (height) => {
      const grown = Math.min(height / (2 * R + inset), 1);
      return height > 1 ? { width: whole.width - holds.width, height, inner: (R + inset) * grown, grown } : undefined;
    };
    const color = isNarrow ? { ...block, R } : {
      x: whole.x, y: top, width: whole.width, height: bottom - top, R,
      cuts: { [`b${side}`]: cut(bottom - block.y - block.height) },
    };
    const shown = view && within(stands, top + stands.y - holds.y, bottom - (holds.y + holds.height - stands.y - stands.height));
    const work = view && { ...stands, ...shown, round: true, R: R - inset, d: 0 };
    const frame = view && isNarrow ? { ...holds, y: top, height: bottom - top, R } : null;
    return {
      ground: getComputedStyle(cap).backgroundColor,
      color,
      line: { inset, width: px(line.borderTopWidth), ink: line.borderTopColor, strength: 1 },
      logo: ((logo) => ({ ...logo, y: Math.max(logo.y, -2 * logo.height) }))(boxOf(one(".mast [data-logo]"))),   // from just above the view, when the first section is gone
      work,
      frame,
      sky: boxOf(one(".top")).y,
    };
  };

  /* ---------------------------------------------------------------- the names the browser follows */
  let named = [];
  const name = (element, value) => {
    if (!element) return;
    element.style.viewTransitionName = value;
    named.push(element);
  };
  const undress = () => {
    for (const element of named) element.style.viewTransitionName = "";
    named = [];
    one("#move-color")?.remove();
    for (const frame of all(".frame")) frame.style.clipPath = "";
    for (const part of all(".line, .shade")) part.style.visibility = "";
  };
  const takeOver = () => {   // from turn.js, which names the same parts for other pages
    for (const element of all("[style*=view-transition-name]:not([data-still])")) element.style.viewTransitionName = "";
    const cover = one("[data-cover]");
    if (cover) cover.style.translate = "";
    for (const value of ["--thejase-move-pour", "--thejase-move-tile-corner"]) root.style.removeProperty(value);
  };
  const dressTile = (tile, leaving) => {
    name(tile, "tile-color");
    name(one("svg", tile), "tile-logo");
    if (!leaving) return;
    name(one(".screen", tile), "tile-work");
    name(one(".job", tile), "tile-words");
  };
  const dressPage = ({ work, frame }) => {
    const stand = document.createElement("i");   // the color is drawn by the move, so its name needs only something that is always in view
    stand.id = "move-color";
    stand.style.cssText = "position:fixed;inset:0 auto auto 0;inline-size:1px;block-size:1px;pointer-events:none";
    document.body.append(stand);
    name(stand, "tile-color");
    name(one(".mast [data-logo] > svg"), "tile-logo");
    const view = work && one(".frame > .window", sectionInView());
    name(view, "tile-work");
    if (frame) name(view.parentElement, "tile-frame");
    /* The header moves by itself, so a frame that goes on under it ends at its edge here. The line and the shade that stand still in a scrolled window would lie across its picture. */
    for (const edge of all(".edge")) {
      const hidden = boxOf(edge).y - boxOf(edge.parentElement).y;
      if (hidden < 1) continue;
      edge.parentElement.style.clipPath = `inset(${hidden}px -2px -100vh)`;
      for (const part of edge.parentElement.querySelectorAll(".window > :is(.line, .shade)")) part.style.visibility = "hidden";
    }
  };

  /* ---------------------------------------------------------------- the move */
  const glide = () => getComputedStyle(root).getPropertyValue("--thejase-ease-glide").match(/-?[\d.]+/g).map(Number);
  const shapes = (stops, label, from, to, look) => {
    return `@keyframes ${label} { ${stops.map((at, i) => `${(i / (stops.length - 1) * 100).toFixed(3)}% { ${look(shapeAt(from, to, at), at)} }`).join("\n")} }\n`;
  };
  const keyframes = (label, from, to) => `@keyframes ${label} { from { ${from} } to { ${to} } }\n`;
  const at = ({ x, y }) => `transform: translate(${x.toFixed(2)}px, calc(${y.toFixed(2)}px + var(--_sky, 0px)))`;
  const size = ({ width, height }) => `width: ${width.toFixed(2)}px; height: ${height.toFixed(2)}px`;
  const travel = (label, from, to) => keyframes(label, `${at(from)}; ${size(from)}`, `${at(to)}; ${size(to)}`);
  const outside = (logo, box) => [box.y - logo.y, logo.x + logo.width - box.x - box.width, logo.y + logo.height - box.y - box.height, box.x - logo.x];

  const draw = (from, to, stops) => {
    const tile = from.away ? from : to;
    let css = travel("tile-color", from.color, to.color)
      + shapes(stops, "tile-shape", from.color, to.color, (shape) => `clip-path: ${solid(shape)}`)
      + shapes(stops, "tile-line", from.color, to.color, (shape, at) => `clip-path: ${ring(shape, mix(from.line.inset, to.line.inset, at), mix(from.line.width, to.line.width, at))}`)
      + keyframes("tile-ink", ...[from, to].map(({ line }) => `background-color: ${line.ink}; opacity: ${line.strength}`))
      + travel("tile-logo", from.logo, to.logo);
    /* A logo that stands outside its tile comes in over the tile's edge, wherever that edge is by then. */
    const [start, end] = [from, to].map(({ logo, color }) => outside(logo, color));
    if (start.some((part) => part > 0)) css += keyframes("tile-logo-edge", ...[start, end].map((parts) => `clip-path: inset(${parts.map((part) => `${part.toFixed(2)}px`).join(" ")})`));
    if (from.work && to.work) {
      css += travel("tile-work", from.work, to.work) + shapes(stops, "tile-work-shape", from.work, to.work, (shape, at) => `clip-path: ${solid(shape, mix(from.work.d, to.work.d, at))}`);
      const away = `translate: ${tile.away.map((part) => `${(part * 100).toFixed(1)}%`).join(" ")}`;
      css += from === tile ? keyframes("tile-picture", away, "translate: 0 0") : keyframes("tile-picture", "translate: 0 0", away);
    }
    if (from.frame && to.frame) css += travel("tile-frame", from.frame, to.frame) + shapes(stops, "tile-frame-shape", from.frame, to.frame, (shape) => `clip-path: ${solid(shape)}`);
    const sheet = document.createElement("style");
    sheet.textContent = `::view-transition { --thejase-move-tile-ground: ${to.ground} }\n${css}`;
    document.head.append(sheet);
    return sheet;
  };
  /* Where a bar of the browser covers the top, the moving picture starts higher than the page does. The header, which does not move, tells by how much. */
  const findSky = async (transition, foot, { sheet }) => {
    await transition.ready;
    const { transform } = getComputedStyle(root, "::view-transition-group(still-top)");
    if (transform?.startsWith("matrix")) sheet.insertRule(`::view-transition { --_sky: ${(new DOMMatrix(transform).m42 - foot).toFixed(2)}px }`);
  };

  /* ---------------------------------------------------------------- the site goes on where the tile had it */
  const sheetSite = (tile) => one(".screen > .old-site", tile);
  const turnOf = (site) => {
    if (!site || px(getComputedStyle(site).getPropertyValue("--thejase-turn")) < 1) return null;
    const running = site.shadowRoot?.getAnimations().map(({ currentTime }) => currentTime) ?? [];
    return { since: running.length ? Math.max(...running) : null };
  };
  const goOn = ({ since }) => {
    const site = one("[data-work] > .old > .old-site");
    if (!site?.shadowRoot) return;
    const settle = () => { for (const part of site.shadowRoot.querySelectorAll(".film")) getComputedStyle(part).transform; };
    if (since !== null) settle();
    site.style.transition = "none";
    site.style.setProperty("--thejase-turn", "1");
    settle();
    for (const animation of site.shadowRoot.getAnimations()) {
      if (since === null) animation.finish();
      else animation.currentTime = since;
    }
  };

  /* ---------------------------------------------------------------- back on the wall: the tile is shut, and the keyboard is on it */
  let stopWaiting = () => {};
  const land = (tile, moving) => {
    stopWaiting();
    const changing = new Set([...all(".tile.landed"), tile]);
    for (const each of changing) {
      each.classList.add("settled");
      each.classList.toggle("landed", each === tile);
    }
    tile.getBoundingClientRect();
    for (const each of changing) each.classList.remove("settled");
    tile.classList.toggle("by-hand", !read(LEFT)?.byKeys);
    linkOf(tile).focus({ preventScroll: true });
    const waiting = new AbortController();
    const wake = () => {
      tile.classList.remove("landed");
      waiting.abort();
    };
    stopWaiting = wake;
    const { signal } = waiting;
    linkOf(tile).addEventListener("blur", () => { tile.classList.remove("by-hand"); wake(); }, { signal });
    addEventListener("keydown", () => tile.classList.remove("by-hand"), { signal, capture: true });
    moving.then(() => {
      if (signal.aborted) return;
      addEventListener("pointermove", ({ movementX, movementY }) => { if (movementX || movementY) wake(); }, { signal });
      addEventListener("touchmove", wake, { signal, passive: true });
    });
  };

  /* ---------------------------------------------------------------- leaving and coming */
  const isPlain = CSS.supports("-moz-appearance", "none");   // Firefox shows white pictures in the middle of a move, so there the pages just change
  addEventListener("pageswap", ({ viewTransition, activation }) => {
    sessionStorage.removeItem(NOTE);
    if (isPlain) viewTransition?.skipTransition();
    const there = activation?.entry?.url ? place(activation.entry.url) : -1;
    const [goesIn, goesOut] = [here === 0 && isCompany(there), there === 0 && isCompany(here)];
    if (!goesIn && !goesOut) return;
    const tile = goesIn && tileOf(there);
    if (goesIn && !tile) return;
    takeOver();
    undress();
    const stands = tile ? onWall(tile) : onPage();
    sessionStorage.setItem(NOTE, JSON.stringify({ from: here, to: there, stands, turn: tile && turnOf(sheetSite(tile)) }));
    if (!viewTransition) return;
    if (tile) dressTile(tile, true);
    else dressPage(stands);
    viewTransition.finished.finally(undress).catch(() => {});
  });

  addEventListener("pagereveal", ({ viewTransition }) => {
    const note = read(NOTE);
    sessionStorage.removeItem(NOTE);
    if (isPlain) viewTransition?.skipTransition();
    const from = window.navigation?.activation?.from?.url ?? read(LEFT)?.url;
    const came = from ? place(from) : -1;
    const [goesIn, goesOut] = [came === 0 && isCompany(here), here === 0 && isCompany(came)];
    if (!goesIn && !goesOut || window.navigation?.activation?.navigationType === "reload") return;
    const tile = goesOut && tileOf(came);
    if (goesOut && !tile) return;
    const moving = viewTransition ? viewTransition.finished.catch(() => {}) : Promise.resolve();
    if (viewTransition && !isPlain) {
      takeOver();
      viewTransition.types.delete("pour");
    }
    if (tile) land(tile, moving);
    const fits = note && note.from === came && note.to === here;
    if (fits && note.turn) goOn(note.turn);
    if (!viewTransition || isPlain) return;
    if (!fits) return;
    const stands = tile ? onWall(tile) : onPage();
    const stops = glide();   // before the parts get their names, or the browser works out the page once more
    if (tile) dressTile(tile, false);
    else dressPage(stands);
    const sheet = draw(note.stands, stands, stops);
    viewTransition.types.add("grow");
    if (goesIn && note.stands.away.some((part) => Math.abs(part) > 0.02)) viewTransition.types.add("slides");
    findSky(viewTransition, (goesIn ? stands : note.stands).sky, sheet).catch(() => {});
    moving.then(() => { undress(); sheet.remove(); });
  });

  addEventListener("click", (event) => {
    const link = event.target.closest?.("[data-wall], .ways > a");
    if (!link || place(link.href) !== 0 || !_pages.wallBehind() || event.defaultPrevented || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    _pages.go(0);
  });

  /* Escape shuts an open menu of an old site first, also one that a pointer opened. */
  addEventListener("load", () => {
    const sites = all(".slot.old > .old-site").map(({ shadowRoot }) => shadowRoot).filter(Boolean);
    const own = sites.map((site) => one("[aria-controls=sub][aria-expanded=true]", site));
    addEventListener("keydown", (event) => {
      if (event.key !== "Escape" || event.defaultPrevented) return;
      for (const [at, site] of sites.entries()) {
        const isBarAway = own[at]?.getAttribute("aria-expanded") === "false";
        const isOpen = one(".fly:not([hidden])", site) && !site.activeElement;   // with the keyboard in it, the site does this itself
        if (!isBarAway && !isOpen) continue;
        event.preventDefault();
        if (isBarAway) own[at].click();
        else document.dispatchEvent(new PointerEvent("pointerdown"));
      }
    }, true);
  });
})();
