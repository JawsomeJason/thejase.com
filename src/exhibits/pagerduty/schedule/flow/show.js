import { DAY, WEEK } from "../lib/shifts.js";
import { finalShiftsOf, nextShiftOf, rowsOf } from "../lib/schedule.js";
import { midnight, partsOf } from "../lib/dates.js";
import { patch } from "../lib/patch.js";
import { me } from "../data/people.js";
import { editorView } from "../screens/editor.js";
import { listView } from "../screens/list.js";
import { isNarrow, main, nowIn, state } from "./state.js";

const HOME = "pacific";

export function rangeOf(view, at) {
  const today = midnight(at);
  if (view === "4 Days") return { from: today, to: today + 4 * DAY };
  if (view === "1 Month") {
    const { year, month } = partsOf(at);
    return { from: Date.UTC(year, month, 1), to: Date.UTC(year, month + 1, 1) };
  }
  const sunday = today - partsOf(today).weekday * DAY;
  return { from: sunday, to: sunday + (view === "1 Week" ? 1 : 2) * WEEK };
}

export function rangeOfList(id) {
  const length = isNarrow() ? WEEK : 2 * WEEK;
  const from = midnight(nowIn(HOME)) + (state.listFrom[id] ?? 0) * length;
  return { from, to: from + length };
}

function cardOf(schedule) {
  const now = nowIn(HOME);
  const range = rangeOfList(schedule.id);
  const [onCall] = finalShiftsOf(schedule, now, now + 1, HOME);
  return {
    schedule,
    now,
    onCall,
    range,
    shifts: finalShiftsOf(schedule, range.from, range.to, HOME),
    next: nextShiftOf(schedule, me, now, HOME),
  };
}

function draw() {
  if (state.screen === "list") {
    const wanted = state.search.trim().toLowerCase();
    const found = state.schedules.filter(({ name }) => name.toLowerCase().includes(wanted));
    const pages = Math.max(1, Math.ceil(found.length / state.perPage));
    const page = Math.min(state.page, pages);
    const first = (page - 1) * state.perPage;
    const cards = found.slice(first, first + state.perPage).map(cardOf);
    return listView({ ...state, cards, page, pages, first, total: found.length });
  }
  const range = rangeOf(state.view, state.at);
  const { draft } = state;
  const rows = rowsOf(draft, range.from, range.to);
  return editorView({ ...state, range, rows, final: finalShiftsOf(draft, range.from, range.to), now: nowIn(draft.zone) });
}

export const byKey = (key) => main.querySelector(`[data-key="${CSS.escape(key)}"]`);

const paper = document.createElement("template");

export function show(focus) {
  paper.innerHTML = draw();
  patch(main, paper.content);
  if (focus && !state.playing) byKey(focus)?.focus({ preventScroll: true });
}
