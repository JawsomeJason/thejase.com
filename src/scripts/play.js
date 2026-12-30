import { setAddress } from "./address.js"
import { setAddressBar } from "./address-bar.js"

const LEAD = 1000, KEYSTROKE = 700, SPELL = 1600, NOTICE = 500, GLIDE = 900, REST = 1200, JUMP = 1500, TURN = 333, HOLD = 400
const less = matchMedia("(prefers-reduced-motion: reduce)")
const LOOKS = {
  new: ["play", "watch"],
  on: ["pause", "pause"],
  paused: ["play", "play"],
  ended: ["again", "again"],
  yours: ["again", "again"],
}
const plays = []
let playing = null
const wakeAll = () => plays.forEach((play) => play.wake())

const send = (target, Kind, type, more) => target.dispatchEvent(new Kind(type, { bubbles: true, cancelable: true, composed: false, ...more }))

function put(field, text) {
  if (field.selectionStart === null) field.value += text
  else field.setRangeText(text, field.selectionStart, field.selectionEnd, "end")
  send(field, InputEvent, "input", { data: text, inputType: "insertText" })
}
function strike(target, key) {
  const goesOn = send(target, KeyboardEvent, "keydown", { key })
  if (goesOn && key === "Enter" && target.matches("input")) target.form?.requestSubmit()
  if (target.isConnected) send(target, KeyboardEvent, "keyup", { key })
}
function paste(field, text) {
  const clipboardData = new DataTransfer()
  clipboardData.setData("text/plain", text)
  send(field, ClipboardEvent, "paste", { clipboardData })
}
function press(target) {
  for (const type of ["pointerdown", "pointerup"]) send(target, PointerEvent, type, { pointerType: "mouse", isPrimary: true })
  send(target, MouseEvent, "click", { detail: 1 })
}

function planOf(story, find) {
  const jump = less.matches
  return story.steps.map((step, index) => {
    if (story.go) return { acts: [{ at: 0, act: () => story.go(index) }], ends: step.wait ?? TURN }
    const target = () => find(step.in ?? story.begin)
    const acts = [], lead = jump ? 0 : (index ? 0 : LEAD) + ((step.key || step.paste) && !step.type ? NOTICE : 0)
    if (step.press) {
      const presses = [step.press].flat().map((selector, i) => ({ target: () => find(selector), lands: jump ? 0 : lead + GLIDE + i * (HOLD + GLIDE) }))
      return { presses, acts: presses.map(({ target, lands }) => ({ at: lands, act: () => press(target()) })), ends: jump ? JUMP : presses.at(-1).lands + (step.wait ?? REST) }
    }
    const fields = typeof step.type === "object" ? Object.entries(step.type) : [[step.in ?? story.begin, step.type ?? ""]]
    const letters = fields.flatMap(([field, text]) => [...text].map((letter) => () => put(find(field), letter)))
    const pace = letters.length && Math.min(KEYSTROKE, SPELL / letters.length)
    letters.forEach((act, i) => acts.push({ at: jump ? 0 : lead + i * pace, act }))
    const typed = jump ? 0 : lead + Math.max(0, letters.length - 1) * pace + (letters.length && step.key ? NOTICE : 0)
    if (step.paste) acts.push({ at: typed, act: () => paste(target(), step.paste) })
    if (step.key) acts.push({ at: typed, act: () => strike(target(), step.key) })
    return { acts, ends: jump ? JUMP : typed + (step.wait ?? REST) }
  })
}

