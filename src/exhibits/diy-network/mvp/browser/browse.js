import { fetchPictures } from "./pictures.js"

const nameIn = (link) => link.hash.replace("#mvp/", "")

export function browse(root, { screens, opened = () => {} }) {
  const { shadowRoot } = root
  const view = shadowRoot.querySelector(".view")
  const [back, forward] = shadowRoot.querySelectorAll(".browser button")
  const address = shadowRoot.querySelector(".browser output")
  const names = [...screens.keys()]
  let visits = [{ name: names[0], top: 0 }]
  let at = 0

  async function load(name) {
    if (screens.get(name).load) screens.set(name, await screens.get(name).load())
    fetchPictures(screens.get(name).html)
  }

  async function draw() {
    const { name, top } = visits[at]
    if (screens.get(name).load) {
      address.value = "Loading…"
      await load(name)
    }
    if (visits[at].name !== name) return
    const screen = screens.get(name)
    address.value = screen.address
    view.innerHTML = screen.html
    view.scrollTop = top
    back.disabled = at === 0
    forward.disabled = at === visits.length - 1
    centerChosenTab()
    opened(view)
    root.dispatchEvent(new CustomEvent("screen"))
  }

  function centerChosenTab() {
    const chosen = view.querySelector("nav [aria-current]")
    const tabs = chosen?.closest("nav")
    if (tabs) tabs.scrollLeft = chosen.offsetLeft - (tabs.clientWidth - chosen.offsetWidth) / 2
  }

  function open(name) {
    if (name !== visits[at].name) {
      visits[at].top = view.scrollTop
      visits = [...visits.slice(0, ++at), { name, top: 0 }]
    }
    visits[at].top = 0
    return draw()
  }

  async function travel(step) {
    visits[at].top = view.scrollTop
    at += step
    await draw()
    if (shadowRoot.activeElement === null) (back.disabled ? forward : back).focus({ preventScroll: true })
  }

  function startAt(name) {
    visits = [{ name, top: 0 }]
    at = 0
    draw()
  }

  function jumpTo(step) {
    const scale = view.offsetHeight / view.getBoundingClientRect().height
    const top = view.scrollTop + (step.getBoundingClientRect().top - view.getBoundingClientRect().top) * scale
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches
    view.scrollTo({ top, behavior: calm ? "instant" : "smooth" })
    step.focus({ preventScroll: true })
  }

  back.addEventListener("click", () => travel(-1))
  forward.addEventListener("click", () => travel(1))

  view.addEventListener("click", async (event) => {
    const link = event.target.closest("a[href]")
    if (!link || link.dataset.to || event.metaKey || event.ctrlKey) return
    event.preventDefault()
    if (link.hash.startsWith("#step")) return jumpTo(view.querySelector(link.hash))

    const hadFocus = view.contains(shadowRoot.activeElement)
    const tabs = link.closest("nav")?.className
    await open(nameIn(link))
    if (hadFocus) view.querySelector(tabs ? `.${tabs} [aria-current]` : "article").focus({ preventScroll: true })
  })

  for (const type of ["pointerover", "focusin"]) {
    view.addEventListener(type, ({ target }) => {
      const link = target.closest("a[href]:not([data-to])")
      if (link && screens.has(nameIn(link))) load(nameIn(link))
    })
  }

  opened(view)
  root.screens = { id: "mvp", names, now: () => visits[at].name, show: startAt }
  return () => startAt(names[0])
}
