const USABLE = `:is(a[href], button, input, select, textarea, summary, video, label, [contenteditable],
  [role=link], [role=button], [role=option], [role=tab], [role=menuitem], [role=treeitem], [role=checkbox])`
const NOT_NOW = `:is(:disabled, [aria-disabled=true], [aria-current]:not([aria-current=false]), [aria-selected=true], [type=radio]:checked, [inert], [inert] *)`
const HOTSPOT = `${USABLE}:not(${NOT_NOW})`
const FIELD = "input:not([type=radio], [type=checkbox]), textarea, select"
/* A field or a film can answer without a change to watch, a button or a link can not. */
const MUST_CHANGE = "a, button, [role=button], [role=link]"
const GAP_PX = 2, DRAG_PX = 8, LEAST_PX = 16, ANSWER_MS = 250

const look = new CSSStyleSheet()
look.replaceSync(":host { cursor: default } :disabled { pointer-events: none }")

const isHotspot = (element) => element.matches?.(HOTSPOT) && (element.localName !== "label" || Boolean(element.control?.matches(HOTSPOT)))
/** A field and the label over it are one thing to press, so only the field gets a line. */
const isLabelOfSeenField = (element) => element.localName === "label" && !element.contains(element.control) && element.control.checkVisibility({ opacityProperty: true })

const POINTS = [0.06, 0.5, 0.94].flatMap((x) => [0.06, 0.5, 0.94].map((y) => [x, y]))
const hitsIn = ({ left, top, right, bottom }, element) => POINTS.filter(([x, y]) => {
  const hit = element.getRootNode().elementFromPoint(left + (right - left) * x, top + (bottom - top) * y)
  return element.contains(hit) || element.control?.contains(hit)
}).length

function seenPart(element, room) {
  const box = element.getBoundingClientRect(), part = { left: box.left, top: box.top, right: box.right, bottom: box.bottom }
  const cut = (by) => {
    part.left = Math.max(part.left, by.left)
    part.top = Math.max(part.top, by.top)
    part.right = Math.min(part.right, by.right)
    part.bottom = Math.min(part.bottom, by.bottom)
  }
  cut(room)
  for (let around = element.parentElement; around; around = around.parentElement)
    if (getComputedStyle(around).overflow !== "visible") cut(around.getBoundingClientRect())
  if (part.right - part.left >= Math.min(LEAST_PX, box.width || LEAST_PX) && part.bottom - part.top >= Math.min(LEAST_PX, box.height || LEAST_PX)) return part
}

function placeOf(hotspot, room) {
  if (!hotspot.checkVisibility({ visibilityProperty: true, opacityProperty: true })) return
  let box = hotspot, part = seenPart(hotspot, room)
  if (!part || !hitsIn(part, hotspot)) return
  for (let around = hotspot.parentElement; around; around = around.parentElement) {
    const wider = seenPart(around, room)
    if (!wider || hitsIn(wider, hotspot) < POINTS.length - 1) break
    box = around
    part = wider
  }
  const { borderRadius } = getComputedStyle(box)
  return { ...part, limit: room, round: borderRadius.split(" ")[0] }
}

function edgeTo(hotspots, room) {
  const away = hotspots.map((hotspot) => hotspot.getBoundingClientRect()).filter(({ width }) => width)
    .map((box) => ({ box, far: box.top < room.top ? room.top - box.top : box.bottom - room.bottom })).sort((a, b) => a.far - b.far)[0]?.box
  if (!away) return []
  const top = away.top < room.top ? room.top : room.bottom - LEAST_PX
  return [{ left: Math.max(room.left, away.left), right: Math.min(room.right, away.right), top, bottom: top + LEAST_PX, limit: room, round: "0px" }]
}

