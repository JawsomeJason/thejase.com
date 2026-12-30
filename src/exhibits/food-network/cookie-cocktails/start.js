const host = document.querySelector(".twelve-days");
const root = host.shadowRoot;
const file = root.querySelector(".file");
const lines = [...file.querySelectorAll("input")];
const count = root.querySelector("[data-count]");

function putInOrOutOfComment(line) {
  const day = root.querySelector(`.cocktails > .${line.name}`);
  const details = day.querySelector(".details");
  if (line.checked === Boolean(details)) return;
  if (details) details.replaceWith(new Comment(details.outerHTML));
  else {
    const comment = [...day.childNodes].find(({ nodeType }) => nodeType === Node.COMMENT_NODE);
    comment.replaceWith(document.createRange().createContextualFragment(comment.data));
  }
}

function show() {
  lines.forEach(putInOrOutOfComment);
  count.textContent = root.querySelectorAll(".cocktails > li:has(> .details)").length;
  const next = (lines.find(({ checked }) => !checked) ?? lines.at(-1)).closest("li"), list = next.parentElement;
  const focused = root.activeElement?.closest(".file li");
  if (!focused || focused === next || focused === next.previousElementSibling) list.scrollTo({ top: next.offsetTop - (list.clientHeight - next.offsetHeight) / 2 });
}

file.addEventListener("change", show);
function openClosedDay({ target }) {
  const day = target.closest("li:not(:has(> .details))");
  if (day) file.querySelector(`[name="${day.className}"]`).click();
}

root.querySelector(".cocktails").addEventListener("click", openClosedDay);
file.addEventListener("submit", (event) => event.preventDefault());
addEventListener("pageshow", show);
show();

const press = (name) => `[name="${name}"]`;
host.story = {
  words: "Add the next cocktail",
  begin: ".file input:not(:checked)",
  steps: [
    { name: "Day 5", wait: 1200 },
    { name: "Day 6", press: press("citrus-temptation"), wait: 1800 },
    { name: "Day 7", press: press("butterscotch-bliss"), wait: 1800 },
  ],
  reset() {
    file.reset();
    show();
  },
};

export {};
