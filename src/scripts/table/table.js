// The things on the table answer one after the other, once, in the order of a hand that goes round the clock.
import "small-thing:lcars.js";

const ROUND = 11000;
const table = document.querySelector(".table");
const calm = matchMedia("(prefers-reduced-motion: reduce)");
const stopButton = table.querySelector(".stop");
const things = [...table.querySelectorAll("[data-thing]")];
const thingOf = (name) => things.find((thing) => thing.dataset.thing === name);

// What a thing does when its turn comes, and how it goes back. `stop` leaves it where it is.
const ANSWERS = {
  thermostat(thing) {
    const wish = thing.querySelector("input");
    const from = wish.value;
    const set = (to) => { wish.value = to; wish.dispatchEvent(new Event("input", { bubbles: true })); };
    set(Number(from) + 4 * Number(wish.step || 1));
    return { lasts: 2600, back: () => set(from) };
  },
  task(thing) {
    const status = thing.querySelector("select");
    const from = status.selectedIndex;
    const choose = (index) => { status.selectedIndex = index; status.dispatchEvent(new Event("change", { bubbles: true })); };
    choose((from + 1) % status.length);
    return { lasts: 1100, back: () => choose(from) };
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
  strip(thing) {
    const strip = thing.querySelector(".next-strip");
    strip.classList.add("is-open");
    return { lasts: 1000, back: () => strip.classList.remove("is-open") };
  },
  menu(thing) {
    const { classList } = thing.querySelector(".pull-menu");
    classList.add("is-open");
    return { lasts: 900, back: () => classList.remove("is-open") };
  },
  film(thing) {
    const card = thing.querySelector(".film-player");
    const video = card.querySelector("video");
    card.classList.remove("is-waiting");
    video.play().catch(() => {});
    return { lasts: 1900, back: () => { video.pause(); card.classList.add("is-waiting"); } };
  },
  frame(thing) {
    const box = thing.querySelector(".stay");
    box.scrollTo({ top: box.clientHeight * 0.45, behavior: "smooth" });
    return { lasts: 900, back: () => box.scrollTo({ top: 0, behavior: "smooth" }), stop: () => box.scrollTo({ top: box.scrollTop }) };
  },
};

const first = thingOf("thermostat") ?? things[0];
// Where a thing lies, seen from the thermostat: 0 is up, and it counts with the clock.
const seenFromFirst = (thing) => {
  const [from, to] = [first, thing].map((one) => one.firstElementChild.getBoundingClientRect());
  return ((Math.atan2(to.x + to.width / 2 - from.x - from.width / 2, from.y + from.height / 2 - to.y - to.height / 2) * 180) / Math.PI + 360) % 360;
};

let angle = 315;
let going;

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
  // A hidden button loses the keyboard, so the thermostat gets it.
  if (document.activeElement === stopButton) first.querySelector("input, select, textarea, button").focus({ preventScroll: true });
  stopButton.hidden = true;
  for (const [thing, made] of active) {
    made.stop?.();
    // The thing in the visitor's hand stays as it is. The menu shuts, or it would stand in the way.
    if (thing !== his || thing.dataset.thing === "menu") made.back();
  }
  active.clear();
}

function goRound() {
  const from = angle;
  const queue = things
    .filter((thing) => thing.dataset.thing in ANSWERS)
    .map((thing) => ({ thing, after: (seenFromFirst(thing) - from + 720) % 360 }))
    .toSorted((a, b) => a.after - b.after);
  stopButton.hidden = false;
  let began;
  const frame = (now) => {
    began ??= now;
    const at = Math.min(1, (now - began) / ROUND);
    const turned = 360 * (at - (Math.sin(2 * Math.PI * at) / (2 * Math.PI)) * 0.6);
    angle = from + turned;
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
