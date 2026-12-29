import { headerOf, screenOf } from "../screens/app.js";
import { app, root, state } from "./state.js";

const KEYS = ["data-key", "data-love", "data-tab", "data-take", "data-open", "data-go"];

function replacementOf(element) {
  const key = KEYS.find((name) => element?.hasAttribute(name));
  return key && root.querySelector(`[${key}="${CSS.escape(element.getAttribute(key))}"]`);
}
function draw(place, html) {
  const focused = root.activeElement;
  place.outerHTML = html;
  if (!focused?.isConnected) replacementOf(focused)?.focus({ preventScroll: true });
}

export const showHeader = () => draw(app.querySelector(".header"), headerOf(state));
export function show() {
  showHeader();
  draw(app.querySelector(".screen"), `<div class="screen">${screenOf(state)}</div>`);
}
