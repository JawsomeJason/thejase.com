const KEY = "look", OPEN = "look:open", NAME = "--thejase-";
const HEX = /^#[0-9a-f]{6}$/;

/** Two options had another name in 2026. A link that somebody shared, and a tab that is still open, may have it. */
const EARLIER = { "parallax-reach": "stack-reach", "foiled-shine": "finish-shine" };
const nameNow = (name) => NAME + (EARLIER[name.slice(NAME.length)] ?? name.slice(NAME.length));

export function allows(name, value) {
  const one = Object.hasOwn(PLAYABLE, name) && PLAYABLE[name];
  if (!one) return false;
  if (one.values) return Object.hasOwn(one.values, value) || Boolean(one.allowsOwnColor && HEX.test(value));
  return /^\d+(?:\.\d+)?$/.test(value) && Number(value) >= one.min && Number(value) <= one.max;
}
export const firstOf = (name) => String(PLAYABLE[name].first);
const WITH_UNIT = new Set(["ms", "deg"]);
export const cssValueOf = (name, value) => PLAYABLE[name].values?.[value] ?? (WITH_UNIT.has(PLAYABLE[name].unit) ? `${value}${PLAYABLE[name].unit}` : value);
const choiceFromCss = (name, css) => {
  const { values, unit } = PLAYABLE[name] ?? {};
  return values ? Object.keys(values).find((key) => values[key] === css) ?? css : WITH_UNIT.has(unit) ? css.replace(unit, "") : css;
};
const allowedChanges = (pairs) => Object.fromEntries(pairs.filter(([name, value]) => allows(name, value) && value !== firstOf(name)));

export const readCss = (css) => allowedChanges([...css.matchAll(/(--[\w-]+):([^;}]+)/g)].map(([, name, css]) => [nameNow(name), choiceFromCss(nameNow(name), css)]));
export function cssOf(look) {
  const rule = (isMotion) => Object.entries(look).filter(([name]) => Boolean(PLAYABLE[name].motion) === isMotion).map(([name, value]) => `${name}:${cssValueOf(name, value)}`).join(";");
  const [still, moving] = [rule(false), rule(true)];
  return `${still && `:root{${still}}`}${moving && `@media (prefers-reduced-motion:no-preference){:root{${moving}}}`}`;
}
export const readLink = (text) => allowedChanges(text.split(",").map((pair) => { const at = pair.indexOf(":"); return [nameNow(NAME + pair.slice(0, at)), pair.slice(at + 1)]; }));
export const linkOf = (look) => Object.entries(look).map(([name, value]) => `${name.slice(NAME.length)}:${value}`).join(",");

const now = () => readCss(sessionStorage.getItem(KEY) ?? "");
function keep(look) {
  const css = cssOf(look);
  if (css) sessionStorage.setItem(KEY, css);
  else sessionStorage.removeItem(KEY);
  let sheet = document.getElementById(KEY);
  if (!sheet) document.head.append(sheet = Object.assign(document.createElement("style"), { id: KEY }));
  sheet.textContent = css;
  dispatchEvent(new Event("look"));
}

