import { host, parts, wait } from "./window.js";
import { openAtTheMap, show } from "./pages.js";

const { view, main, back, forward } = parts;
let entries = [{ address: "", top: 0 }];
let at = 0;

function arrive(top) {
  show(entries[at].address);
  view.scrollTop = top;
  back.disabled = at === 0;
  forward.disabled = at === entries.length - 1;
  if (!wait.playing) (host.shadowRoot.querySelector(".greeting .spin") ?? main).focus({ preventScroll: true });
  host.dispatchEvent(new Event("screen"));
}

function leave(next) {
  entries[at].top = view.scrollTop;
  at = next;
}

export const here = () => entries[at].address;

export function go(address) {
  leave(at + 1);
  entries = [...entries.slice(0, at), { address, top: 0 }];
  arrive(0);
}

export function travel(step) {
  if (!entries[at + step]) return;
  leave(at + step);
  arrive(entries[at].top);
}

export function restart() {
  entries = [{ address: "", top: 0 }];
  at = 0;
  show("");
  back.disabled = forward.disabled = true;
  openAtTheMap();
  host.dispatchEvent(new Event("screen"));
}