function setUp(foot) {
  const host = [...foot.parentElement.querySelectorAll("*")].find((element) => element.story)
  if (!host) return
  const { story } = host, { steps } = story, last = steps.length - 1
  const find = (selector) => host.shadowRoot.querySelector(selector)
  const said = JSON.parse(foot.dataset.words)
  foot.querySelector("[data-icon]").insertAdjacentHTML("afterend", `${story.go
    ? `<div class="control-range"><div class="control-marks" aria-hidden="true">${steps.map((step, i) => step.mark ? `<i style="--thejase-control-at:${i / last}"></i>` : "").join("")}</div><input type="range" class="control-slider" max="${last}"></div>`
    : `<div class="control-steps" role="group" aria-label="${said.steps}">${'<button type="button" class="control-step"></button>'.repeat(last + 1)}</div>`}
<span class="control-value" aria-hidden="true">${"<span></span>".repeat(last + 1)}</span>`)
  const part = (name) => foot.querySelector(name)
  const main = part("[data-icon]"), slider = part(".control-slider"), value = part(".control-value"), words = part('[data-variant="secondary"]'), pointer = part(".play-pointer")
  const bars = [...foot.querySelectorAll(".control-step")]
  const names = [...value.children]
  steps.forEach(({ name }, i) => {
    names[i].textContent = name
    bars[i]?.setAttribute("aria-label", name)
  })
  slider?.setAttribute("aria-label", story.words)
  if (story.go) words.remove()
  else {
    words.lastElementChild.textContent = story.words
    words.hidden = false
  }

  let state, played = false, held = false, acting = false, asked = null
  let plan = [], at = story.start ?? 0, done = 0, time = 0, before = 0, frame = 0, from = null, tip = null

  function turn(next) {
    state = foot.dataset.state = next
    const [icon, word] = LOOKS[played ? state : "new"]
    main.dataset.icon = icon
    main.lastElementChild.textContent = said[word]
    if (state === "on") playing = self
    else {
      if (playing === self) playing = null
      cancelAnimationFrame(frame)
      pointer.classList.remove("on", "down")
    }
    paint()
  }
  function paint() {
    const named = asked ?? (slider || state === "on" ? at : null)
    names.forEach((name, i) => name.classList.toggle("on", i === named))
    const now = state === "ended" || less.matches ? 1 : Math.min(1, time / (plan[at]?.ends ?? 1))
    bars.forEach((bar, i) => {
      bar.style.setProperty("--thejase-control-filled", !played || i > at ? 0 : i < at ? 1 : now)
      if (state === "on" && i === at) bar.setAttribute("aria-current", "step")
      else bar.removeAttribute("aria-current")
    })
    if (!slider) return
    slider.value = at
    slider.style.setProperty("--thejase-control-filled", at / last)
    slider.setAttribute("aria-valuetext", steps[at].name)
  }
  function point() {
    const { presses = [] } = plan[at]
    const { lands, target } = presses.find((one) => time < one.lands + HOLD) ?? presses.at(-1) ?? {}
    pointer.classList.toggle("on", time > lands - GLIDE && time < lands + 700)
    pointer.classList.toggle("down", time >= lands)
    if (!lands || time >= lands) { from = tip; return }
    const button = target().getBoundingClientRect(), home = foot.getBoundingClientRect(), stage = host.getBoundingClientRect()
    if (button.bottom > stage.bottom || button.top < stage.top) pointer.classList.remove("on")
    const to = [button.x + button.width / 2 - home.x, button.y + button.height / 2 - home.y]
    from ??= [to[0] + button.height * 3, to[1] - button.height * 2]
    const left = Math.min(1, (lands - time) / GLIDE) ** 3
    tip = to.map((end, i) => end + (from[i] - end) * left)
    pointer.style.translate = tip.map((length) => `${length}px`).join(" ")
  }
  function perform({ act }) {
    acting = true
    act()
    acting = false
  }
  function tick(now) {
    if (!held) time += Math.min(100, Math.max(0, now - before))
    before = now
    const { acts, ends } = plan[at]
    while (acts[done]?.at <= time) perform(acts[done++])
    point()
    if (time >= ends) {
      if (at === last) { turn("ended"); return wakeAll() }
      at++
      done = time = 0
    }
    paint()
    frame = requestAnimationFrame(tick)
  }
  function start(index) {
    playing?.pause()
    story.quiet?.(true)
    plan = planOf(story, find)
    if (!story.go) {
      story.reset()
      for (const { acts } of plan.slice(0, index)) acts.forEach(perform)
    }
    at = index
    done = time = 0
    from = tip = null
    played = true
    held = false
    before = performance.now()
    turn("on")
    frame = requestAnimationFrame(tick)
  }
  function takeOver() {
    if (state === "yours") return
    turn("yours")
    story.quiet?.(false)
  }

  const self = {
    pause() { if (state === "on") turn("paused") },
    wake() { if (!playing && state === "new" && !("arrived" in host.dataset) && host.classList.contains("run") && !host.matches(":focus-within") && !less.matches && !navigator.connection?.saveData) start(at) },
  }

  main.addEventListener("click", () => {
    if (state === "on") self.pause()
    else start(state === "paused" || state === "new" ? at : 0)
  })
  bars.forEach((bar, i) => {
    const ask = (step) => () => { asked = step; paint() }
    bar.addEventListener("click", () => start(i))
    for (const type of ["pointerenter", "focus"]) bar.addEventListener(type, ask(i))
    for (const type of ["pointerleave", "blur", "click"]) bar.addEventListener(type, ask(null))
  })
  words?.addEventListener("click", () => {
    takeOver()
    host.classList.add("used")
    story.reset()
    const first = find(story.begin)
    let view = first.parentElement
    while (view && !(view.scrollHeight > view.clientHeight && /auto|scroll|hidden/.test(getComputedStyle(view).overflowY))) view = view.parentElement
    if (view) {
      const inner = first.getBoundingClientRect(), outer = view.getBoundingClientRect()
      if (inner.top < outer.top || inner.bottom > outer.bottom) view.scrollTop += inner.top - outer.top - (view.clientHeight - inner.height) / 2
    }
    first.focus({ preventScroll: true })
    if (story.beginsWithPress) first.click()
  })
  slider?.addEventListener("focus", self.pause)
  slider?.addEventListener("input", () => {
    at = +slider.value
    slider.focus({ preventScroll: true })
    done = time = 0
    played = true
    plan = planOf(story, find)
    story.go(at)
    turn(at === last ? "ended" : "paused")
  })

  const parts = [host, foot.parentElement.querySelector(".address-bar")].filter(Boolean)
  const listen = (type, act) => parts.forEach((part) => part.addEventListener(type, (event) => { if (event.isTrusted && !acting) act(event) }, true))
  listen("pointerdown", ({ pointerType }) => { if (pointerType === "touch") held = true; else takeOver() })
  listen("pointercancel", () => { held = false })
  for (const type of ["pointerup", "click", "input"]) listen(type, takeOver)
  listen("keydown", ({ key }) => { if (!["Tab", "Shift", "Control", "Alt", "Meta"].includes(key)) takeOver() })
  listen("focusin", self.pause)
  new MutationObserver(() => {
    if (!host.classList.contains("run")) self.pause()
    wakeAll()
  }).observe(host, { attributeFilter: ["class"] })

  turn("new")
  plays.push(self)
}

const start = (foot) => {
  if (foot && !foot.querySelector(".control-value")) setUp(foot)
  wakeAll()
}
const showHotspots = (host) => import("./hotspots.js").then(({ setHotspots }) => setHotspots(host))
const meet = (host) => {
  const frame = host.closest(".frame")
  setAddressBar(frame, host)
  setAddress(frame)   // before the play, because a window somebody arrives at by its address does not play
  start(frame.querySelector(".play"))
  showHotspots(host)
}
document.addEventListener("exhibit", ({ target }) => meet(target))
/* A window loads when it comes near, so an address with a screen in it goes to the section first. */
const [section, screen] = location.hash.slice(1).split("/")
if (screen) whenShown(() => document.getElementById(section)?.scrollIntoView({ behavior: "instant" }))
/* An exhibit can be ready before this script listens. */
document.querySelectorAll(".frame [data-ready]").forEach(meet)
document.querySelectorAll(".play").forEach(start)
