globalThis._pages = (() => {
  const order = document.documentElement.dataset.order.split(" ");
  const place = (url) => order.indexOf(new URL(url, location.href).pathname);
  const here = place(location.href);
  /* The visit to the wall that this walk began with: only companies and the form at their end stand between it and this page. */
  const wallBehind = () => {
    if (here < 1) return null;
    const entries = window.navigation?.entries() ?? [];
    for (let at = (window.navigation?.currentEntry?.index ?? 0) - 1; at >= 0; at--) {
      const found = place(entries[at].url);
      if (found === 0 && !entries[at].url.endsWith("#your-idea")) return entries[at];
      if (found < 0) return null;
    }
    return null;
  };
  /* WebKit drops the way back when it is asked for a second time before it has arrived, and it can report an AbortError for a way back that still arrives. */
  const ASK_AGAIN_MS = 3000;
  let askedAt = -Infinity;
  addEventListener("pageshow", ({ persisted }) => { if (persisted) askedAt = -Infinity; });
  const go = (at) => {
    const wall = at === 0 && wallBehind();
    if (!wall) return location.assign(order[at]);
    if (performance.now() - askedAt < ASK_AGAIN_MS) return;
    askedAt = performance.now();
    for (const step of Object.values(navigation.traverseTo(wall.key))) step.catch(() => {});
  };
  const mark = () => document.documentElement.toggleAttribute("data-from-wall", Boolean(wallBehind()));
  mark();
  document.addEventListener("prerenderingchange", mark);
  return { order, place, here, isCompany: (at) => at > 0 && at < order.length - 1, wallBehind, go };
})();
