const tile = document.querySelector("#kickstarter");
const site = tile.querySelector(".old-site");
const film = site.shadowRoot?.querySelector("video");

tile.addEventListener("transitionrun", ({ target, propertyName }) => {
  if (propertyName !== "--thejase-tile-go" || !film) return;
  if (getComputedStyle(target).getPropertyValue("--thejase-tile-open") !== "1") return film.pause();
  film.currentTime = 0;
  film.play().catch(() => {});
});

addEventListener("pagehide", () => film?.pause());
