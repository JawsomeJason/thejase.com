import { fetchPictures } from "./pictures.js"

const nameIn = (link) => link.hash.replace("#mvp/", "")

export function setPages(host, screens, opened) {
  const { shadowRoot } = host
  const view = shadowRoot.querySelector(".view")
  const names = [...screens.keys()]
  let now = names[0], focusNext

  const ask = (type, detail) => host.dispatchEvent(new CustomEvent(type, { detail }))

  function draw({ html, name }, top = 0) {
    now = name
    view.innerHTML = html
    view.scrollTop = top
    centerChosenTab()
    opened(view)
    if (focusNext) view.querySelector(focusNext).focus({ preventScroll: true })
    focusNext = undefined
  }

  function centerChosenTab() {
    const chosen = view.querySelector("nav [aria-current]")
    const tabs = chosen?.closest("nav")
    if (tabs) tabs.scrollLeft = chosen.offsetLeft - (tabs.clientWidth - chosen.offsetWidth) / 2
  }

  function jumpTo(step) {
    const scale = view.offsetHeight / view.getBoundingClientRect().height
    const top = view.scrollTop + (step.getBoundingClientRect().top - view.getBoundingClientRect().top) * scale
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches
    view.scrollTo({ top, behavior: calm ? "instant" : "smooth" })
    step.focus({ preventScroll: true })
  }

  view.addEventListener("click", (event) => {
    const link = event.target.closest("a[href]")
    if (!link || link.dataset.to || event.metaKey || event.ctrlKey) return
    event.preventDefault()
    if (link.hash.startsWith("#step")) return jumpTo(view.querySelector(link.hash))
    const tabs = link.closest("nav")?.className
    focusNext = view.contains(shadowRoot.activeElement) ? (tabs ? `.${tabs} [aria-current]` : "article") : undefined
    ask("open", nameIn(link))
  })

  const get = (name) => ({ ...screens.get(name), name })

  for (const type of ["pointerover", "focusin"]) {
    view.addEventListener(type, ({ target }) => {
      const link = target.closest("a[href]:not([data-to])")
      if (link && screens.has(nameIn(link))) fetchPictures(get(nameIn(link)).html)
    })
  }

  opened(view)
  host.pages = { first: names[0], get, draw, leave: () => view.scrollTop }
  host.screens = { id: "mvp", names, now: () => now, show: (name) => ask("restart", name) }
  return () => ask("restart", names[0])
}
