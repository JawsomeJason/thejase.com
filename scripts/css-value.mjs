export const WINDOW = { width: 1440, height: 900 };
const PX = { px: 1, rem: 16, vw: WINDOW.width / 100, vh: WINDOW.height / 100, svh: WINDOW.height / 100 };
const RADIANS = Math.PI / 180;

export function cut(text, separator) {
  const parts = [""];
  let depth = 0;
  for (const sign of text) {
    if (sign === "(") depth++;
    if (sign === ")") depth--;
    if (depth === 0 && separator.test(sign)) parts.push("");
    else parts[parts.length - 1] += sign;
  }
  return parts.map((part) => part.trim()).filter(Boolean);
}

export function fillIn(text, known) {
  const call = /var\(\s*(--[\w-]+)\s*(?:,((?:[^()]|\((?:[^()]|\([^()]*\))*\))*))?\)/;
  for (let found = call.exec(text); found; found = call.exec(text)) {
    const value = known[found[1]] ?? found[2];
    if (value === undefined) throw new Error(`${found[1]} has no value`);
    text = text.slice(0, found.index) + value.trim() + text.slice(found.index + found[0].length);
  }
  return text;
}

const curve = (v) => Math.sign(v) * (Math.abs(v) <= 0.0031308 ? 12.92 * Math.abs(v) : 1.055 * Math.abs(v) ** (1 / 2.4) - 0.055);
const straight = (v) => Math.sign(v) * (Math.abs(v) <= 0.04045 ? Math.abs(v) / 12.92 : ((Math.abs(v) + 0.055) / 1.055) ** 2.4);
const times = (rows, [a, b, c]) => rows.map(([x, y, z]) => x * a + y * b + z * c);
// Numbers of OKLab: https://bottosson.github.io/posts/oklab/
const toOklab = (rgb) => times([[0.2104542553, 0.793617785, -0.0040720468], [1.9779984951, -2.428592205, 0.4505937099], [0.0259040371, 0.7827717662, -0.808675766]],
  times([[0.4122214708, 0.5363325363, 0.0514459929], [0.2119034982, 0.6806995451, 0.1073969566], [0.0883024619, 0.2817188376, 0.6299787005]], rgb.map(straight)).map(Math.cbrt));
const fromOklab = (lab) => times([[4.0767416621, -3.3077115913, 0.2309699292], [-1.2684380046, 2.6097574011, -0.3413193965], [-0.0041960863, -0.7034186147, 1.7076147010]],
  times([[1, 0.3963377774, 0.2158037573], [1, -0.1055613458, -0.0638541728], [1, -0.0894841775, -1.291485548]], lab).map((v) => v ** 3)).map(curve);

const color = (rgb, alpha = 1) => ({ rgb, alpha });
const number = (value, unit = "") => ({ value, unit });
const same = (list) => {
  const unit = list.find((one) => one.unit)?.unit ?? "";
  const other = list.find((one) => one.unit !== unit && one.value !== 0);
  if (other) throw new Error(`"${unit}" and "${other.unit}" do not go together`);
  return unit;
};
const radians = ({ value, unit }) => (unit === "deg" ? value * RADIANS : value);
const MATH = {
  calc: ([a]) => a,
  min: (list) => number(Math.min(...list.map((one) => one.value)), same(list)),
  max: (list) => number(Math.max(...list.map((one) => one.value)), same(list)),
  clamp: (list) => number(Math.max(list[0].value, Math.min(list[1].value, list[2].value)), same(list)),
  round: (list) => number(Math.round(list[0].value / list[1].value) * list[1].value, same(list)),
  abs: ([a]) => number(Math.abs(a.value), a.unit),
  pow: ([a, b]) => number(a.value ** b.value),
  log: ([a]) => number(Math.log(a.value)),
  sign: ([a]) => number(Math.sign(a.value)),
  hypot: (list) => number(Math.hypot(...list.map((one) => one.value)), same(list)),
  atan: ([a]) => number(Math.atan(a.value) / RADIANS, "deg"),
  sin: ([a]) => number(Math.sin(radians(a))),
  cos: ([a]) => number(Math.cos(radians(a))),
  tan: ([a]) => number(Math.tan(radians(a))),
};

