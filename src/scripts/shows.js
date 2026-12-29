// The Kickstarter tile plays the film of its project while it is open. Once in a visit it opens by itself, to show what the tiles do.
const WAIT = 1200;
const SHOWN = 4200; // as long as the pointer in the sheet of its home page takes
const SEEN = "wall:shown";

const tile = document.querySelector("#kickstarter");
const site = tile.querySelector(".old-site");
const film = site.shadowRoot?.querySelector("video");

tile.addEventListener("transitionrun", ({ target, propertyName }) => {
  if (propertyName !== "--_go" || !film) return;
  if (getComputedStyle(target).getPropertyValue("--_open") !== "1") return film.pause();
  film.currentTime = 0;
  film.play().catch(() => {});
});

addEventListener("pagehide", () => film?.pause());

const isInView = () => {
  const { top, bottom } = tile.getBoundingClientRect();
  return top >= 0 && bottom <= innerHeight;
};
const cameFromHere = () => document.referrer.startsWith(`${location.origin}/`) || performance.getEntriesByType("navigation")[0]?.type === "back_forward";

const showOnce = () => {
  if (sessionStorage.getItem(SEEN) || cameFromHere()) return;
  sessionStorage.setItem(SEEN, "yes");
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  const acts = new AbortController();
  let timer;
  const stop = () => {
    acts.abort();
    clearTimeout(timer);
    tile.classList.remove("pointed");
    delete site.dataset.shows;
  };
  const listen = (type, hear = stop) => addEventListener(type, hear, { signal: acts.signal, passive: true, capture: true });
  for (const type of ["scroll", "wheel", "keydown", "pointerdown", "touchstart", "pagehide"]) listen(type);
  listen("pointerover", ({ target }) => target.closest?.(".tile") && stop());
  document.addEventListener("visibilitychange", stop, { signal: acts.signal });

  const open = () => {
    if (!isInView() || tile.closest("[inert]") || document.querySelector(".tile:hover")) return stop();
    site.dataset.shows = "";
    tile.classList.add("pointed");
    timer = setTimeout(() => {
      tile.classList.remove("pointed");
      timer = setTimeout(stop, 600);
    }, SHOWN);
  };
  const ready = () => {
    if (film) film.preload = "auto";
    timer = setTimeout(open, WAIT);
  };
  if (document.readyState === "complete") ready();
  else listen("load", ready);
};

const whenSeen = () => {
  if (!document.hidden) return showOnce();
  document.addEventListener("visibilitychange", whenSeen, { once: true });
};
whenShown(whenSeen);
