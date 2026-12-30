import { cities } from "../data/cities.js";
import { guides } from "../data/guides.js";
import { regions } from "../data/regions.js";
import { slides } from "../data/slideshow.js";
import { go, here, restart } from "./history.js";
import { host, wait } from "./window.js";

const name = (path) => path.replace("?slidevalue=", "/").split("?")[0].toLowerCase().replaceAll("_", "-") || "home";
const paths = new Map(["Places_Trips", ...Object.keys(regions), ...Object.keys(cities), ...slides, ...guides.flatMap(({ path, episode }) => [path, episode])].map((path) => [name(path), path]));

host.screens = {
  id: "map",
  names: ["home", ...paths.keys()],
  now: () => name(here()),
  show(target) {
    if (target === name(here())) return;
    const playing = wait.playing;
    wait.playing = true;
    if (paths.has(target)) go(paths.get(target));
    else restart();
    wait.playing = playing;
  },
};
