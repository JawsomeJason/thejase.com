import { thingOf } from "../../shared/data/things.js";
import { TABS } from "../screens/thing.js";
import { show, showHeader } from "./show.js";
import { app, host, root, state, status } from "./state.js";

const say = (words) => {
  if (!state.isPlaying) status.textContent = words;
};
let restAt = 0;

export function openThing(id) {
  if (!state.open) restAt = app.scrollTop;
  Object.assign(state, { open: id, tab: 0, isCartOpen: false });
  show();
  app.scrollTop = 0;
  if (!state.isPlaying) root.querySelector('[data-key="title"]').focus({ preventScroll: true });
}
export function openEvent() {
  const from = state.open;
  Object.assign(state, { open: "", isCartOpen: false });
  show();
  app.scrollTop = from ? restAt : 0;
  if (from && !state.isPlaying) root.querySelector(`[data-open="${from}"]`).focus({ preventScroll: true });
}
function openShop() {
  openEvent();
  const finds = root.querySelector(".event > .opening + li + li");
  app.scrollTop += finds.getBoundingClientRect().top - app.getBoundingClientRect().top;
}
function love(id) {
  if (!state.loved.delete(id)) state.loved.add(id);
  show();
}
function take(id) {
  if (!state.inCart.includes(id)) state.inCart.push(id);
  state.isCartOpen = true;
  showHeader();
  app.scrollTop = 0;
  if (!state.isPlaying) root.querySelector('[data-key="cart"]').focus({ preventScroll: true });
  say(`${thingOf(id).name} is in your cart.`);
}
function pickTab(at) {
  state.tab = at;
  show();
  root.querySelector(`[data-tab="${at}"]`).focus({ preventScroll: true });
}

app.addEventListener("click", ({ target }) => {
  const button = target.closest("button");
  if (!button) return;
  const { love: loved, open, take: taken, tab, go } = button.dataset;
  if (loved) love(loved);
  else if (open) openThing(open);
  else if (taken) take(taken);
  else if (tab) pickTab(+tab);
  else if (go === "shop") openShop();
  else if (go) openEvent();
});
app.addEventListener("toggle", ({ target }) => {
  if (target.matches(".cart")) state.isCartOpen = target.open;
}, true);
app.addEventListener("keydown", (event) => {
  const { key, target } = event;
  const step = { ArrowRight: 1, ArrowLeft: -1 }[key];
  if (target.dataset.tab && step) {
    event.preventDefault();
    pickTab((+target.dataset.tab + step + TABS.length) % TABS.length);
  }
  if (key === "Escape" && state.isCartOpen) {
    event.preventDefault();
    event.stopPropagation();
    state.isCartOpen = false;
    showHeader();
    root.querySelector('[data-key="cart"]').focus({ preventScroll: true });
  }
});
app.addEventListener("input", ({ target }) => {
  if (target.matches("textarea")) state.drafts[state.open] = target.value;
});
app.addEventListener("submit", (event) => {
  event.preventDefault();
  const field = event.target.querySelector("textarea"), text = field.value.trim();
  field.focus({ preventScroll: true });
  if (!text) return;
  (state.notes[state.open] ??= []).push(text);
  delete state.drafts[state.open];
  show();
  say("Your note is on the page.");
});
