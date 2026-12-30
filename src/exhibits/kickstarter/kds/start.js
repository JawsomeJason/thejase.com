import { whole } from '../shared/base/text.js'
import { showPreview } from './components/preview.js'
import { startStepper } from './components/stepper.js'
import { startTextSize } from './components/text-size.js'
import { REWARD } from './reward.js'

const root = document.querySelector('.family-window').shadowRoot
const $ = at => root.querySelector(at)
const stage = $('.stage')
const form = $('#reward')
const save = $('.save')
const toast = $('#toast')
let hidden = false
let leaving

startTextSize($('#size'), stage)
startStepper($('.stepper'))

$('#dark').addEventListener('change', ({ target }) => {
  // Measuring computes the styles, and a color that is new by then no longer waits. So measure with the old ones.
  const dark = target.checked
  target.checked = !dark
  const from = target.getBoundingClientRect()
  const all = stage.getBoundingClientRect()
  const x = from.x + from.width / 2
  const y = from.y + from.height / 2
  stage.style.setProperty('--family-x', `${x - all.x}px`)
  stage.style.setProperty('--family-y', `${y - all.y}px`)
  for (const member of root.querySelectorAll('.m')) {
    const box = member.getBoundingClientRect()
    const away = Math.hypot(
      Math.max(box.left - x, 0, x - box.right),
      Math.max(box.top - y, 0, y - box.bottom),
    )
    member.style.setProperty('--family-away', Math.min(1, away / (all.width + all.height)).toFixed(3))
  }
  target.checked = dark
})

const say = text => ($('.say-it').textContent = text)
const show = () => showPreview($('.card'), form, hidden)

const WRONG = {
  name: ({ value }) => !value.trim() && 'Give the reward a name.',
  price: ({ value }) => (!/^\s*\$?[\d,]+\s*$/.test(value) || !whole(value) || +value.replace(/\D/g, '') > 10000) && 'Use a whole amount from $1 to $10,000.',
  quantity: ({ value, disabled }) => !disabled && !(Number.isInteger(+value) && value >= REWARD.backers && value <= 9999) && `Use a whole number from ${REWARD.backers} to 9,999.`,
}
function check(input) {
  const wrong = WRONG[input.name](input) || ''
  if (wrong && input.lastWrong !== wrong) say(wrong)
  input.lastWrong = wrong
  input.setAttribute('aria-invalid', Boolean(wrong))
  $(`#${input.id}-note strong`).textContent = wrong
  return !wrong
}
const checked = Object.keys(WRONG).map(name => form.elements[name])

function tell(text) {
  clearTimeout(leaving)
  toast.querySelector('p').textContent = text
  toast.dataset.open = ''
  say(text)
  leaving = setTimeout(hush, 5000)
}
function hush() {
  if (toast.matches(':hover, :focus-within')) leaving = setTimeout(hush, 1000)
  else delete toast.dataset.open
}
$('.close').addEventListener('click', () => {
  delete toast.dataset.open
  save.focus({ preventScroll: true })
})

function follow() {
  form.elements.quantity.closest('.field').querySelectorAll('input, button').forEach(part => (part.disabled = !form.elements.limited.checked))
  show()
}
form.addEventListener('input', ({ target }) => {
  follow()
  if (target.name === 'quantity' || target.name === 'limited' || target.getAttribute('aria-invalid') === 'true') check(target.name === 'limited' ? form.elements.quantity : target)
})
form.addEventListener('change', ({ target }) => WRONG[target.name] && check(target))

form.addEventListener('submit', async e => {
  e.preventDefault()
  if (save.ariaBusy === 'true') return
  const wrong = checked.filter(input => !check(input))
  if (wrong.length) return wrong[0].focus()
  save.ariaBusy = 'true'
  say('Saving')
  for (const part of form.elements) {
    if (part.type === 'checkbox' || part.type === 'radio') part.defaultChecked = part.checked
    else if (part.options) for (const o of part.options) o.defaultSelected = o.selected
    else if ('defaultValue' in part) part.defaultValue = part.value
  }
  await new Promise(done => setTimeout(done, 900))
  save.ariaBusy = 'false'
  tell('Reward saved')
})

const ACTS = {
  undo() {
    form.reset()
    follow()
    checked.forEach(check)
    tell('Changes undone')
  },
  hide(button) {
    hidden = !hidden
    button.textContent = hidden ? 'Show to backers' : 'Hide from backers'
    show()
    tell(hidden ? 'Backers cannot see it' : 'Backers can see it')
  },
}
$('#more-menu').addEventListener('beforetoggle', ({ newState }) => {
  $('.more').ariaExpanded = newState === 'open'
})
// In a shadow root the closed popover does not always give the focus back.
$('#more-menu').addEventListener('toggle', ({ newState, target }) => {
  if (newState === 'closed' && (!root.activeElement || target.contains(root.activeElement))) $('.more').focus({ preventScroll: true })
})
$('#more-menu').addEventListener('click', ({ target }) => {
  const button = target.closest('[data-act]')
  if (!button || button.ariaDisabled === 'true') return
  $('#more-menu').hidePopover()
  $('.more').focus({ preventScroll: true })
  ACTS[button.dataset.act](button)
})

follow()

export {}
