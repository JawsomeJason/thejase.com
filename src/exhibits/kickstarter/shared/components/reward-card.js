import { picture } from '../base/pictures.js'
import { money, option } from '../base/text.js'

const amountOf = n => `${n} ${n === 1 ? 'item' : 'items'} included`
const fact = (name, value) => `<div><dt>${name}</dt><dd>${value}</dd></div>`
const countrySelect = (key, to, countries) =>
  `<label for="to-${key}">Shipping destination</label><select class="field" id="to-${key}" name="to">${option('', to, 'Select a country')}${countries.map(([name, price]) => option(name, to, `${name} +($${price})`)).join('')}</select>`
const pledgeForm = (
  r,
  key,
  to,
  countries,
) => `<form data-form="${r.id}" novalidate>${r.ship ? countrySelect(key, to, countries) : ''}
<label for="sum-${key}">Pledge amount</label><div class="sum"><input id="sum-${key}" name="amount" inputmode="numeric" autocomplete="off" value="${r.price}"></div><button class="btn black"${r.ship ? ' disabled' : ''}>Continue</button><button type="button" class="quit" data-shut="${key}">Cancel</button></form>`

export function rewardCard(r, at, { open, to, countries, extras }) {
  const key = `${at}-${r.id}`
  const beside = at === 'side'
  const pledge = `<button class="btn black" data-open="${key}">Pledge ${money(r.price)}</button>`
  return `<article class="card" data-card="${key}"><figure><img loading="lazy" src="${picture(r.pic)}" alt=""></figure><h4>${r.name}<span>${money(r.price)}</span></h4>${beside ? `<p class="say">${r.say}</p>` : ''}
<dl class="facts">${fact('Backers', `${r.backers}${r.left ? ` <mark>${r.left} of ${r.of} available</mark>` : ''}`)}${fact('Estimated delivery', r.date)}${r.ship ? fact('Ships to', 'Anywhere in the world') : ''}</dl>
${beside ? `<h5>${amountOf(r.items.length)}${extras ? ' + optional add-ons' : ''}</h5><p>${r.items.map(i => i[0]).join(', ')}</p>` : ''}
${open ? pledgeForm(r, key, to, countries) : beside ? `<p class="two"><button class="btn line" data-details="${r.id}">Details<span class="sr">, ${r.name}</span></button>${pledge}</p>` : pledge}</article>`
}
export { amountOf }
