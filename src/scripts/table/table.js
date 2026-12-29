// The lamp goes round once. One number, its angle, is written once for each frame. The hand of the knob, all shadows, the light on the foil and the answers of the things read it in that frame.
import { corner } from "./corner.js";
import { foil } from "./foil.js";
import { knob } from "./knob.js";
import { pullMenu } from "./pull-menu.js";
import "../../small-things/lcars.js";

const ROUND = 11000;
const table = document.querySelector(".table");
const calm = matchMedia("(prefers-reduced-motion: reduce)");
const lamp = table.querySelector(".knob input");
const stopButton = table.querySelector(".stop");
const lit = table.querySelectorAll(".knob, .vinyl");
const things = [...table.querySelectorAll("[data-thing]")];
const thingOf = (name) => things.find((thing) => thing.dataset.thing === name);

knob(table.querySelector(".knob"));
corner(table.querySelector(".corner"));
pullMenu(table.querySelector(".pull"));
const mirror = foil(table.querySelector(".foil-card"), calm);

// What a thing does when the light meets it, and how it goes back. `stop` leaves it where it is.
for (const sticker of table.querySelectorAll(".sticker"))
  sticker.addEventListener("pointerenter", ({ clientX, clientY }) => {
    const { x, y, width, height } = sticker.getBoundingClientRect();
    sticker.style.setProperty("--_near-side", clientX < x + width / 2 ? -1 : 1);
    sticker.style.setProperty("--_near-end", clientY < y + height / 2 ? -1 : 1);
  });

const ANSWERS = {
  bump(thing) {
    const bump = thing.querySelector(".bump");
    bump.open = true;
    return { lasts: 1000, back: () => { bump.open = false; } };
  },
  corner(thing) {
    const input = thing.querySelector("input");
    const word = input.value;
    const say = (text) => { input.value = text; input.dispatchEvent(new Event("input")); };
    say(`${word} here`);
    return { lasts: 1100, back: () => say(word) };
  },
  lcars(thing) {
    const routines = [...thing.querySelectorAll("[type=radio]")];
    const chosen = routines.findIndex(({ checked }) => checked);
    routines[(chosen + 1) % routines.length].checked = true;
    return { lasts: 1200, back: () => { routines[chosen].checked = true; } };
  },
  color(thing) {
    const input = thing.querySelector("input");
    const from = input.value;
    const slide = (to) => { input.value = to; input.dispatchEvent(new Event("input")); };
    slide((Number(from) + 210) % 360);
    return { lasts: 1200, back: () => slide(from) };
  },
  chat(thing) {
    const plug = thing.querySelector("input");
    plug.checked = !plug.checked;
    return { lasts: 1300, back: () => { plug.checked = !plug.checked; } };
  },
  strip(thing) {
    const strip = thing.querySelector(".next-strip");
    strip.classList.add("is-open");
    return { lasts: 1000, back: () => strip.classList.remove("is-open") };
  },
  menu(thing) {
    const button = thing.querySelector(".pull");
    button.classList.add("is-peeking");
    return { lasts: 600, back: () => button.classList.remove("is-peeking") };
  },
  film(thing) {
    const card = thing.querySelector(".film-player");
    const video = card.querySelector("video");
    card.classList.remove("is-cover");
    video.play().catch(() => {});
    return { lasts: 1900, back: () => { video.pause(); card.classList.add("is-cover"); } };
  },
  frame(thing) {
    const box = thing.querySelector(".stay");
    box.scrollTo({ top: box.clientHeight * 0.45, behavior: "smooth" });
    return { lasts: 900, back: () => box.scrollTo({ top: 0, behavior: "smooth" }), stop: () => box.scrollTo({ top: box.scrollTop }) };
  },
};

// Where a thing lies, seen from the knob: 0 is up, and it counts with the clock.
const seenFromKnob = (thing) => {
  const [from, to] = [thingOf("knob"), thing].map((one) => one.firstElementChild.getBoundingClientRect());
  return ((Math.atan2(to.x + to.width / 2 - from.x - from.width / 2, from.y + from.height / 2 - to.y - to.height / 2) * 180) / Math.PI + 360) % 360;
};

let angle = Number(lamp.value);
let going, foilLies = 0;
function shine(to) {
  angle = to;
  for (const part of lit) part.style.setProperty("--_light", `${angle}deg`);
  mirror.shine(angle, going ? Math.max(0, Math.cos(((angle - foilLies) * Math.PI) / 180)) ** 6 : 0);
}

