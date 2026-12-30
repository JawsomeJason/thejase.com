import { host, parts, wait } from "./window.js";
import { addressOf, openAtTheMap, show } from "./pages.js";

const { view, main } = parts;
let now = "";

export const here = () => now;

const ask = (type, target) => host.dispatchEvent(new CustomEvent(type, { detail: target }));

export const go = (target) => ask("open", target);

export function restart() {
  ask("restart", "");
  openAtTheMap();
}

host.pages = {
  first: "",
  get: (target) => ({ target, address: addressOf(target) }),
  draw({ target }, top) {
    now = target;
    show(target);
    view.scrollTop = top ?? 0;
    if (top === undefined && !wait.playing) (host.shadowRoot.querySelector(".greeting .spin") ?? main).focus({ preventScroll: true });
  },
  leave: () => view.scrollTop,
};
