import { html } from "../lib/html.js";
import { picture } from "../lib/picture.js";
import { trail } from "../components/trail.js";
import { FIRST, PLACE, captions, slides, trailOfSlides } from "../data/slideshow.js";

const photo = (name) => picture(`slides/${name}.avif`);

const step = (words, to) => (to ? html`<a href="#${to}">${words}</a>` : html`<span>${words}</span>`);

const strip = (at) => html`
  <nav class="strip" aria-label="Photos">
    <ol>
      ${slides.map((to, i) => html`
        <li>
          <a href="#${to}"${i === at && html` aria-current="page"`}>
            ${i < captions.length
              ? html`<img src="${photo(`${i + 1}-small`)}" width="68" height="38" alt="Photo ${i + 1}">`
              : html`<span class="end">The end</span>`}
          </a>
        </li>`)}
    </ol>
  </nav>`;

const frame = (at) => html`
  <figure>
    <img src="${photo(at + 1)}" width="596" height="334" alt="">
    <figcaption>${captions[at]}</figcaption>
  </figure>
  ${strip(at)}`;

const MORE = [{ title: "Exclusive Hotels", file: "hotel" }, { title: "Paris Slideshow", file: "slides/1", to: FIRST }];

const end = () => html`
  <section class="end-of-slides">
    <p class="again">${step("Return to Beginning", FIRST)}</p>
    <h2>More Slideshows</h2>
    <ul>
      ${MORE.map(({ title, file, to }) => html`
        <li>
          <img src="${picture(`${file}.avif`)}" width="190" height="107" alt="">
          <p>Paris</p>
          <h3 class="more">${step(title, to)}</h3>
          <p>(10 Photos)</p>
        </li>`)}
    </ul>
    <p class="more">See all Paris Slideshows</p>
    <p class="more">${step("More about Paris", PLACE)}</p>
  </section>`;

export const slideshow = (at) => html`
  ${trail(trailOfSlides, "Paris Slideshow")}
  <section class="slides">
    <header>
      <p>France &gt; Paris</p>
      <h1>Paris Slideshow</h1>
      <a class="exit" href="#${PLACE}">Exit Slideshow</a>
    </header>
    <ul class="tools">
      <li>Rate this slideshow</li>
      <li>Share</li>
      <li>Link to this Slideshow</li>
    </ul>
    <p class="steps">${step("prev", slides[at - 1])} <b>${at + 1} of ${slides.length}</b> ${step("next", slides[at + 1])}</p>
    ${at < captions.length ? frame(at) : end()}
  </section>
  <aside>
    <h2>Learn more about:</h2>
    <p class="more">${step("Paris", PLACE)}</p>
    <h2>Top-rated Paris Slideshows</h2>
    <ul>
      <li class="more">Exclusive Hotels</li>
      <li class="more">${step("Paris Slideshow", at ? FIRST : null)}</li>
      <li class="more">Paris Journal</li>
      <li class="more">See all</li>
    </ul>
  </aside>`;
