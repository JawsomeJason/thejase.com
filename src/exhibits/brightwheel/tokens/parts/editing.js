/* Every change of the text and of the selection. */

import { clamp, input, say } from "./dom.js";
import { tell } from "./signals.js";
import { langOf } from "./language.js";
import { doc, typing } from "./state.js";
import { drawChrome, drawCrumbs } from "./chrome.js";
import { place } from "./completion.js";
import { drawStatus, lineEnd, lineOf, read, render } from "./view.js";

export function load() {
  if (input.value !== doc.text) input.value = doc.text;
  setNative();
  input.setAttribute("aria-label", `${doc.name}, editor`);
}

export function setNative() {
  const [s, e, d] = [Math.min(doc.a, doc.b), Math.max(doc.a, doc.b), doc.b < doc.a ? "backward" : "forward"];
  if (input.selectionStart !== s || input.selectionEnd !== e || (s !== e && input.selectionDirection !== d))
    input.setSelectionRange(s, e, d);
}

export function change(next, a, b = a, kind = "edit") {
  if (next === doc.text) return select(a, b);
  doc.goal = undefined;
  const old = doc.text;
  let p = 0,
    q = 0;
  while (p < old.length && p < next.length && old[p] === next[p]) p++;
  while (q < old.length - p && q < next.length - p && old[old.length - 1 - q] === next[next.length - 1 - q]) q++;
  const by = next.length - old.length;
  doc.pairs = doc.pairs.filter((o) => o < p || o >= old.length - q).map((o) => (o >= old.length - q ? o + by : o));
  if (kind !== "typing" || doc.lastKind !== "typing" || doc.typedAt !== doc.b) {
    doc.undo.push([old, doc.a, doc.b]);
    if (doc.undo.length > 400) doc.undo.shift();
  }
  doc.redo.length = 0;
  doc.lastKind = kind;
  const wasDirty = old !== doc.saved;
  doc.text = next;
  doc.a = a;
  doc.b = b;
  doc.typedAt = b;
  if (input.value !== next) input.value = next;
  setNative();
  render(true);
  if (wasDirty !== (next !== doc.saved)) drawChrome();
  else drawCrumbs();
  tell("changed");
}

export const splice = (from, to, put, a, b, kind) =>
  change(doc.text.slice(0, from) + put + doc.text.slice(to), a ?? from + put.length, b ?? a ?? from + put.length, kind);

export function select(a, b = a) {
  doc.goal = undefined;
  if (doc.a === a && doc.b === b) return setNative();
  doc.a = a;
  doc.b = b;
  doc.lastKind = "";
  setNative();
  render(true);
  drawCrumbs();
  tell("moved");
}

export function travel(from, to) {
  const step = from.pop();
  if (!step) return;
  to.push([doc.text, doc.a, doc.b]);
  tell("close");
  [doc.text, doc.a, doc.b] = step;
  doc.lastKind = "";
  doc.pairs = [];
  load();
  render(true);
  drawChrome();
}

/** WebKit puts the cursor at the start when Tab enters a field, so ours goes back in before the first key. */
export function settle() {
  if (typing.settling) setNative();
  typing.settling = false;
}

export function sync() {
  if (!doc || typing.settling || typing.composing || typing.pressed || input.value !== doc.text) return;
  if (input.selectionStart === Math.min(doc.a, doc.b) && input.selectionEnd === Math.max(doc.a, doc.b)) return;
  const back = input.selectionDirection === "backward",
    s = input.selectionStart,
    e = input.selectionEnd;
  select(back ? e : s, back ? s : e);
}

export const span = () => {
  const [s, t] = [Math.min(doc.a, doc.b), Math.max(doc.a, doc.b)],
    first = lineOf(s);
  let last = lineOf(t);
  if (last > first && t === read().starts[last]) last--;
  return [first, last];
};

function onLines(work) {
  const [first, last] = span(),
    { starts } = read(),
    from = starts[first],
    to = lineEnd(last);
  const old = doc.text.slice(from, to).split("\n"),
    made = work(old);
  const shift = (offset) => {
    const n = clamp(lineOf(offset), first, last),
      col = offset - starts[n];
    const base = from + made.slice(0, n - first).join("\n").length + (n > first ? 1 : 0);
    return offset > to
      ? offset + made.join("\n").length - (to - from)
      : base + clamp(col + made[n - first].length - old[n - first].length, 0, made[n - first].length);
  };
  splice(from, to, made.join("\n"), shift(doc.a), shift(doc.b));
}

export const indent = () => onLines((ls) => ls.map((l) => (l ? " ".repeat(doc.tab) + l : l)));
export const outdent = () => onLines((ls) => ls.map((l) => l.replace(new RegExp(`^ {1,${doc.tab}}`), "")));

export function comment() {
  const css = place(read().starts[span()[0]]).mode === "css";
  if (langOf(doc.path) !== "js") return;
  onLines((ls) => {
    const full = ls.filter((l) => l.trim()),
      pad = Math.min(...full.map((l) => l.search(/\S/)));
    if (css)
      return full.every((l) => /^\s*\/\*.*\*\/\s*$/.test(l))
        ? ls.map((l) => l.replace(/\/\* ?(.*?) ?\*\//, "$1"))
        : ls.map((l) => (l.trim() ? `${l.slice(0, pad)}/* ${l.slice(pad)} */` : l));
    return full.every((l) => /^\s*\/\//.test(l))
      ? ls.map((l) => l.replace(/\/\/ ?/, ""))
      : ls.map((l) => (l.trim() ? `${l.slice(0, pad)}// ${l.slice(pad)}` : l));
  });
}

export function moveLines(by, dup) {
  const [first, last] = span(),
    { starts } = read(),
    all = doc.text.split("\n"),
    part = all.slice(first, last + 1),
    size = part.join("\n").length + 1;
  if (dup) {
    all.splice(first, 0, ...part);
    return change(all.join("\n"), doc.a + (by > 0 ? size : 0), doc.b + (by > 0 ? size : 0));
  }
  if (first + by < 0 || last + by >= all.length) return;
  const move = by < 0 ? starts[first - 1] - starts[first] : lineEnd(last + 1) - lineEnd(last);
  all.splice(first, part.length);
  all.splice(first + by, 0, ...part);
  change(all.join("\n"), doc.a + move, doc.b + move);
}

export function removeLines() {
  const [first, last] = span(),
    all = doc.text.split("\n"),
    col = doc.b - read().starts[lineOf(doc.b)];
  all.splice(first, last - first + 1);
  const n = Math.min(first, all.length - 1),
    base = all.slice(0, Math.max(0, n)).join("\n").length + (n > 0 ? 1 : 0);
  change(all.join("\n"), n < 0 ? 0 : base + Math.min(col, all[n].length));
}

export function save() {
  doc.saved = doc.text;
  drawChrome();
  drawStatus();
  say(`${doc.name} saved`);
}
