import { html } from "../lib/html.js";
import { picture } from "../lib/picture.js";

export const hero = ({ name, picture: file }) => html`
  <header class="hero">
    <img src="${picture(`${file}.avif`)}" alt="">
    <h1><small>Destination:</small> ${name}</h1>
  </header>`;
