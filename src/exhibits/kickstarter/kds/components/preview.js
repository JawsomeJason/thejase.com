import { picture } from '../../shared/base/pictures.js'
import { esc, money, whole } from '../../shared/base/text.js'
import { PICTURES, REWARD } from '../reward.js'

const PLACES_ON_CARD = { 'Only in the United States': 'United States', 'No shipping': 'None' }

const cardOf = ({ name, price, pic, of, limited, early, date, ship, items }, hidden) => {
  const most = Number(of)
  const isLimited = limited && most >= REWARD.backers
  return {
    isLimited,
    max: Math.max(most, 1),
    pic,
    alt: PICTURES.find(([file]) => file === pic)[1],
    items: (items.length ? items : ['No items yet']).map(item => `<li>${esc(item)}</li>`).join(''),
    texts: {
      figcaption: hidden ? 'Hidden from backers' : early ? 'Early bird' : '',
      h2: name.trim() || 'No name yet',
      '.price': money(whole(price)),
      '.claimed label': isLimited ? `${most - REWARD.backers} left of ${most}` : `${REWARD.backers} backers`,
      '[data-fact=date] dd': date,
      '[data-fact=ship] dt': ship === 'No shipping' ? 'Shipping' : 'Ships to',
      '[data-fact=ship] dd': PLACES_ON_CARD[ship] ?? ship,
    },
  }
}

export const preview = () => {
  const { isLimited, max, pic, alt, items, texts } = cardOf(REWARD)
  const say = at => esc(texts[at])
  const fact = (name, key) => `<div data-fact="${key}"><dt>${name}</dt><dd>${say(`[data-fact=${key}] dd`)}</dd></div>`
  return `<article class="m card"><figure><img src="${picture(pic)}" alt="${alt}" data-pic="${pic}"><figcaption>${say('figcaption')}</figcaption></figure>
<div><h2>${say('h2')}</h2><p class="price">${say('.price')}</p><p class="about">${REWARD.say}</p></div>
<div class="claimed"><label for="claimed">${say('.claimed label')}</label><progress id="claimed" value="${REWARD.backers}" max="${max}"${isLimited ? '' : ' hidden'}></progress></div>
<dl>${fact('Estimated delivery', 'date')}${fact(say('[data-fact=ship] dt'), 'ship')}</dl>
<ul>${items}</ul></article>`
}

export function showPreview(card, form, hidden) {
  const data = new FormData(form)
  const { isLimited, max, pic, alt, items, texts } = cardOf(
    { ...Object.fromEntries(data), of: data.get('quantity'), limited: data.has('limited'), early: data.has('early'), items: data.getAll('items') },
    hidden,
  )
  const image = card.querySelector('img')
  if (image.dataset.pic !== pic) {
    image.dataset.pic = pic
    image.src = picture(pic)
    image.alt = alt
  }
  for (const [at, text] of Object.entries(texts)) card.querySelector(at).textContent = text
  const bar = card.querySelector('progress')
  bar.hidden = !isLimited
  bar.max = max
  card.querySelector('ul').innerHTML = items
}
