import { drawing } from "../shared/components/heart.js";
import { picture, thingOf } from "../shared/data/things.js";
import { dollars } from "../shared/data/words.js";

const { id, loves, price } = thingOf("zigzag-throw");

export const front = () =>
  `<div class="front"><img src="${picture(id)}" alt="" loading="lazy" decoding="async"><span class="love">${drawing}<b>${loves}</b><b>${loves + 1}</b></span><span class="price">${dollars(price)}</span><svg class="hand" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 2l16 9-7 2-3 7z"/></svg></div>`;
