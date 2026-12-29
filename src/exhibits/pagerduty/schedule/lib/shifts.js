export const HOUR = 3_600_000;
export const DAY = 24 * HOUR;
export const WEEK = 7 * DAY;
const UNITS = { hours: HOUR, days: DAY, weeks: WEEK };

const lengthOf = ({ type, every, unit }) => ({ daily: DAY, weekly: WEEK })[type] ?? every * UNITS[unit];
const turnsOnWeekday = ({ type, unit }) => type === "weekly" || (type === "custom" && unit === "weeks");

export function join(shifts) {
  const joined = [];
  for (const shift of shifts) {
    const last = joined.at(-1);
    if (last?.person === shift.person && last.to === shift.from) last.to = shift.to;
    else joined.push({ ...shift });
  }
  return joined;
}

/* shortcut: times are the zone's own clock times and a day is always 24 hours, so a change to or from summer time moves a handoff by an hour.
   A turn is given whole, also when only a part of it falls between `from` and `to`. One person alone has no end. */
export function shiftsOf(layer, from, to) {
  const { people, start, handoff, since = start, until = Infinity } = layer;
  const length = lengthOf(layer);
  const opens = Math.max(start, since);
  if (!people.length || !(length > 0) || opens >= until) return [];
  const isTouched = (shift) => shift.from < to && shift.to > from;
  if (new Set(people).size === 1) return [{ person: people[0], from: opens, to: until }].filter(isTouched);

  const onWeekday = turnsOnWeekday(layer);
  const daysSince = onWeekday ? (new Date(start).getUTCDay() - handoff.weekday + 7) % 7 : 0;
  let first = start - (start % DAY) - daysSince * DAY + handoff.time;
  if (first > start) first -= onWeekday ? WEEK : DAY;
  first += Math.floor((start - first) / length) * length;

  const turnAt = (time) => Math.floor((time - first) / length);
  const shifts = [];
  for (let turn = Math.max(turnAt(opens), turnAt(from) - people.length); turn <= turnAt(Math.min(to, until)) + people.length; turn++) {
    const at = first + turn * length;
    const shift = { person: people[turn % people.length], from: Math.max(at, opens), to: Math.min(at + length, until) };
    if (shift.from < shift.to) shifts.push(shift);
  }
  return join(shifts).filter(isTouched);
}

export const cycleOf = (layer) => lengthOf(layer) * layer.people.length || 0;

/* The last layer is the strongest. */
export function finalOf(layers) {
  const times = [...new Set(layers.flat().flatMap(({ from, to }) => [from, to]))].sort((a, b) => a - b);
  const covers =
    (time) =>
    ({ from, to }) =>
      from <= time && time < to;
  const pieces = times.slice(0, -1).map((from, i) => {
    const winner = layers.map((shifts) => shifts.find(covers(from))).findLast(Boolean);
    return winner && { person: winner.person, from, to: times[i + 1] };
  });
  return join(pieces.filter(Boolean));
}
