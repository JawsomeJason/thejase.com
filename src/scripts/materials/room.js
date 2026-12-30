const AIR = 3;
/** How much room a part has: to the edges of the layer that it hangs over, and for a photograph its own size. */
export function measurePart(part, layer) {
  const [own, all] = [part.getBoundingClientRect(), layer.getBoundingClientRect()];
  const grows = 0.02 * Number(part.style.getPropertyValue("--thejase-parallax-level"));
  const room = (before, after, size) => `${Math.max(0, Math.min(before, after) - AIR - (grows * size) / 2)}px`;
  part.style.setProperty("--thejase-parallax-room-x", room(own.left - all.left, all.right - own.right, own.width));
  part.style.setProperty("--thejase-parallax-room-y", room(own.top - all.top, all.bottom - own.bottom, own.height));
  part.style.setProperty("--thejase-parallax-side", `${Math.min(own.width, own.height)}px`);
}
