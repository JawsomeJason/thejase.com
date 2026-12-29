import fox from "../drawings/fox.svg?raw";
import wordmark from "../drawings/wordmark.svg?raw";
import { cart } from "./cart.js";

const binoculars = '<svg viewBox="0 0 16 15" aria-hidden="true"><path d="M3 1h3v2h4V1h3l2.6 8.2a3.6 3.6 0 1 1-6.6 2.5V9H7v2.7a3.6 3.6 0 1 1-6.6-2.5z"/></svg>';
const inert = (words, more = "") => `<a${more}>${words}</a>`;

export const header = ({ loves = 0, inCart = [], isCartOpen = false } = {}) => `<header class="header">
<div class="me"><span class="fox" aria-hidden="true">${fox}</span><p>${inert("My Account")}<span class="my-loves" data-key="loves"><i aria-hidden="true">♥</i> Loves (${loves})</span></p></div>
<p class="wordmark" role="img" aria-label="Hunters Alley">${wordmark}</p>
${cart(inCart, isCartOpen)}
<nav class="menu" aria-label="Hunters Alley"><button type="button" data-go="event">Discover</button><i aria-hidden="true">·</i><button type="button" data-go="shop">Shop</button><i aria-hidden="true">·</i>${inert("Sell")}<a class="search">${binoculars}Search</a></nav>
</header>`;
