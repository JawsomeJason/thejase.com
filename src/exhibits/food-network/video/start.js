const root = document.querySelector(".six-brands")
const $ = (selector) => root.shadowRoot.querySelector(selector)
const six = $(".six"), sized = $(".sized"), video = $("video")
const scenes = [...root.shadowRoot.querySelectorAll(".scene")]
const calm = matchMedia("(prefers-reduced-motion: reduce)")
const glide = getComputedStyle(root).getPropertyValue("--food-network-ease-glide")
const land = getComputedStyle(root).getPropertyValue("--food-network-ease-land")

const BRANDS = [
  { id: "food-network", address: "www.foodnetwork.com", date: "2010-12", name: "Food Network", ground: "#b50938" },
  { id: "hgtv", address: "www.hgtv.com", date: "2010-10", name: "HGTV", ground: "#1a817f", first: true },
  { id: "travel-channel", address: "www.travelchannel.com", date: "2010-10", name: "Travel Channel", ground: "#0f287c" },
  { id: "cooking-channel", address: "www.cookingchanneltv.com", date: "2010-10", name: "Cooking Channel", ground: "#94c947" },
  { id: "diy-network", address: "www.diynetwork.com", date: "2010-10", name: "DIY Network", ground: "#b60505" },
  { id: "great-american-country", address: "www.gactv.com", date: "2010-10", name: "Great American Country", ground: "#382716" },
]
export const brands = BRANDS.map(({ id, name, first = false }) => ({ id, name, first }))

const KINDS = {
  picture: { time: 850, ease: glide },
  list: { time: 700, ease: land },
  menu: { time: 600, ease: land },
  logo: { time: 500, ease: land },
}
const PARTS = [
  { logo: ".logo", menu: "nav", picture: ".player", list: ".side, .words ul" },
  { logo: ".logo", menu: ".sub", picture: ".shot", list: ".vids, .clean .dots" },
  { logo: ".logo", menu: ".nav", picture: ".pit .shot", list: ".tonight, .food .cap" },
  { logo: ".logo", menu: ".nav", picture: ".shot", list: ".top" },
  { logo: ".logo", menu: ".cats", picture: ".shot", list: "aside, .ideas" },
  { logo: ".logo", menu: ".nav", picture: ".shot", list: ".gal, .tv" },
]
const SETTLE = 1050
let brand = BRANDS.findIndex(({ first }) => first), page, frames = null, settling

const sheet = (index) => {
  const box = document.createElement("div"), cut = document.createElement("div")
  box.className = "sheet"
  cut.className = "cut"
  const scene = scenes[index].cloneNode(true)
  cut.append(scene)
  box.append(cut)
  return { index, box, scene, parts: {} }
}
const markParts = (sheet) => {
  const window = sized.getBoundingClientRect()
  for (const [kind, selector] of Object.entries(PARTS[sheet.index])) {
    const found = selector.split(", ").flatMap((one) => [...sheet.scene.querySelectorAll(one)]).map((node) => [node, node.getBoundingClientRect()]).filter(([, box]) => box.width)
    const [node, box] = found.find(([, box]) => box.top < window.bottom - 30) ?? found[0]
    node.dataset.part = kind
    const share = (length) => (length / window.width) * 100
    sheet.parts[kind] = { node, x: share(box.left - window.left), y: share(box.top - window.top), w: share(box.width), h: share(box.height) }
  }
}
const cloneWithShells = ({ scene, index, parts }, kind) => {
  let copy = parts[kind].node.cloneNode(true)
  const film = copy.querySelector("video")
  if (film) film.replaceWith(frameOfFilm())
  for (let node = parts[kind].node.parentElement; node; node = node.parentElement) {
    const shell = node.cloneNode(false)
    shell.classList.add("chain")
    shell.append(copy)
    copy = shell
    if (node === scene) break
  }
  const view = document.createElement("div")
  view.className = "push"
  view.append(copy)
  return view
}
const place = (frame, { x, y, w, h }) => {
  frame.style.translate = `${x}cqw ${y}cqw`
  frame.style.width = `${w}cqw`
  frame.style.height = `${h}cqw`
}
const slide = (box, from) =>
  box.animate({ translate: [`${from}% 0`, "0 0"] }, { duration: 720, easing: glide })
/* By "left", since a frame changes its width on the way and Safari would keep the percentage of the first one. */
const push = (box, from, to, delay) =>
  box.animate({ left: [`${from}%`, `${to}%`] }, { duration: 440, delay, easing: glide, fill: "both" })

