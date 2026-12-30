import { icon } from '../../shared/components/icon.js'
import { note } from './field.js'

export const stepper = ({ id, label, value, hint }) => `<div class="m field"><label class="sr" for="${id}">${label}</label>
<div class="stepper"><button type="button" value="-1" aria-label="One less">${icon('minus')}</button><input type="number" id="${id}" name="${id}" min="1" max="9999" value="${value}" aria-describedby="${id}-note"><button type="button" value="1" aria-label="One more">${icon('plus')}</button></div>${note(id, hint)}</div>`

const HOLD_MS = 350
const REPEAT_MS = 60

export function startStepper(box) {
  const input = box.querySelector('input')
  let timer
  const step = by => {
    input.value = Math.min(input.max, Math.max(input.min, (+input.value || 0) + by))
    // The page reads the markup to see that a press was answered, and a value is not part of it.
    box.dataset.value = input.value
    input.dispatchEvent(new Event('input', { bubbles: true }))
  }
  const stop = () => clearTimeout(timer)
  for (const button of box.querySelectorAll('button')) {
    const go = wait => {
      step(+button.value)
      timer = setTimeout(go, wait, REPEAT_MS)
    }
    button.addEventListener('pointerdown', e => {
      if (e.button || e.pointerType === 'touch') return
      stop()
      go(HOLD_MS)
    })
    for (const end of ['pointerup', 'pointerleave', 'pointercancel']) button.addEventListener(end, stop)
    button.addEventListener('click', e => {
      if (!e.detail || e.pointerType === 'touch') step(+button.value)
    })
  }
}
