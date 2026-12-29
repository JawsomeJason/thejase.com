/* The pointer, and every listener of the window. */

import {
  $,
  clamp,
  code,
  details,
  finder,
  gutter,
  hover,
  icon,
  input,
  isPhone,
  mac,
  map,
  menu,
  px,
  quick,
  root,
  rows,
  sheet,
  suggest,
  win,
} from "./dom.js";
import { docs } from "./project.js";
import { tell } from "./signals.js";
import { symbols } from "./language.js";
import { closed, doc, list, open, sections, side, typing } from "./state.js";
import { groupFor } from "./values.js";
import { drawSide, fileIcon, find } from "./chrome.js";
import { offers } from "./completion.js";
import {
  LH,
  P,
  cache,
  drawStatus,
  focused,
  lineEnd,
  lineOf,
  offsetAt,
  read,
  render,
  revealCaret,
  wordAt,
  xOf,
} from "./view.js";
import { select, setNative, settle, sync } from "./editing.js";
import { closeFind, findStep, lookFor } from "./find.js";
import { accept, closeSuggest, drawDetails, focusItem, note, put, trigger } from "./suggest.js";
import { answer, askToSave, closeTab, keepOpen, setSide, show } from "./workspace.js";
import { goToDefinition, hideHover, pointer, showHover } from "./hover.js";
import { takeOver } from "./showing.js";
import { copy, entered, typed } from "./typist.js";
import { ask, choose, closeQuick, fillQuick, pick } from "./quick.js";
import { closeMenu, contextMenu, openMenu } from "./menus.js";
import { keys, windowKeys } from "./keys.js";

function clicks(e) {
  const at = (s) => e.target.closest(s);
  let el;
  if ((el = at("[data-answer]"))) return answer(el.dataset.answer);
  if (!sheet.hidden) return;
  if ((el = at("[data-close]"))) return closeTab(el.dataset.close);
  if ((el = at("[data-open]"))) {
    const to = el.dataset.goto;
    show(el.dataset.open, to === undefined ? undefined : +to, +(el.dataset.len ?? 0));
    if (el.matches("[role=treeitem]") && e.detail === 0) return input.focus({ preventScroll: true });
    if (!el.matches("[role=treeitem]")) input.focus({ preventScroll: true });
    return;
  }
  if ((el = at("[data-folder]"))) {
    const f = el.dataset.folder;
    closed.has(f) ? closed.delete(f) : closed.add(f);
    el.focus({ preventScroll: true });
    return drawSide();
  }
  if ((el = at("[data-section]"))) {
    sections[el.dataset.section] = !sections[el.dataset.section];
    drawSide();
    return $(`[data-section="${el.dataset.section}"]`).focus({ preventScroll: true });
  }
  if ((el = at("[data-side]"))) {
    const want = el.dataset.side;
    setSide(side === want ? "" : want);
    return side || el.focus({ preventScroll: true });
  }
  if ((el = at("[data-goto]"))) {
    select(+el.dataset.goto);
    revealCaret(true);
    render();
    return input.focus({ preventScroll: true });
  }
  if ((el = at("[data-crumb]"))) {
    const k = el.dataset.crumb;
    if (k === "symbol")
      return openMenu(
        el,
        symbols(doc).map((s) => [
          s.name,
          () => {
            select(s.at);
            revealCaret(true);
            render();
          },
          "",
          icon(s.fn ? "method" : "constant"),
        ]),
      );
    const level = (parts) => {
      const base = parts.map((p) => p + "/").join(""),
        names = [
          ...new Set(
            Object.keys(docs)
              .filter((p) => p.startsWith(base))
              .map((p) => p.slice(base.length).split("/")[0]),
          ),
        ];
      const isFile = (name) => base + name in docs;
      openMenu(
        el,
        names
          .sort((x, y) => isFile(x) - isFile(y) || x.localeCompare(y))
          .map((name) =>
            isFile(name)
              ? [name, () => show(base + name), "", fileIcon(name)]
              : [name, () => level([...parts, name]), "", icon("right")],
          ),
      );
    };
    return level(doc.path.split("/").slice(0, +k));
  }
  if ((el = at("[data-m]"))) {
    const run = menu.items[el.dataset.m][1];
    closeMenu();
    input.focus({ preventScroll: true });
    return run?.();
  }
  if ((el = at("[data-q]"))) return choose(+el.dataset.q);
  if (at(".tab-focus")) {
    typing.byTab = true;
    input.focus({ preventScroll: true });
    return drawStatus();
  }
  if (at(".at")) return ask(":");
  if (at(".branch")) return setSide("git");
  if (at(".eol"))
    return ask(
      "",
      ["LF", "CRLF"].map((label) => ({
        label,
        run: () => {
          doc.eol = label;
          drawStatus();
        },
      })),
      "Select End of Line Sequence",
    );
  if (at(".spaces"))
    return ask(
      "",
      [1, 2, 3, 4, 5, 6, 7, 8].map((n) => ({
        label: String(n),
        note: n === doc.tab ? "Configured Tab Size" : "",
        run: () => {
          doc.tab = n;
          render();
        },
      })),
      "Select Tab Size for Current File",
    );
  if ((el = at(".lang")))
    return ask(
      "",
      [
        ["JavaScript React", "js"],
        ["JavaScript", "js"],
        ["JSON", "json"],
        ["Markdown", "md"],
        ["Plain Text", "text"],
      ].map(([label, lang]) => ({
        label,
        run: () => {
          doc.lang = lang;
          doc.langName = label;
          cache.text = null;
          closeSuggest();
          render();
        },
      })),
      "Select Language Mode",
    );
  if ((el = at("[data-bell]"))) return openMenu(el, [["No new notifications", null]]);
  if (at("[data-find-step]")) return findStep(+at("[data-find-step]").dataset.findStep);
  if (at("[data-find-close]")) return closeFind();
  if (at("[data-run]"))
    return ask(
      "",
      ["Chrome", "Edge", "Node.js"].map((label) => ({ label })),
      "Select Environment",
    );
  if ((el = at("[data-more]")))
    return openMenu(el, [
      [
        "Close All",
        () => {
          const left = open.filter((p) => docs[p].text !== docs[p].saved);
          keepOpen(left);
          if (open.length) askToSave(doc);
        },
      ],
      [
        "Close Saved",
        () => {
          const left = open.filter((p) => docs[p].text !== docs[p].saved);
          keepOpen(left);
        },
      ],
    ]);
  if ((el = at("[data-gear]")))
    return openMenu(el, [
      ["Command Palette...", () => ask(">"), mac ? "⇧⌘P" : "Ctrl+Shift+P"],
      ["Extensions", () => setSide("extensions"), mac ? "⇧⌘X" : "Ctrl+Shift+X"],
    ]);
  if ((el = at("[data-account]"))) return openMenu(el, [["You are not signed in to any accounts", null]]);
}

