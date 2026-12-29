/* The menus, and the one on a right click. */

import { clamp, esc, input, mac, menu, px, win } from "./dom.js";
import { on, tell } from "./signals.js";
import { langOf } from "./language.js";
import { doc, typing } from "./state.js";
import { P, offsetAt } from "./view.js";
import { select, splice } from "./editing.js";
import { goToDefinition } from "./hover.js";
import { takeOver } from "./showing.js";
import { ask } from "./quick.js";

let menuFrom = null;

export function openMenu(from, items, point) {
  tell("close");
  menuFrom = from;
  menu.innerHTML = items
    .map(
      ([label, run, keys, svg], k) =>
        `<button role="menuitem" data-m="${k}" ${run ? "" : "disabled inert"}>${svg ?? ""}<span>${esc(label)}</span><kbd>${keys ?? ""}</kbd></button>`,
    )
    .join("");
  menu.items = items;
  menu.hidden = false;
  const base = win.getBoundingClientRect(),
    r = from.getBoundingClientRect(),
    W = base.width / P,
    H = base.height / P;
  const left = point ? point.clientX : from.closest(".act") ? r.right : r.left,
    under = point ? point.clientY : r.bottom,
    wide = menu.offsetWidth / P,
    tall = menu.offsetHeight / P;
  Object.assign(menu.style, {
    left: px(clamp((left - base.left) / P, 0, W - wide - 2)),
    top: px(clamp((under - base.top) / P, 0, H - tall - 24)),
  });
  menu.querySelector("button:enabled")?.focus({ preventScroll: true });
}

export function closeMenu(back) {
  if (menu.hidden) return;
  menu.hidden = true;
  if (back) menuFrom?.isConnected && menuFrom.focus({ preventScroll: true });
}

export function contextMenu(e) {
  e.preventDefault();
  takeOver();
  const at = offsetAt(e.clientX, e.clientY);
  if (at < Math.min(doc.a, doc.b) || at > Math.max(doc.a, doc.b)) select(at);
  typing.byTab = true;
  input.focus({ preventScroll: true });
  const paste =
    navigator.clipboard?.readText &&
    (() =>
      navigator.clipboard.readText().then(
        (words) => splice(Math.min(doc.a, doc.b), Math.max(doc.a, doc.b), words),
        () => {},
      ));
  const cmd = mac ? "⌘" : "Ctrl+",
    js = langOf(doc.path) === "js";
  openMenu(
    input,
    [
      ...(js ? [["Go to Definition", goToDefinition, "F12"]] : []),
      ["Cut", () => document.execCommand("cut"), cmd + "X"],
      ["Copy", () => document.execCommand("copy"), cmd + "C"],
      ["Paste", paste || null, cmd + "V"],
      ["Command Palette...", () => ask(">"), mac ? "⇧⌘P" : "Ctrl+Shift+P"],
    ],
    e,
  );
}

on("close", closeMenu);
