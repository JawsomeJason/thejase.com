import { esc } from '../shared/base/text.js'
import { icon } from '../shared/components/icon.js'

export const MOST_RATES = 3

export const saved = [
  {
    countries: ['Denmark', 'Finland', 'Iceland', 'Norway', 'Sweden'],
    rates: [
      ['1', '14'],
      ['3', '19'],
    ],
  },
  {
    countries: ['Canada', 'United States'],
    rates: [
      ['1', '16'],
      ['3', '24'],
    ],
  },
]
export const draft = {
  countries: ['Germany', 'France', 'Bosnia and Herzegovina', 'United Kingdom', 'Netherlands'],
  rates: [
    ['1', '12'],
    ['3', '18'],
  ],
}
export const blank = { countries: [], rates: [['1', '']] }

const names = new Intl.ListFormat('en', { type: 'conjunction' })

export const zoneCard = ({ countries, rates }, at) => `<li class="zone" style="view-transition-name:zone-${at}">
<div><h2>Zone ${at + 1}</h2><p>${esc(names.format(countries))}</p>
<ul role="list">${rates.map(([weight, rate]) => `<li>Up to ${esc(weight)} kg <strong>$${esc(rate)}</strong></li>`).join('')}</ul></div>
<button type="button" class="btn line" data-edit="${at}" aria-label="Edit zone ${at + 1}">Edit</button></li>`

const amount = (name, label, unit, value, at) => `<div class="amount ${name}"><label for="${name}-${at}">${label}</label>
<span data-unit="${unit}"><input id="${name}-${at}" name="${name}" value="${esc(value)}" required pattern="\\d+([.,]\\d{1,2})?" inputmode="decimal" autocomplete="off" aria-describedby="${name}-${at}-wrong"></span>
<p class="wrong" id="${name}-${at}-wrong"></p></div>`

export const rateRow = ([weight, rate], at) => `<div class="rate" role="group" aria-label="Weight range ${at + 1}">
${amount('weight', 'Weight up to', 'kg', weight, at)}
${amount('price', 'Shipping rate', '$', rate, at)}
${at ? `<button type="button" class="drop" data-drop="${at}" aria-label="Remove weight range ${at + 1}">${icon('cross')}</button>` : ''}</div>`
