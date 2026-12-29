import { html } from "../lib/html.js";

export const poll = (item) => item && html`
  <form class="poll" inert>
    <h2>Poll</h2>
    <fieldset>
      <legend>${item.question}</legend>
      ${item.answers.map((answer) => html`<label><input type="radio" name="poll" tabindex="-1" aria-hidden="true">${answer}</label>`)}
    </fieldset>
    <button disabled>Submit</button>
  </form>`;
