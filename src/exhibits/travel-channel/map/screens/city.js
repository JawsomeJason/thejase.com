import { html } from "../lib/html.js";
import { picture } from "../lib/picture.js";
import { clips } from "../components/clips.js";
import { globe } from "../components/home.js";
import { guides } from "../components/guides.js";
import { hero } from "../components/hero.js";
import { ideas, slideshows } from "../components/cards.js";
import { spot } from "../components/spot.js";
import { trail } from "../components/trail.js";

const TOPICS = [
  "Getting There & Around", "Hotels", "Restaurants", "Attractions", "Nightlife & Arts", "Shopping", "Business Travel", "Practical Info",
  "District Guide", "Historical Background", "Fun Facts",
  "Video", "Photos",
];

const topics = html`<ul class="topics">${TOPICS.map((topic) => html`<li>${topic}</li>`)}</ul>`;

const guidebook = ({ name, videos }) => videos.length > 0 && html`
  <h3>Video Guidebook</h3>
  <p class="tagline">Discover the best of ${name} with Travel Channel</p>
  <ul>
    ${videos.map(({ title, count, picture: file }) => html`
      <li>
        <img src="${picture(`${file}.avif`)}" alt="">
        <strong>${title}</strong> (${count})
      </li>`)}
  </ul>`;

const slideshow = ({ slideshow }) => slideshow && html`
  <figure>
    ${slideshow.path
      ? html`<a href="#${slideshow.path}"><img src="${picture(`${slideshow.picture}.avif`)}" alt="">${slideshow.title}</a>`
      : html`<img src="${picture(`${slideshow.picture}.avif`)}" alt=""><figcaption>${slideshow.title}</figcaption>`}
  </figure>`;

const overview = (place) => place.overview && html`
  <section class="overview">
    <h2>${place.name} Overview</h2>
    <p>${place.overview}</p>
    ${slideshow(place)}
    ${guidebook(place)}
  </section>`;

export const city = (place, steps) => html`
  ${hero(place)}
  ${trail(steps, place.name)}
  ${topics}
  ${overview(place)}
  ${ideas(place.name, place.ideas)}
  ${slideshows(place.slideshows)}
  ${clips(place.clips)}
  <div class="side">
    ${spot(place)}
    ${globe}
    ${guides(place.name, place.guides)}
  </div>`;
