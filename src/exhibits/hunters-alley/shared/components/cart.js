import { picture, thingOf } from "../data/things.js";
import { dollars, escape } from "../data/words.js";

const arrow = '<svg viewBox="0 0 24 11" aria-hidden="true"><path d="M0 1h5.5l2 2.7h8.200V0L24 5.5 15.7 11V7.300H7.500l-2 2.7H0l1.900-4.500z"/></svg>';

export function cart(ids, isOpen) {
  const things = ids.map(thingOf);
  const last = things.at(-1);
  const inside = last
    ? `<div class="cart-last"><img src="${picture(last.id)}" alt=""><p>${escape(last.name)}<b>${dollars(last.price)}</b></p></div><p class="cart-total">Total <b>${dollars(things.reduce((sum, { price }) => sum + price, 0))}</b></p><a class="cart-out">Check out ${arrow}</a>`
    : "";
  return `<details class="cart"${isOpen ? " open" : ""}><summary data-key="cart">${ids.length ? `<i>(</i><b>${ids.length}</b><i>)</i> ` : ""}My Cart</summary><div class="cart-menu"><p class="cart-count">You have ${ids.length} item${ids.length === 1 ? "" : "s"} in your cart</p>${inside}</div></details>`;
}
