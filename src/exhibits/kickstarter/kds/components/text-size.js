export const textSize = () =>
  `<div class="text-size"><span aria-hidden="true">A</span><input type="range" id="size" aria-label="Text size" min="100" max="200" value="100" aria-valuetext="100 percent"><span aria-hidden="true">A</span></div>`

export function startTextSize(input, stage) {
  input.addEventListener('input', () => {
    stage.style.setProperty('--family-text', input.value / 100)
    input.setAttribute('aria-valuetext', `${input.value} percent`)
  })
  input.addEventListener('keydown', e => {
    const by = { ArrowRight: 10, ArrowUp: 10, ArrowLeft: -10, ArrowDown: -10 }[e.key]
    if (!by) return
    e.preventDefault()
    input.value = +input.value + by
    input.dispatchEvent(new Event('input'))
  })
}
