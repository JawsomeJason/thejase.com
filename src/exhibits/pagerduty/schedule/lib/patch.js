const keyOf = (node) => node.dataset?.key;
const isSame = (one, other) => one.nodeName === other.nodeName && keyOf(one) === keyOf(other);

function patchAttributes(node, wanted) {
  for (const { name } of [...node.attributes]) if (!wanted.hasAttribute(name)) node.removeAttribute(name);
  for (const { name, value } of wanted.attributes) if (node.getAttribute(name) !== value) node.setAttribute(name, value);
}

function patchField(node, wanted) {
  if (node.localName === "select" || node.type === "text") {
    if (node.value !== wanted.value) node.value = wanted.value;
  } else if (node.localName === "input") node.checked = wanted.checked;
}

/* Changes only what differs, so that the focus, the caret and a screen reader keep their place. */
export function patch(node, wanted) {
  let place = node.firstChild;
  for (const next of [...wanted.childNodes]) {
    let match = place;
    while (match && !isSame(match, next)) match = match.nextSibling;
    if (!match) {
      node.insertBefore(next, place);
      continue;
    }
    while (place !== match) {
      const gone = place;
      place = place.nextSibling;
      gone.remove();
    }
    place = place.nextSibling;
    if (match.nodeType === Node.ELEMENT_NODE) {
      patchAttributes(match, next);
      patch(match, next);
      patchField(match, next);
    } else if (match.data !== next.data) match.data = next.data;
  }
  while (place) {
    const gone = place;
    place = place.nextSibling;
    gone.remove();
  }
}
