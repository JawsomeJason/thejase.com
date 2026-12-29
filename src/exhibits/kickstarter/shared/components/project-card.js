import { picture } from '../base/pictures.js'
import { face } from './face.js'
import { icon } from './icon.js'

const cover = (p, to) =>
  `<a class="cover" href="${to}" data-project="${p.id}" tabindex="-1" aria-hidden="true" draggable="false"></a>`
const linkedTitle = (p, to) =>
  `${icon('love', 'solid')}<a href="${to}" data-project="${p.id}" draggable="false">${p.title}</a>`
const plainTitle = p => `<button data-project="${p.id}">${p.title}</button>`
const linkedMaker = (p, address) =>
  `<a href="${address({ made: p.by })}" data-made="${p.by}" draggable="false">${p.by}</a>`

export function projectCard(p, { part, percent, saved, address }) {
  const to = address?.({ project: p.id })
  return `<li class="tile fund" style="--_part:${part.toFixed(4)}">${address ? cover(p, to) : ''}<figure><img src="${picture(p.pic)}" alt=""></figure>
<article ${face(p.by, p.color)}><h3>${address ? linkedTitle(p, to) : plainTitle(p)}</h3><button class="keep" data-keep="${p.id}" aria-pressed="${saved}" aria-label="Save ${p.title}">${icon('save')}</button>
<p class="by">${address ? linkedMaker(p, address) : p.by}</p><p class="left">${icon('clock')}${p.days} days left • ${percent}% funded</p></article></li>`
}
