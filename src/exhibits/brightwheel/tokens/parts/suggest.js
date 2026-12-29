/* The suggestion list and the note beside it. */

import { clamp, code, details, esc, icon, input, isPhone, mac, px, rows, say, suggest, win } from "./dom.js";
import { fuzzy } from "./fuzzy.js";
import { on } from "./signals.js";
import { doc, list, setList } from "./state.js";
import { hexOf, offers } from "./completion.js";
import { LH, P, drawSelection, lineOf, xOf } from "./view.js";
import { splice } from "./editing.js";

let timer = 0;
export const note = { on: true };

export function trigger(auto) {
  const o = offers();
  if (!o) {
    closeSuggest();
    if (!auto) none();
    return;
  }
  setList({ ...o, auto, at: doc.b, start: doc.b - o.word.length, i: 0 });
  filter();
}

function none() {
  setList({ items: [], view: [], none: true, at: doc.b, start: doc.b, word: "", i: 0 });
  drawSuggest();
}

function filter() {
  list.view = list.items
    .map((item, k) => ({ item, k, ...(list.word ? fuzzy(list.word, item.label) : { n: 0, at: [] }) }))
    .filter((v) => v.n !== undefined)
    .sort((a, b) => b.n - a.n || a.k - b.k);
  list.i = 0;
  if (!list.view.length) return list.auto ? closeSuggest() : none();
  drawSuggest();
}

export function follow() {
  if (!list) return;
  const word = doc.text.slice(list.start, doc.b);
  if (list.none || doc.a !== doc.b || doc.b < list.start || !/^[\w$#-]*$/.test(word) || (doc.b < list.at && !word))
    return closeSuggest();
  list.word = word;
  filter();
}

export function closeSuggest() {
  clearTimeout(timer);
  if (!list) return;
  setList(null);
  suggest.hidden = details.hidden = true;
  input.removeAttribute("aria-activedescendant");
  drawSelection();
}

function drawSuggest() {
  suggest.hidden = false;
  suggest.classList.toggle("none", !!list.none);
  if (list.none) {
    suggest.innerHTML = "<p>No suggestions.</p>";
    details.hidden = true;
    return put();
  }
  suggest.innerHTML = `<div class="options" role="listbox" id="options" aria-label="Suggest">${list.view
    .map(({ item, at }, k) => {
      let label = "";
      for (let c = 0; c < item.label.length; c++)
        label += at.includes(c) ? `<b>${esc(item.label[c])}</b>` : esc(item.label[c]);
      const about = item.doc || (item.css ? hexOf(item.label) : "");
      return `<div class="opt" role="option" id="opt${k}" data-k="${k}" aria-label="${esc(item.label + (item.detail ? `, ${item.detail}` : "") + (about ? `, docs: ${about}` : ""))}">${item.kind === "color" ? `<i class="dab" style="background:${esc(item.color)}"></i>` : icon(item.kind)}<span>${label}</span><small>${esc(item.detail ?? "")}</small>${item.detail || about ? `<button class="more" tabindex="-1" aria-hidden="true" title="Read More (${mac ? "⌃" : "Ctrl+"}Space)">${icon("right")}</button>` : ""}</div>`;
    })
    .join("")}</div>`;
  put();
  focusItem(list.i);
}

export const rowTall = () => (isPhone() ? 37 : LH);

export function put() {
  const base = win.getBoundingClientRect(),
    field = code.getBoundingClientRect(),
    n = lineOf(list.start);
  const W = base.width / P,
    H = base.height / P,
    phone = isPhone(),
    row = rowTall();
  const x = (rows.getBoundingClientRect().left - base.left) / P + xOf(list.start),
    y = (field.top - base.top - code.scrollTop) / P + n * LH;
  const full = list.none ? row + 2 : Math.min(phone ? 5.5 : 12, list.view.length) * row + 2;
  const below = H - y - LH - 22,
    above = y - 22;
  const tall = Math.min(full, Math.max(below, above, row * 2 + 2)),
    under = tall <= below;
  let wide, note;
  if (list.none) wide = 215;
  else if (phone) {
    wide = W - 16;
    note = wide;
  } else {
    const room = W - 14 - Math.min(x, W * 0.62);
    wide = clamp(room * 0.52, 230, 430);
    note = Math.min(330, room - wide);
  }
  const left = phone ? 8 : Math.max(0, Math.min(x, W - 14 - wide - (note || 0)));
  const top = under ? y + LH : y - tall;
  Object.assign(suggest.style, { left: px(left), top: px(top), width: px(wide), height: px(tall) });
  list.box = { left, top, wide, tall, note, under, phone, H };
}

export function focusItem(k) {
  const many = list.view.length;
  list.i = clamp(k, 0, many - 1);
  suggest.querySelector(".on")?.classList.remove("on");
  suggest.querySelector('[aria-selected="true"]')?.removeAttribute("aria-selected");
  const el = suggest.querySelector(`#opt${list.i}`),
    scroller = suggest.firstElementChild;
  el.classList.add("on");
  el.setAttribute("aria-selected", "true");
  const top = el.offsetTop,
    tall = el.offsetHeight;
  if (top < scroller.scrollTop) scroller.scrollTop = top;
  else if (top + tall > scroller.scrollTop + scroller.clientHeight)
    scroller.scrollTop = top + tall - scroller.clientHeight;
  input.setAttribute("aria-activedescendant", el.id);
  drawDetails();
}

export function drawDetails() {
  const { item } = list.view[list.i],
    about = item.doc || (item.css ? hexOf(item.label) : "");
  suggest.classList.toggle("with-details", note.on);
  details.hidden = !note.on || !(item.detail || about);
  if (details.hidden) return;
  details.innerHTML = `<button class="shut" tabindex="-1" aria-hidden="true" title="Close">${icon("close")}</button>${item.detail ? `<p class="type">${esc(item.detail)}</p>` : ""}${about ? `<p>${esc(about)}</p>` : ""}`;
  const b = list.box;
  details.style.width = px(b.note);
  const tall = details.offsetHeight / P;
  if (b.phone)
    Object.assign(details.style, { left: px(b.left), top: px(b.under ? b.top + b.tall - 1 : b.top - tall + 1) });
  else
    Object.assign(details.style, {
      left: px(b.left + b.wide - 1),
      top: px(b.under ? Math.min(b.top, b.H - tall) : b.top + b.tall - tall),
    });
}

export function accept(replace) {
  const { item } = list.view[list.i],
    start = list.start;
  let end = doc.b;
  if (replace) end += doc.text.slice(end).match(/^[\w-]*/)[0].length;
  closeSuggest();
  splice(start, end, item.insert);
  if (item.insert.startsWith("$")) bringIn(item.insert.slice(2).split(".")[0]);
  say(`${item.label} added`);
}

function bringIn(name) {
  const line = doc.text.match(/import \{([^}]*)\} from '\.\.\/styles';/);
  if (!line || line[1].split(/[\s,]+/).includes(name)) return;
  const names = [...line[1].split(/[\s,]+/).filter(Boolean), name].sort(),
    next = `import { ${names.join(", ")} } from '../styles';`,
    by = next.length - line[0].length;
  const step = doc.undo.pop();
  splice(line.index, line.index + line[0].length, next, doc.b + by);
  doc.undo.pop();
  doc.undo.push(step);
}

on("close", closeSuggest);
on("moved", follow);
