import { host, parts } from "./window.js";
import { whenNear } from "../lib/picture.js";
import { fetchPicturesOf, openAtTheMap } from "./pages.js";
import { go, here, travel } from "./history.js";
import { spin } from "./spin.js";
import "./story.js";
import "./doors.js";

host.shadowRoot.addEventListener("click", (event) => {
  const link = event.target.closest("a");
  if (link) {
    event.preventDefault();
    go(link.matches(".spin") ? spin() : link.hash.slice(1));
  } else if (event.target.matches(".greeting button")) {
    event.target.parentElement.remove();
    parts.main.focus({ preventScroll: true });
  }
});
parts.back.addEventListener("click", () => travel(-1));
parts.forward.addEventListener("click", () => travel(1));

openAtTheMap();
whenNear(host, () => ["Europe", "Europe/France/Paris", "Asia/Japan/Tokyo?globe=yes"].forEach(fetchPicturesOf));
new ResizeObserver(() => {
  if (!host.classList.contains("used") && !here()) openAtTheMap();
}).observe(host);
