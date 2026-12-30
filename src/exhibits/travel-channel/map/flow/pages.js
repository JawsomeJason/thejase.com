import { cities } from "../data/cities.js";
import { guides } from "../data/guides.js";
import { regions } from "../data/regions.js";
import { slides } from "../data/slideshow.js";
import { fetchPictures } from "../lib/picture.js";
import { greeting } from "../components/greeting.js";
import { city } from "../screens/city.js";
import { episode, guide } from "../screens/guide.js";
import { places } from "../screens/places.js";
import { region } from "../screens/region.js";
import { slideshow } from "../screens/slideshow.js";
import { host, parts } from "./window.js";

const SITE = "http://www.travelchannel.com/";
const { view, main } = parts;
const home = main.innerHTML;
const PLACES = "Places_Trips";

const words = (part) => part.replaceAll("_", " ");

function cityPage(path) {
  const [first, ...rest] = path.split("/").slice(0, -1);
  return city(cities[path], [{ name: words(first), path: first }, ...rest.map((part) => ({ name: words(part) }))]);
}

function pageOf(target) {
  if (target === PLACES) return { kind: "places", markup: places };
  if (slides.includes(target)) return { kind: "slideshow", markup: slideshow(slides.indexOf(target)) };
  for (const place of guides) {
    if (target === place.path) return { kind: "guide", markup: guide(place) };
    if (target === place.episode) return { kind: "guide", markup: episode(place) };
  }
  const [path, query] = target.split("?");
  if (regions[path]) return { kind: "region", markup: region(regions[path]) };
  if (cities[path]) return { kind: "city", markup: cityPage(path), banner: query && greeting(cities[path].greeting) };
  return { kind: "home", markup: home };
}

export function addressOf(target) {
  const { kind } = pageOf(target);
  if (kind === "home") return SITE;
  if (kind === "guide") return `${SITE}${target}`;
  return `${SITE}travelchannel/Places_Trips/Destinations${kind === "places" ? "" : `/${target}`}`;
}

export function show(target) {
  const { kind, markup, banner } = pageOf(target);
  for (const link of host.shadowRoot.querySelectorAll(".masthead a")) link.ariaCurrent = link.hash === (target && `#${target}`) ? "page" : null;
  main.className = kind;
  main.innerHTML = markup;
  host.shadowRoot.querySelector(".greeting")?.remove();
  if (banner) main.insertAdjacentHTML("beforebegin", banner);
}

export function fetchPicturesOf(target) {
  const { markup, banner = "" } = pageOf(target);
  fetchPictures(`${banner}${markup}`);
}

export function openAtTheMap() {
  const world = main.querySelector(".explore");
  view.scrollTop += world.getBoundingClientRect().top - view.getBoundingClientRect().top - 12;
}
