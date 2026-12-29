import { html } from "../lib/html.js";
import { picture } from "../lib/picture.js";

export const ideas = (name, items) => items.length > 0 && html`
  <section class="cards">
    <h2>Trip Ideas for ${name}</h2>
    <ul>
      ${items.map(({ title, text }) => html`
        <li>
          <h3 class="more">${title}</h3>
          <p class="text">${text}</p>
        </li>`)}
    </ul>
  </section>`;

export const slideshows = (items) => items.length > 0 && html`
  <section class="cards">
    <h2>Related Slideshows</h2>
    <p class="all more">View all</p>
    <ul>
      ${items.map(({ kind, title, photos, picture: file }) => html`
        <li>
          <img src="${picture(`${file}.avif`)}" alt="">
          <p class="kind">${kind}</p>
          <h3 class="more">${title}</h3>
          <p>${photos && `(${photos})`}</p>
        </li>`)}
    </ul>
  </section>`;
