import { html } from "../lib/html.js";
import { picture } from "../lib/picture.js";

export const guides = (name, items) => items.length > 0 && html`
  <aside class="guides">
    <h2>Where We've Been in ${name}</h2>
    <ul>
      ${items.map(({ by, place, picture: file, path }) => html`
        <li>
          <img src="${picture(`${file}.avif`)}" alt="">
          <p>${path ? html`<a href="#${path}">${by} <strong>${place}</strong></a>` : html`${by} <strong>${place}</strong>`}</p>
        </li>`)}
    </ul>
  </aside>`;
