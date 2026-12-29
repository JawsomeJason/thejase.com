/* The keys of the editor, and those that work from anywhere in the window. */

import { $, clamp, code, finder, hover, mac, menu, quick, reveal, sheet } from "./dom.js";
import { docs } from "./project.js";
import { tell } from "./signals.js";
import { closed, doc, list, open, side, typing } from "./state.js";
import { drawChrome } from "./chrome.js";
import { LH, P, drawStatus, lineEnd, lineOf, lineText, read, render, wordAt } from "./view.js";
import {
  comment,
  indent,
  moveLines,
  outdent,
  removeLines,
  save,
  select,
  settle,
  span,
  splice,
  sync,
  travel,
} from "./editing.js";
import { closeFind, findStep, openFind } from "./find.js";
import { accept, closeSuggest, drawDetails, focusItem, note, rowTall, trigger } from "./suggest.js";
import { answer, setSide } from "./workspace.js";
import { goToDefinition, hideHover, showHover } from "./hover.js";
import { takeOver } from "./showing.js";
import { ask, asker, choose, closeQuick, fillQuick, pick } from "./quick.js";
import { closeMenu } from "./menus.js";

export function keys(e) {
  if (e.isComposing) return;
  settle();
  sync();
  const k = e.key,
    mod = mac ? e.metaKey : e.ctrlKey,
    did = () => {
      e.preventDefault();
      e.stopPropagation();
      takeOver();
    };
  if (typing.chord) {
    typing.chord = false;
    $(".chord").textContent = "";
    if (mod && k.toLowerCase() === "i") {
      did();
      return showHover(doc.b);
    }
  }
  if (!mod && !(mac && e.ctrlKey) && k !== "Escape" && k !== "Tab") takeOver();
  if (list && !list.none) {
    const page = Math.max(1, Math.floor(list.box.tall / rowTall()) - 1),
      many = list.view.length;
    const ctrl = mac && e.ctrlKey && !e.metaKey;
    if (!e.shiftKey && !e.altKey) {
      if (k === "ArrowDown" || (ctrl && k === "n")) {
        did();
        return focusItem((list.i + 1) % many);
      }
      if (k === "ArrowUp" || (ctrl && k === "p")) {
        did();
        return focusItem((list.i - 1 + many) % many);
      }
      if (k === "PageDown") {
        did();
        return focusItem(list.i + page);
      }
      if (k === "PageUp") {
        did();
        return focusItem(list.i - page);
      }
    }
    if ((k === "Enter" || (k === "Tab" && !e.shiftKey)) && !mod && !e.altKey) {
      did();
      return accept(e.shiftKey);
    }
  }
  if (
    (e.ctrlKey && (k === " " || e.code === "Space")) ||
    (e.altKey && k === "Escape") ||
    (mod && k === "i" && !e.shiftKey)
  ) {
    did();
    if (list && !list.none) {
      note.on = !note.on;
      return drawDetails();
    }
    return trigger();
  }
  if (k === "Escape") {
    did();
    if (list || !hover.hidden) {
      closeSuggest();
      return hideHover();
    }
    if (doc.a !== doc.b) select(doc.b);
    typing.byTab = false;
    return drawStatus();
  }
  if (k === "Tab" && !mod && !e.altKey && !(mac && e.ctrlKey)) {
    if (!typing.byTab) return closeSuggest();
    did();
    if (e.shiftKey) return outdent();
    if (lineOf(doc.a) !== lineOf(doc.b)) return indent();
    const at = Math.min(doc.a, doc.b),
      col = at - read().starts[lineOf(at)];
    return splice(at, Math.max(doc.a, doc.b), " ".repeat(doc.tab - (col % doc.tab)));
  }
  if (e.altKey && !mod && (k === "ArrowUp" || k === "ArrowDown")) {
    did();
    closeSuggest();
    return moveLines(k === "ArrowUp" ? -1 : 1, e.shiftKey);
  }
  if ((k === "ArrowUp" || k === "ArrowDown") && !e.altKey && !(mac ? e.ctrlKey : e.ctrlKey || e.metaKey)) {
    did();
    const down = k === "ArrowDown",
      { starts } = read(),
      n = lineOf(doc.b),
      to = n + (down ? 1 : -1),
      col = doc.goal ?? doc.b - starts[n];
    const at = e.metaKey || !(to in starts) ? (down ? doc.text.length : 0) : Math.min(lineEnd(to), starts[to] + col);
    select(e.shiftKey ? doc.a : at, at);
    doc.goal = col;
    return;
  }
  if (k === "F12" && !e.shiftKey) {
    did();
    return goToDefinition();
  }
  const home = (k === "Home" && !e.ctrlKey) || (mac && e.metaKey && k === "ArrowLeft"),
    end = (k === "End" && !e.ctrlKey) || (mac && e.metaKey && k === "ArrowRight");
  if (home || end) {
    did();
    const n = lineOf(doc.b),
      start = read().starts[n],
      first = start + Math.max(0, lineText(n).search(/\S|$/));
    const to = end ? lineEnd(n) : doc.b === first ? start : first;
    return select(e.shiftKey ? doc.a : to, to);
  }
  if (k === "PageDown" || k === "PageUp") {
    did();
    closeSuggest();
    const by = Math.max(1, Math.floor(code.clientHeight / P / LH) - 2) * (k === "PageDown" ? 1 : -1),
      n = lineOf(doc.b),
      to = clamp(n + by, 0, read().starts.length - 1);
    code.scrollTop += by * LH * P;
    const at = Math.min(lineEnd(to), read().starts[to] + doc.b - read().starts[n]);
    return select(e.shiftKey ? doc.a : at, at);
  }
  if (mod && !e.altKey) {
    const low = k.toLowerCase();
    const act = {
      z: () => (e.shiftKey ? travel(doc.redo, doc.undo) : travel(doc.undo, doc.redo)),
      "/": comment,
      "]": indent,
      "[": outdent,
      ...(mac ? {} : { y: () => travel(doc.redo, doc.undo) }),
      ...(e.shiftKey
        ? { k: removeLines }
        : {
            k: () => {
              typing.chord = true;
              $(".chord").textContent = `(${mac ? "⌘K" : "Ctrl+K"}) was pressed. Waiting for second key of chord...`;
            },
            l: () => {
              const [a, b] = span(),
                { starts } = read();
              select(starts[a], starts[b + 1] ?? doc.text.length);
            },
            d: () => {
              const [a, b] = wordAt(doc.b);
              if (doc.a === doc.b) return select(a, b);
              const word = doc.text.slice(Math.min(doc.a, doc.b), Math.max(doc.a, doc.b));
              const next = [doc.text.indexOf(word, Math.max(doc.a, doc.b)), doc.text.indexOf(word)].find((o) => o >= 0);
              select(next, next + word.length);
            },
          }),
      enter: () => {
        const n = lineOf(doc.b),
          at = e.shiftKey ? read().starts[n] : lineEnd(n),
          lead = lineText(n).match(/^\s*/)[0];
        e.shiftKey ? splice(at, at, `${lead}\n`, at + lead.length) : splice(at, at, `\n${lead}`);
      },
    }[low];
    if (act) {
      did();
      if (low !== "k" || e.shiftKey) closeSuggest();
      return act();
    }
  }
  setTimeout(sync);
}

