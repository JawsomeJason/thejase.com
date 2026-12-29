(() => {
  /* Firefox does not scroll to what already peeks in. */
  addEventListener("keyup", ({ key }) => {
    if (key === "Tab") document.activeElement.closest(".tile:not([data-open]), .table li")?.scrollIntoView({ block: "nearest" });
  });

  /* Tiles beside each other share the height that they take together, so each one gets its turn while they pass the middle. */
  const turnsOf = (tiles) => {
    const boxes = tiles.map((tile) => [tile, tile.getBoundingClientRect()]).sort(([, a], [, b]) => a.top - b.top || a.left - b.left);
    const turns = new Map();
    while (boxes.length) {
      const band = [boxes.shift()];
      const end = () => Math.max(...band.map(([, { bottom }]) => bottom));
      while (boxes.length && boxes[0][1].top < end()) band.push(boxes.shift());
      const start = band[0][1].top, share = (end() - start) / band.length;
      band.forEach(([tile], at) => turns.set(tile, [start + at * share, start + (at + 1) * share]));
    }
    return turns;
  };
  const openByScroll = (tiles) => {
    let open = null;
    let waiting = false;
    const pick = () => {
      waiting = false;
      const middle = innerHeight / 2;
      const turns = turnsOf(tiles);
      const away = (tile) => {
        const [top, bottom] = turns.get(tile);
        if (bottom < innerHeight * 0.2 || top > innerHeight * 0.8) return Infinity;
        const down = Math.max(top - middle, middle - bottom, 0);
        return down * 4 + Math.abs((top + bottom) / 2 - middle) - (tile === open ? 24 : 0);
      };
      const next = scrollY < 40 ? null : tiles.reduce((best, tile) => (away(tile) < away(best) ? tile : best));
      const chosen = next && away(next) < Infinity ? next : null;
      if (chosen === open) return;
      open?.classList.remove("pointed");
      open = chosen;
      open?.classList.add("pointed");
    };
    addEventListener("scroll", () => {
      if (waiting) return;
      waiting = true;
      requestAnimationFrame(pick);
    }, { passive: true });
    pick();
  };

  addEventListener("DOMContentLoaded", () => {
    if (matchMedia("(hover: none)").matches) openByScroll([...document.querySelectorAll(".tile[data-brand]")]);
  });
})();
