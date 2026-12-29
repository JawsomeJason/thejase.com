import { html } from "../lib/html.js";

export const trail = (steps, name) => html`
  <nav class="trail" aria-label="Breadcrumb">
    <ol>
      <li>Places &amp; Trips</li>
      ${steps.map(({ name, path }) => html`<li>${path ? html`<a href="#${path}">${name}</a>` : name}</li>`)}
      <li aria-current="page">${name}</li>
    </ol>
  </nav>`;
