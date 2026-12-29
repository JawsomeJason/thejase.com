const host = document.querySelector(".hunters-alley-grid");
const app = host.shadowRoot.querySelector(".app");
const drawn = host.shadowRoot.querySelector(".drawn");
const cells = drawn.querySelector(".event").children;
const less = matchMedia("(prefers-reduced-motion: reduce)");

const STEPS = [
  { name: "The page", shows: "page", at: 0 },
  { name: "12 columns", shows: "columns", at: 0 },
  { name: "Rows of 60 pixels", shows: "rows", at: 0 },
  { name: "Four sizes", shows: "sizes", at: 6 },
  { name: "One block", shows: "block", at: 2 },
  { name: "The same block again", shows: "again", at: 19, isMiddle: true },
  { name: "An even end", shows: "end", at: cells.length - 1 },
];

function go(step) {
  const { shows, at, isMiddle } = STEPS[step];
  drawn.dataset.shows = shows;
  app.scrollTo({ top: at ? cells[at].offsetTop - (isMiddle ? app.clientHeight / 2 : 0) : 0, behavior: less.matches ? "instant" : "smooth" });
}

host.story = { words: "How the grid is built", go, start: 1, steps: STEPS.map(({ name }) => ({ name, mark: true, wait: 2200 })) };

export {};
