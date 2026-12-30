import { picture } from '../../shared/base/pictures.js'
import { esc, money, whole } from '../../shared/base/text.js'
import { PICTURES, REWARD } from '../reward.js'

const fact = (name, key) => `<div data-fact="${key}"><dt>${name}</dt><dd></dd></div>`

export const preview = () => `<article class="m card"><figure><img alt=""><figcaption></figcaption></figure>
<div><h2></h2><p class="price"></p><p class="about">${REWARD.say}</p></div>
<div class="claimed"><label for="claimed"></label><progress id="claimed" value="${REWARD.backers}"></progress></div>
<dl>${fact('Estimated delivery', 'date')}${fact('Ships to', 'ship')}</dl>
<ul></ul></article>`

export function showPreview(card, form, hidden) {
  const data = new FormData(form)
  const say = (at, text) => {
    card.querySelector(at).textContent = text
  }
  const most = Number(data.get('quantity'))
  const isLimited = data.has('limited') && most >= REWARD.backers
  const pic = data.get('pic')
  const image = card.querySelector('img')
  if (image.dataset.pic !== pic) {
    image.dataset.pic = pic
    image.src = picture(pic)
    image.alt = PICTURES.find(([name]) => name === pic)[1]
  }
  say('figcaption', hidden ? 'Hidden from backers' : data.has('early') ? 'Early bird' : '')
  say('h2', data.get('name').trim() || 'No name yet')
  say('.price', money(whole(data.get('price'))))
  say('.claimed label', isLimited ? `${most - REWARD.backers} left of ${most}` : `${REWARD.backers} backers`)
  const bar = card.querySelector('progress')
  bar.hidden = !isLimited
  bar.max = Math.max(most, 1)
  say('[data-fact=date] dd', data.get('date'))
  say('[data-fact=ship] dt', data.get('ship') === 'No shipping' ? 'Shipping' : 'Ships to')
  say('[data-fact=ship] dd', { 'Only in the United States': 'United States', 'No shipping': 'None' }[data.get('ship')] ?? data.get('ship'))
  const items = data.getAll('items')
  card.querySelector('ul').innerHTML = items.length ? items.map(i => `<li>${esc(i)}</li>`).join('') : '<li>No items yet</li>'
}