function bytesOf(color) {
  const spot = new OffscreenCanvas(1, 1).getContext("2d");
  spot.fillStyle = color;
  spot.fillRect(0, 0, 1, 1);
  return [...spot.getImageData(0, 0, 1, 1).data].slice(0, 3);
}
const hexOf = (color) => `#${bytesOf(color).map((byte) => byte.toString(16).padStart(2, "0")).join("")}`;
function luminanceOf(color) {
  const [r, g, b] = bytesOf(color).map((byte) => (byte / 255 <= 0.04045 ? byte / 255 / 12.92 : ((byte / 255 + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
export function faultOf(bright) {
  const against = (other) => (Math.max(bright, other) + 0.05) / (Math.min(bright, other) + 0.05), light = Math.cbrt(bright);
  const TEXT = 0.008, GRAY_TEXT = 0.1001, GREEN = 0.2502;
  if (against(TEXT) < 4.5) return "tooDark";
  if (light < 0.62) return "darkShades";
  if (against(GRAY_TEXT) < 4.5) return "grayText";
  if (against(GREEN) < 2.6) return "greenLogos";
  if (light > 0.975) return "almostWhite";
}

export function bind(panel) {
  const find = (query) => panel.querySelector(query), all = (query) => [...panel.querySelectorAll(query)];
  const about = find(".about"), code = find(".property"), says = find(".says"), warns = find(".warns"), link = find(".link");
  const ranges = all("input[type=range]:not([data-mix])"), mixes = all("[data-mix]");
  const wordsFor = ({ dataset, value }) => JSON.parse(dataset.stands).find(([most]) => value <= most)[1];
  const mixed = () => hexOf(`oklch(${mixes.map(({ value }) => value).join(" ")})`);
  const valueOf = (input) => (input.value === "own" ? mixed() : input.value);

  const showRange = (range) => {
    const text = `${wordsFor(range)}, ${range.dataset.unit === "%" ? Math.round(range.value * 100) : range.value}${range.dataset.unit ? ` ${range.dataset.unit}` : ""}`;
    range.setAttribute("aria-valuetext", text);
    range.closest(".range").querySelector("output").textContent = text;
  };
  const showMix = (color) => {
    const own = find('input[value="own"]'), isOwn = own.checked;
    own.nextElementSibling.style.background = color;
    warns.textContent = (isOwn && panel.dataset[faultOf(luminanceOf(color)) ?? ""]) || "";
  };
  const setSlidersFrom = (color) => {
    if (color === mixed()) return;
    const probe = Object.assign(document.createElement("i"), { hidden: true });
    probe.style.forcedColorAdjust = "none";
    probe.style.color = `oklch(from ${color} l c h)`;
    panel.append(probe);
    const parts = getComputedStyle(probe).color.match(/oklch\(([\d.e-]+) ([\d.e-]+) ([\d.e-]+|none)/)?.slice(1).map((part) => parseFloat(part) || 0) ?? [0.95, 0, 40];
    probe.remove();
    const isGray = parts[1] < 0.001;   // a gray has no hue of its own, so that slider keeps its place
    mixes.forEach((mix, at) => { if (at !== 2 || !isGray) mix.value = parts[at]; });
  };
  const PAPER = "--thejase-color-background";
  const colorNow = (look) => cssValueOf(PAPER, look[PAPER] ?? firstOf(PAPER));
  const show = () => {
    const look = now();
    for (const range of ranges) { range.value = look[range.name] ?? firstOf(range.name); showRange(range); }
    for (const name of new Set(all("input[type=radio]").map((radio) => radio.name))) {
      const value = look[name] ?? firstOf(name), radios = all(`[name="${name}"]`);
      (radios.find((radio) => radio.value === value) ?? radios.find((radio) => radio.value === "own")).checked = true;
    }
    setSlidersFrom(colorNow(look));
    showMix(colorNow(look));
  };
  const tell = ({ target }) => {
    const input = target.closest("label, .range")?.querySelector("input");
    if (input) explain(input);
  };
  const explain = (input) => {
    about.textContent = document.getElementById(input.getAttribute("aria-describedby")).textContent;
    const name = input.dataset.mix ? PAPER : input.name;
    code.textContent = `${name}: ${cssValueOf(name, input.dataset.mix ? valueOf(find('input[value="own"]')) : valueOf(input))}`;
  };

  const explainGroup = (group) => { const first = group?.querySelector("input:checked, input[type=range]"); if (first) explain(first); };

  panel.addEventListener("input", (event) => {
    const input = event.target, own = find('input[value="own"]'), look = now();
    if (input.value === "own") setSlidersFrom(colorNow(look));
    if (input.dataset.mix) own.checked = true;
    const from = input.dataset.mix ? own : input;
    keep(allowedChanges(Object.entries({ ...look, [from.name]: valueOf(from) })));
    if (ranges.includes(input)) showRange(input);
    if (from.type === "radio") showMix(colorNow(now()));
    says.textContent = "";
    link.hidden = true;
    tell(event);
  });
  for (const kind of ["pointerover", "focusin"]) panel.addEventListener(kind, tell);

  find("[data-back]").addEventListener("click", () => { keep({}); show(); explainGroup(find("details[open]")); link.hidden = true; says.textContent = panel.dataset.isBack; });
  find("[data-copy]").addEventListener("click", async () => {
    const address = new URL(location.href), text = linkOf(now());
    address.searchParams.delete(KEY);
    if (text) address.searchParams.set(KEY, text);
    try { await navigator.clipboard.writeText(address.href); says.textContent = panel.dataset.copied; }
    catch { says.textContent = panel.dataset.notCopied; link.value = address.href; link.hidden = false; link.focus(); link.select(); }
  });

  const groups = all("details"), open = groups[sessionStorage.getItem(OPEN) ?? 0];
  if (open) open.open = true;
  panel.addEventListener("toggle", ({ target }) => { if (!target.open) return; sessionStorage.setItem(OPEN, groups.indexOf(target)); explainGroup(target); }, true);
  panel.addEventListener("beforetoggle", ({ target, newState }) => { if (target === panel && newState === "open") show(); });
  show();
}

const stored = globalThis.sessionStorage?.getItem(KEY);
if (stored && cssOf(readCss(stored)) !== stored) keep(readCss(stored));

const asked = globalThis.location && new URL(location.href), brought = asked?.searchParams.get(KEY);
if (brought) {
  keep(readLink(brought));
  asked.searchParams.delete(KEY);
  history.replaceState(history.state, "", asked);
}
