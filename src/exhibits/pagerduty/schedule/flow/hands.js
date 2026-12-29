import { keepInList } from "../lib/dom.js";
import { app, layerOf, main, nowIn, root, state } from "./state.js";
import { byKey, show } from "./show.js";
import {
  addLayer,
  addPerson,
  choose,
  leave,
  movePerson,
  openList,
  openNew,
  openSaved,
  pick,
  picked,
  removeLayer,
  removePerson,
  save,
  step,
  type,
} from "./edit.js";
import { say, sayChange } from "./say.js";
import { span } from "../lib/dates.js";
import { rangeOfList } from "./show.js";
import { peopleLike } from "../components/person-field.js";

const menus = () => [...root.querySelectorAll("details[open]")];
const turnList = (id, by) => {
  state.listFrom[id] = (state.listFrom[id] ?? 0) + by;
  show();
  const { from, to } = rangeOfList(id);
  say(span(from, to));
};

const ACTS = {
  add: ({ layer, id }) => addPerson(layer, id),
  remove: ({ layer }, target) => removePerson(layer, +target.closest("li").dataset.at),
  "add-layer": addLayer,
  "remove-layer": ({ layer }) => removeLayer(layer),
  today: () => {
    state.at = nowIn(state.draft.zone);
    show();
  },
  back: () => step(-1),
  on: () => step(1),
  earlier: ({ id }) => turnList(id, -1),
  later: ({ id }) => turnList(id, 1),
  shift: ({ key, row }) => {
    state.tabStops[row] = key;
    state.openShift = state.openShift === key ? null : key;
    show();
  },
  list: () => openList(),
  new: openNew,
  edit: ({ id }) => openSaved(id),
  delete: ({ id }) => {
    const { name } = state.schedules.find((one) => one.id === id);
    state.schedules = state.schedules.filter((one) => one.id !== id);
    show("title");
    say(`${name} deleted.`);
  },
  page: ({ page }) => {
    state.page = +page;
    show("title");
  },
};

app.addEventListener("click", (event) => {
  const target = event.target.closest("[data-act]");
  for (const menu of menus()) if (target || !menu.contains(event.target)) menu.open = false;
  if (state.openShift && target?.dataset.act !== "shift" && !event.target.closest(".times")) {
    state.openShift = null;
    if (!target) setTimeout(show);
  }
  if (target) {
    if (!state.playing) target.focus({ preventScroll: true });
    ACTS[target.dataset.act](target.dataset, target);
  } else if (event.target.matches('[data-field="person"]') && !state.picking) pick(event.target.dataset.layer, "");
});

main.addEventListener("submit", (event) => {
  event.preventDefault();
  save();
});

main.addEventListener("input", ({ target }) => {
  const { field, layer } = target.dataset;
  if (field === "person") {
    if (state.playing) return addPerson(layer, peopleLike("").find(({ name }) => name.startsWith(target.value)).id);
    pick(layer, target.value);
    return peopleLike(target.value).length || say("No matches found");
  }
  if (field === "name") {
    state.draft.name = target.value;
    if (state.error) {
      state.error = "";
      show();
    }
  }
  if (field === "search") {
    Object.assign(state, { search: target.value, page: 1 });
    show();
  }
  if (["time", "start", "every"].includes(field)) type(layer, field, target.value);
});

main.addEventListener("change", ({ target }) => {
  const { field, layer } = target.dataset;
  if (["type", "weekday", "unit"].includes(field)) return choose(layer, field, target.value);
  if (field === "zone") {
    state.draft.zone = target.value;
    state.draft.since = nowIn(target.value);
    sayChange("Time zone changed.");
  }
  if (field === "perPage") Object.assign(state, { perPage: +target.value, page: 1 });
  if (field === "view") state.view = target.value;
  if (["zone", "perPage", "view"].includes(field)) show();
});

main.addEventListener("focusout", ({ target }) => {
  const { field, layer, key } = target.dataset;
  const hasPicking = () => field === "person" && state.picking?.layer === +layer;
  if (!hasPicking() && !(key in state.texts)) return;
  queueMicrotask(() => {
    if (root.activeElement?.dataset.key === key || !(hasPicking() || key in state.texts)) return;
    if (!hasPicking()) return leave(key);
    state.picking = null;
    show();
  });
});

function pressKeyInPersonField(event) {
  const { key, target } = event;
  const { layer } = target.dataset;
  if (key === "ArrowDown" || key === "ArrowUp") {
    event.preventDefault();
    if (!state.picking) return pick(layer, "");
    const count = peopleLike(state.picking.text).length;
    if (!count) return;
    state.picking.at = (state.picking.at + (key === "ArrowDown" ? 1 : count - 1)) % count;
    show();
    const item = main.querySelector('[role="option"][aria-selected="true"]');
    return item && keepInList(item.parentElement, item);
  }
  if (key === "Enter") {
    event.preventDefault();
    if (!state.picking) return pick(layer, "");
    return picked() && addPerson(layer, picked().id);
  }
  if (key === "Escape" && state.picking) {
    event.preventDefault();
    state.picking = null;
    show();
  }
}

app.addEventListener("keydown", (event) => {
  const { key, target } = event;
  if (target.dataset.field === "person") return pressKeyInPersonField(event);
  if (key === "Escape" && (menus().length || state.openShift)) {
    event.preventDefault();
    const [menu] = menus();
    if (menu) {
      menu.open = false;
      return menu.querySelector("summary").focus({ preventScroll: true });
    }
    state.openShift = null;
    return show();
  }
  if (state.playing && target.localName === "select" && key === "ArrowUp") {
    target.selectedIndex -= 1;
    return target.dispatchEvent(new Event("change", { bubbles: true }));
  }
  if (target.dataset.act === "shift" && ["ArrowLeft", "ArrowRight", "Home", "End"].includes(key)) {
    event.preventDefault();
    const shifts = [...target.closest("ol").querySelectorAll(".shift")];
    const at = shifts.indexOf(target);
    const next = shifts[{ ArrowLeft: at - 1, ArrowRight: at + 1, Home: 0, End: shifts.length - 1 }[key]];
    if (!next) return;
    state.tabStops[next.dataset.row] = next.dataset.key;
    return show(next.dataset.key);
  }
  if (target.dataset.grip && (key === "ArrowUp" || key === "ArrowDown")) {
    event.preventDefault();
    const at = +target.closest("li").dataset.at;
    const to = at + (key === "ArrowUp" ? -1 : 1);
    if (movePerson(target.dataset.grip, at, to)) show(`grip-${target.dataset.grip}-${to}`);
  }
});

main.addEventListener("mousedown", (event) => {
  if (event.target.closest('[role="listbox"]')) event.preventDefault();
});
main.addEventListener("pointerdown", (event) => {
  const grip = event.target.closest("[data-grip]");
  if (!grip || event.button) return;
  state.held = { layer: +grip.dataset.grip, at: +grip.closest("li").dataset.at };
});
app.addEventListener("pointermove", ({ clientY, buttons }) => {
  if (!state.held) return;
  if (!buttons) return drop();
  const { layer, at } = state.held;
  const rows = [...byKey(`grip-${layer}-0`).closest("ol").children];
  const to = rows.findIndex((row) => clientY < row.getBoundingClientRect().bottom);
  const place = to < 0 ? rows.length - 1 : to;
  if (!movePerson(layer, at, place)) return;
  state.held.at = place;
  show(`grip-${layer}-${place}`);
});
function drop() {
  if (!state.held) return;
  state.held = null;
  show();
}
app.addEventListener("pointerup", drop);
app.addEventListener("pointercancel", drop);
