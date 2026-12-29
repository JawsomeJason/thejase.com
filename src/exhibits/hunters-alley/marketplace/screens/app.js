import { header } from "../../shared/components/header.js";
import { thingOf } from "../../shared/data/things.js";
import { eventScreen } from "../../shared/screens/event.js";
import { thingScreen } from "./thing.js";

export const headerOf = ({ loved, inCart, isCartOpen }) => header({ loves: loved.size, inCart, isCartOpen });

export const screenOf = ({ open, tab, loved, notes, drafts }) =>
  open ? thingScreen(thingOf(open), { isLoved: loved.has(open), tab, notes: notes[open] ?? [], draft: drafts[open] ?? "" }) : eventScreen(loved);

export const appOf = (state) => `<div class="app" tabindex="-1">${headerOf(state)}<div class="screen">${screenOf(state)}</div></div><p class="status" role="status"></p>`;
