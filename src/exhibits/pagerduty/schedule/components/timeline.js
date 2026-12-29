import { DAY } from "../lib/shifts.js";
import { dayLabel, isoDay, midnight, moment, monthName, partsOf } from "../lib/dates.js";
import { escape } from "../lib/dom.js";
import { personOf } from "../data/people.js";

const share = (value) => +value.toFixed(5);

function dayView(time, first, today) {
  const { letter, month: number, date } = dayLabel(time);
  const states = [time < today && "past", time === today && "today", partsOf(time).weekday === 0 && "sunday"].filter(Boolean).join(" ");
  const month = partsOf(time).date === 1 && !first ? ` data-month="${monthName(time)}"` : "";
  return `<li${states && ` class="${states}"`}${month}><time datetime="${isoDay(time)}"><span>${letter} ${number}/</span>${date}</time></li>`;
}

export function daysView(from, to, now) {
  const days = [];
  for (let time = from; time < to; time += DAY) days.push(dayView(time, time === from, midnight(now)));
  return `<ol class="days" aria-hidden="true" style="--_days:${days.length}">${days.join("")}</ol>`;
}

export const timesOf = ({ from, to }) => `from ${moment(from)}${to < Infinity ? ` to ${moment(to)}` : ""}`;

function shiftView(shift, range, { row, key, isOpen, isTabStop }) {
  const { name, color } = personOf(shift.person);
  const [first, last] = name.split(" ");
  const { from, size } = placeOf(shift, range);
  return `<li style="--_from:${share(from)};--_size:${share(size)}"><button type="button" class="shift" data-person="${color}" data-act="shift" data-row="${row}" data-key="${key}" aria-expanded="${isOpen}" aria-label="${escape(name)}, ${timesOf(shift)}"${isTabStop ? "" : ' tabindex="-1"'}>${first} <span>${last}</span></button></li>`;
}

function placeOf({ from, to }, range) {
  const length = range.to - range.from;
  const start = Math.max(from, range.from);
  return { from: (start - range.from) / length, size: (Math.min(to, range.to) - start) / length };
}

function timesView(shift, range) {
  const { from, size } = placeOf(shift, range);
  const end = shift.to < Infinity ? `<div><dt>To:</dt><dd>${moment(shift.to)}</dd></div>` : "";
  return `<li class="times" style="--_at:${share(from + size / 2)}"><h4>${escape(personOf(shift.person).name)}</h4><dl><div><dt>From:</dt><dd>${moment(shift.from)}</dd></div>${end}</dl></li>`;
}

export function rowView(shifts, range, { name, key, openShift, tabStops }) {
  const keys = shifts.map(({ from }) => `${key}-${from}`);
  const stop = Math.max(0, keys.indexOf(tabStops[key]));
  const views = shifts.map((shift, i) => {
    const isOpen = keys[i] === openShift;
    return shiftView(shift, range, { row: key, key: keys[i], isOpen, isTabStop: i === stop }) + (isOpen ? timesView(shift, range) : "");
  });
  return `<ol class="shifts" aria-label="${escape(name)}">${views.join("")}</ol>`;
}

export const timelineView = ({ title, rows, range, now, ...marked }) => `
<section class="timeline">
  <h2>${title}</h2>
  ${daysView(range.from, range.to, now)}
  ${rows.map(({ name, key, shifts }) => `<section>${name ? `<h3>${name}</h3>` : ""}${rowView(shifts, range, { name: name ?? title, key, ...marked })}</section>`).join("")}
</section>`;
