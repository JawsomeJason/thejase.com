import { html } from "../lib/html.js";
import { parts } from "../flow/window.js";

const copy = (selector) => html([parts.main.querySelector(selector).outerHTML]);

export const globe = copy(".globe");
export const world = copy(".world");
