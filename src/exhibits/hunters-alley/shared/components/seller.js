import { things } from "../data/things.js";
import { escape } from "../data/words.js";

const sellers = [...new Set(things.map(({ seller }) => seller))];

export const seller = (name) =>
  `<p class="seller"><i style="--_color: var(--hunters-alley-color-seller-${sellers.indexOf(name) + 1})" aria-hidden="true">${name.replace("The ", "")[0]}</i><span>Listed By: <b>${escape(name)}</b></span></p>`;
