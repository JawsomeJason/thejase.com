import { DAY, HOUR } from "./shifts.js";

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
export const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const two = (number) => String(number).padStart(2, "0");

export const midnight = (time) => time - (time % DAY);
export const partsOf = (time) => {
  const date = new Date(time);
  return { year: date.getUTCFullYear(), month: date.getUTCMonth(), date: date.getUTCDate(), weekday: date.getUTCDay() };
};
export const monthName = (time) => MONTHS[partsOf(time).month];
const shortDay = (time) => `${monthName(time).slice(0, 3)} ${partsOf(time).date}`;

export const clock = (time) => `${two(Math.floor((time % DAY) / HOUR))}:${two(Math.floor((time % HOUR) / 60_000))}`;
export const moment = (time) => `${shortDay(time)} at ${clock(time)}`;
export const longMoment = (time) => `${shortDay(time)}, ${partsOf(time).year} at ${clock(time)}`;
export const span = (from, to) => `${shortDay(from)} – ${shortDay(to - DAY)}`;
export const dayLabel = (time) => {
  const { month, date, weekday } = partsOf(time);
  return { letter: WEEKDAYS[weekday][0], month: month + 1, date };
};
export const isoDay = (time) => new Date(time).toISOString().slice(0, 10);

export const writeDate = (time) => {
  const { year, month, date } = partsOf(time);
  return `${year}/${month + 1}/${date}`;
};
export function readDate(text) {
  const [, year, month, date] = text.trim().match(/^(\d{4})\/(\d{1,2})\/(\d{1,2})$/) ?? [];
  const time = Date.UTC(year, month - 1, date);
  return Number.isFinite(time) && writeDate(time) === `${+year}/${+month}/${+date}` ? time : null;
}
export function readClock(text) {
  const [, hours, minutes] = text.trim().match(/^(\d{1,2}):(\d{2})$/) ?? [];
  return hours < 24 && minutes < 60 ? hours * HOUR + minutes * 60_000 : null;
}
