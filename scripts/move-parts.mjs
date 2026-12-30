/* Stops the move between a tile and its page at any moment, and says where each part stands.
   A part is measured four times: on the page that somebody leaves, in the first picture of the move, in the last one, and on the page that came. */

/** Runs in the page, before its own scripts. */
function watch() {

  const boxOf = (element) => {
    const { x, y, width, height } = element.getBoundingClientRect();
    return [x, y, width, height];
  };
  const radiusOf = (element) => parseFloat(getComputedStyle(element).borderTopLeftRadius) || 0;
  const inside = (frame, query) => [frame, ...[...frame.querySelectorAll("*")].map(({ shadowRoot }) => shadowRoot).filter(Boolean)].flatMap((from) => [...from.querySelectorAll(query)]);
  /** A shape inside a drawing belongs to the drawing. */
  const floatingIn = (screen, floats) => {
    const frame = screen.getBoundingClientRect();
    return inside(screen, "[part~=near]").filter((part) => !part.ownerSVGElement).flatMap((part) => {
      const query = floats.find((query) => part.matches(query));
      const box = boxOf(part);
      const isSeen = box[2] > 0 && box[0] < frame.right && box[1] < frame.bottom && box[0] + box[2] > frame.left && box[1] + box[3] > frame.top;
      const same = [...part.getRootNode().querySelectorAll(query ?? "*")];
      return isSeen ? [{ piece: same.length > 1 ? `${query} (${same.indexOf(part) + 1})` : query, box, group: [...part.part].find((name) => name.startsWith("move-"))?.replace("move", "tile-part") }] : [];
    });
  };
  const placesOf = (company, floats) => {
    const tile = document.querySelector(`.tile[data-brand="${company}"]`);
    if (tile) {
      const screen = tile.querySelector(".screen");
      return { color: boxOf(tile), logo: boxOf(tile.querySelector("svg")), work: boxOf(screen), floating: floatingIn(screen, floats), radius: { color: radiusOf(tile), work: radiusOf(screen) } };
    }
    const first = document.querySelector(".part.first");
    const [frame, edge, view] = [".frame", ".edge", ".frame > .window"].map((query) => first?.querySelector(query));
    if (!frame) return;
    const [[x, , width], [, top], [, y, , height]] = [frame, edge, frame].map(boxOf);
    const sheet = boxOf(document.querySelector(".sheet"));
    const isNarrow = getComputedStyle(first.querySelector(".ground")).display === "none";
    return {
      color: isNarrow ? boxOf(first.querySelector(".cap")) : [sheet[0], top, sheet[2], y + height - top],
      logo: boxOf(document.querySelector(".mast [data-logo] > svg")),
      work: view && boxOf(view),
      frame: [x, top, width, y + height - top],
      radius: { color: radiusOf(first.querySelector(".cap")), work: radiusOf(view ?? edge) },
    };
  };

  const pseudo = (kind, name) => getComputedStyle(document.documentElement, `::view-transition-${kind}(${name})`);
  const rectOf = (which, name) => {
    const [group, own] = [pseudo("group", name), pseudo(which, name)];
    const matrix = new DOMMatrix(group.transform).multiply(new DOMMatrix(own.transform));
    const [width, height] = [parseFloat(own.width), parseFloat(own.height)];
    const corners = [[0, 0], [width, 0], [width, height], [0, height]].map(([x, y]) => matrix.transformPoint({ x, y })).map(({ x, y, w }) => [x / w, y / w]);
    const [xs, ys] = [corners.map(([x]) => x), corners.map(([, y]) => y)];
    return [Math.min(...xs), Math.min(...ys), Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)];
  };
  const groupOf = (name) => {
    const clip = [pseudo("image-pair", name).clipPath, pseudo("old", name).clipPath, pseudo("new", name).clipPath].find((path) => path.startsWith("polygon"));
    return { box: rectOf(pseudo("old", name).display === "none" ? "new" : "old", name), incoming: rectOf("new", name), strengths: ["group", "old", "new"].map((kind) => Number(pseudo(kind, name).opacity)), clip, arrives: lever.moving().some(({ effect }) => effect.pseudoElement === `::view-transition-new(${name})`), isWhole: parseFloat(pseudo("group", name).width) === innerWidth };
  };
  const lever = window._lever = { boxOf, placesOf, groupOf };
  lever.names = () => [...new Set(document.getAnimations().map(({ effect }) => effect?.pseudoElement?.match(/^::view-transition-(?:group|image-pair|old|new)\((.+)\)$/)?.[1]).filter(Boolean))];
  /** What the animations of the move change. The browser draws a transform, an outline and a strength without its main thread, and a size it does not. */
  lever.changes = () => Object.fromEntries(lever.moving().map(({ animationName, effect }) => [animationName, [...new Set(effect.getKeyframes().flatMap((frame) => Object.keys(frame)))].filter((key) => !["offset", "computedOffset", "easing", "composite"].includes(key))]));
  /** Names that would stay behind and join the next move. */
  lever.left = () => [
    ...[...document.querySelectorAll("[style*=view-transition-name]:not([data-still])")].map(({ className }) => className),
    ...[...document.querySelectorAll("#move-color, #move-names")].map(({ id }) => id),
    ...inside(document, "[part*=move-]").map((part) => part.part.value),
  ];
  lever.moving = () => document.getAnimations().filter(({ effect }) => effect?.pseudoElement?.startsWith("::view-transition"));
  lever.set = (share) => {
    for (const part of lever.held) part.currentTime = share * lever.length;
  };
  /* Asked at each event, because a page that was loaded ahead ran this before the press. */
  const asked = () => JSON.parse(sessionStorage.getItem("lever") ?? "null");
  addEventListener("click", () => { lever.pressed = performance.timeOrigin + performance.now(); }, true);
  addEventListener("load", () => addEventListener("pageswap", () => {
    const ask = asked();
    if (ask) sessionStorage.setItem("lever-left", JSON.stringify({ places: placesOf(ask.company, ask.floats), pressed: lever.pressed, at: performance.timeOrigin + performance.now() }));
  }));
  addEventListener("pagereveal", async ({ viewTransition }) => {
    const ask = asked();
    if (!ask) return;
    lever.came = performance.timeOrigin + performance.now();
    if (!viewTransition) { lever.state = "no move"; return; }
    if (ask.isFree) return;
    try { await viewTransition.ready; } catch (fault) { lever.state = `skipped: ${fault.message}`; return; }
    lever.held = document.getAnimations().filter((part) => part.timeline === document.timeline && (part.effect?.pseudoElement?.startsWith("::view-transition") || part instanceof CSSAnimation));
    for (const part of lever.held) part.pause();
    lever.length = Math.max(...lever.moving().map(({ effect }) => effect.getComputedTiming().endTime));
    lever.transition = viewTransition;
    lever.types = [...viewTransition.types];
    lever.set(0);
    lever.landing = Object.fromEntries(inside(document, "[part*=move-]").map((part) => [[...part.part].find((name) => name.startsWith("move-")).slice(5), part]));
    lever.state = "held";
  });
}

