import { html } from "../lib/html.js";
import { picture } from "../lib/picture.js";

export const greeting = (words) => html`
  <section class="greeting">
    <h2>The Globe says...</h2>
    <q>${words}</q>
    <a class="spin" href="#Asia/Japan/Tokyo?globe=yes"><img src="${picture("spin-again.svg")}" alt="Spin Again!"></a>
    <button type="button">Close</button>
  </section>`;
