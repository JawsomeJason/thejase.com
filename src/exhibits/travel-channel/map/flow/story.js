import { host, wait } from "./window.js";
import { restart } from "./history.js";
import { resetGlobe } from "./spin.js";

host.story = {
  words: "Spin the globe",
  begin: ".spin",
  steps: [
    { name: "Choose Europe on the map", press: '.world [href="#Europe"]', wait: 900 },
    { name: "Open Paris", press: '.cities [href="#Europe/France/Paris"]', wait: 1400 },
    { name: "Let the globe choose", press: ['.masthead nav [href="#"]', ".spin"], wait: 2000 },
  ],
  reset() {
    resetGlobe();
    restart();
  },
  quiet(on) {
    wait.playing = on;
  },
};
