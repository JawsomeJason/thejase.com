// `:focus-visible` is also true for a pressed select or text field. This tells a thing that its focus came from a pointer, so that it draws no ring.
// In a text field only Tab brings the ring, or it would jump up while somebody types.
function noRingByPointer(thing) {
  thing.addEventListener("pointerdown", () => thing.classList.add("is-by-pointer"), true);
  addEventListener("keydown", ({ key, target }) => {
    const isText = target.matches?.("textarea, [contenteditable], input:not([type=range], [type=radio], [type=checkbox])");
    if (key === "Tab" || (!isText && !["Shift", "Control", "Alt", "Meta"].includes(key))) thing.classList.remove("is-by-pointer");
  }, true);
}
