import { startMultiSelect } from './components/multi-select.js'
import { COUNTRIES, OTHER_NAMES } from './countries.js'
import { blank, MOST_RATES, rateRow, saved, zoneCard } from './zones.js'

const host = document.querySelector('.countries-window')
const root = host.shadowRoot
const $ = selector => root.querySelector(selector)
const $$ = selector => [...root.querySelectorAll(selector)]
const [form, title, cards, addZone, rates, more, toast, sayIt] = [
  '.edit',
  '#edit-title',
  '.saved',
  '.add-zone',
  '.rates',
  '.more',
  '.toast',
  '.say-it',
].map($)
const zones = [...saved]
let editing = -1
let parked = null
let hiding


function say(text) {
  if (sayIt.ariaNotify) return sayIt.ariaNotify(text)
  sayIt.textContent = ''
  requestAnimationFrame(() => (sayIt.textContent = text))
}
const countries = (n, found) => (found ? `${n} ${n === 1 ? 'match' : 'matches'}` : `${n} ${n === 1 ? 'country' : 'countries'} chosen`)

const zoneOf = name => zones.findIndex((zone, at) => at !== editing && zone.countries.includes(name))
const field = startMultiSelect($('.multi'), {
  options: COUNTRIES,
  others: OTHER_NAMES,
  count: countries,
  nothing: 'No country found for',
  reasonAgainst: name => zoneOf(name) >= 0 && `Already in zone ${zoneOf(name) + 1}`,
  say,
  changed: () => field.chosen().length && right(field.input),
})

const values = name => new FormData(form).getAll(name)
const readRates = () => values('weight').map((weight, at) => [weight.replace(',', '.'), values('price')[at].replace(',', '.')])
const read = () => ({ countries: field.chosen(), rates: readRates() })

function drawRates(list) {
  rates.innerHTML = list.map(rateRow).join('')
  more.hidden = list.length >= MOST_RATES
}

function write(zone) {
  right(field.input)
  field.set(zone.countries)
  drawRates(zone.rates)
  title.textContent = editing < 0 ? 'New zone' : `Edit zone ${editing + 1}`
}

const wordsFor = input => $(`#${input.id}-wrong`)
function right(input) {
  input.removeAttribute('aria-invalid')
  wordsFor(input).textContent = ''
}
function check(input) {
  input.setCustomValidity('')
  const { valueMissing, patternMismatch } = input.validity
  const isWeight = input.name === 'weight'
  const above = isWeight && input.closest('.rate').previousElementSibling?.querySelector('[name=weight]').value.replace(',', '.')
  if (input === field.input) input.setCustomValidity(field.chosen().length ? '' : 'Choose at least one country for this zone.')
  else if (valueMissing) input.setCustomValidity(isWeight ? 'Enter a weight.' : 'Enter a rate.')
  else if (patternMismatch) input.setCustomValidity('Enter a number, such as 2.5.')
  else if (above && Number(input.value.replace(',', '.')) <= Number(above)) input.setCustomValidity(`Enter more than ${above} kg.`)
  if (input.validity.valid) return right(input)
  input.setAttribute('aria-invalid', true)
  wordsFor(input).textContent = input.validationMessage
}
const controls = () => [field.input, ...rates.querySelectorAll('input')]

const calm = matchMedia('(prefers-reduced-motion: reduce)')
function inOneMove(apply) {
  const zonesPart = $('.zones')
  if (!zonesPart.startViewTransition || calm.matches) return apply()
  zonesPart.startViewTransition(apply)
}

function show(zone, focus) {
  inOneMove(() => {
    cards.innerHTML = zones.map((saved, at) => (zone && at === editing ? '' : zoneCard(saved, at))).join('')
    // Another zone waits, so that no change to this one gets lost.
    for (const button of cards.querySelectorAll('button')) button.disabled = editing >= 0
    form.hidden = !zone
    addZone.hidden = Boolean(zone)
    if (zone) write(zone)
    focus()
  })
}
const toField = () => field.input.focus()

function done() {
  const back = editing
  editing = -1
  const next = parked && { ...parked, countries: parked.countries.filter(name => zoneOf(name) < 0) }
  parked = null
  show(next, () => (back < 0 ? addZone : $(`[data-edit="${back}"]`)).focus())
}

form.addEventListener('submit', event => {
  event.preventDefault()
  if (isSaving()) return
  controls().forEach(check)
  const wrong = controls().find(input => !input.validity.valid)
  if (wrong) return wrong.focus()
  const zone = read()
  form.ariaBusy = 'true'
  $('.save').classList.add('waits')
  say('Saving')
  setTimeout(() => {
    form.ariaBusy = 'false'
    $('.save').classList.remove('waits')
    const at = editing < 0 ? zones.length : editing
    zones[at] = zone
    done()
    tell(`Zone ${at + 1} saved with ${zone.countries.length} ${zone.countries.length === 1 ? 'country' : 'countries'}`)
  }, 800)
})
form.addEventListener('input', ({ target }) => target.matches('[aria-invalid]') && target !== field.input && check(target))

const isSaving = () => form.ariaBusy === 'true'
$('.cancel').addEventListener('click', () => isSaving() || done())
addZone.addEventListener('click', () => show(blank, toField))
cards.addEventListener('click', ({ target }) => {
  const at = target.closest('[data-edit]')?.dataset.edit
  if (at === undefined || isSaving()) return
  if (editing < 0 && !form.hidden) parked = read()
  editing = Number(at)
  show(zones[editing], toField)
})
more.addEventListener('click', () => {
  drawRates([...readRates(), ['', '']])
  rates.lastElementChild.querySelector('input').focus()
})
rates.addEventListener('click', ({ target }) => {
  const at = target.closest('[data-drop]')?.dataset.drop
  if (at === undefined) return
  drawRates(readRates().toSpliced(Number(at), 1))
  more.focus()
})

function tell(text) {
  toast.querySelector('p').textContent = text
  toast.style.zoom = cards.getBoundingClientRect().width / cards.offsetWidth
  toast.showPopover()
  setTimeout(say, 200, text)
  clearTimeout(hiding)
  hiding = setTimeout(function hide() {
    if (toast.matches(':hover, :focus-within')) hiding = setTimeout(hide, 2000)
    else toast.hidePopover()
  }, 6000)
}
new IntersectionObserver(([{ isIntersecting }]) => {
  if (!isIntersecting && toast.matches(':popover-open')) toast.hidePopover()
}).observe(form.parentNode)
toast.querySelector('button').addEventListener('click', () => {
  const had = toast.matches(':focus-within')
  toast.hidePopover()
  if (had) (form.hidden ? addZone : field.input).focus()
})

export {}