export const floatsOf = (page) => page.evaluate(() => Object.fromEntries([...document.querySelectorAll(".tile[data-brand]")].map((tile) => [tile.dataset.brand, JSON.parse(tile.querySelector("[data-parallax-parts]")?.dataset.parallaxParts ?? "[]").map(([query]) => query)])));

export const prepare = (page) => page.addInitScript(watch);

/** A place in the tile that nothing else covers, a third of the way in, so the picture leans. */
const pressPoint = (page, company, [across, down] = [0.7, 0.35]) => page.locator(`.tile[data-brand="${company}"]`).evaluate((tile, [across, down]) => {
  const { x, y, width, height } = tile.getBoundingClientRect();
  return [Math.round(x + width * across), Math.round(y + height * down)];
}, [across, down]);

export async function pressTile(page, company, floats, { opens = true, wait = 1800, shot, point } = {}) {
  await page.locator(`.tile[data-brand="${company}"]`).scrollIntoViewIfNeeded();
  await page.mouse.move(2, 2);
  const at = await pressPoint(page, company, point);
  if (opens) {
    await page.mouse.move(at[0] - 6, at[1] - 4);
    await page.mouse.move(...at, { steps: 4 });
    await page.waitForTimeout(wait);
  }
  await page.evaluate(({ company, floats }) => sessionStorage.setItem("lever", JSON.stringify({ company, floats })), { company, floats });
  /* A finger rests on the button for a moment, and the tile answers to that. What stands there then is the last that somebody sees. */
  await page.mouse.move(...at);
  await page.mouse.down();
  if (opens) await page.waitForTimeout(250);
  const live = await page.evaluate(([company, floats]) => _lever.placesOf(company, floats), [company, floats]);
  const picture = shot && (await page.screenshot());
  await page.mouse.up();
  return { live, picture };
}

