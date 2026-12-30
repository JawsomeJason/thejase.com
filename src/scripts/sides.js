/** A fast pointer is deep inside at its first event, so its last place outside decides. */
export const entryPoint = ({ left, right, top, bottom }, before, now) => {
  if (!before) return now;
  const [dx, dy] = [now[0] - before[0], now[1] - before[1]];
  const share = Math.max(0, dx > 0 ? (left - before[0]) / dx : dx < 0 ? (right - before[0]) / dx : 0, dy > 0 ? (top - before[1]) / dy : dy < 0 ? (bottom - before[1]) / dy : 0);
  return share > 1 ? now : [before[0] + dx * share, before[1] + dy * share];
};

export const nearestSide = ({ left, right, top, bottom }, [x, y], sides) => {
  const away = { left: x - left, right: right - x, top: y - top, bottom: bottom - y };
  return sides.reduce((best, side) => (away[side] < away[best] ? side : best));
};

export const turnToPointer = (tile, box, before, now) => {
  const style = getComputedStyle(tile.querySelector(".face"));
  if (Number(style.getPropertyValue("--thejase-tile-go")) >= 0.02) return;
  const sides = style.getPropertyValue("--thejase-tile-sides").trim().split(/\s+/);
  const found = nearestSide(box, entryPoint(box, before, now), sides);
  if (found === sides[0]) delete tile.dataset.from;
  else tile.dataset.from = found;
};
