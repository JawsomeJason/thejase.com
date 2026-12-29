import { moment } from "../lib/dates.js";
import { finalShiftsOf } from "../lib/schedule.js";
import { WEEK } from "../lib/shifts.js";
import { personOf } from "../data/people.js";
import { nowIn, root, state } from "./state.js";

const PAUSE = 400;
const status = root.querySelector('[role="status"]');
let waiting;

function whoIsOnCall(schedule) {
  const now = nowIn(schedule.zone);
  const [first, second] = finalShiftsOf(schedule, now, now + 8 * WEEK);
  if (!first) return "No one is on call.";
  const begins = first.from <= now ? "now" : `from ${moment(first.from)}`;
  const ends = first.to < Infinity ? `, until ${moment(first.to)}` : "";
  return `${personOf(first.person).name} is on call ${begins}${ends}.${second ? ` Then ${personOf(second.person).name}.` : ""}`;
}

export function say(text) {
  clearTimeout(waiting);
  if (!state.playing) waiting = setTimeout(() => (status.textContent = text), PAUSE);
}
export const sayChange = (what, schedule = state.draft) => say(`${what} ${whoIsOnCall(schedule)}`);
export function hush() {
  clearTimeout(waiting);
  status.textContent = "";
}
