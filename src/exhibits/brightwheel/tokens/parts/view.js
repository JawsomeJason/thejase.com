/* Draws the file, and turns offsets into places on the screen and back. */

import { $, caret, clamp, code, dom, esc, finder, gutter, input, map, marks, px, rows, sizer, win } from "./dom.js";
import { docs } from "./project.js";
import { CONTROL, LANGUAGE, WORDS, langOf, lex } from "./language.js";
import { doc, found, list, typing } from "./state.js";
import { valuesInStyles } from "./values.js";

export let P = 1,
  cw = 7.83,
  LH = 20;
export let cache = { text: null };

export function read() {
  if (cache.text === doc.text && cache.path === doc.path) return cache;
  const starts = [0];
  for (let k = doc.text.indexOf("\n"); k >= 0; k = doc.text.indexOf("\n", k + 1)) starts.push(k + 1);
  const { out } = lex(doc.text, langOf(doc.path));
  const lines = starts.map(() => []);
  let n = 0;
  for (const [c, from, to] of out) {
    let a = from;
    while (n + 1 < starts.length && starts[n + 1] <= a) n++;
    while (a < to) {
      const stop = Math.min(to, (starts[n + 1] ?? doc.text.length + 1) - 1);
      if (stop > a) lines[n].push([c, a, stop]);
      a = stop + 1;
      if (a <= to && n + 1 < starts.length && starts[n + 1] <= a) n++;
      else break;
    }
  }
  cache = {
    text: doc.text,
    path: doc.path,
    starts,
    lines,
    values: new Map(valuesInStyles("colors").map((t) => [t.name, t.value])),
    max: Math.max(...starts.map((s, k) => (starts[k + 1] ?? doc.text.length + 1) - 1 - s)),
  };
  return cache;
}

export const lineOf = (offset) => {
  const { starts } = read();
  let lo = 0,
    hi = starts.length - 1;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    starts[mid] <= offset ? (lo = mid) : (hi = mid - 1);
  }
  return lo;
};
export const lineEnd = (n) => (read().starts[n + 1] ?? doc.text.length + 1) - 1;
export const lineText = (n) => doc.text.slice(read().starts[n], lineEnd(n));

