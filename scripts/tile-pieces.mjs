import { readFileSync } from "node:fs";

const MEASURE = readFileSync(new URL("../src/scripts/materials/room.js", import.meta.url), "utf8").replace("export function", "window.measurePart = function");
export const POINTERS = [[0, 0], [-1, -1], [1, -1], [-1, 1], [1, 1]];
export const MOMENTS = [0, 0.25, 0.5, 0.75, 1];

export async function openStillTiles(page) {
  await page.addScriptTag({ content: `{ ${MEASURE} }` });
  await page.evaluate(async () => {
    const still = "*, *::before, *::after { transition: none !important; animation: none !important }";
    const sheet = document.createElement("style");
    sheet.textContent = `${still} .tile > a::before { pointer-events: none !important } .tile .face, .tile .face * { pointer-events: auto !important }`;
    document.head.append(sheet);
    for (const tile of document.querySelectorAll(".tile[data-brand]")) {
      const root = tile.querySelector(".old-site, .screen > *").shadowRoot;
      const own = document.createElement("style");
      own.textContent = `${still} * { pointer-events: auto !important }`;
      root.append(own);
      for (const node of root.querySelectorAll("[inert]")) node.removeAttribute("inert");
      for (const [query, level, names] of JSON.parse(tile.querySelector("[data-parallax-parts]").dataset.parallaxParts))
        for (const part of root.querySelectorAll(query)) {
          part.part.add(...names.split(" "));
          part.style.setProperty("--thejase-parallax-level", level);
        }
      tile.classList.add("held");
      tile.querySelector(":scope > a").classList.add("is-pulled");
    }
    for (const image of document.images) image.loading = "eager";
    await document.fonts.ready;
  });
}

export const setTiles = (page, { pointer = [0, 0], moment = 1 }) => page.evaluate(([[x, y], turn]) => {
  for (const tile of document.querySelectorAll(".tile[data-brand]")) {
    const root = tile.querySelector(".old-site, .screen > *").shadowRoot;
    const layer = tile.querySelector(".screen");
    const parts = [...root.querySelectorAll("[part~=near], [part~=under]")];
    for (const part of parts) part.style.setProperty("--thejase-pull", "0");
    for (const part of parts) window.measurePart(part, layer);
    for (const node of [tile, ...parts]) {
      node.style.setProperty("--thejase-pull", "1");
      node.style.setProperty("--thejase-light-x", x);
      node.style.setProperty("--thejase-light-y", y);
    }
    tile.querySelector(".face").style.setProperty("--thejase-turn", turn, "important");
  }
}, [pointer, moment]);

