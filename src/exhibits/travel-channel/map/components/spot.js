import { html } from "../lib/html.js";

export const spot = ({ name, spot: [x, y] }) => html`
  <a class="spot" href="#Places_Trips" aria-label="${name} on the map of the world" style="--_x: ${x}; --_y: ${y}"><span>${name}</span></a>`;
