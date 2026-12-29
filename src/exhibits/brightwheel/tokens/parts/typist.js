/* What the editor does while one types: pairs, indents, whole lines, and when the list opens. */

import { input } from "./dom.js";
import { doc, list, open, typing } from "./state.js";
import { groupFor } from "./values.js";
import { offers, place } from "./completion.js";
import { lineEnd, lineOf, lineText, read } from "./view.js";
import { change, select, splice, sync, travel } from "./editing.js";
import { accept, closeSuggest, follow, trigger } from "./suggest.js";

const PAIRS = { "(": ")", "[": "]", "{": "}", "'": "'", '"': '"', "`": "`" };

export function typed(e) {
  if (typing.composing || !open.length) return;
  sync();
  const [s, t] = [Math.min(doc.a, doc.b), Math.max(doc.a, doc.b)],
    src = doc.text,
    ch = e.data;
  const stop = () => e.preventDefault();
  if (e.inputType === "historyUndo") {
    stop();
    return travel(doc.undo, doc.redo);
  }
  if (e.inputType === "historyRedo") {
    stop();
    return travel(doc.redo, doc.undo);
  }
  if (!e.cancelable) return;
  if (e.inputType === "insertLineBreak" || e.inputType === "insertParagraph") {
    stop();
    const line = src.slice(src.lastIndexOf("\n", s - 1) + 1, s),
      lead = line.match(/^\s*/)[0],
      deeper = /[([{]\s*$/.test(line),
      unit = " ".repeat(doc.tab);
    const between = deeper && /^\s*[)\]}]/.test(src.slice(t));
    return splice(
      s,
      t,
      `\n${lead}${deeper ? unit : ""}${between ? `\n${lead}` : ""}`,
      s + 1 + lead.length + (deeper ? unit.length : 0),
    );
  }
  if (e.inputType === "deleteContentBackward" && s === t && s) {
    if (doc.pairs.includes(s) && PAIRS[src[s - 1]] === src[s]) {
      stop();
      splice(s - 1, s + 1, "");
      return follow();
    }
    const lead = src.slice(src.lastIndexOf("\n", s - 1) + 1, s);
    if (lead && !lead.trim()) {
      stop();
      return splice(s - ((lead.length - 1) % doc.tab) - 1, s, "");
    }
  }
  if (e.inputType !== "insertText" || ch?.length !== 1) return;
  if (list?.member && list.items.length && /[.,;(]/.test(ch) && list.word) accept();
  const at = Math.min(doc.a, doc.b),
    end = Math.max(doc.a, doc.b),
    now = doc.text;
  if (at === end && now[at] === ch && doc.pairs.includes(at)) {
    stop();
    doc.pairs = doc.pairs.filter((p) => p !== at);
    closeSuggest();
    return select(at + 1);
  }
  if (PAIRS[ch]) {
    if (at !== end) {
      stop();
      return splice(at, end, ch + now.slice(at, end) + PAIRS[ch], at + 1, end + 1);
    }
    const quote = /['"`]/.test(ch),
      mode = place(at);
    if (
      /^[\s;:.,=}\])>`]?$/.test(now[at] ?? "") &&
      !(quote && (/[\w'"`]/.test(now[at - 1] ?? "") || ["m", "s"].includes(mode.last)))
    ) {
      stop();
      splice(at, at, ch + PAIRS[ch], at + 1, at + 1, "typing");
      doc.pairs.push(at + 1);
      return after(ch);
    }
  }
  if (ch === "}" && at === end) {
    const lead = now.slice(now.lastIndexOf("\n", at - 1) + 1, at);
    if (lead.length >= doc.tab && !lead.trim()) {
      stop();
      return splice(at - doc.tab, at, "}");
    }
  }
}

function after(ch) {
  if (list) {
    if (/[\w$#-]/.test(ch)) return follow();
    closeSuggest();
  }
  if (/[\p{L}_$#]/u.test(ch) || ch === ".") return trigger(true);
  if (/[ :]/.test(ch)) {
    const o = offers();
    if (o?.prop && groupFor(o.prop) && /:\s?$/.test(doc.text.slice(0, doc.b))) trigger(true);
  }
}

export function entered(e) {
  if (!open.length) return;
  const next = input.value,
    grew = next.length - doc.text.length,
    one = /^insert(Composition)?Text$/.test(e.inputType) && e.data;
  let put = next,
    caretAt = input.selectionStart;
  if (
    e.inputType === "insertFromPaste" &&
    typing.wholeLine &&
    doc.a === doc.b &&
    grew === typing.wholeLine.length &&
    next.slice(doc.b, doc.b + grew) === typing.wholeLine
  ) {
    const start = read().starts[lineOf(doc.b)];
    put = doc.text.slice(0, start) + typing.wholeLine + doc.text.slice(start);
    caretAt = doc.b + grew;
  }
  change(
    put,
    caretAt,
    caretAt,
    one && !/\s/.test(one) ? "typing" : one || e.inputType === "deleteContentBackward" ? e.inputType : "edit",
  );
  if (one) after(one.slice(-1));
  else if (/^delete/.test(e.inputType) && list) follow();
  else closeSuggest();
}

export function copy(e) {
  if (!open.length) return;
  const [s, t] = [Math.min(doc.a, doc.b), Math.max(doc.a, doc.b)];
  const n = lineOf(doc.b),
    from = read().starts[n],
    to = Math.min(doc.text.length, lineEnd(n) + 1);
  const part = s === t ? lineText(n) + "\n" : doc.text.slice(s, t);
  typing.wholeLine = s === t ? part : "";
  e.clipboardData.setData("text/plain", part);
  e.preventDefault();
  if (e.type === "cut") {
    closeSuggest();
    s === t
      ? splice(from, to, "", Math.min(from + (doc.b - from), from + doc.text.slice(to).search(/\n|$/)))
      : splice(s, t, "");
  }
}
