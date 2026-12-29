import { HOUR, WEEK, cycleOf, finalOf, join, shiftsOf } from "./shifts.js";
import { zoneOf } from "../data/zones.js";

const isTouched = (from, to) => (shift) => shift.from < to && shift.to > from;

/* A schedule that was changed keeps its earlier layers in `past`, so that a change never rewrites what has been. */
const erasOf = ({ past = [], layers, zone, since }) => [...past, { layers, zone, since, until: Infinity }];

function wideRowsOf(schedule, from, to, zone) {
  const eras = erasOf(schedule);
  const rows = Math.max(0, ...eras.map(({ layers }) => layers.length));
  const margin = 2 * Math.max(0, ...eras.flatMap(({ layers }) => layers.map(cycleOf)));
  return Array.from({ length: rows }, (_, at) =>
    join(
      eras.flatMap(({ layers, zone: own, since, until }) => {
        if (!layers[at]) return [];
        const offset = (zoneOf(zone).summer - zoneOf(own).summer) * HOUR;
        return shiftsOf({ ...layers[at], since, until }, from - offset - margin, to - offset + margin).map((shift) => ({
          ...shift,
          from: shift.from + offset,
          to: shift.to + offset,
        }));
      }),
    ),
  );
}

export const rowsOf = (schedule, from, to, zone = schedule.zone) =>
  wideRowsOf(schedule, from, to, zone).map((shifts) => shifts.filter(isTouched(from, to)));
export const finalShiftsOf = (schedule, from, to, zone = schedule.zone) =>
  finalOf(wideRowsOf(schedule, from, to, zone)).filter(isTouched(from, to));

export function nextShiftOf(schedule, person, now, zone) {
  for (let from = now; from < now + 52 * WEEK; from += 4 * WEEK) {
    const next = finalShiftsOf(schedule, from, from + 4 * WEEK, zone).find((shift) => shift.person === person && shift.from > now);
    if (next) return next;
  }
  return null;
}
