import { escape, icon } from "../lib/dom.js";
import { longMoment } from "../lib/dates.js";
import { personOf } from "../data/people.js";
import { daysView, rowView } from "../components/timeline.js";

const PER_PAGE = [5, 10, 25];
const fact = (name, text) => `<div><dt>${name}:</dt> <dd>${text}</dd></div>`;

function scheduleView({ schedule: { id, name, team, policy }, onCall, next, shifts, range, now }, { openShift, tabStops }) {
  const { from, to, person } = onCall ?? {};
  return `
<article class="schedule" aria-label="${escape(name)}">
  <header>
    <h2>${icon("calendar")} <button type="button" class="link" data-act="edit" data-id="${id}" data-key="edit-${id}">${escape(name)}</button></h2>
    <details class="menu"><summary class="button" data-key="export-${id}">Export</summary><ul><li><button type="button" disabled>iCalendar</button></li></ul></details>
    <details class="menu"><summary class="button" data-key="gear-${id}" aria-label="Actions for ${escape(name)}">${icon("gear")}</summary>
      <ul>
        <li><button type="button" disabled>${icon("eye")}View</button></li>
        <li><button type="button" data-act="edit" data-id="${id}">${icon("pen")}Edit</button></li>
        <li><button type="button" data-act="delete" data-id="${id}">${icon("cross")}Delete</button></li>
        <li><button type="button" disabled>${icon("calendar")}Schedule an Override</button></li>
      </ul>
    </details>
  </header>
  <dl>
    ${fact("On-call now", onCall ? `<b class="link">${personOf(person).name}</b> from ${longMoment(from)}${to < Infinity ? ` to ${longMoment(to)}` : ""}` : "No one is on-call")}
    ${fact("Your next on-call", next ? `${longMoment(next.from)} to ${longMoment(next.to)}` : "You are not on-call in this schedule")}
    ${fact("Team", team)}
    ${fact("Escalation policies using this schedule", policy ? `<span class="link">${policy}</span>` : `<strong>${icon("warning")}This on-call schedule is not in use. <u>assign it to an escalation policy</u></strong>`)}
  </dl>
  <div class="strip">
    <button type="button" data-act="earlier" data-id="${id}" data-key="earlier-${id}" aria-label="Earlier shifts of ${escape(name)}">${icon("less")}</button>
    ${daysView(range.from, range.to, now)}
    ${rowView(shifts, range, { name: `Shifts of ${name}`, key: `list-${id}`, openShift, tabStops })}
    <button type="button" data-act="later" data-id="${id}" data-key="later-${id}" aria-label="Later shifts of ${escape(name)}">${icon("more")}</button>
  </div>
</article>`;
}

function pagerView(page, pages) {
  const go = (to, text, isOff) =>
    `<button type="button" class="button" data-act="page" data-page="${to}" data-key="page-${text}"${isOff ? " disabled" : ""}${text === to ? ' aria-label="Page ' + to + '"' : ""}>${text}</button>`;
  const numbers = Array.from({ length: pages }, (_, i) => go(i + 1, i + 1, i + 1 === page));
  return `<span class="pager">${go(page - 1, "« Previous", page === 1)}${numbers.join("")}${go(page + 1, "Next »", page === pages)}</span>`;
}

export const listView = ({ cards, search, perPage, page, pages, first, total, ...rest }) => `
<header class="title">
  <h1 tabindex="-1" data-key="title">On-Call Schedules</h1>
  <p>${icon("globe")} Timezone: Pacific Time (US &amp; Canada)</p>
  <button type="button" class="button primary" data-act="new" data-key="new">${icon("plus")}New On-Call Schedule</button>
</header>
<p class="count"><label class="search">${icon("look")}<input class="field" type="text" data-field="search" data-key="search" aria-label="Search" placeholder="Search..." value="${escape(search)}" autocomplete="off"></label><b>${total ? `${first + 1}-${first + cards.length} of ${total}` : "0 of 0"}</b><label>Per Page: <select class="field" data-field="perPage" data-key="per-page">${PER_PAGE.map((one) => `<option${one === perPage ? " selected" : ""}>${one}</option>`).join("")}</select></label>${pages > 1 ? pagerView(page, pages) : ""}</p>
${cards.map((card) => scheduleView(card, rest)).join("")}`;
