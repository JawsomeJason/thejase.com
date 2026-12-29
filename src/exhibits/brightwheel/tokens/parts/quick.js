/* The command palette and the pickers. */

import { clamp, dom, esc, icon, input, mac, quick, reveal, win } from "./dom.js";
import { fuzzy } from "./fuzzy.js";
import { docs } from "./project.js";
import { on, tell } from "./signals.js";
import { symbols } from "./language.js";
import { doc, open, side, typing } from "./state.js";
import { fileIcon } from "./chrome.js";
import { drawStatus, lineOf, read, render, revealCaret } from "./view.js";
import { comment, moveLines, removeLines, save, select, travel } from "./editing.js";
import { trigger } from "./suggest.js";
import { setSide, show } from "./workspace.js";
import { goToDefinition, showHover } from "./hover.js";

export let pick = null;
export const asker = { from: null };

const COMMANDS = () =>
  [
    ["Trigger Suggest", () => trigger(), mac ? "⌃Space" : "Ctrl+Space"],
    ["File: Save", save, mac ? "⌘S" : "Ctrl+S"],
    ["Undo", () => travel(doc.undo, doc.redo), mac ? "⌘Z" : "Ctrl+Z"],
    ["Redo", () => travel(doc.redo, doc.undo), mac ? "⇧⌘Z" : "Ctrl+Y"],
    ["Toggle Line Comment", comment, mac ? "⌘/" : "Ctrl+/"],
    ["Delete Line", removeLines, mac ? "⇧⌘K" : "Ctrl+Shift+K"],
    ["Move Line Up", () => moveLines(-1), mac ? "⌥↑" : "Alt+Up"],
    ["Move Line Down", () => moveLines(1), mac ? "⌥↓" : "Alt+Down"],
    ["Go to Definition", goToDefinition, "F12"],
    ["Go to Line/Column...", () => ask(":"), mac ? "⌃G" : "Ctrl+G"],
    ["Go to Symbol in Editor...", () => ask("@"), mac ? "⇧⌘O" : "Ctrl+Shift+O"],
    ["Show Hover", () => showHover(doc.b), mac ? "⌘K ⌘I" : "Ctrl+K Ctrl+I"],
    [
      "Toggle Tab Key Moves Focus",
      () => {
        typing.byTab = !typing.byTab;
        drawStatus();
      },
      mac ? "⌃⇧M" : "Ctrl+M",
    ],
    ["View: Toggle Side Bar Visibility", () => setSide(side ? "" : "files"), mac ? "⌘B" : "Ctrl+B"],
    [
      "View: Toggle Minimap",
      () => {
        win.classList.toggle("no-map");
        render();
      },
    ],
    ["View: Show Explorer", () => setSide("files"), mac ? "⇧⌘E" : "Ctrl+Shift+E"],
    ["View: Show Search", () => setSide("search"), mac ? "⇧⌘F" : "Ctrl+Shift+F"],
    ["View: Show Extensions", () => setSide("extensions"), mac ? "⇧⌘X" : "Ctrl+Shift+X"],
  ].map(([label, run, keys]) => ({ label, run, keys }));

export function ask(start = "", options, hint) {
  tell("close");
  if (!asker.from) asker.from = dom.activeElement;
  pick = { options, i: 0 };
  quick.hidden = false;
  const field = quick.querySelector("input");
  field.value = start;
  field.placeholder = hint ?? "Search files by name";
  field.setAttribute("aria-label", field.placeholder);
  fillQuick();
  field.focus({ preventScroll: true });
}

export function fillQuick() {
  const v = quick.querySelector("input").value,
    mode = pick.options ? "" : v[0];
  let q = v,
    all;
  if (pick.options) all = pick.options;
  else if (mode === ">") {
    q = v.slice(1).trim();
    all = COMMANDS();
  } else if (mode === "@") {
    q = v.slice(1).trim();
    all = symbols(doc).map((s) => ({
      label: s.name,
      svg: icon(s.fn ? "method" : "constant"),
      run: () => {
        select(s.at);
        revealCaret(true);
        render();
      },
    }));
  } else if (mode === ":") {
    const n = parseInt(v.slice(1), 10),
      many = read().starts.length;
    all = [
      {
        label:
          n > 0
            ? `Go to line ${n}.`
            : `Current Line: ${lineOf(doc.b) + 1}, Character: ${doc.b - read().starts[lineOf(doc.b)] + 1}. Type a line number between 1 and ${many} to navigate to.`,
        run:
          n > 0
            ? () => {
                select(read().starts[clamp(n, 1, many) - 1]);
                revealCaret(true);
                render();
              }
            : () => {},
      },
    ];
    q = "";
  } else
    all = Object.values(docs)
      .sort((a, b) => open.includes(b.path) - open.includes(a.path))
      .map((d) => ({
        label: d.name,
        note: d.path.split("/").slice(0, -1).join("/"),
        svg: fileIcon(d.name),
        run: () => show(d.path),
      }));
  pick.view = all
    .map((o, k) => ({ o, k, ...(q ? fuzzy(q.replaceAll(" ", ""), o.label) : { n: 0, at: [] }) }))
    .filter((r) => r.n !== undefined)
    .sort((a, b) => b.n - a.n || a.k - b.k);
  pick.i = clamp(pick.i, 0, Math.max(0, pick.view.length - 1));
  quick.querySelector("[role=listbox]").innerHTML =
    pick.view
      .map(
        ({ o, at }, k) =>
          `<div role="option" id="q${k}" data-q="${k}" aria-selected="${k === pick.i}">${o.svg ?? ""}<span>${[...o.label].map((c, x) => (at.includes(x) ? `<b>${esc(c)}</b>` : esc(c))).join("")} <small>${esc(o.note ?? "")}</small></span><kbd>${o.keys ?? ""}</kbd></div>`,
      )
      .join("") || `<p>No results found</p>`;
  const field = quick.querySelector("input");
  pick.view.length
    ? field.setAttribute("aria-activedescendant", `q${pick.i}`)
    : field.removeAttribute("aria-activedescendant");
  const chosen = quick.querySelector('[aria-selected="true"]');
  if (chosen) reveal(chosen, chosen.closest('[role="listbox"]'));
}

export function closeQuick(back) {
  if (quick.hidden) return;
  quick.hidden = true;
  pick = null;
  const to = asker.from;
  asker.from = null;
  if (back) (to?.isConnected && to !== dom.body ? to : input).focus({ preventScroll: true });
}

export function choose(k) {
  const row = pick?.view[k];
  if (!row) return;
  closeQuick();
  input.focus({ preventScroll: true });
  row.o.run?.();
}

on("close", closeQuick);