function roomOf(host) {
  const { left, top, right, bottom } = host.closest(".window").getBoundingClientRect()
  const under = document.querySelector("body > .page-header").getBoundingClientRect().bottom
  const frame = host.closest(".frame"), above = frame.querySelector(".play")?.getBoundingClientRect().top ?? innerHeight
  const edge = frame.querySelector(".edge"), bar = edge.lastElementChild
  const line = bar ? bar.getBoundingClientRect().bottom : edge.getBoundingClientRect().top + parseFloat(getComputedStyle(frame).paddingInlineStart)
  return { left: Math.max(0, left), top: Math.max(under, line, top), right: Math.min(innerWidth, right), bottom: Math.min(innerHeight, above, bottom) }
}

function show(host, pressed) {
  const frame = host.closest(".frame"), room = roomOf(host), zero = frame.getBoundingClientRect()
  const inside = [...host.shadowRoot.querySelectorAll(HOTSPOT)].filter((element) => element !== pressed && isHotspot(element) && element.closest("label")?.control !== element && !isLabelOfSeenField(element))
  const places = (elements, limit) => [...elements].map((element) => placeOf(element, limit)).filter(Boolean)
  const found = [...places(inside, room), ...places(frame.querySelectorAll(".control-tab[aria-selected=false]"), zero)]
  if (!found.length) found.push(...places(frame.querySelectorAll(".play > .control, .control-slider"), zero))
  if (!found.length) found.push(...edgeTo(inside, room))

  const layer = Object.assign(document.createElement("div"), { className: "hotspots", ariaHidden: "true" })
  for (const { left, top, right, bottom, limit, round } of found) {
    const line = document.createElement("i")
    const x = Math.max(left - GAP_PX, limit.left), y = Math.max(top - GAP_PX, limit.top)
    line.style.cssText = `translate: ${x - zero.left}px ${y - zero.top}px; inline-size: ${Math.min(right + GAP_PX, limit.right) - x}px; block-size: ${Math.min(bottom + GAP_PX, limit.bottom) - y}px; --thejase-company-round: ${round}`
    layer.append(line)
  }
  layer.addEventListener("animationend", () => layer.remove())
  frame.append(layer)
}

const ready = new WeakSet()
export function setHotspots(host) {
  if (ready.has(host)) return
  ready.add(host)
  const root = host.shadowRoot, frame = host.closest(".frame")
  root.adoptedStyleSheets.push(look)

  const shown = () => frame.querySelector(":scope > .hotspots")
  const hide = () => shown()?.remove()
  document.addEventListener("scroll", hide, true)
  root.addEventListener("scroll", () => { hasScrolled = true; hide() }, true)

  const address = frame.querySelector(".address-bar output")
  const whatIsShown = () => [address?.textContent, ...[...root.children].map((child) => child.innerHTML)].join()
  let hasChangedAtOnce = false, hasScrolled = false, before, from, focus, pressed
  const watch = (event) => {
    if (!event.isTrusted) return
    const now = whatIsShown()
    if (event.type === "pointerdown" || event.detail === 0) {
      hasChangedAtOnce = hasScrolled = false
      before = now
      from = event
      focus = root.activeElement
      const path = event.composedPath()
      if (event.type === "pointerdown" || pressed?.control !== path[0]) pressed = path.find((element) => element !== host && isHotspot(element))
    }
    setTimeout(() => { hasChangedAtOnce ||= whatIsShown() !== now })
  }
  for (const type of ["pointerdown", "mousedown", "click"]) host.addEventListener(type, watch, true)

  host.addEventListener("click", (event) => {
    const isDrag = event.pointerType === "mouse" && Math.hypot(event.clientX - from.clientX, event.clientY - from.clientY) > DRAG_PX
    if (!event.isTrusted || isDrag) return
    if (pressed && !pressed.matches(MUST_CHANGE)) return hide()
    const button = pressed
    setTimeout(() => {
      const isInField = root.activeElement !== focus && root.activeElement?.matches(FIELD)
      /* A press beside the hotspots may still close a menu. Only a change at once counts there, so that a film or a clock is no answer. */
      if (isInField || hasScrolled || (button ? whatIsShown() !== before : hasChangedAtOnce)) hide()
      else if (!shown()) show(host, button)
    }, button ? ANSWER_MS : 0)
  })
  frame.querySelector('.play [data-variant="secondary"]')?.addEventListener("click", () => show(host))
}