function lineHtml(n) {
  const { lines, starts, values } = read();
  const line = lineText(n);
  let html = "",
    at = starts[n];
  const plain = (to) => {
    if (to > at) html += esc(doc.text.slice(at, to));
    at = to;
  };
  lines[n].forEach(([c, a, b], k) => {
    plain(a);
    const part = doc.text.slice(a, b);
    const color =
      c === "r" && part === "colors" && lines[n][k + 1] && doc.text[b] === "."
        ? values.get(doc.text.slice(b + 1).match(/^[\w$]*/)[0])
        : c === "s" && doc.path.endsWith("colors.js") && /^['"]#([\da-f]{3}){1,2}['"]$/i.test(part)
          ? part.slice(1, -1)
          : "";
    if (color) html += `<i class="dab" style="background:${esc(color)}"></i>`;
    html += c ? `<span class="${c}">${esc(part)}</span>` : esc(part);
    at = b;
  });
  plain(starts[n] + line.length);
  const indent = line.trim() ? line.search(/\S/) : 0;
  let guides = "";
  for (let g = 0; g < indent; g += doc.tab) guides += `<u style="left:${px(g * cw)}"></u>`;
  return guides + html;
}

const drawn = new Map();
let drawnFor = "";

export function render(reveal) {
  const { starts, max } = read();
  measure();
  const many = starts.length;
  sizer.style.height = `calc(${px((many - 1) * LH)} + 100%)`;
  sizer.style.width = px((max + 6) * cw + 40);
  if (reveal) revealCaret();
  const top = code.scrollTop / P,
    tall = code.clientHeight / P;
  const first = Math.max(0, Math.floor(top / LH) - 3),
    lastLine = Math.min(many - 1, Math.ceil((top + tall) / LH) + 3);
  if (drawnFor !== doc.path) {
    rows.textContent = gutter.firstElementChild.textContent = "";
    drawn.clear();
    drawnFor = doc.path;
  }
  for (const [n, row] of drawn)
    if (n < first || n > lastLine) {
      row.el.remove();
      row.no.remove();
      drawn.delete(n);
    }
  const now = lineOf(doc.b),
    changed = changes();
  for (let n = first; n <= lastLine; n++) {
    let row = drawn.get(n);
    if (!row) {
      row = { el: document.createElement("div"), no: document.createElement("div") };
      row.el.className = "line";
      row.no.textContent = n + 1;
      row.el.style.top = row.no.style.top = px(n * LH);
      rows.append(row.el);
      gutter.firstElementChild.append(row.no);
      drawn.set(n, row);
    }
    const html = lineHtml(n);
    if (row.html !== html) row.el.innerHTML = row.html = html;
    row.no.className = `no${n === now ? " now" : ""}${changed(n)}`;
  }
  gutter.firstElementChild.style.transform = `translateY(${-code.scrollTop}px)`;
  drawSelection();
  drawMap();
  drawStatus();
}

function changes() {
  if (doc.text === doc.head) return () => "";
  const was = doc.head.split("\n"),
    is = doc.text.split("\n"),
    kinds = [];
  let a = 0,
    z = 0;
  while (a < was.length && a < is.length && was[a] === is[a]) a++;
  while (z < was.length - a && z < is.length - a && was.at(-1 - z) === is.at(-1 - z)) z++;
  const m = was.length - a - z,
    n = is.length - a - z;
  if (m * n > 90000) return (k) => (k >= a && k < is.length - z ? " changed" : "");
  const same = Array.from({ length: m + 1 }, () => new Uint16Array(n + 1));
  for (let i = m - 1; i >= 0; i--)
    for (let j = n - 1; j >= 0; j--)
      same[i][j] = was[a + i] === is[a + j] ? same[i + 1][j + 1] + 1 : Math.max(same[i + 1][j], same[i][j + 1]);
  for (let i = 0, j = 0; i < m || j < n;) {
    if (i < m && j < n && was[a + i] === is[a + j]) {
      i++;
      j++;
      continue;
    }
    const from = i,
      start = j;
    while ((i < m || j < n) && !(i < m && j < n && was[a + i] === is[a + j]))
      j < n && (i === m || same[i][j + 1] >= same[i + 1][j]) ? j++ : i++;
    for (let k = start; k < j; k++) kinds[a + k] = i > from ? " changed" : " added";
  }
  return (k) => kinds[k] ?? "";
}

export function measure() {
  const probe = $(".probe").getBoundingClientRect();
  if (!probe.height) return;
  P = probe.height / 20;
  cw = probe.width / 50 / P;
}

export function xOf(offset) {
  const n = lineOf(offset),
    row = drawn.get(n);
  let left = offset - read().starts[n];
  if (!row) return left * cw;
  const walker = document.createTreeWalker(row.el, NodeFilter.SHOW_TEXT);
  let node,
    before = null;
  while ((node = walker.nextNode())) {
    if (left < node.length || (left === node.length && !before && left === 0)) break;
    left -= node.length;
    before = node;
  }
  const range = document.createRange();
  const origin = row.el.getBoundingClientRect().left;
  if (node) {
    range.setStart(node, left);
    range.setEnd(node, Math.min(node.length, left + 1));
    return (range.getBoundingClientRect().left - origin) / P;
  }
  if (!before) return 0;
  range.selectNodeContents(before);
  return (range.getBoundingClientRect().right - origin) / P;
}

export function offsetAt(x, y) {
  const box = rows.getBoundingClientRect();
  const { starts } = read();
  const n = clamp(Math.floor((y - box.top) / P / LH), 0, starts.length - 1);
  const want = (x - box.left) / P;
  let lo = starts[n],
    hi = lineEnd(n);
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    xOf(mid + 1) <= want ? (lo = mid + 1) : (hi = mid);
  }
  if (lo < lineEnd(n) && want - xOf(lo) > xOf(lo + 1) - want) lo++;
  return lo;
}

