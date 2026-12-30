/**
 * The history of a window: back, forward and the address in the bar above it.
 *
 * An exhibit with several pages sets this on its host before it says "exhibit":
 *   host.pages = {
 *     first,               the page that the window opens with. The bar never looks inside a page, it only compares
 *     get(page),           what the page shows, with its `address`, and with a `date` when it is not from the same month as the others.
 *                          A promise, where the page has to load
 *     draw(shown, place),  puts it into the window. `place` is there when somebody comes back
 *     leave(),             the place somebody leaves, such as how far the page is scrolled
 *   }
 * It asks for a page with an event on the host: "open" goes on from here, "restart" forgets the way. `detail` is the page.
 * "step" goes back (-1) or forward (1), for an exhibit with keys of its own for that.
 * After each page the host hears "screen".
 *
 * @typedef {{ address: string, date?: string }} Shown
 * @typedef {{ first: unknown, get(page: unknown): Shown | Promise<Shown>, draw(shown: Shown, place?: unknown): void, leave(): unknown }} Pages
 */

/** @param {string} address */
export function partsOf(address) {
  const [, site, path] = /^(?:https?:\/\/)?(?:www\.)?([^/]*)(.*)$/.exec(address)
  return [site, path === "/" ? "" : path]
}

/** The words for "2010-10", "2010" or "2019 to 2021", each with its value for <time>. */
export const datesOf = (/** @type {string} */ date) => date.split(" to ").map((iso) => ({
  iso,
  words: iso.includes("-") ? new Date(iso).toLocaleString("en", { month: "long", year: "numeric", timeZone: "UTC" }) : iso,
}))

export function setAddressBar(frame, host) {
  const bar = frame.querySelector(".address-bar")
  if (!bar || !host.pages) return
  const { first, get, draw, leave } = host.pages
  const pair = bar.querySelector(".arrows"), arrows = [...pair.children], [site, path] = bar.querySelector("output").children, time = bar.querySelector("time")
  let visits = [{ page: first }], at = 0

  function say(address) {
    [site.textContent, path.textContent] = partsOf(address)
  }
  function tell(date) {
    const [{ iso, words }] = datesOf(date)
    time.dateTime = iso
    time.textContent = words
  }
  const leads = (arrow) => Boolean(visits[at + Number(arrow.dataset.step)])
  function paint() {
    const pressed = arrows.find((arrow) => arrow === document.activeElement)
    for (const arrow of arrows) arrow.hidden = !leads(arrow)
    if (pressed?.hidden) arrows.find(leads)?.focus({ preventScroll: true })
  }
  function arrive() {
    const visit = visits[at], show = (shown) => {
      if (visits[at] !== visit) return
      say(shown.address)
      if (shown.date) tell(shown.date)
      draw(shown, visit.place)
      host.dispatchEvent(new Event("screen"))
    }
    paint()
    const found = get(visit.page)
    if (!(found instanceof Promise)) return show(found)
    say(bar.dataset.loading)
    found.then(show)
  }

  host.addEventListener("open", ({ detail: page }) => {
    if (page === visits[at].page) visits[at].place = undefined
    else {
      visits[at].place = leave()
      visits = [...visits.slice(0, ++at), { page }]
    }
    arrive()
  })
  host.addEventListener("restart", ({ detail: page = first }) => {
    visits = [{ page }]
    at = 0
    arrive()
  })
  function go(step) {
    if (!visits[at + step]) return
    visits[at].place = leave()
    at += step
    arrive()
  }
  host.addEventListener("step", ({ detail: step }) => go(step))
  pair.addEventListener("click", ({ target }) => {
    const arrow = target.closest("[data-step]")
    if (!arrow) return
    host.classList.add("used")
    go(Number(arrow.dataset.step))
  })
}