function from(space, args, channels) {
  const [parts, alpha] = cut(args, /\//);
  const [, base, ...rest] = cut(parts, /\s/);
  const old = solve(base, channels);
  if (space === "color") {
    if (rest.shift() !== "srgb") throw new Error(`color() knows only srgb: ${args}`);
    const [r, g, b] = old.rgb;
    const own = { r, g, b, alpha: old.alpha };
    return color(rest.map((part) => solve(part, own).value), alpha ? solve(alpha, own).value : old.alpha);
  }
  const [l, a, b] = toOklab(old.rgb);
  const own = { l, c: Math.hypot(a, b), h: Math.atan2(b, a) / RADIANS, alpha: old.alpha };
  const [light, chroma, hue] = rest.map((part) => solve(part, own).value);
  return color(fromOklab([light, chroma * Math.cos(hue * RADIANS), chroma * Math.sin(hue * RADIANS)]), alpha ? solve(alpha, own).value : old.alpha);
}

function mix(args, channels) {
  const [space, ...sides] = cut(args, /,/);
  const lab = space === "in oklab";
  if (!lab && space !== "in srgb") throw new Error(`color-mix() knows only oklab and srgb: ${space}`);
  const [one, other] = sides.map((side) => {
    const [paint, share] = cut(side, /\s/);
    const { rgb, alpha } = solve(paint, channels);
    return { parts: lab ? toOklab(rgb) : rgb, alpha, share: share && solve(share, channels).value / 100 };
  });
  const first = one.share ?? 1 - (other.share ?? 0.5);
  const alpha = one.alpha * first + other.alpha * (1 - first);
  const parts = one.parts.map((part, at) => (alpha ? (part * one.alpha * first + other.parts[at] * other.alpha * (1 - first)) / alpha : 0));
  return color(lab ? fromOklab(parts) : parts, alpha);
}

export function solve(text, channels = {}) {
  let rest = text.trim();
  const take = (pattern) => {
    const [found] = pattern.exec(rest) ?? [];
    if (found !== undefined) rest = rest.slice(found.length).trimStart();
    return found;
  };
  const inside = () => {
    let depth = 1, at = 0;
    while (depth && at < rest.length) depth += { "(": 1, ")": -1 }[rest[at++]] ?? 0;
    const args = rest.slice(0, at - 1);
    rest = rest.slice(at).trimStart();
    return args;
  };
  const single = () => {
    const hex = take(/^#[\da-f]{3,8}\b/i)?.slice(1);
    if (hex) {
      const digits = (hex.length < 5 ? [...hex].map((digit) => digit + digit).join("") : hex).match(/../g).map((pair) => parseInt(pair, 16) / 255);
      return color(digits.slice(0, 3), digits[3] ?? 1);
    }
    const literal = take(/^[+-]?(\d*\.)?\d+(px|rem|cqw|vw|svh|vh|deg|ms|s|em|%)?/);
    if (literal) {
      const [, value, unit] = /^(.*?)([a-z%]*)$/.exec(literal);
      if (unit === "cqw" && Number(value) !== 0) throw new Error(`cqw has no size outside of a page: ${text}`);
      return unit === "cqw" ? number(0, "px") : unit in PX ? number(value * PX[unit], "px") : unit === "s" ? number(value * 1000, "ms") : number(Number(value), unit);
    }
    const call = take(/^[a-z-]*\(/);
    if (call) {
      const name = call.slice(0, -1) || "calc", args = inside();
      if (name === "color-mix") return mix(args, channels);
      if (name === "color" || name === "oklch") return from(name, args, channels);
      if (!Object.hasOwn(MATH, name)) throw new Error(`${name}() is not known here: ${text}`);
      return MATH[name](cut(args, /,/).map((arg) => solve(arg, channels)));
    }
    const channel = take(/^[a-z]+/);
    if (channel in channels) return number(channels[channel]);
    throw new Error(`"${channel ?? rest}" is not known here: ${text}`);
  };
  const product = () => {
    let one = single();
    for (let sign = take(/^[*/]/); sign; sign = take(/^[*/]/)) {
      const other = single();
      one = sign === "*" ? number(one.value * other.value, one.unit || other.unit) : number(one.value / other.value, one.unit === other.unit ? "" : one.unit);
    }
    return one;
  };
  let sum = product();
  for (let sign = take(/^[+-](?=\s)/); sign; sign = take(/^[+-](?=\s)/)) {
    const other = product();
    sum = number(sign === "+" ? sum.value + other.value : sum.value - other.value, same([sum, other]));
  }
  if (rest) throw new Error(`"${rest}" is left over: ${text}`);
  return sum;
}