// From mark to mark: a little past it and back, the short way round.
let click;
function turnTo(value) {
  cancelAnimationFrame(click);
  const from = angle;
  const way = (((value - from) % 360) + 540) % 360 - 180;
  if (calm.matches) return shine(from + way);
  let began;
  const frame = (now) => {
    began ??= now;
    const t = Math.min(1, (now - began) / 220);
    shine(from + way * (1 + 2.1 * (t - 1) ** 3 + 1.1 * (t - 1) ** 2));
    if (t < 1) click = requestAnimationFrame(frame);
  };
  click = requestAnimationFrame(frame);
}
lamp.addEventListener("input", () => {
  mirror.giveBack(angle);
  turnTo(Number(lamp.value));
});

const wait = (ms) => new Promise((done) => setTimeout(done, ms));
const active = new Map();
async function answer(thing) {
  const made = ANSWERS[thing.dataset.thing](thing);
  active.set(thing, made);
  await wait(made.lasts);
  if (active.get(thing) !== made) return;
  active.delete(thing);
  made.back();
}

function stop(his) {
  if (!going) return;
  cancelAnimationFrame(going);
  going = undefined;
  // A hidden button loses the keyboard, so the lamp gets it.
  if (document.activeElement === stopButton) lamp.focus({ preventScroll: true });
  stopButton.hidden = true;
  for (const [thing, made] of active) {
    made.stop?.();
    // The thing in the visitor's hand stays as it is. The menu shuts, or it would stand in the way.
    if (thing !== his || thing.dataset.thing === "menu") made.back();
  }
  active.clear();
  lamp.value = ((Math.round(angle / 15) * 15) % 360 + 360) % 360;
  turnTo(Number(lamp.value));
}

function goRound() {
  const from = angle;
  foilLies = seenFromKnob(thingOf("foil"));
  const queue = things
    .filter((thing) => thing.dataset.thing in ANSWERS)
    .map((thing) => ({ thing, after: (seenFromKnob(thing) - from + 720) % 360 }))
    .toSorted((a, b) => a.after - b.after);
  stopButton.hidden = false;
  let began;
  const frame = (now) => {
    began ??= now;
    const at = Math.min(1, (now - began) / ROUND);
    const turned = 360 * (at - (Math.sin(2 * Math.PI * at) / (2 * Math.PI)) * 0.6);
    shine(from + turned);
    while (queue.length && turned >= queue[0].after) answer(queue.shift().thing);
    if (at < 1 || active.size) going = requestAnimationFrame(frame);
    else stop();
  };
  going = requestAnimationFrame(frame);
}

// It goes round once, and any hand has it at once. Who comes back to the page has seen it.
let isOver = calm.matches || table.matches(":focus-within") || performance.getEntriesByType("navigation")[0]?.type === "back_forward";
let isWaiting = false;
const take = (event) => {
  // When the page scrolls under a hand that rests, that is no touch.
  if (!event.isTrusted || (event.type === "pointermove" && !event.movementX && !event.movementY)) return;
  const thing = event.target.closest?.("[data-thing]");
  if (!thing) return;
  isOver = true;
  isWaiting = false;
  stop(thing);
};
for (const type of ["pointermove", "pointerdown", "focusin", "wheel"]) table.addEventListener(type, take, { passive: true, capture: true });
stopButton.addEventListener("click", () => {
  isOver = true;
  stop();
});

new IntersectionObserver(
  async (entries, watch) => {
    // On a busy computer several records come at once, and only the last one is true now.
    const entry = entries.at(-1);
    if (isWaiting && !entry.isIntersecting) return (isOver = isWaiting = false);
    if (isOver && !going && !isWaiting) return watch.disconnect();
    if (!entry.isIntersecting) return stop();
    const isEnough = entry.intersectionRatio >= 0.5 || entry.intersectionRect.height >= innerHeight * 0.7;
    if (!isEnough || isOver) return;
    isOver = isWaiting = true;
    await wait(500);
    if (!isWaiting) return;
    isWaiting = false;
    goRound();
  },
  { threshold: [0, 0.25, 0.5, 0.75] },
).observe(table.querySelector("ul"));
shine(angle);