const settle = () => {
  for (const old of sized.querySelectorAll(".sheet")) if (old !== page.box) old.remove()
  for (const frame of Object.values(frames ?? {})) frame.remove()
  frames = null
  six.classList.remove("flying")
  if (brand === 0 && wanted && inView) play()
}
export const show = (id) => root.dispatchEvent(new CustomEvent("restart", { detail: id }))
function draw({ id }) {
  const next = BRANDS.findIndex((one) => one.id === id)
  if (next === brand) return
  const side = next > brand ? 1 : -1
  const old = page
  brand = next
  video.pause()
  page = sheet(next)
  if (next === 0) page.scene.querySelector(".screen").replaceChildren(video)
  sized.insertBefore(page.box, frames?.picture ?? null)
  markParts(page)
  drawFilm()
  clearTimeout(settling)
  if (calm.matches) return settle()

  if (!frames) {
    old.box.classList.add("stands")
    frames = {}
    for (const kind in KINDS) {
      const frame = document.createElement("div")
      frame.className = "frame"
      frame.setAttribute("aria-hidden", "true")
      frame.style.setProperty("--_duration", `${KINDS[kind].time}ms`)
      frame.style.setProperty("--_ease", KINDS[kind].ease)
      place(frame, old.parts[kind])
      frame.append(cloneWithShells(old, kind))
      sized.append(frame)
      frames[kind] = frame
    }
    sized.getBoundingClientRect()
  }
  six.classList.add("flying")
  old.box.inert = true
  for (const kind in KINDS) {
    const frame = frames[kind], to = page.parts[kind]
    const away = side > 0 ? 100 - to.x - to.w : to.x
    const delay = Math.min(1, Math.max(0, away / 100)) * 150
    const before = document.createElement("div"), after = cloneWithShells(page, kind)
    before.className = "push"
    before.append(...frame.childNodes)
    frame.append(before, after)
    push(before, 0, side * -100, delay).onfinish = () => before.remove()
    push(after, side * 100, 0, delay)
    place(frame, to)
  }
  page.box.classList.add(side > 0 ? "from-right" : "from-left")
  page.box.style.color = BRANDS[next].ground
  slide(page.box, side * 100)
  slide(page.scene, side * -72)
  settling = setTimeout(settle, SETTLE)
}

let wanted = !calm.matches, inView = false
const clock = (seconds) => `00:${String(Math.floor(seconds)).padStart(2, "0")}`
const play = () => video.play().catch(drawFilm)
function frameOfFilm() {
  if (video.readyState < 2) { const still = new Image(); still.src = video.poster; still.style.cssText = "width:100%;height:100%;object-fit:cover"; return still }
  const canvas = document.createElement("canvas")
  canvas.width = 1280
  canvas.height = 720
  canvas.getContext("2d").drawImage(video, 0, 0, 1280, 720)
  return canvas
}
function drawFilm() {
  const player = sized.querySelector(".sheet .player")
  if (!player || brand !== 0) return
  const length = video.duration || 15, range = player.querySelector("input")
  player.classList.toggle("playing", !video.paused)
  player.querySelector("button").setAttribute("aria-label", video.paused ? "Play" : "Pause")
  range.max = length
  range.value = video.currentTime
  range.style.setProperty("--_played", `${(video.currentTime / length) * 100}%`)
  range.setAttribute("aria-valuetext", `${clock(video.currentTime)} of ${clock(length)}`)
  player.querySelector("time").textContent = clock(video.currentTime || length)
}
for (const type of ["play", "pause", "timeupdate", "seeked", "loadedmetadata"]) video.addEventListener(type, drawFilm)
video.addEventListener("ended", () => { wanted = false })
sized.addEventListener("click", (event) => {
  if (!event.target.closest("video, .toggle")) return
  wanted = video.paused
  wanted ? play() : video.pause()
})
sized.addEventListener("input", (event) => {
  if (event.target.type === "range") { video.currentTime = event.target.value; drawFilm() }
})

video.controls = false
video.tabIndex = -1
$(".scenes").remove()
page = sheet(brand)
if (brand === 0) page.scene.querySelector(".screen").replaceChildren(video)
sized.append(page.box)
six.classList.add("live")
markParts(page)
drawFilm()

const look = () => {
  const now = root.classList.contains("run")
  if (now === inView) return
  inView = now
  if (!now) video.pause()
  else if (wanted && brand === 0) play()
}
new MutationObserver(look).observe(root, { attributeFilter: ["class"] })
look()

let stillFrame
new ResizeObserver(() => {
  six.classList.add("still")
  if (!frames) markParts(page)
  cancelAnimationFrame(stillFrame)
  stillFrame = requestAnimationFrame(() => requestAnimationFrame(() => six.classList.remove("still")))
}).observe(root)

root.pages = { first: "hgtv", get: (id) => BRANDS.find((one) => one.id === id), draw, leave() {} }
