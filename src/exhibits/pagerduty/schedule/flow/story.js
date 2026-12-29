import { host, start, state } from "./state.js";
import { show } from "./show.js";
import { hush } from "./say.js";

const person = '[data-key="person-1"]';

export function reset() {
  Object.assign(state, start());
  show();
  hush();
  host.shadowRoot.querySelector(".app").scrollTop = 0;
}

host.story = {
  words: "Plan a week yourself",
  begin: person,
  steps: [
    { name: "Add the team", in: person, type: "MJP", wait: 1300 },
    { name: "Reorder by keyboard", in: '[data-key="grip-1-0"]', key: "ArrowDown", wait: 1400 },
    { name: "Set the rotation", in: '[data-key="type-1"]', key: "ArrowUp", wait: 1500 },
    { name: "See who is on call", press: '[data-key="save"]', wait: 2000 },
  ],
  reset,
  quiet(on) {
    state.playing = on;
  },
};
