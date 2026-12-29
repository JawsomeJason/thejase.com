import { html } from "../lib/html.js";
import { picture } from "../lib/picture.js";

const series = (kind) => kind.toLowerCase().replace(/(^|\s)\w/g, (letter) => letter.toUpperCase());

const list = (clips) => html`
  <ul>
    ${clips.map(({ kind, title, time, picture: file }) => html`
      <li>
        <img src="${picture(`${file}.avif`)}" alt="">
        <p class="kind">${kind}</p>
        <h3>${title}</h3>
        <time datetime="PT${time.replace(":", "M")}S">${time}</time>
        ${kind && html`<p>More: ${series(kind)}</p>`}
      </li>`)}
  </ul>`;

const choices = (orders) => html`
  <fieldset>
    <legend>Order of the clips</legend>
    ${orders.map((order, i) => html`<label><input type="radio" name="order" ${i === 0 && "checked"}>${order}</label>`)}
  </fieldset>`;

export function clips(orders) {
  const names = Object.keys(orders);
  if (!names.length) return "";
  return html`
    <section class="clips">
      <h2>Related Clips</h2>
      <p class="all more">View all</p>
      ${names.length > 1 && choices(names)}
      ${Object.values(orders).map(list)}
    </section>`;
}
