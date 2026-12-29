import { NOW_UTC, newSchedule, savedSchedules } from "../data/schedules.js";
import { zoneOf } from "../data/zones.js";
import { HOUR } from "../lib/shifts.js";

export const host = document.querySelector(".pagerduty-schedule");
export const root = host.shadowRoot;
export const app = root.querySelector(".app");
export const main = root.querySelector(".page");

export const nowIn = (zone) => NOW_UTC + zoneOf(zone).summer * HOUR;
export const isNarrow = () => host.clientWidth < 700;

export const state = { playing: false };

export const openEditor = (draft) => ({
  screen: "editor",
  draft,
  view: isNarrow() ? "1 Week" : "2 Weeks",
  at: nowIn(draft.zone),
  picking: null,
  held: null,
  texts: {},
  wrong: {},
  openShift: null,
  tabStops: {},
  error: "",
});

export const start = () => ({
  schedules: savedSchedules(),
  listFrom: {},
  search: "",
  perPage: 5,
  page: 1,
  ...openEditor(newSchedule(nowIn("pacific"), "Primary")),
});

export const layerOf = (id) => state.draft.layers.find((layer) => layer.id === +id);
