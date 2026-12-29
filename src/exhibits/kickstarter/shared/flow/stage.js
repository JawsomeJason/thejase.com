export const calm = matchMedia('(prefers-reduced-motion: reduce)')
const GLIDE = 450

export function newStage(root) {
  const $ = (selector, from = root) => from.querySelector(selector)
  const $$ = (selector, from = root) => [...from.querySelectorAll(selector)]
  const scroller = $('.scroll')
  const view = $('.view')
  const site = $('.site')
  const find = $('.find input')
  const hits = $('.hits')

  const scale = () => scroller.getBoundingClientRect().width / scroller.offsetWidth

  let quiet = false

  const isQuiet = () => quiet

  function setQuiet(on) {
    quiet = on
    if (on) $('.say-it').textContent = ''
  }

  const announce = text => {
    if (!quiet) $('.say-it').textContent = text
  }

  const takeFocus = target => {
    if (!quiet) target?.focus({ preventScroll: true })
  }

  function slideTo(target, gap = 88) {
    scroller.scrollTo({
      top:
        (target.getBoundingClientRect().top - scroller.getBoundingClientRect().top) / scale() +
        scroller.scrollTop -
        gap,
      behavior: calm.matches ? 'auto' : 'smooth',
    })
  }

  function reveal(target) {
    const field = target.getBoundingClientRect()
    const frame = scroller.getBoundingClientRect()
    const hidden = field.bottom <= frame.top || field.top >= frame.bottom
    if (hidden) scroller.scrollTop += (field.top - frame.top) / scale() - scroller.clientHeight / 2
  }

  let gliding = 0

  function glideTo(top) {
    cancelAnimationFrame(gliding)
    if (calm.matches) return (scroller.scrollTop = top)
    const from = scroller.scrollTop
    const begun = performance.now()
    const step = time => {
      const left = Math.max(0, 1 - (time - begun) / GLIDE) ** 3
      scroller.scrollTop = top + (from - top) * left
      if (left) gliding = requestAnimationFrame(step)
    }
    gliding = requestAnimationFrame(step)
  }

  function showInside(target) {
    const field = target?.getBoundingClientRect()
    const frame = scroller.getBoundingClientRect()
    if (!field?.height || (field.top >= frame.top && field.bottom <= frame.bottom)) return
    const middle = (field.top + field.bottom - frame.top - frame.bottom) / 2 / scale()
    const end = scroller.scrollHeight - scroller.clientHeight
    glideTo(Math.min(end, Math.max(0, scroller.scrollTop + middle)))
  }

  function jumpToTop() {
    cancelAnimationFrame(gliding)
    scroller.scrollTop = 0
  }

  return {
    root,
    $,
    $$,
    scroller,
    view,
    site,
    find,
    hits,
    scale,
    isQuiet,
    setQuiet,
    announce,
    takeFocus,
    slideTo,
    reveal,
    showInside,
    jumpToTop,
  }
}
