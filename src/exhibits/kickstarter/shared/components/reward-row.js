import { picture } from '../base/pictures.js'
import { money, people } from '../base/text.js'
import { icon } from './icon.js'

const includedItem = ([name, , count = 1]) => `<li><span>${count}</span>${name}</li>`
const priceLine = (r, shipping) =>
  `<p>${money(r.price)}${shipping ? ` <small>+${money(shipping)} shipping</small>${icon('info')}` : ''}</p>`
const backersLine = r => `<p>${people(r.backers)}${r.left ? ` <mark>${r.left} of ${r.of} available</mark>` : ''}</p>`

export const rewardRow = (r, shipping, control, selected) =>
  `<article class="box pick" data-pick="${r.id}">${selected ? '<p class="got">Your selection</p>' : ''}<section><h3>${r.name}</h3>${priceLine(r, shipping)}${r.backers === undefined ? '' : backersLine(r)}<p>${r.say}</p><p class="soft">${r.ship ? 'Ships to Anywhere in the world<br>' : ''}Estimated delivery ${r.date}</p><h4>Includes</h4><ul class="includes">${r.items.map(includedItem).join('')}</ul></section><figure><img src="${picture(r.pic)}" alt=""></figure>${control}</article>`

export const quantity = (a, n) =>
  n
    ? `<fieldset class="count" aria-label="${a.name}"><button data-less="${a.id}" aria-label="Remove one">${icon('minus')}</button><output>${n}</output><button data-more="${a.id}" aria-label="Add one">${icon('plus')}</button></fieldset>`
    : `<button class="btn black" data-more="${a.id}">Add<span class="sr"> ${a.name}</span></button>`
