// A page hears no key while its first script waits for a sheet, so this stands before every sheet. header.js takes the keys over.
globalThis._early = {
  pressed: [],
  hear(event) {
    const rel = { ArrowRight: "next", ArrowLeft: "prev" }[event.key];
    if (!rel || event.repeat || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
    event.preventDefault();
    _early.pressed.push(rel);
  },
};
addEventListener("keydown", _early.hear, true);
