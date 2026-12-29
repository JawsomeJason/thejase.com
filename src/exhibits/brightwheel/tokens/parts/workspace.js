/* Opens, closes and saves files. */

import { $, code, input, sheet } from "./dom.js";
import { docs } from "./project.js";
import { tell } from "./signals.js";
import { doc, open, setDoc, setOpen, setSideBar } from "./state.js";
import { drawChrome } from "./chrome.js";
import { P, render, revealCaret } from "./view.js";
import { load } from "./editing.js";

let recent = [...open];

export function show(path, at, len = 0) {
  if (doc) {
    doc.top = code.scrollTop / P;
    doc.left = code.scrollLeft / P;
  }
  tell("close");
  if (!open.includes(path)) open.splice(open.indexOf(doc?.path) + 1, 0, path);
  setDoc(docs[path]);
  recent = [path, ...recent.filter((p) => p !== path)];
  if (at !== undefined) {
    doc.a = at;
    doc.b = at + len;
  }
  load();
  drawChrome();
  render();
  code.scrollTop = doc.top * P;
  code.scrollLeft = doc.left * P;
  if (at !== undefined) revealCaret(true);
  render();
  tell("changed");
}

export function keepOpen(left) {
  setOpen(left);
  if (left.length) show(left[0]);
  else {
    tell("close");
    drawChrome();
  }
}

export function closeTab(path, sure) {
  const d = docs[path];
  if (d.text !== d.saved && !sure) return askToSave(d);
  setOpen(open.filter((p) => p !== path));
  if (d === doc && open.length) show(recent.find((p) => open.includes(p)));
  else {
    tell("close");
    drawChrome();
  }
  if (open.length) input.focus({ preventScroll: true });
  else $(".act button").focus({ preventScroll: true });
}

export function askToSave(d) {
  tell("close");
  sheet.querySelector("strong").textContent = `Do you want to save the changes you made to ${d.name}?`;
  sheet.path = d.path;
  sheet.hidden = false;
  sheet.querySelector("[data-answer=save]").focus({ preventScroll: true });
}

export function answer(how) {
  const d = docs[sheet.path];
  sheet.hidden = true;
  if (how === "cancel") return input.focus({ preventScroll: true });
  if (how === "save") d.saved = d.text;
  else {
    d.text = d.saved;
    d.undo = [];
    d.redo = [];
    d.a = d.b = Math.min(d.b, d.text.length);
  }
  closeTab(d.path, true);
}

export function setSide(next) {
  setSideBar(next);
  drawChrome();
  render();
  if (next) $(".side .field, .side [tabindex='0'], .side .blue")?.focus({ preventScroll: true });
}
