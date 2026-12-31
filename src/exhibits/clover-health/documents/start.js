import { startFilter } from "../shared/filter/start.js";
import { startHeader } from "../shared/site-header/start.js";

const root = document.querySelector('[data-site="clover-health-documents"]').shadowRoot;
const lists = [...root.querySelectorAll(".filter")];
lists.forEach((list) => startFilter(list));
startHeader(root);

function open(page) {
  for (const list of lists) list.hidden = list.dataset.list !== page;
  for (const link of root.querySelectorAll("[data-page]")) {
    if (link.dataset.page === page) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  }
  root.querySelector(".site").scrollTop = 0;
  lists.find(({ hidden }) => !hidden).querySelector("h1").focus({ preventScroll: true });
}

root.addEventListener("click", ({ target }) => {
  const page = target.closest("[data-page]")?.dataset.page;
  if (lists.some(({ dataset }) => dataset.list === page)) open(page);
});
