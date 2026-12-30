const WAIT = 300;
let held, timer, check;
const letGo = () => {
  clearTimeout(timer);
  cancelAnimationFrame(check);
  held?.classList.remove("held");
  held = timer = undefined;
};
const leave = () => { if (held) timer ??= setTimeout(letGo, WAIT); };
addEventListener("pointerover", ({ target, pointerType }) => {
  if (pointerType === "touch") return;
  const tile = target.closest(".tile");
  if (!tile) return leave();
  if (tile === held) {
    clearTimeout(timer);
    timer = undefined;
    return;
  }
  letGo();
  held = tile;
  check = requestAnimationFrame(() => { if (getComputedStyle(tile).getPropertyValue("--thejase-tile-open") === "1") tile.classList.add("held"); });
});
document.documentElement.addEventListener("pointerleave", leave);
addEventListener("focusin", ({ target }) => { if (target.matches(":focus-visible")) letGo(); });
addEventListener("pagehide", letGo);
