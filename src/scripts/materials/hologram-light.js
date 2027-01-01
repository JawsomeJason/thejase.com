import { onLight, pointerNow } from "./light.js";

const calm = matchMedia("(prefers-reduced-motion: reduce)");

/** The pointer is the light. On a phone the word turns while the page scrolls. */
function follow(word, moveLight) {
  const { left, top, width, height } = word.getBoundingClientRect();
  if (calm.matches || top > innerHeight || top + height < 0) return;
  const pointer = pointerNow();
  if (pointer) moveLight((pointer[0] - left - width / 2) / (innerWidth * 0.6), (pointer[1] - top - height / 2) / (innerHeight * 0.6));
  else moveLight(-0.18 + (scrollY / innerHeight) * 0.5, 0.3 + (scrollY / innerHeight) * 0.3);
}

/* A small thing on its own page brings its own light. */
const words = [...document.querySelectorAll(".word-ink:not(.stage *)")].filter((ink) => getComputedStyle(ink.parentElement).getPropertyValue("--thejase-ink") === "hologram");
if (words.length)
  afterMove(() => import("./hologram.js").then(({ hologram }) => {
    for (const word of words) {
      const moveLight = hologram(word);
      onLight(() => follow(word, moveLight));
    }
  }));
