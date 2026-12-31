const isSame = (item, asked) => Object.entries(asked).every(([name, value]) => item.dataset[name] === value);

export function startFilter(filter, fits = isSame) {
  const items = [...filter.querySelector(".items").children];
  const found = filter.querySelector(".found");
  filter.querySelector("form").addEventListener("submit", (event) => {
    event.preventDefault();
    const asked = Object.fromEntries(new FormData(event.target));
    for (const item of items) item.hidden = !fits(item, asked);
    filter.dataset.asked = "";
    const shown = items.filter(({ hidden }) => !hidden).map((item) => item.querySelector("h2"));
    const said = shown.length ? shown : filter.querySelectorAll(".none > p");
    found.textContent = [...said].map(({ textContent }) => textContent).join(" ");
  });
}
