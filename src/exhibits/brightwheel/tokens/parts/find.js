/* The find box. */

import { finder, input } from "./dom.js";
import { on, tell } from "./signals.js";
import { doc, found, setFound } from "./state.js";
import { drawSelection } from "./view.js";
import { select } from "./editing.js";

export function openFind() {
  tell("close");
  finder.hidden = false;
  const field = finder.querySelector("input"),
    picked = doc.text.slice(Math.min(doc.a, doc.b), Math.max(doc.a, doc.b));
  if (picked && !picked.includes("\n")) field.value = picked;
  field.focus({ preventScroll: true });
  field.select();
  lookFor();
}

export function lookFor() {
  const q = finder.querySelector("input").value.toLowerCase(),
    low = doc.text.toLowerCase();
  const hits = [];
  if (q && !finder.hidden) for (let k = low.indexOf(q); k >= 0; k = low.indexOf(q, k + q.length)) hits.push(k);
  setFound(hits);
  const now = found.indexOf(Math.min(doc.a, doc.b));
  finder.querySelector("span").textContent = found.length
    ? `${now >= 0 && doc.a !== doc.b ? now + 1 : "?"} of ${found.length}`
    : "No results";
  finder.classList.toggle("nothing", !!q && !found.length);
  drawSelection();
}

export function findStep(by) {
  if (!found.length) return;
  const from = Math.min(doc.a, doc.b),
    size = finder.querySelector("input").value.length;
  const next =
    by > 0
      ? (found.find((k) => k > from || (k === from && doc.a === doc.b)) ?? found[0])
      : (found.findLast((k) => k < from) ?? found.at(-1));
  select(next, next + size);
  lookFor();
}

export function closeFind() {
  finder.hidden = true;
  setFound([]);
  drawSelection();
  input.focus({ preventScroll: true });
}

on("changed", () => finder.hidden || lookFor());
