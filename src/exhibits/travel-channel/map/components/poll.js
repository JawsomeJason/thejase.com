import { html } from "../lib/html.js";

export const poll = (item) => item && html`
  <section class="poll">
    <h2>Poll</h2>
    <h3>${item.question}</h3>
    <ul>${item.answers.map((answer) => html`<li>${answer}</li>`)}</ul>
  </section>`;
