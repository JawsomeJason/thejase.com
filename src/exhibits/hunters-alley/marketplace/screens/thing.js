import { heart } from "../../shared/components/heart.js";
import { seller } from "../../shared/components/seller.js";
import { moreFrom, picture } from "../../shared/data/things.js";
import { dollars, escape, NOTES, SHIPPING, UNTIL } from "../../shared/data/words.js";

export const TABS = ["Description", "The specs", "Shipping"];

const paneOf = (thing, tab) =>
  tab === 0
    ? `<p class="said">“${escape(thing.words)}”</p>`
    : tab === 1
      ? `<dl>${["material", "size", "condition"].map((kind) => `<dt>${kind}</dt><dd>${escape(thing[kind])}</dd>`).join("")}</dl>`
      : `<p>${SHIPPING}</p>`;

const note = ([who, text]) => `<li><b>${escape(who)}</b><p>“${escape(text)}”</p></li>`;

export function thingScreen(thing, { isLoved, tab, notes, draft }) {
  const all = [...NOTES.map(([who, text]) => [who || thing.seller, text]), ...notes.map((text) => ["You", text])];
  return `<article class="thing">
<p class="crumbs"><a>${escape(thing.category)}</a> &gt; ${escape(thing.name)}</p>
<img class="thing-picture" src="${picture(`${thing.id}-large`)}" alt="${escape(thing.name)}">
<div class="buy"><p class="until">Available Until: ${UNTIL}</p><h2 tabindex="-1" data-key="title">${escape(thing.name)}</h2><p class="price">${dollars(thing.price)}</p>${heart(thing, isLoved, "wide")}
<button type="button" class="take" data-take="${thing.id}">I’ll take it</button>
<div class="tabs" role="tablist" aria-label="About this thing">${TABS.map((name, at) => `<button type="button" role="tab" id="tab-${at}" aria-controls="pane" aria-selected="${at === tab}" tabindex="${at === tab ? 0 : -1}" data-tab="${at}">${name}</button>`).join("")}</div>
<div class="pane" id="pane" role="tabpanel" aria-labelledby="tab-${tab}">${paneOf(thing, tab)}</div>${seller(thing.seller)}
<h3 class="bar">${all.length} notes</h3><ul class="notes">${all.map(note).join("")}</ul>
<form class="leave"><textarea rows="3" maxlength="300" aria-label="Your note" data-key="note">${escape(draft)}</textarea><button type="submit">Leave a note</button></form></div>
<div class="more"><h3 class="bar">More from this seller</h3><ul>${moreFrom(thing).map(({ id, name }) => `<li><button type="button" data-open="${id}"><img src="${picture(id)}" alt="${escape(name)}"></button></li>`).join("")}</ul></div>
</article>`;
}
