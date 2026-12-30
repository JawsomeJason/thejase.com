import { turnToPointer } from "./sides.js";

let last, before;
addEventListener("pointermove", ({ target, clientX, clientY, pointerType }) => {
  if (pointerType === "touch") return;
  const tile = target.closest?.(".tile[data-brand]");
  const now = [clientX, clientY];
  if (tile && tile !== last) turnToPointer(tile, tile.getBoundingClientRect(), before, now);
  last = tile;
  before = now;
}, { passive: true });

addEventListener("click", (event) => {
  if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  event.target.closest?.(".tile[data-brand]")?.classList.add("closing");
});
addEventListener("pageshow", () => {
  for (const tile of document.querySelectorAll(".closing")) tile.classList.remove("closing");
});
