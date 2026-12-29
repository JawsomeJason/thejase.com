import { icon } from "../lib/dom.js";
import { personOf } from "../data/people.js";

export const teamView = (layer, held) =>
  `<ol class="team" aria-label="Users in the order of the rotation">${layer.people
    .map((id, at) => {
      const { name, color } = personOf(id);
      const isHeld = held?.layer === layer.id && held.at === at;
      return `<li data-person="${color}" data-at="${at}"${isHeld ? ' class="held"' : ""}><button type="button" class="grip" data-key="grip-${layer.id}-${at}" data-grip="${layer.id}" aria-label="${name}, ${at + 1} of ${layer.people.length}" aria-describedby="order-help">${icon("move")}<b>${name}</b></button><button type="button" class="remove" data-act="remove" data-key="remove-${layer.id}-${at}" data-layer="${layer.id}" aria-label="Remove ${name}">${icon("cross")}</button></li>`;
    })
    .join("")}</ol>`;
