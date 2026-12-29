export const escape = (text) =>
  String(text).replace(/[&<>"]/g, (sign) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[sign]);
export const icon = (name) => `<svg class="icon" aria-hidden="true"><use href="#${name}"/></svg>`;

export function keepInList(list, item) {
  const box = list.getBoundingClientRect();
  const at = item.getBoundingClientRect();
  if (at.top < box.top) list.scrollTop -= box.top - at.top;
  if (at.bottom > box.bottom) list.scrollTop += at.bottom - box.bottom;
}