export const faultsNow = (page, { everySide = false, checkCovered = false } = {}) => page.evaluate(({ everySide, checkCovered }) => {
  const AIR = 2, SLACK = 1.2;
  const pen = document.createElement("canvas").getContext("2d");
  const inks = (window.inks ??= new Map());
  /* The box of the letters themselves. The box of a line is taller. */
  const inkOf = (text, style) => {
    const font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
    const key = `${font}|${text}`;
    if (!inks.has(key)) {
      pen.font = font;
      const { actualBoundingBoxAscent: up, actualBoundingBoxDescent: down, fontBoundingBoxAscent: ascent, fontBoundingBoxDescent: descent } = pen.measureText(text);
      inks.set(key, { top: (ascent - up) / (ascent + descent), bottom: (descent - down) / (ascent + descent) });
    }
    return inks.get(key);
  };
  const meet = (a, b) => ({ left: Math.max(a.left, b.left), top: Math.max(a.top, b.top), right: Math.min(a.right, b.right), bottom: Math.min(a.bottom, b.bottom) });
  const isSeen = ({ left, top, right, bottom }) => right - left > SLACK && bottom - top > SLACK;
  const isWhole = (box, clip) => box.left >= clip.left - SLACK && box.top >= clip.top - SLACK && box.right <= clip.right + SLACK && box.bottom <= clip.bottom + SLACK;

  const seenShapesOf = (drawing, clip) => [...drawing.querySelectorAll("path, polygon, rect, circle")].map((shape) => shape.getBoundingClientRect()).filter((shape) => isSeen(meet(shape, clip)));

  const lookAt = (tile) => {
    const found = new Set();
    const screen = tile.querySelector(".screen");
    const root = screen.firstElementChild.shadowRoot;
    const frame = screen.getBoundingClientRect();
    const facts = new Map();
    const factsOf = (node) => {
      if (facts.has(node)) return facts.get(node);
      const style = getComputedStyle(node);
      const above = node.parentElement ? factsOf(node.parentElement) : { clip: frame, shown: 1 };
      const own = node.getBoundingClientRect();
      const mine = { style, shown: style.visibility === "hidden" ? 0 : above.shown * Number(style.opacity), own, clip: /visible/.test(style.overflowX) ? above.clip : meet(above.clip, own), above: above.clip };
      facts.set(node, mine);
      return mine;
    };
    const blocks = new Map();
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
      const text = walker.currentNode, said = text.data.trim();
      const parent = text.parentElement;
      if (!said || !parent || parent.closest("style, script, svg title")) continue;
      const { style, clip, shown } = factsOf(parent);
      if (shown < 0.05 || /^rgba\(.*, 0\)$/.test(style.color)) continue;
      const range = document.createRange();
      range.selectNodeContents(text);
      const ink = inkOf(said, style);
      const lines = [...range.getClientRects()].filter(({ width, height }) => width > 1 && height > 1).map(({ left, right, top, bottom, height }) => ({ left, right, top: top + ink.top * height, bottom: bottom - ink.bottom * height }));
      let block = parent;
      while (getComputedStyle(block).display.startsWith("inline") && block.parentElement) block = block.parentElement;
      if (!blocks.has(block)) blocks.set(block, []);
      for (const line of lines) blocks.get(block).push({ line, clip, parent, said });
    }
    const pieces = [];
    for (const parts of blocks.values()) {
      const seen = parts.filter(({ line, clip }) => isSeen(meet(line, clip)));
      if (!seen.length) continue;
      const cut = parts.find(({ line, clip }) => !isWhole(line, clip));
      if (cut) found.add(`"${parts.map(({ said }) => said).filter((said, at, all) => all.indexOf(said) === at).join(" ")}" is cut`);
      for (const { line, parent, said } of seen) pieces.push({ box: line, node: parent, name: `"${said}"` });
    }
    for (const node of root.querySelectorAll("*")) {
      if (node.matches("svg *, style, img, video, source, .cur, .hand, .hand *")) continue;
      const { style, own, above, shown } = factsOf(node);
      if (shown < 0.05 || own.width < 10 || own.height < 8 || !isSeen(meet(own, above))) continue;
      const isNear = node.matches("[part~=casts], [part~=shape]");
      const isPicture = node.querySelector("img, video") || own.width > frame.width * 0.95 || (node.matches("svg") && own.width * own.height > frame.width * frame.height * 0.4);
      const isPiece = node.matches("svg") || isNear || style.boxShadow !== "none" || parseFloat(style.borderRadius) > 0 || (parseFloat(style.borderTopWidth) > 0 && parseFloat(style.borderLeftWidth) > 0);
      if (!isPiece || (isPicture && !isNear)) continue;
      const name = node.matches("svg") ? `the drawing in .${node.parentElement.className || node.parentElement.localName}` : `the box .${node.className || node.localName}`;
      const parts = node.matches("svg") && !isWhole(own, above) ? seenShapesOf(node, above) : [own];
      if (parts.some((part) => !isWhole(part, above))) found.add(`${name} is cut`);
      else if (isNear && !isWhole({ left: own.left - AIR, top: own.top - AIR, right: own.right + AIR, bottom: own.bottom + AIR }, above)) found.add(`${name} has no air for its shade`);
      pieces.push({ box: meet(own, above), node, name, isGround: !node.matches("svg") && !isNear });
    }
    for (const [at, one] of pieces.entries()) for (const other of pieces.slice(at + 1)) {
      if (one.node.contains(other.node) || other.node.contains(one.node) || one.isGround || other.isGround) continue;
      const both = meet(one.box, other.box);
      const isInside = [one, other].some(({ box }) => isWhole(box, both));
      if (isSeen(both) && !(isInside && [one, other].some(({ node }) => node.matches("[part~=casts], [part~=shape]")))) found.add(`${one.name} and ${other.name} stand on each other`);
    }
    const tall = tile.getBoundingClientRect().height;
    if (tall > 200 && frame.height < tall * 0.3) found.add(`the picture is a strip in a tall tile`);
    if (!pieces.length && ![...root.querySelectorAll("img, svg")].some((node) => factsOf(node).shown >= 0.05 && isSeen(meet(node.getBoundingClientRect(), factsOf(node).above)))) found.add("the picture is an empty hole");
    if (checkCovered) {
      const middle = (frame.top + frame.bottom) / 2 + scrollY - innerHeight / 2;
      scrollTo({ top: middle, behavior: "instant" });
      const moved = frame.top - screen.getBoundingClientRect().top;
      for (const { box, node, name } of pieces.filter(({ isGround }) => !isGround)) for (const part of [0.1, 0.5, 0.9]) {
        const [x, y] = [box.left + (box.right - box.left) * part, (box.top + box.bottom) / 2 - moved];
        if (y < 1 || y > innerHeight - 1) continue;
        for (const over of root.elementsFromPoint(x, y)) {
          if (over.getRootNode() !== root) break;
          if (over === node || over.contains(node) || node.contains(over)) break;
          if (factsOf(over).shown < 0.5) continue;
          const style = getComputedStyle(over);
          if (!over.closest("svg") && (over.matches("img, video") || !/^(rgba\(.*, 0(\.[0-4]\d*)?\)|transparent)$/.test(style.backgroundColor))) { found.add(`${name} is covered by .${over.className || over.localName}`); break; }
        }
      }
    }
    return [...found];
  };

  const all = [];
  for (const tile of document.querySelectorAll(".tile[data-brand]")) {
    const from = tile.dataset.from;
    delete tile.dataset.from;
    const others = everySide ? getComputedStyle(tile.querySelector(".face")).getPropertyValue("--thejase-tile-sides").trim().split(/\s+/).slice(1) : [];
    for (const side of [from, ...others]) {
      if (side) tile.dataset.from = side;
      else delete tile.dataset.from;
      const { width, height } = tile.querySelector(".screen").firstElementChild.getBoundingClientRect();
      const { offsetWidth, offsetHeight } = tile.querySelector(".screen");
      if (width && height) all.push({ brand: tile.dataset.brand, side: side ?? "first", size: `${offsetWidth}x${offsetHeight}`, faults: lookAt(tile) });
    }
    if (from) tile.dataset.from = from;
    else delete tile.dataset.from;
  }
  return all;
}, { everySide, checkCovered });
