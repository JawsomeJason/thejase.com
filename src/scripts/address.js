// Gives each screen of a window an address, such as /hgtv/#mvp/baths, and opens the screen that an address names.

export function setAddress(frame) {
  const host = [...frame.querySelectorAll("*")].find((element) => element.screens)
  if (!host) return
  const { id, names, has = () => false, now, show } = host.screens
  const put = (address) => { if (address !== location.hash) history.replaceState(history.state, "", address) }
  const write = () => put(`#${id}/${now()}`)
  const partsOf = (hash) => decodeURIComponent(hash.slice(1)).toLowerCase().split("/")
  function arrive() {
    const [window, ...rest] = partsOf(location.hash), name = rest.join("/")
    if (window !== id) return false
    host.dataset.arrived = ""
    if (name) show(names.includes(name) || has(name) ? name : names[0])
    write()
    return true
  }
  const bring = () => frame.closest(".part").scrollIntoView({ behavior: "instant" })

  host.addEventListener("screen", () => queueMicrotask(() => {
    if (frame.querySelector(".play")?.dataset.state !== "on") write()
  }))
  addEventListener("hashchange", () => { if (arrive()) bring() })
  if (!arrive()) return
  bring()
  if (document.readyState !== "complete") addEventListener("load", () => bring(), { once: true })
}
