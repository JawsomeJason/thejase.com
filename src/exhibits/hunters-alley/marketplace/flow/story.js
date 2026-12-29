import { show } from "./show.js";
import { app, host, start, state } from "./state.js";

export function reset() {
  Object.assign(state, start());
  show();
  app.scrollTop = 0;
}

host.story = {
  words: "Go hunting yourself",
  begin: '[data-open="antelope"]',
  steps: [
    { name: "Open a thing", press: '[data-open="antelope"]', wait: 1700 },
    { name: "Love it", press: '[data-love="antelope"]', wait: 1300 },
    { name: "Take it", press: '[data-take="antelope"]', wait: 2600 },
  ],
  reset,
  quiet(on) {
    state.isPlaying = on;
  },
};