export function windowKeys(e) {
  const mod = mac ? e.metaKey : e.ctrlKey,
    low = e.key.toLowerCase();
  const run =
    sheet.hidden &&
    ((mod &&
      e.shiftKey &&
      {
        p: () => ask(">"),
        e: () => setSide("files"),
        f: () => setSide("search"),
        x: () => setSide("extensions"),
        o: () => ask("@"),
      }[low]) ||
      (mod &&
        !e.shiftKey &&
        !e.altKey &&
        {
          p: () => ask(""),
          s: () => open.length && save(),
          b: () => setSide(side ? "" : "files"),
          f: () => open.length && openFind(),
        }[low]) ||
      (e.key === "F1" && (() => ask(">"))) ||
      (e.ctrlKey && !e.shiftKey && low === "g" && (() => ask(":"))) ||
      (e.ctrlKey &&
        (mac ? e.shiftKey : true) &&
        low === "m" &&
        (() => {
          typing.byTab = !typing.byTab;
          drawStatus();
        })));
  if (run) {
    e.preventDefault();
    takeOver();
    asker.from = null;
    return run();
  }
  const el = e.target;
  if (!sheet.hidden) {
    const all = [...sheet.querySelectorAll("button")];
    if (e.key === "Escape") {
      e.preventDefault();
      answer("cancel");
    }
    if (e.key === "Tab") {
      e.preventDefault();
      all[(all.indexOf(el) + (e.shiftKey ? 2 : 1)) % 3].focus({ preventScroll: true });
    }
    return;
  }
  if (e.key === "Escape" && (!menu.hidden || !quick.hidden || list || !hover.hidden)) {
    e.preventDefault();
    takeOver();
    if (!menu.hidden) return closeMenu(true);
    if (!quick.hidden) return closeQuick(true);
    return tell("close");
  }
  const step = { ArrowDown: 1, ArrowUp: -1 }[e.key];
  if (finder.contains(el)) {
    if (e.key === "Escape") {
      e.preventDefault();
      closeFind();
    } else if (e.key === "Enter" && el.matches("input")) {
      e.preventDefault();
      findStep(e.shiftKey ? -1 : 1);
    }
  } else if (quick.contains(el)) {
    if (step) {
      e.preventDefault();
      const many = pick.view.length || 1;
      pick.i = (pick.i + step + many) % many;
      fillQuick();
    } else if (e.key === "Enter") {
      e.preventDefault();
      choose(pick.i);
    } else if (e.key === "Tab") (closeQuick(true), e.preventDefault());
  } else if (menu.contains(el)) {
    const all = [...menu.querySelectorAll("button:enabled")];
    if (step) {
      e.preventDefault();
      all[(all.indexOf(el) + step + all.length) % all.length]?.focus({ preventScroll: true });
    } else if (e.key === "Tab") {
      e.preventDefault();
      closeMenu(true);
    }
  } else if (el.getAttribute("role") === "treeitem") {
    const all = [...$(".tree").querySelectorAll("[role=treeitem]")],
      at = all.indexOf(el),
      folder = el.dataset.folder;
    const go = (to) => {
      if (!to) return;
      el.tabIndex = -1;
      to.tabIndex = 0;
      to.focus({ preventScroll: true });
      reveal(to, to.closest(".view"));
    };
    const level = (o) => +o.getAttribute("aria-level");
    if (step) go(all[at + step]);
    else if (e.key === "Home") go(all[0]);
    else if (e.key === "End") go(all.at(-1));
    else if (e.key === "Enter" || e.key === " ") el.click();
    else if (e.key === "ArrowRight" && folder) closed.has(folder) ? el.click() : go(all[at + 1]);
    else if (e.key === "ArrowLeft")
      folder && !closed.has(folder)
        ? el.click()
        : go(
            all
              .slice(0, at)
              .reverse()
              .find((o) => level(o) < level(el)),
          );
    else return;
    e.preventDefault();
  } else if (el.matches?.("[data-commit]") && mod && e.key === "Enter") {
    e.preventDefault();
    if (!el.value.trim()) return;
    for (const d of Object.values(docs)) d.head = d.saved;
    el.value = "";
    drawChrome();
    render();
  }
}