function press(e) {
  if (e.button) return;
  const field = code.getBoundingClientRect();
  if (e.clientX > field.left + code.clientWidth || e.clientY > field.top + code.clientHeight) return;
  e.preventDefault();
  takeOver();
  tell("close");
  const touch = press.touch,
    at = offsetAt(e.clientX, e.clientY);
  typing.byTab = true;
  typing.pressed = true;
  input.focus({ preventScroll: true });
  let from = [at, at];
  if (e.detail === 2) from = wordAt(at);
  else if (e.detail >= 3) {
    const n = lineOf(at);
    from = [read().starts[n], read().starts[n + 1] ?? doc.text.length];
  }
  if (e.shiftKey) from = [doc.a, doc.a];
  const drag = (x, y) => {
    const to = offsetAt(x, y),
      [wa, wb] = e.detail === 2 ? wordAt(to) : [to, to];
    to < from[0] ? select(from[1], wa) : select(from[0], Math.max(from[1], wb));
  };
  drag(e.clientX, e.clientY);
  drawStatus();
  const move = (m) => drag(m.clientX, m.clientY);
  const up = () => {
    typing.pressed = false;
    removeEventListener("mousemove", move);
    removeEventListener("mouseup", up);
  };
  addEventListener("mousemove", move);
  addEventListener("mouseup", up);
  if (mac ? e.metaKey : e.ctrlKey) {
    up();
    return goToDefinition();
  }
  if (touch && doc.a === doc.b) {
    const o = offers();
    if (o?.prop && groupFor(o.prop) && !o.word && /:\s*$/.test(doc.text.slice(0, doc.b))) trigger(true);
  }
}

input.addEventListener("keydown", keys);
input.addEventListener("beforeinput", typed);
input.addEventListener("input", (e) => {
  takeOver();
  if (!typing.composing) entered(e);
});
input.addEventListener("compositionstart", () => {
  typing.composing = true;
});
input.addEventListener("compositionend", (e) => {
  typing.composing = false;
  entered({ inputType: "insertText", data: e.data });
});
input.addEventListener("copy", copy);
input.addEventListener("cut", copy);
input.addEventListener("focus", () => {
  win.classList.add("focus");
  typing.settling = true;
  setNative();
  setTimeout(settle, 30);
  drawStatus();
});
input.addEventListener("blur", () => {
  win.classList.remove("focus");
  if (!typing.pressed) {
    typing.byTab = false;
    closeSuggest();
  }
  drawStatus();
});
document.addEventListener("selectionchange", () => {
  if (focused()) sync();
});
code.addEventListener("pointerdown", (e) => {
  press.touch = e.pointerType === "touch";
});
code.addEventListener("mousedown", press);
code.addEventListener("contextmenu", (e) => {
  if (!press.touch) contextMenu(e);
});
gutter.addEventListener("mousedown", (e) => {
  if (e.button) return;
  e.preventDefault();
  takeOver();
  tell("close");
  typing.byTab = true;
  input.focus({ preventScroll: true });
  const { starts } = read(),
    n = clamp(Math.floor((e.clientY - rows.getBoundingClientRect().top) / P / LH), 0, starts.length - 1);
  select(starts[n], starts[n + 1] ?? doc.text.length);
});

