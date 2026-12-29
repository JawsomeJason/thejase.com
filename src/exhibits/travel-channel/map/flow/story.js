import { host, wait } from "./window.js";
import { restart } from "./history.js";

host.story = {
  words: "Spin the globe",
  begin: ".spin",
  beginsWithPress: true,
  steps: [
    { name: "Choose Europe on the map", press: '.world [href="#Europe"]', wait: 900 },
    { name: "Open Paris", press: '.cities [href="#Europe/France/Paris"]', wait: 1400 },
    { name: "Let the globe choose", press: ['.masthead [href="#Places_Trips"]', ".spin"], wait: 2000 },
  ],
  reset() {
    restart();
  },
  quiet(on) {
    wait.playing = on;
  },
};
