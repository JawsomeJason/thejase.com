import { html } from "../lib/html.js";
import { picture } from "../lib/picture.js";

export const guides = (name, items) => items.length > 0 && html`
  <aside class="guides">
    <h2>Where We've Been in ${name}</h2>
    <ul>
      ${items.map(({ by, place, picture: file }) => html`
        <li>
          <img src="${picture(`${file}.avif`)}" alt="">
          <p>${by} <strong class="more">${place}</strong></p>
        </li>`)}
    </ul>
  </aside>`;