$(".sash").addEventListener("pointerdown", (e) => {
  e.preventDefault();
  const from = $(".side").getBoundingClientRect().left;
  const move = (m) => {
    const wide = (m.clientX - from) / P;
    if (wide < 85) {
      if (side) setSide("");
      return;
    }
    if (!side) setSide("files");
    $(".side").style.width = px(clamp(wide, 170, 420));
  };
  addEventListener("pointermove", move);
  addEventListener("pointerup", () => removeEventListener("pointermove", move), { once: true });
});
finder.addEventListener("input", lookFor);
document.addEventListener("keydown", (e) => {
  if (
    win.classList.contains("waiting") &&
    root.classList.contains("run") &&
    document.activeElement === document.body &&
    /^[a-z]$/i.test(e.key) &&
    !e.metaKey &&
    !e.ctrlKey &&
    !e.altKey
  )
    input.focus({ preventScroll: true });
});
let queued = 0;
code.addEventListener("scroll", () => {
  if (!queued)
    queued = requestAnimationFrame(() => {
      queued = 0;
      render();
      if (list) {
        put();
        list.none || drawDetails();
      }
      hideHover();
    });
});

code.addEventListener("mousemove", (e) => {
  if (e.buttons || press.touch) return;
  const at = offsetAt(e.clientX, e.clientY),
    n = lineOf(at),
    over = e.clientX - rows.getBoundingClientRect().left < xOf(lineEnd(n)) * P;
  if (over && !hover.hidden && wordAt(at)[0] === pointer.at) return clearTimeout(pointer.timer);
  clearTimeout(pointer.timer);
  pointer.timer = setTimeout(() => (over ? showHover(at) : hideHover()), 300);
});
code.addEventListener("mouseleave", (e) => {
  clearTimeout(pointer.timer);
  if (!hover.contains(e.relatedTarget)) pointer.timer = setTimeout(hideHover, 200);
});
hover.addEventListener("mouseenter", () => clearTimeout(pointer.timer));
hover.addEventListener("mouseleave", hideHover);
suggest.addEventListener("mousedown", (e) => e.preventDefault());
details.addEventListener("mousedown", (e) => e.preventDefault());
suggest.addEventListener("click", (e) => {
  const row = e.target.closest(".opt");
  if (!row || !list) return;
  takeOver();
  if (e.target.closest(".more")) {
    note.on = true;
    return focusItem(+row.dataset.k);
  }
  list.i = +row.dataset.k;
  if (!focused()) {
    typing.byTab = true;
    if (!isPhone()) input.focus({ preventScroll: true });
  }
  accept();
});
details.addEventListener("click", (e) => {
  if (e.target.closest(".shut")) {
    takeOver();
    note.on = false;
    drawDetails();
  }
});

map.addEventListener("pointerdown", (e) => {
  e.preventDefault();
  takeOver();
  const go = (y) => {
    code.scrollTop =
      ((y - map.getBoundingClientRect().top) / P / 2 + map.slide - code.clientHeight / P / LH / 2) * LH * P;
  };
  go(e.clientY);
  const move = (m) => go(m.clientY);
  addEventListener("pointermove", move);
  addEventListener("pointerup", () => removeEventListener("pointermove", move), { once: true });
});
win.addEventListener("keydown", windowKeys);
win.addEventListener("click", clicks);
win.addEventListener("pointerdown", (e) => {
  takeOver();
  if (!menu.hidden && !menu.contains(e.target)) closeMenu();
  if (!quick.hidden && !quick.contains(e.target)) closeQuick();
});
quick.addEventListener("input", () => {
  pick.i = 0;
  fillQuick();
});
$(".side").addEventListener("input", (e) => {
  if (e.target.matches("[data-find]")) find();
  else if (e.target.matches("[data-ext]")) drawSide();
});
win.addEventListener("focusin", (e) => {
  if (e.target !== input) typing.pressed = false;
});
