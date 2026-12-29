import { html } from "../lib/html.js";
import { globe, world } from "../components/home.js";

const TOPICS = [
  "Art, Music and Culture", "Beaches", "Budget and Student Travel", "Business Travel", "Cruises", "Family Travel", "Food and Drink", "Getaways",
  "Haunted Travels", "History USA", "Luxury Travel", "Mancations", "Outdoors and Adventure", "Pet Travel", "Road Trips and National Parks",
  "Romance and Honeymoons", "Shopping", "Skiing", "Sports Vacations", "Travel Tips", "Vegas Vacations", "Wellness and Renewal",
];
const TOP = ["Chicago, United States", "Napa Valley, United States", "Kansas City, United States", "Charleston, United States", "Amsterdam, The Netherlands"];

const list = (items) => items.map((item) => html`<li>${item}</li>`);

export const places = html`
  <h1>Places &amp; Trips</h1>
  <section class="topics">
    <h2>Trips By Topic</h2>
    <ul>${list(TOPICS)}</ul>
  </section>
  <section class="map">
    <h2>Explore the World With Travel Channel</h2>
    ${world}
  </section>
  ${globe}
  <section class="top">
    <h2>Top 5 Destinations</h2>
    <ol>${list(TOP)}</ol>
  </section>`;
