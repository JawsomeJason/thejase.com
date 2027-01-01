/* The move between a tile and its company page, both ways. It is one color, one line, one logo and one picture, that change their place and shape.
   The page somebody leaves writes down where these stand. The page that comes measures its own, and the browser moves from the one to the other.
   The shape between a tile with a bite and the page with its bay is worked out for every stop of the spring, so its corners are round all the way. */
(() => {
  const root = document.documentElement;
  const NOTE = "wall:move";
  const LEFT = "transitions:left";
  const TABLE = "wall:table";
  const FINE = { tip: 7, bay: 20 };   // points for each arc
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
  const corner = ([x, y, bay, first, lean, last]) => {
    if (y === undefined) return arc(x, x, x, 180, 270, 2 * FINE.tip - 1);   // no bay at either end of the move, so no points for one
    const [cos, sin] = [Math.cos(lean * Math.PI / 180), Math.sin(lean * Math.PI / 180)];
    const far = (middle, tip) => (bay + tip) * sin - Math.max(middle - tip - (bay + tip) * cos, 0) / sin * cos;   // from the middle of the bay to the middle of a tip, along the edge
    return [...arc(first, y + far(x, first), first, 180, 360 - lean, FINE.tip), ...arc(x, y, bay, 180 - lean, lean - 90, FINE.bay), ...arc(x + far(y, last), last, last, 90 + lean, 270, FINE.tip)];
  };
  const sizeOf = (cut, other) => {
    return cut ?? { ...sizeOf(other), width: 0, height: 0 };
  };
  /* A bite gets smaller with its corners as they are. Only when they no longer fit, it closes into a plain corner. */
  const cornerAt = (from, to, R, at) => {
    if (!from && !to) return [R];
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
  /* The edge of a shape, cut off above its top and under its bottom. Where the shape is round there, its corners stand at that top and bottom. */
  const outline = ([width, height, top, bottom, under, over, ...corners]) => ["tl", "tr", "br", "bl"].flatMap((name, at) => {
    const [down, right] = [name[0] === "b", name[1] === "r"];
    const found = corner(corners[at]).map(([x, y]) => [right ? width - x : x, Math.min(Math.max(down ? height - over - y : under + y, top), bottom)]);
    return down === right ? found : found.reverse();
  });
  const polygon = (points) => `clip-path: polygon(${points.map(([x, y]) => `${x.toFixed(1)}px ${y.toFixed(1)}px`).join(",")})`;

  /* ---------------------------------------------------------------- where things stand */
  const CORNERS = { "top-left": "tl", "bottom-left": "bl", "bottom-right": "br" };
  const cutsOf = (tile) => {
    const look = getComputedStyle(one(".shine", tile));
    const [width, height, inner] = ["wide", "high", "hollow"].map((side) => px(look.getPropertyValue(`--thejase-tile-cut-${side}`)));
    return height ? { [CORNERS[tile.dataset.neighbor]]: { width, height, inner } } : {};
  };
  const within = (box, top, bottom) => ({ top: top - box.y, bottom: bottom - box.y });
  /* An open picture leans to the pointer. This gives its box without that, and the turn as numbers for a matrix, about the corner of the box. */
  const flat = (element, look) => {
    const { transform, transformOrigin } = getComputedStyle(element);
    element.style.transform = "none";
    const found = look(boxOf(element));
    element.style.transform = "";
    if (transform === "none") return { ...found, turn: null };
    const [x, y] = transformOrigin.split(" ").map(px);
    const { m11, m12, m14, m21, m22, m24, m41, m42, m44 } = new DOMMatrix().translate(x, y).multiply(new DOMMatrix(transform)).translate(-x, -y);
    return { ...found, turn: [m11, m12, 0, m14, m21, m22, 0, m24, 0, 0, 1, 0, m41, m42, 0, m44] };
  };
  const partsOf = (sheet) => [...sheet.querySelectorAll("*")].map(({ shadowRoot }) => shadowRoot).filter(Boolean).flatMap((site) => [...site.querySelectorAll("[part~=near]")]).filter((part) => !part.ownerSVGElement);   // a shape inside a drawing cannot have a name, and stays where it is in the picture
  const floating = (sheet, frame) => {
    const queries = JSON.parse(sheet.dataset.stackParts ?? "[]").map(([query]) => query);
    return partsOf(sheet).flatMap((part) => {
      const [query, box] = [queries.find((query) => part.matches(query)), boxOf(part)];
      const isSeen = box.width > 0 && box.x < frame.x + frame.width && box.y < frame.y + frame.height && box.x + box.width > frame.x && box.y + box.height > frame.y;
      return query && isSeen ? [{ part, query, fades: part.part.contains("fades"), nth: [...part.getRootNode().querySelectorAll(query)].indexOf(part), box }] : [];
    });
  };
  const onWall = (tile) => {
    const sheet = one(".screen", tile);
    const [R, inner] = [tile, sheet].map((element) => px(getComputedStyle(element).borderTopLeftRadius));
    const color = { ...boxOf(tile), R, cuts: cutsOf(tile) };
    const { frame, floats, turn } = flat(sheet, (frame) => ({ frame, floats: floating(sheet, frame) }));
    return {
      isTile: true,
      ground: getComputedStyle(tile).getPropertyValue("--thejase-color-brand"),   // at rest a tile is paper, and its color comes with the move
      color,
      inset: R - inner,   // a box that lies on a tile has the same space at each edge, so its corner is smaller by that
      logo: boxOf(one("svg", tile)),
      work: { ...frame, R: inner },
      turn,
      frame: color,
      floats,
    };
  };
  const seen = ({ x, y, width, height }) => Math.max(Math.min(x + width, innerWidth) - Math.max(x, 0), 0) * Math.max(Math.min(y + height, innerHeight) - Math.max(y, 0), 0);
  /* The section somebody looks at: the first while its tab with the logo is in view, and further down whichever fills most of the view. */
  const sectionInView = () => {
    const first = one(".part");
    if (one(".cap", first).getBoundingClientRect().top >= 0) return first;
    return all(".part").map((element) => [element, seen(boxOf(element))]).reduce((best, next) => (next[1] > best[1] ? next : best), [first, 0])[0];
  };
  const onCard = (section) => {
    const [near, far] = one(".sheet").matches('[data-layout="turned"]') ? ["right", "left"] : ["left", "right"];
    return [[one(".cap", section), near, "top"], [one(".play", section), far, "bottom"], ...[...one(".edge", section).children].map((part) => [part, far, "top"])]
      .filter(([part]) => part?.offsetHeight)
      .map(([part, side, end], at) => ({ part, box: boxOf(part), side, end, isFrame: at > 0 }));
  };
  const onPage = () => {
    const section = sectionInView();
    const [cap, ground, sheet, edge, foot, view] = [".cap", ".ground", ".sheet", ".edge", ".play", ".frame > .window"].map((part) => one(part, part === ".sheet" ? document : section));
    const [block, whole, stands, holds] = [cap, sheet, view, edge.parentElement].map((part) => part && boxOf(part));
    const inset = px(getComputedStyle(cap, "::before").top);
    const R = px(getComputedStyle(ground).borderBottomRightRadius);
    const isNarrow = getComputedStyle(ground).display === "none";
    /* The frame as somebody sees it: from its edge, which stands still with the tab, to its foot or its end. Far outside the view nothing is drawn. */
    const top = boxOf(edge).y;
    const end = foot?.offsetHeight ? foot.getBoundingClientRect().bottom - px(getComputedStyle(foot).borderBottomWidth) : holds.y + holds.height;
    const bottom = Math.min(end, innerHeight + 2 * R);
    const side = sheet.matches('[data-layout="turned"]') ? "r" : "l";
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
    const work = view && { ...stands, ...shown, round: true, R: R - inset };
    const frame = view && isNarrow ? { ...holds, y: top, height: bottom - top, R } : null;
    return {
      ground: getComputedStyle(cap).backgroundColor,
      color,
      inset,
      logo: ((logo) => ({ ...logo, y: Math.max(logo.y, -2 * logo.height) }))(boxOf(one(".mast [data-logo]"))),   // from just above the view, when the first section is gone
      work,
      frame,
      onCard: onCard(section).map((thing) => ({ ...thing, part: undefined })),
      sky: boxOf(one(".page-header")).y,
    };
  };

  /* ---------------------------------------------------------------- the names the browser follows */
  let named = [];
  let afloat = [];
  const name = (element, value) => {
    if (!element) return;
    element.style.viewTransitionName = value;
    named.push(element);
  };
  /* A name reaches a part of an exhibit only through ::part, because the exhibit has a tree of its own. */
  const float = (part, at) => {
    part.part.add(`move-${at}`);
    one("#move-names").append(`*::part(move-${at}) { view-transition-name: tile-part-${at}; view-transition-class: tile-part }\n`);
    afloat.push(part);
  };
  const undress = () => {
    for (const element of named) element.style.viewTransitionName = "";
    for (const part of afloat) part.part.remove(...[...part.part].filter((name) => name.startsWith("move-")));
    [named, afloat] = [[], []];
    for (const part of all("#move-color, #move-names, .move-ground")) part.remove();
    for (const frame of all(".frame")) frame.style.clipPath = "";
    for (const part of all("[data-moves]")) delete part.dataset.moves;
    for (const part of all(".line, .shade")) part.style.visibility = "";
  };
  /* The things of Labs have names for their own pages. Here they would only be more pictures to take. */
  const startNames = () => document.head.append(Object.assign(document.createElement("style"), { id: "move-names", textContent: ".sticker { view-transition-name: none !important }\n" }));
  const dressTile = (tile, leaving, { floats }) => {
    startNames();
    name(tile, leaving ? "tile-color" : "tile-paper");
    name(one("svg", tile), "tile-logo");
    if (!leaving) return;
    name(one(".screen", tile), "tile-work");
    for (const [at, { part }] of floats.entries()) float(part, at);
  };
  /* A title can be wider than its box, and an open menu hangs far out of its field. WebKit cuts a picture there. */
  const canHang = CSS.supports("overflow-clip-margin", "1rem");
  const hangsOut = (part, box) => {
    const all = document.createRange();
    all.selectNodeContents(part);
    return [...all.getClientRects()].some(({ x, y, right, bottom }) => x < box.x - 1 || y < box.y - 1 || right > box.x + box.width + 1 || bottom > box.y + box.height + 1);
  };
  /** The place on the page for each piece that hung over the picture of the tile, when the page shows all of them. They leave the picture together or not at all, or one would slide over another. Only an old site has the same pieces: another exhibit may build itself anew, and a name that goes away ends the move. */
  const landings = ({ floats }, { work, frame, color }) => {
    const site = work && one(".frame > .window > .slot.old > *", sectionInView())?.shadowRoot;
    const [view, edge] = [work, frame ?? color];
    const playing = site?.getAnimations().map(({ effect }) => effect.target) ?? [];   // what the page itself still moves has no place to go to
    const found = floats.map(({ query, fades, nth, box }) => {
      if (fades) return { box, fades };
      const part = site?.querySelectorAll(query)[nth];
      const end = part && boxOf(part);
      const isWhole = end?.width > 0 && (canHang || !hangsOut(part, end)) && end.x >= view.x && end.x + end.width <= view.x + view.width && end.y >= Math.max(view.y, edge.y) && end.y + end.height <= Math.min(view.y + view.height, edge.y + edge.height, innerHeight);
      return isWhole && !playing.some((target) => target.contains(part)) ? { box, part, end } : { box };
    });
    return found.every(({ end, fades }) => end || fades) ? found : found.map(({ box }) => ({ box }));
  };
  const dressPage = ({ work, frame }, pairs = []) => {
    startNames();
    const section = sectionInView();
    section.dataset.moves = "";   // the move draws the card, so the page shows none of its own
    for (const [at, { part }] of onCard(section).entries()) {
      name(part, `tile-on-${at}`);
      part.style.viewTransitionClass = "tile-on";
    }
    for (const [at, { part }] of pairs.entries()) if (part) float(part, at);
    const stand = document.createElement("i");   // the color is drawn by the move, so its name needs only something that is always in view
    stand.id = "move-color";
    stand.style.cssText = "position:fixed;inset:0 auto auto 0;inline-size:1px;block-size:1px;pointer-events:none";
    document.body.append(stand);
    name(stand, "tile-color");
    /* Further down a page the logo can still show under the header. It lies on another card then, so it fades with the page. */
    const logo = one(".mast [data-logo] > svg");
    const isElsewhere = section !== one(".part") && boxOf(logo).y + boxOf(logo).height > boxOf(one(".page-header")).height;
    if (!isElsewhere) name(logo, "tile-logo");
    const view = work && one(".frame > .window", section);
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

  /** The browser paints the page that goes once more after pageswap, when the move already has the color of the card. */
  const keepGrounds = ({ color, frame }) => {
    const fill = (box) => `position:fixed;inset:0;${polygon(outline(shapeAt(box, box, 0)).map(([x, y]) => [x + box.x, y + box.y]))}`;
    const bar = getComputedStyle(one("[data-moves] .edge"), "::after").borderBottomWidth;
    const grounds = { tab: fill(color), edge: `position:absolute;inset:0 0 auto;block-size:${bar};border-radius:inherit` };
    if (frame) grounds.frame = fill(frame);
    for (const [part, css] of Object.entries(grounds)) {
      const ground = document.createElement("i");
      ground.className = "move-ground";
      ground.style.cssText = `${css};pointer-events:none;background:var(--thejase-color-brand)`;
      one(`[data-moves] .${part}`).prepend(ground);
      name(ground, `move-ground-${part}`);
      ground.style.viewTransitionClass = "move-ground";
    }
  };

  /* ---------------------------------------------------------------- the move */
  const glide = () => getComputedStyle(root).getPropertyValue("--thejase-ease-glide").match(/-?[\d.]+/g).map(Number);
  const SIDES = ["x", "y", "width", "height"];
  const boxAt = (from, to, at) => Object.fromEntries(SIDES.map((side) => [side, mix(from[side], to[side], at)]));
  const FLAT = [...new DOMMatrix().toFloat64Array()];
  /* Every group of the move is as large as the window, and only its outline and its pictures move in it, by clip-path, transform and opacity.
     A browser draws these without its main thread, all in one step. A width or a height would wait for a busy page, and the outline would run ahead of its box. */
  const draw = (from, to, stops, pairs) => {
    const tile = from.isTile ? from : to;
    const css = [];
    const track = (label, look) => css.push(`@keyframes ${label} { ${stops.map((at, i) => `${(i / (stops.length - 1) * 100).toFixed(3)}% { ${look(at)} }`).join("\n")} }`);
    const size = (which, name, { width, height }) => css.push(`::view-transition-${which}(${name}) { width: ${width.toFixed(2)}px; height: ${height.toFixed(2)}px }`);
    const { x, y } = tile.work ?? { x: 0, y: 0 };
    const turned = (at) => {
      const share = from === tile ? at : 1 - at;
      return tile.turn && share < 0.9995 ? new DOMMatrix().translate(x, y).multiply(new DOMMatrix(mixAll(tile.turn, FLAT, share))).translate(-x, -y) : new DOMMatrix();
    };
    const place = (box, natural, turn = new DOMMatrix()) => `transform: ${turn.translate(box.x, box.y).scale(box.width / natural.width, box.height / natural.height)}`;
    const cover = (box, natural) => {
      const scale = Math.max(box.width / natural.width, box.height / natural.height);
      const width = natural.width * scale;
      return { x: box.x + (box.width - width) / 2, y: box.y, width, height: natural.height * scale };
    };
    const edgeOf = (start, end, at) => {
      const box = boxAt(start, end, at);
      return outline(shapeAt(start, end, at)).map(([left, top]) => [box.x + left, box.y + top]);
    };

    track("tile-shape", (at) => polygon(edgeOf(from.color, to.color, at)));
    track("tile-stands", (at) => place(boxAt(from.color, to.color, at), tile.color));
    size(...(from === tile ? ["old", "tile-color"] : ["new", "tile-paper"]), tile.color);

    track("tile-logo", (at) => place(boxAt(from.logo, to.logo, at), to.logo));
    for (const which of ["old", "new"]) size(which, "tile-logo", to.logo);
    /* A logo that stands outside its tile comes in over the tile's edge, wherever that edge is by then. */
    track("tile-logo-edge", (at) => {
      const { x, y, width, height } = boxAt(from.color, to.color, at);
      return `clip-path: inset(${y.toFixed(2)}px calc(100% - ${(x + width).toFixed(2)}px) calc(100% - ${(y + height).toFixed(2)}px) ${x.toFixed(2)}px)`;
    });

    if (from.frame && to.frame) track("tile-frame-shape", (at) => polygon(edgeOf(from.frame, to.frame, at)));
    const page = from === tile ? to : from;
    for (const [i, { box, side, end, isFrame }] of page.onCard.entries()) {
      const label = `tile-on-${i}`;
      const [start, stop] = isFrame && from.frame && to.frame ? [from.frame, to.frame] : [from.color, to.color];
      const rests = page === to ? stop : start;
      const corner = ({ x, y, width, height }) => [side === "left" ? x : x + width, end === "top" ? y : y + height];
      track(label, (at) => {
        const [there, here] = [corner(boxAt(start, stop, at)), corner(rests)];
        return place({ ...box, x: box.x + there[0] - here[0], y: box.y + there[1] - here[1] }, box);
      });
      const [which, fades] = page === to ? ["new", "move-in calc(120 / 560 * var(--thejase-move-time)) calc(440 / 560 * var(--thejase-move-time))"] : ["old", "move-out calc(80 / 560 * var(--thejase-move-time))"];
      size(which, label, box);
      css.push(`::view-transition-image-pair(${label}) { animation: ${start === from.color ? "tile-shape" : "tile-frame-shape"} var(--thejase-move-time) linear both }`);
      css.push(`::view-transition-${which}(${label}) { animation: ${label} var(--thejase-move-time) linear both, ${fades} linear both }`);
    }
    if (from.work && to.work) {
      /* The picture may cross the cut corner of the card on its way, and shows only on the card. On a phone it has a frame of its own. */
      if (!from.frame || !to.frame) css.push("::view-transition-group(tile-work), ::view-transition-group(.tile-part) { animation: tile-shape var(--thejase-move-time) linear both }");
      const holds = [from, to].map(({ frame, color }) => frame ?? color);
      track("tile-work-shape", (at) => {
        const [held, inset, turn] = [boxAt(...holds, at), mix(from.inset, to.inset, at), turned(at)];
        const [left, top, right, bottom] = [held.x + inset, held.y + inset, held.x + held.width - inset, held.y + held.height - inset];
        return polygon(edgeOf(from.work, to.work, at).map(([x, y]) => {
          const point = turn.transformPoint({ x, y });
          const lean = Math.abs(point.x / point.w - x) + Math.abs(point.y / point.w - y);   // a leaning edge may reach over the space round it
          return [Math.min(Math.max(point.x / point.w, left - lean), right + lean), Math.min(Math.max(point.y / point.w, top - lean), bottom + lean)];
        }));
      });
      for (const [which, stands] of [["old", from], ["new", to]]) {
        track(`tile-work-${which}`, (at) => place(cover(boxAt(from.work, to.work, at), stands.work), stands.work, turned(at)));
        size(which, "tile-work", stands.work);
      }
      /* A piece that hangs over the picture goes to its place on the page. Its old and its new look keep one middle, and each stays as large as the picture that it comes from, so no word is stretched.
         Where the page has no such piece, it stays on the picture and goes with it. */
      const on = (stands, box, at) => {
        const under = cover(boxAt(from.work, to.work, at), stands.work);
        const scale = under.width / stands.work.width;
        return { x: under.x + (box.x - stands.work.x) * scale, y: under.y + (box.y - stands.work.y) * scale, width: box.width * scale, height: box.height * scale };
      };
      const middle = ({ x, y, width, height }) => [x + width / 2, y + height / 2];
      const moves = `calc(130 / 560 * var(--thejase-move-time)) calc(40 / 560 * var(--thejase-move-time)) both`;
      for (const [at, { box, end }] of pairs.entries()) {
        const label = `tile-part-${at}`;
        css.push(`::view-transition-image-pair(${label}) { animation: tile-work-shape var(--thejase-move-time) linear both }`);
        for (const [which, stands, own, fades] of [["old", from, box, "move-out"], ["new", to, end, "move-in"]]) {
          if (!own) continue;
          track(`${label}-${which}`, (at) => {
            const lies = on(stands, own, at);
            if (!end) return place(lies, own, turned(at));
            const [x, y] = mixAll(middle(box), middle(end), at);
            return place({ ...lies, x: x - lies.width / 2, y: y - lies.height / 2 }, own, turned(at));
          });
          size(which, label, own);
          css.push(`::view-transition-${which}(${label}) { animation: ${label}-${which} var(--thejase-move-time) linear both, ${fades} ${moves} }`);
        }
      }
    }
    const sheet = document.createElement("style");
    sheet.textContent = `::view-transition { --thejase-move-tile-ground: ${tile.ground} }\n${css.join("\n")}`;
    document.head.append(sheet);
    return sheet;
  };
  /* Where a bar of the browser covers the top, the moving picture starts higher than the page does. The header, which does not move, tells by how much. */
  const findSky = async (transition, foot, { sheet }) => {
    await transition.ready;
    const { transform } = getComputedStyle(root, "::view-transition-group(still-top)");
    if (transform?.startsWith("matrix")) sheet.insertRule(`::view-transition { --thejase-move-sky: ${(new DOMMatrix(transform).m42 - foot).toFixed(2)}px }`);
  };

  /* ---------------------------------------------------------------- the site goes on where the tile had it */
  const sheetSite = (tile) => one(".screen > .old-site", tile);
  /* What follows the scrolling has no time in seconds, and throws when it gets one. */
  const timed = ({ shadowRoot }) => shadowRoot?.getAnimations().filter(({ timeline }) => timeline === document.timeline) ?? [];
  const turnOf = (site) => {
    if (!site || px(getComputedStyle(site).getPropertyValue("--thejase-turn")) < 1) return null;
    const running = timed(site).map(({ currentTime }) => currentTime);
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
    for (const animation of timed(site)) {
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
    addEventListener("keydown", () => tile.classList.remove("by-hand"), { once: true, capture: true });   // the first key can come after the mouse has moved
    moving.then(() => {
      if (signal.aborted) return;
      addEventListener("pointermove", ({ movementX, movementY }) => { if (movementX || movementY) wake(); }, { signal });
      addEventListener("touchmove", wake, { signal, passive: true });
    });
  };

  /* ---------------------------------------------------------------- the table below the wall */
  /* One pass over the styles costs WebKit 54 ms with the table and 30 ms without it, and a page that comes back needs several. So a table below the window is away until the move back is over, and keeps its room. */
  let room;
  const putAway = ({ isBelow, height }) => {
    room?.remove();
    if (!isBelow) return;
    room = document.createElement("style");
    room.textContent = `.table { box-sizing: border-box; block-size: ${height}px !important; > * { display: none !important } }`;
    document.head.append(room);
  };
  const noteTable = () => {
    const { top, height } = one(".table").getBoundingClientRect();
    sessionStorage.setItem(TABLE, JSON.stringify({ isBelow: top > innerHeight, height, wide: innerWidth }));
  };
  if (here === 0) {
    const noted = read(TABLE);
    if (noted && !location.hash && read(NOTE)?.to === here && !matchMedia("(prefers-reduced-motion: reduce)").matches) putAway(noted);
    addEventListener("pagehide", ({ persisted }) => { if (persisted && read(NOTE)?.from === here) putAway(read(TABLE)); });
    /* First of all listeners, because the light looks for its things as soon as a page has no move. */
    addEventListener("pagereveal", ({ viewTransition }) => {
      if (!room?.isConnected) return;
      const isSeen = innerWidth !== read(TABLE).wide || one(".table").getBoundingClientRect().top < innerHeight;
      if (!viewTransition || isSeen) room.remove();
      else viewTransition.finished.catch(() => {}).then(() => room.remove());
    }, { capture: true });
  }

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
    undress();
    const stands = tile ? onWall(tile) : onPage();
    if (tile) noteTable();
    sessionStorage.setItem(NOTE, JSON.stringify({ from: here, to: there, stands: { ...stands, floats: stands.floats?.map(({ query, fades, nth, box }) => ({ query, fades, nth, box })) }, turn: tile && turnOf(sheetSite(tile)) }));
    if (!viewTransition) return;
    if (tile) dressTile(tile, true, stands);
    else {
      dressPage(stands);
      keepGrounds(stands);
    }
    viewTransition.finished.finally(undress).catch(() => {});
  });

  /** WebKit draws an animated clip-path in the thread of the page, so a slow first frame takes its time from the move. Chromium has a thread of its own for it. */
  const isWebKit = "GestureEvent" in window;
  const CALM_FRAME_MS = 40, CALM_FRAMES = 3, LONGEST_WAIT_MS = 700;
  const waitForCalm = () => {
    const moves = document.getAnimations().filter(({ effect }) => effect?.pseudoElement?.startsWith("::view-transition"));
    for (const one of moves) one.pause();
    const start = performance.now();
    let last = start, calm = 0;
    const look = () => requestAnimationFrame(() => {
      const now = performance.now();
      calm = now - last < CALM_FRAME_MS ? calm + 1 : 0;
      last = now;
      if (calm < CALM_FRAMES && now - start < LONGEST_WAIT_MS) return look();
      for (const one of moves) one.play();
    });
    look();
  };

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
    if (tile) land(tile, moving);
    const fits = note && note.from === came && note.to === here;
    if (fits && note.turn) goOn(note.turn);
    if (!viewTransition || isPlain) return;
    if (!fits) return;
    const stands = tile ? onWall(tile) : onPage();
    const stops = glide();   // before the parts get their names, or the browser works out the page once more
    const pairs = goesIn ? landings(note.stands, stands) : [];
    if (tile) dressTile(tile, false, stands);
    else dressPage(stands, pairs);
    const sheet = draw(note.stands, stands, stops, pairs);
    viewTransition.types.add("grow");
    if (isWebKit) viewTransition.ready.then(waitForCalm).catch(() => {});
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
    addEventListener("keydown", (event) => {
      if (event.key !== "Escape" || event.defaultPrevented) return;
      for (const site of sites) {
        if (!one(".fly:not([hidden], [popover])", site) || site.activeElement) continue;   // with the keyboard in it, the site does this itself, and a popover shuts by itself
        event.preventDefault();
        document.dispatchEvent(new PointerEvent("pointerdown"));
      }
    }, true);
  });
})();
