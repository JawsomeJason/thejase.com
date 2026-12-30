import { picture } from '../../shared/base/pictures.js'
import { icon } from '../../shared/components/icon.js'

const input = (type, name, value, on) => `<input type="${type}" name="${name}" value="${value}"${on ? ' checked' : ''}>`

export const radioCards = (name, all, picked) =>
  `<div class="cards">${all.map(v => `<label class="m pick">${input('radio', name, v, v === picked)}<span>${v}</span></label>`).join('')}</div>`

export const thumbs = (name, all, picked) =>
  `<div class="thumbs">${all.map(([v, say]) => `<label class="m thumb">${input('radio', name, v, v === picked)}<img src="${picture(v)}" alt="${say}"></label>`).join('')}</div>`

export const chips = (name, all, picked) =>
  `<div class="chips">${all.map(v => `<label class="m chip">${input('checkbox', name, v, picked.includes(v))}<span class="mark">${icon('plus')}${icon('check')}</span>${v}</label>`).join('')}</div>`

export const tick = ({ name, label, say, on }) =>
  `<label class="m tick">${input('checkbox', name, 'yes', on)}<span>${label}<small>${say}</small></span></label>`
