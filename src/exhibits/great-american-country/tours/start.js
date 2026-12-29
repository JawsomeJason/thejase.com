const root = document.querySelector(".shine-all-night")
const $ = (selector) => root.shadowRoot.querySelector(selector)
const $$ = (selector) => [...root.shadowRoot.querySelectorAll(selector)]
const calm = matchMedia("(prefers-reduced-motion: reduce)")
const view = $(".view"), rows = $$("tbody tr"), tickets = $('[data-page="tickets"]')

const BUTTONS = {
  past: '<button type="button" data-go="photos" class="row-button">Photos</button>',
  present: '<span class="row-button">Buy Now</span>',
  future: '<span class="row-button">Get Details</span>',
}

const midnight = (day) => new Date(`${day}T00:00`)
const shortDay = (day) =>
  midnight(day).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" }).replaceAll(",", "")

function kindOf({ show, sale }, now) {
  if (now > midnight(show)) return "past"
  return !sale || midnight(sale) <= now ? "present" : "future"
}

const shows = rows.map((row) => row.dataset.show)
const moments = [new Date(midnight(shows[0]) - 1), ...shows.map((day) => new Date(`${day}T12:00`))]

function paint(row, kind) {
  row.className = kind
  row.querySelector(".tix").textContent =
    { past: "—", present: "On Sale" }[kind] ?? shortDay(row.dataset.sale)
  row.querySelector(".cta").innerHTML = BUTTONS[kind]
  if (!calm.matches) row.querySelector(".row-button").animate({ filter: ["brightness(1.35)", "none"] }, 500)
}

const nextShows = rows.map((row, i) => ({ name: `Next: ${row.querySelector(".city").textContent}`, mark: i > 0 }))

root.story = {
  words: "The tour",
  steps: [...nextShows, { name: "The tour is over", mark: true }],
  start: rows.filter((row) => row.className === "past").length,
  go,
}

function go(step) {
  if (tickets.hidden) open("tickets")
  rows.forEach((row, i) => {
    const kind = kindOf(row.dataset, moments[step])
    if (row.className !== kind) paint(row, kind)
  })
  follow(rows[step] ?? rows.at(-1))
}

function follow(next) {
  const height = view.clientHeight
  const offset = view.scrollTop - view.getBoundingClientRect().top
  const topOf = (row) => row.getBoundingClientRect().top + offset
  const bottomOf = (row) => row.getBoundingClientRect().bottom + offset
  const last = next.previousElementSibling ?? next

  const top = Math.min(Math.max(view.scrollTop, bottomOf(next) - height * 0.75), topOf(last) - height * 0.2)
  view.scrollTo({ top, behavior: calm.matches ? "instant" : "smooth" })
}

function open(name) {
  for (const page of $$("[data-page]")) page.hidden = page.dataset.page !== name
  for (const item of $$("nav button")) {
    if (item.dataset.go === name) item.setAttribute("aria-current", "page")
    else item.removeAttribute("aria-current")
  }
  view.scrollTo({ top: 0, behavior: "instant" })
  root.dispatchEvent(new Event("screen"))
}


root.shadowRoot.addEventListener("click", ({ target }) => {
  const link = target.closest("[data-go]")
  if (!link) return
  open(link.dataset.go)
  if (!link.closest("nav")) $(`[data-page="${link.dataset.go}"] h2`).focus({ preventScroll: true })
})
root.shadowRoot.addEventListener("change", ({ target }) => {
  target.focus({ preventScroll: true }) // Safari does not focus a radio on a click, and the arrow keys need it
  const shown = target.closest("[data-page]").querySelectorAll(".screen > *, .photo > *")
  shown.forEach((item, i) => (item.hidden = i !== Number(target.value)))
})

root.screens = {
  id: "tours",
  names: ["tickets", "main", "photos", "video", "shop"],
  now: () => $("nav [aria-current]").dataset.go,
  show: open,
}

export {};
