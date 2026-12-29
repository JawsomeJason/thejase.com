import { escape } from "../lib/dom.js";
import { people } from "../data/people.js";

export const peopleLike = (text) => people.filter(({ name }) => name.toLowerCase().includes(text.trim().toLowerCase()));

export function personFieldView(layer, picking) {
  const isOpen = picking?.layer === layer.id;
  const found = isOpen ? peopleLike(picking.text) : [];
  const list = found.length
    ? `<ul role="listbox" id="people-${layer.id}" aria-label="Users">${found.map(({ id, name }, i) => `<li role="option" id="person-${layer.id}-${id}" data-act="add" data-layer="${layer.id}" data-id="${id}" aria-selected="${i === picking.at}">${escape(name)}</li>`).join("")}</ul>`
    : isOpen
      ? `<ul><li>No matches found</li></ul>`
      : "";
  const active = found[picking?.at];
  return `<div class="person-field"><input class="field" type="text" role="combobox" data-key="person-${layer.id}" data-layer="${layer.id}" data-field="person" aria-label="Select a User" placeholder="Select a User" value="${escape(isOpen ? picking.text : "")}" aria-expanded="${found.length > 0}"${found.length ? ` aria-controls="people-${layer.id}"` : ""} aria-autocomplete="list"${active ? ` aria-activedescendant="person-${layer.id}-${active.id}"` : ""} autocomplete="off" spellcheck="false">${list}</div>`;
}