export async function pressBack(page, company, floats, { shot } = {}) {
  await page.evaluate(({ company, floats }) => sessionStorage.setItem("lever", JSON.stringify({ company, floats })), { company, floats });
  const live = await page.evaluate(([company, floats]) => _lever.placesOf(company, floats), [company, floats]);
  const picture = shot && (await page.screenshot());
  const { x, y, width, height } = await page.locator("[data-wall]").first().boundingBox();
  await page.mouse.click(x + width / 2, y + height / 2);
  return { live, picture };
}

export async function held(page, address) {
  await page.waitForURL((url) => url.pathname === address, { timeout: 30_000 });
  await page.waitForFunction(() => window._lever?.state, undefined, { timeout: 30_000 });
  return page.evaluate(() => _lever.state);
}

export const cornerOf = (clip, [, , width]) => {
  const points = [...clip.matchAll(/(-?[\d.]+)px (-?[\d.]+)px/g)].map(([, x, y]) => [Number(x), Number(y)]);
  if (!points.length) return null;
  const top = Math.min(...points.map(([, y]) => y));
  const left = Math.min(...points.map(([x]) => x));
  const [onTop, onLeft] = [points.filter(([, y]) => y - top < 0.15), points.filter(([x]) => x - left < 0.15)];
  return { top, left, right: width - Math.max(...points.map(([x]) => x)), bottom: Math.max(...points.map(([, y]) => y)), radius: [Math.min(...onTop.map(([x]) => x)) - left, Math.min(...onLeft.map(([, y]) => y)) - top].reduce((a, b) => Math.min(a, b)) };
};

export const readAt = (page, share) => page.evaluate(async (share) => {
  _lever.set(share);
  await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
  const names = _lever.names();
  return { names, groups: Object.fromEntries(names.map((name) => [name, _lever.groupOf(name)])) };
}, share);

/** Lets the move end, and gives the places on the page in that moment. After it the page may begin a story of its own. */
export const settle = (page, company, floats) => page.evaluate(async ([company, floats]) => {
  sessionStorage.removeItem("lever");
  for (const part of _lever.held) part.effect.pseudoElement?.startsWith("::view-transition") ? part.finish() : part.play();
  _lever.transition.skipTransition();
  await _lever.transition.finished;
  const landed = Object.fromEntries(Object.entries(_lever.landing).map(([at, part]) => [`tile-part-${at}`, _lever.boxOf(part)]));
  return { ..._lever.placesOf(company, floats), landed };
}, [company, floats]);

export const jump = (a, b) => {
  if (!a || !b) return null;
  const edges = ([x, y, width, height]) => [x, y, x + width, y + height];
  const [from, to] = [edges(a), edges(b)];
  return Math.max(...from.map((edge, at) => Math.abs(edge - to[at])));
};
