import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { test } from "node:test";
import sharp from "sharp";
import { flat, lightOf, lum } from "../src/light/light-of.ts";
import { colorOf, contrast, cssOf, hexOf, inkIn, inksOf, printed, sceneOf, toLab, TURNS_AT } from "../src/site/ink.ts";

const ROOT = path.join(import.meta.dirname, "..");
const read = (file) => readFileSync(path.join(ROOT, file), "utf8");
const tokens = read("src/styles/thejase/tokens.css"), paper = read("src/styles/materials/paper.css"), brands = read("src/site/brands.ts"), tile = read("src/components/wall/Tile.astro");
const COMPANIES = [...brands.matchAll(/\{ color: "(#[0-9a-f]{6})"/g)].map(([, color]) => color);

/** What the page paints with this text of the tokens: the paper of the body, and each logo at rest. It fails where one of them has a number of its own. */
function painted({ tokens, paper, brands, tile }) {
  const [, body] = /body:not\(\.company\) \{ background: ([^}]*)\}/.exec(paper) ?? [];
  assert.match(body ?? "", /var\(--thejase-color-background\)\s*$/, "the paper has a color of its own");
  assert.match(brands, /const scene = sceneOf\(tokens\);/, "the ink reads another cloth than tokens.css");
  assert.match(brands, /--thejase-color-print: \$\{cssOf\(inksOf\(colorOf\(color\), scene\)\)\};/, "the ink has a color of its own");
  assert.match(tile, /--thejase-ink: printed; > \.company-logo \{ color: var\(--thejase-color-print\) \}/, "a logo at rest has a color of its own");
  const scene = sceneOf(tokens);
  return { paper: hexOf(scene.cloth), inks: COMPANIES.map((company) => cssOf(inksOf(colorOf(company), scene))) };
}
const site = { tokens, paper, brands, tile };
const withTone = (tone) => ({ ...site, tokens: tokens.replace(/(--thejase-color-background: )#[0-9a-f]{6}/, `$1${tone}`) });

test("one tone changes the paper and every ink that needs its contrast", () => {
  const now = painted(site), other = painted(withTone("#c9a77a"));
  assert.notEqual(now.paper, other.paper);
  assert.equal(COMPANIES.length, 15);
  const changed = COMPANIES.filter((_, at) => now.inks[at] !== other.inks[at]).length;
  assert.ok(changed > 10, `only ${changed} of 15 inks follow the cloth`);
});
for (const [what, broken, says] of [
  ["a paper with its own number", { paper: paper.replace(/(body:not\(\.company\) \{ background: [^}]*)var\(--thejase-color-background\)/, "$1#f7e3ca") }, /the paper has a color of its own/],
  ["an ink with its own cloth", { brands: brands.replace("sceneOf(tokens)", 'sceneOf("--thejase-color-background: #f7e3ca;")') }, /the ink reads another cloth/],
  ["an ink with its own number", { brands: brands.replace("${cssOf(inksOf(colorOf(color), scene))}", "#06562e") }, /the ink has a color of its own/],
  ["a logo with its own number", { tile: tile.replace("color: var(--thejase-color-print)", "color: #06562e") }, /a logo at rest has a color of its own/],
]) test(`red: ${what}`, () => { assert.throws(() => painted({ ...site, ...broken }), says); });

/** How high the sun stands and on which side, 0 at noon. Good to half a degree, and a test of colors needs no more. */
const sunOf = (day, latitude, hour) => {
  const turn = Math.PI / 180, tilt = 23.44 * turn * Math.sin((2 * Math.PI * (284 + day)) / 365), at = (hour - 12) * 15 * turn, place = latitude * turn;
  return { height: Math.asin(Math.sin(place) * Math.sin(tilt) + Math.cos(place) * Math.cos(tilt) * Math.cos(at)) / turn, side: Math.atan2(Math.cos(tilt) * Math.sin(at), Math.sin(place) * Math.cos(tilt) * Math.cos(at) - Math.cos(place) * Math.sin(tilt)) / turn };
};
const DAYS = [80, 172, 266, 355], LATITUDES = [0, 40, 60], STEPS = 72;   // the two equinoxes and the two solstices, every 20 minutes
const DUSK = Array.from({ length: 900 }, (_, i) => ({ height: 20 - i / 20, side: 100 }));   // a dusk from 20 degrees over the horizon to 25 under it. A minute moves the sun by a quarter of a degree at most
const everySun = () => [...DAYS.flatMap((day) => LATITUDES.flatMap((latitude) => Array.from({ length: STEPS }, (_, step) => sunOf(day, latitude, step / 3)))), ...DUSK];
/** The light of a sun on the page, far from the lamp and right under it, and the cloth at its darkest and brightest place. */
function sceneAt(sun, { cloth, darkest }) {
  const light = lightOf({ is: sun.height < -1.5 ? "night" : "day", sun }), at = (far) => Math.min(1, lum(flat(light, far)) * light.level), far = at(), near = at(0);
  const left = Math.min(1, Math.max(0, (sun.height + 2) / 6)), fade = left * left * (3 - 2 * left);   // the light from the top left goes out from 4 degrees over the horizon to 2 under it
  return { far, isNight: far < TURNS_AT, cloths: [cloth.map((part, at) => (part + (darkest[at] - part) * fade) * far), cloth.map((part) => part * near)] };
}
const hueOf = (color) => { const [, a, z] = toLab(color); return { strength: Math.hypot(a, z), hue: (Math.atan2(z, a) * 180) / Math.PI }; };
const turnOf = (one, other) => Math.abs(((hueOf(other).hue - hueOf(one).hue + 540) % 360) - 180);
const MOST_TURN = 10;   // degrees of hue, with the small tint that the light from the top left has by day

/** The least contrast and the largest turn of hue of one company over all suns. */
function throughTheDays(company, inksFor) {
  const scene = sceneOf(tokens), inks = inksFor(colorOf(company), scene), found = { contrast: 99, turn: 0 };
  for (const sun of everySun()) {
    const { far, isNight, cloths } = sceneAt(sun, scene), ink = inkIn(inks, [far, far, far], isNight);
    for (const cloth of cloths) found.contrast = Math.min(found.contrast, contrast(printed(ink, cloth), cloth));
    if (hueOf(colorOf(company)).strength > 0.02 && hueOf(ink).strength > 0.02) found.turn = Math.max(found.turn, turnOf(colorOf(company), ink));
  }
  return found;
}
test("each logo keeps 3 to 1 and its hue, every 20 minutes of four days at three latitudes and all through a dusk", (t) => {
  const all = COMPANIES.map((company) => ({ company, ...throughTheDays(company, inksOf) }));
  t.diagnostic(`${everySun().length} suns, least contrast ${Math.min(...all.map((one) => one.contrast)).toFixed(2)}, most turn ${Math.max(...all.map((one) => one.turn)).toFixed(1)}`);
  for (const { company, contrast, turn } of all) { assert.ok(contrast >= 3, `${company} has ${contrast.toFixed(2)} to 1`); assert.ok(turn <= MOST_TURN, `${company} turns by ${turn.toFixed(1)} degrees`); }
});
test("red: the ink of the day falls under 3 to 1 at night", () => assert.ok(throughTheDays("#05ce78", (company, scene) => { const inks = inksOf(company, scene), none = [0, 0, 0]; return { ...inks, night: { of: inks.day, more: none } }; }).contrast < 3));
test("a logo changes smoothly with the light, and turns once", () => {
  const scene = sceneOf(tokens);
  for (const company of COMPANIES) {
    const inks = inksOf(colorOf(company), scene), steps = DUSK.map((sun) => { const { far, isNight } = sceneAt(sun, scene); return { isNight, light: toLab(inkIn(inks, [far, far, far], isNight))[0] }; });
    const jumps = steps.slice(1).filter((step, at) => Math.abs(step.light - steps[at].light) > 0.03);
    assert.equal(jumps.length, 1, `${company} jumps ${jumps.length} times`);
    assert.equal(steps.filter((step, at) => at && step.isNight !== steps[at - 1].isNight).length, 1);
  }
});
/* A second place that works out colors would sooner or later differ from the first. These numbers of OKLab stand in each such place. */
const colorFiles = (files) => Object.entries(files).filter(([, text]) => /0?\.4122214708/.test(text)).map(([file]) => file);
const sources = Object.fromEntries(readdirSync(path.join(ROOT, "src"), { recursive: true }).filter((file) => /\.(?:[jt]s|mjs|astro)$/.test(file)).map((file) => [`src/${file}`, read(`src/${file}`)]));
test("one file works out the ink, and a second one fails", () => {
  assert.deepEqual(colorFiles(sources), ["src/site/ink.ts"]);
  assert.equal(colorFiles({ ...sources, "src/wall/second.ts": "const l = 0.4122214708 * r;" }).length, 2);
});

const alphaOf = async (file) => { const { data, info } = await sharp(path.join(ROOT, `src/assets/paper/${file}`)).ensureAlpha().raw().toBuffer({ resolveWithObject: true }); return Float32Array.from({ length: info.width * info.height }, (_, i) => data[i * info.channels + 3]); };
/** How well the raised threads of the ink lie on the light threads of the paper: 1 is all of them, 0 is chance. */
const together = (pores, warp, weft) => {
  const size = warp.length, high = Float32Array.from(pores, (_, i) => warp[i % size] * weft[Math.floor(i / size)]), mean = (list) => list.reduce((sum, v) => sum + v, 0) / list.length, [a, b] = [mean(pores), mean(high)];
  let both = 0, one = 0, other = 0;
  pores.forEach((v, i) => { both -= (v - a) * (high[i] - b); one += (v - a) ** 2; other += (high[i] - b) ** 2; });
  return both / Math.sqrt(one * other);
};
test("the threads of the paper and of the ink come from one weave", async () => {
  const [pores, warp, weft] = await Promise.all(["cloth.avif", "cloth-warp.webp", "cloth-weft.webp"].map(alphaOf));
  assert.equal(pores.length, warp.length * weft.length);
  assert.ok(together(pores, warp, weft) > 0.45, `${together(pores, warp, weft)}`);
  const beside = [...warp.slice(3), ...warp.slice(0, 3)];
  assert.ok(together(pores, beside, weft) < 0.25, `red: threads that lie half a thread apart, ${together(pores, beside, weft)}`);
  const sizes = [...tokens.matchAll(/--thejase-paper-(?:grain-cloth|weave): ([^;]*)/g)].map(([, layers]) => layers.match(/256px/g)?.length);
  assert.deepEqual(sizes, [1, 2], "the paper and both strips have the same size on the page");
});

/* The cloth is the largest paint of the home page. Without the early start it came more than a second later on a slow phone. */
test("the home page asks for the cloth before it reads the CSS", { skip: !existsSync(path.join(ROOT, "dist/index.html")) && "there is no build" }, () => {
  const home = read("dist/index.html"), cloth = home.match(/--thejase-paper-grain-cloth: ?url\("?([^")]+)/)?.[1];
  assert.ok(cloth && home.slice(0, home.indexOf("<style")).includes(`<link rel="preload" href="${cloth}" as="image"`), `no early start for ${cloth}`);
});
