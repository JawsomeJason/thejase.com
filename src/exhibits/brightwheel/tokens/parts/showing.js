/* Whether a visitor has taken over, and whether the window is in view. */

import { playing, root, win } from "./dom.js";

export let taken = false;

export function takeOver() {
  if (playing.quiet) return;
  taken = true;
  win.classList.remove("waiting");
}

export function wait() {
  taken = false;
  win.classList.add("waiting");
}

export const running = () => win.classList.toggle("asleep", !root.classList.contains("run"));
