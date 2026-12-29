import { html } from "../lib/html.js";
import { cities } from "../data/cities.js";
import { clips } from "../components/clips.js";
import { globe } from "../components/home.js";
import { guides } from "../components/guides.js";
import { hero } from "../components/hero.js";
import { ideas, slideshows } from "../components/cards.js";
import { poll } from "../components/poll.js";
import { trail } from "../components/trail.js";

const pages = new Map(Object.entries(cities).map(([path, { name }]) => [name, path]));

const link = (name) => (pages.has(name) ? html`<a href="#${pages.get(name)}">${name}</a>` : name);

const entry = (guidebooks) => (name) => guidebooks.includes(name)
  ? html`<dd class="guidebook">${link(name)}</dd>`
  : html`<dd>${link(name)}</dd>`;

const top = ({ name, top }) => top.length > 0 && html`
  <h2>Top destinations in ${name}:</h2>
  <ul>${top.map((city) => html`<li>${link(city)}</li>`)}</ul>`;

export const region = (place) => html`
  ${hero(place)}
  ${trail([], place.name)}
  <section class="cities">
    ${top(place)}
    <h2>All:</h2>
    <dl>
      ${Object.entries(place.countries).map(([country, names]) => html`
        <dt class="more">${country}</dt>
        ${names.map(entry(place.guidebooks))}`)}
    </dl>
    <p>Video guidebook available</p>
  </section>
  ${ideas(place.name, place.ideas)}
  ${slideshows(place.slideshows)}
  ${clips(place.clips)}
  <div class="side">
    ${globe}
    ${guides(place.name, place.guides)}
    ${poll(place.poll)}
  </div>`;
