import { newLayer, newSchedule } from "../data/schedules.js";
import { peopleLike } from "../components/person-field.js";
import { readClock, readDate, partsOf } from "../lib/dates.js";
import { app, host, layerOf, nowIn, openEditor, state } from "./state.js";
import { personOf } from "../data/people.js";
import { rangeOf, show } from "./show.js";
import { sayChange } from "./say.js";

export function go(change, focus) {
  Object.assign(state, change);
  show(focus);
  app.scrollTop = 0;
  if (change.screen) host.dispatchEvent(new Event("screen"));
}

export function addPerson(layer, id) {
  layerOf(layer).people.push(id);
  state.picking = null;
  show(`person-${layer}`);
  sayChange(`${personOf(id).name} added.`);
}

export function removePerson(layer, at) {
  const { people } = layerOf(layer);
  const [gone] = people.splice(at, 1);
  show(people.length ? `remove-${layer}-${Math.min(at, people.length - 1)}` : `person-${layer}`);
  sayChange(`${personOf(gone).name} removed.`);
}

export function movePerson(layer, from, to) {
  const { people } = layerOf(layer);
  if (to < 0 || to >= people.length || from === to) return false;
  people.splice(to, 0, ...people.splice(from, 1));
  sayChange(`${personOf(people[to]).name} is ${to + 1} of ${people.length}.`);
  return true;
}

export function pick(layer, text) {
  state.picking = { layer: +layer, text, at: 0 };
  show();
}
export const picked = () => peopleLike(state.picking.text)[state.picking.at];

const PARSE = {
  time: readClock,
  start: readDate,
  every: (text) => (/^[1-9]\d{0,2}$/.test(text.trim()) ? +text : null),
};

export function type(layerId, name, text) {
  const key = `${name}-${layerId}`;
  const value = PARSE[name](text);
  const layer = layerOf(layerId);
  state.texts[key] = text;
  if (value !== null) {
    delete state.wrong[key];
    if (name === "time") layer.handoff.time = value;
    else layer[name] = value;
    sayChange("Schedule changed.");
  }
  show();
}

const isWrong = (key) => key in state.texts && PARSE[key.split("-")[0]](state.texts[key]) === null;

export function leave(key) {
  if (isWrong(key)) state.wrong[key] = true;
  else delete state.texts[key];
  show();
}

export function choose(layerId, name, value) {
  const layer = layerOf(layerId);
  if (name === "weekday") layer.handoff.weekday = +value;
  else layer[name] = value;
  show();
  sayChange(name === "type" ? `Rotation is ${value}.` : "Schedule changed.");
}

export function step(direction) {
  const { from, to } = rangeOf(state.view, state.at);
  const { year, month } = partsOf(from);
  state.at = state.view === "1 Month" ? Date.UTC(year, month + direction, 1) : direction > 0 ? to : from - (to - from);
  state.openShift = null;
  show();
}

export const openNew = () => go(openEditor(newSchedule(nowIn("pacific"))), "name");
export function openSaved(id) {
  const { layers, zone, since, past = [], ...rest } = structuredClone(state.schedules.find((one) => one.id === id));
  const until = nowIn(zone);
  const earlier = since < until ? [...past, { layers: structuredClone(layers), zone, since, until }] : past;
  go(openEditor({ ...rest, layers, zone, since: until, past: earlier }), "name");
}
export const openList = (focus = "title") => go({ screen: "list", openShift: null, search: "", page: 1 }, focus);

export function addLayer() {
  const { layers, zone } = state.draft;
  const id = Math.max(0, ...layers.map((layer) => layer.id)) + 1;
  layers.push(newLayer(nowIn(zone), id));
  show(`person-${id}`);
  sayChange(`Layer ${layers.length} added.`);
}
export function removeLayer(id) {
  state.draft.layers = state.draft.layers.filter((layer) => layer.id !== +id);
  for (const key of Object.keys(state.texts)) if (key.endsWith(`-${id}`)) delete state.texts[key];
  show("add-layer");
  sayChange("Layer removed.");
}

export function save() {
  const { draft, schedules } = state;
  draft.name = draft.name.trim();
  if (!draft.name) {
    state.error = "Name can’t be blank";
    return show("name");
  }
  const wrong = Object.keys(state.texts).filter(isWrong);
  if (wrong.length) {
    for (const key of wrong) state.wrong[key] = true;
    return show(wrong[0]);
  }
  for (const layer of draft.layers) layer.isNew = false;
  const at = schedules.findIndex((one) => one.id === draft.id);
  if (at < 0) {
    draft.id = `new-${schedules.length}-${Date.now()}`;
    schedules.unshift(draft);
  } else schedules[at] = draft;
  openList(`edit-${draft.id}`);
  return sayChange(`${draft.name} saved.`, draft);
}
