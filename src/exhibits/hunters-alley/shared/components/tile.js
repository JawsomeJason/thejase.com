import { picture } from "../data/things.js";
import { dollars, escape } from "../data/words.js";
import { heart } from "./heart.js";
import { seller } from "./seller.js";

export const tile = (thing, { size, column, isLoved, isEarly }) => `<li class="tile ${size}" style="--_column: ${column}">
<div class="tile-picture"><img src="${picture(thing.id + (size === "large" ? "-large" : ""))}" alt="" ${isEarly ? "" : 'loading="lazy"'} decoding="async"></div>
<div class="tile-words"><p class="tile-name"><button type="button" data-open="${thing.id}">${escape(thing.name)}</button></p><p class="price">${dollars(thing.price)}</p><p class="tile-story">${escape(thing.words)}</p>${seller(thing.seller)}</div>
${heart(thing, isLoved)}</li>`;