const wordRule = /[\p{L}\p{N}_$]+|[^\s\p{L}\p{N}_$]+|\s+/gu;

export function wordAt(offset) {
  const n = lineOf(offset),
    start = read().starts[n],
    col = offset - start;
  let hit = null;
  for (const m of lineText(n).matchAll(wordRule))
    if (
      col >= m.index &&
      (col < m.index + m[0].length || (col === m.index + m[0].length && /[\p{L}\p{N}_$]/u.test(m[0])))
    ) {
      hit = [start + m.index, start + m.index + m[0].length, m[0]];
      if (/[\p{L}\p{N}_$]/u.test(m[0])) break;
    }
  return hit ?? [offset, offset, ""];
}

function box(cls, a, b, extra = 0) {
  let html = "";
  for (let n = lineOf(a), last = lineOf(b); n <= last; n++) {
    if (!drawn.has(n)) continue;
    const s = Math.max(a, read().starts[n]),
      e = Math.min(b, lineEnd(n));
    const left = xOf(s);
    html += `<i class="${cls}" style="top:${px(n * LH)};left:${px(left)};width:${px(xOf(e) - left + (n < last ? cw : extra))}"></i>`;
  }
  return html;
}

function bracket() {
  if (doc.a !== doc.b) return "";
  const at = /[([{]/.test(doc.text[doc.b] ?? "")
    ? doc.b
    : /[)\]}]/.test(doc.text[doc.b - 1] ?? "")
      ? doc.b - 1
      : /[)\]}]/.test(doc.text[doc.b] ?? "")
        ? doc.b
        : /[([{]/.test(doc.text[doc.b - 1] ?? "")
          ? doc.b - 1
          : -1;
  if (at < 0) return "";
  const ch = doc.text[at],
    opens = "([{".includes(ch),
    other = opens ? ")]}"["([{".indexOf(ch)] : "([{"[")]}".indexOf(ch)];
  for (let k = at, deep = 0; k >= 0 && k < doc.text.length; k += opens ? 1 : -1) {
    if (doc.text[k] === ch) deep++;
    if (doc.text[k] === other && !--deep) return box("pair", at, at + 1) + box("pair", k, k + 1);
  }
  return "";
}

export function drawSelection() {
  const n = lineOf(doc.b);
  const [from, to] = [Math.min(doc.a, doc.b), Math.max(doc.a, doc.b)];
  let html = from === to ? `<i class="here" style="top:${px(n * LH)}"></i>` : box("sel", from, to);
  if (found.length) {
    const size = finder.querySelector("input").value.length;
    for (const k of found) html += box("match", k, k + size);
  }
  html += bracket();
  const [wa, wb, word] = wordAt(doc.b);
  if (
    langOf(doc.path) === "js" &&
    !list &&
    /^[\p{L}_$]/u.test(word) &&
    !CONTROL.test(word) &&
    !WORDS.test(word) &&
    from >= wa &&
    to <= wb
  ) {
    const kind = read().lines[n]?.find(([, a, b]) => a <= wa && b >= wb)?.[0];
    if (/^[rfvy]$/.test(kind))
      for (const [k] of drawn)
        for (const [c, a, b] of read().lines[k])
          if (/^[rfvy]$/.test(c) && doc.text.slice(a, b) === word && a !== from) html += box("same", a, b);
  }
  marks.innerHTML = html;
  caret.style.top = px(n * LH);
  caret.style.left = px(xOf(doc.b));
  caret.getAnimations().forEach((a) => (a.currentTime = 0));
  input.style.top = px(clamp(n * LH - code.scrollTop / P, 0, Math.max(0, code.clientHeight / P - LH)));
}

export function revealCaret(center) {
  const n = lineOf(doc.b),
    top = code.scrollTop / P,
    tall = code.clientHeight / P;
  if (center) code.scrollTop = Math.max(0, (n * LH - tall / 2 + LH / 2) * P);
  else if (n * LH < top) code.scrollTop = n * LH * P;
  else if ((n + 1) * LH > top + tall) code.scrollTop = ((n + 1) * LH - tall) * P;
  const x = (drawn.has(n) ? xOf(doc.b) : (doc.b - read().starts[n]) * cw) * P,
    wide = code.clientWidth - (map.offsetWidth ? 100 : 20) * P;
  if (x < code.scrollLeft) code.scrollLeft = Math.max(0, x - 30 * P);
  else if (x > code.scrollLeft + wide) code.scrollLeft = x - wide + 30 * P;
}

function drawMap() {
  if (!map.offsetWidth) return;
  const canvas = map.querySelector("canvas"),
    dpr = Math.max(1, Math.round(devicePixelRatio * P)),
    w = Math.round(map.offsetWidth / P),
    h = Math.round(map.offsetHeight / P);
  if (canvas.width !== w * dpr || canvas.height !== h * dpr) {
    canvas.width = w * dpr;
    canvas.height = h * dpr;
  }
  const g = canvas.getContext("2d"),
    { lines, starts } = read();
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  g.clearRect(0, 0, w, h);
  const top = code.scrollTop / P / LH,
    seen = h / LH,
    shown = h / 2;
  const slide = lines.length > shown ? (top / Math.max(1, lines.length - 1)) * (lines.length - shown) : 0;
  map.slide = slide;
  const [from, to] = [Math.min(doc.a, doc.b), Math.max(doc.a, doc.b)];
  g.fillStyle = "#264f78";
  if (from !== to) for (let n = lineOf(from); n <= lineOf(to); n++) g.fillRect(6, (n - slide) * 2, w - 6, 2);
  g.globalAlpha = 0.55;
  for (let n = Math.floor(slide); n < Math.min(lines.length, slide + shown + 1); n++)
    for (const [c, a, b] of lines[n]) {
      g.fillStyle = inkOf(c[0]);
      for (let k = a; k < b && k - starts[n] < w - 6; k++)
        if (doc.text[k] !== " ") g.fillRect(6 + k - starts[n], (n - slide) * 2, 1, 1.5);
    }
  g.globalAlpha = 1;
  const slider = map.querySelector("i");
  slider.style.top = px((top - slide) * 2);
  slider.style.height = px(seen * 2);
}

const INK = {
  m: "comment",
  s: "string",
  n: "number",
  k: "keyword",
  c: "control",
  f: "function",
  v: "variable",
  r: "constant",
  y: "type",
  g: "tag",
  q: "selector",
};
const ink = {};
const inkOf = (kind) =>
  (ink[kind] ??= getComputedStyle(win).getPropertyValue(`--brightwheel-color-code-${INK[kind] ?? "text"}`));

export function drawStatus() {
  const n = lineOf(doc.b),
    many = Math.abs(doc.a - doc.b);
  $(".at").textContent = `Ln ${n + 1}, Col ${doc.b - read().starts[n] + 1}${many ? ` (${many} selected)` : ""}`;
  $(".spaces").textContent = `Spaces: ${doc.tab}`;
  $(".eol").textContent = doc.eol;
  $(".lang").textContent = doc.langName ?? LANGUAGE[doc.name.match(/\.\w+$/)[0]];
  $(".tab-focus").hidden = !(focused() && !typing.byTab);
  $(".branch span").textContent = `room-card${Object.values(docs).some((d) => d.saved !== d.head) ? "*" : ""}`;
}

export const focused = () => dom.activeElement === input;
