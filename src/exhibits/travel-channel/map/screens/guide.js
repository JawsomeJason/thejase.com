import { cities } from "../data/cities.js";
import { slideshows } from "../components/cards.js";
import { clips } from "../components/clips.js";
import { globe } from "../components/home.js";
import { spot } from "../components/spot.js";
import { html } from "../lib/html.js";

const tab = (path, words, isOpen) => html`<li><a href="#${path}" ${isOpen && html`aria-current="page"`}>${words}</a></li>`;

const head = ({ show, name, airs, episode, path }, open) => html`
  <header>
    <h1>${show}</h1>
    <h2>Episode: ${name}</h2>
    <p>${airs}</p>
    <nav aria-label="Episode">
      <ul>
        ${tab(episode, "About the Episode", open === episode)}
        ${tab(path, "Travel Guide", open === path)}
      </ul>
    </nav>
  </header>`;

const side = ({ city }) => html`
  <div class="side">
    ${spot(cities[city])}
    ${globe}
  </div>`;

const list = ([kind, places]) => html`
  <h4>${kind}</h4>
  <ul style="--_rows: ${Math.ceil(places.length / 2)}">
    ${places.map(({ name, about, address }) => html`
      <li>
        <h5>${name}</h5>
        ${about && html`<p>${about}</p>`}
        <address>${address}</address>
      </li>`)}
  </ul>`;

export const guide = (place) => html`
  ${head(place, place.path)}
  <section class="listings">
    <h2>${place.title}</h2>
    <h3>${place.state}</h3>
    ${Object.entries(place.places).map(list)}
  </section>
  ${side(place)}`;

export const episode = (place) => html`
  ${head(place, place.episode)}
  <p class="about">${place.about}</p>
  ${clips({ all: place.clips }, "Episode Clips")}
  ${slideshows(place.slideshows, "Episode Slideshows")}
  ${side(place)}`;
