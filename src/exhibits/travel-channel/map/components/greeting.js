import { html } from "../lib/html.js";
import { picture } from "../lib/picture.js";

const MOST_LETTERS_IN_TWO_LINES = 55;

export const greeting = (words) => html`
  <section class="greeting${words.length > MOST_LETTERS_IN_TWO_LINES && " long"}">
    <h2>The Globe says...</h2>
    <q id="greeting">${words}</q>
    <a class="spin" aria-describedby="greeting" href="#Asia/Japan/Tokyo?globe=yes"><img src="${picture("spin-again.svg")}" alt="Spin Again!"></a>
    <button type="button">Close</button>
  </section>`;
