import { icon } from '../shared/components/icon.js'
import { iconSheet } from '../shared/components/icon-sheet.js'
import { chips, radioCards, thumbs, tick } from './components/choice.js'
import { field, group } from './components/field.js'
import { menu } from './components/menu.js'
import { preview } from './components/preview.js'
import { stepper } from './components/stepper.js'
import { switchOf } from './components/switch.js'
import { textSize } from './components/text-size.js'
import { ITEMS, MONTHS, PICTURES, PLACES, REWARD } from './reward.js'

export const root = 'family-window'
export const look = 'edit'
export const icons = () =>
  iconSheet(['logo', 'check', 'cross', 'down', 'plus', 'minus', 'info']) +
  '<svg width="0" height="0" hidden><symbol id="more" viewBox="0 0 16 16"><path stroke-width="2.4" d="M3 8h.01M8 8h.01M13 8h.01"/></symbol></svg>'

export const top = () => `<header class="m top">
<svg class="logo" viewBox="0 0 580 62" role="img" aria-label="Kickstarter"><use href="#logo"/></svg>
${textSize()}
${switchOf({ id: 'dark', label: 'Dark' })}
<div class="toast-place"><div class="m toast" id="toast">${icon('check')}<p></p><button type="button" class="close" aria-label="Close">${icon('cross')}</button></div></div></header>`

const months = MONTHS.map(m => `<option${m === REWARD.date ? ' selected' : ''}>${m}</option>`).join('')

export const view = () => `<form id="reward" novalidate>
<div class="title"><h1 class="m">Edit reward</h1>
${menu('More actions', [
  { act: 'undo', text: 'Undo changes' },
  { act: 'hide', text: 'Hide from backers' },
  { act: 'delete', text: 'Delete reward', off: `${REWARD.backers} backers have it` },
])}</div>
<div class="row">
${field({ id: 'name', label: 'Reward name', hint: 'Up to 40 characters', grow: 2, control: `<input id="name" name="name" maxlength="40" required autocomplete="off" value="${REWARD.name}" aria-describedby="name-note">` })}
${field({ id: 'price', label: 'Pledge amount', hint: '$1 to $10,000', grow: 1, control: `<span class="money"><input id="price" name="price" inputmode="numeric" required autocomplete="off" value="${REWARD.price}" aria-describedby="price-note"></span>` })}
</div>
<div class="row">
${group({ label: 'Picture', body: thumbs('pic', PICTURES, REWARD.pic), grow: 2 })}
${field({ id: 'date', label: 'Estimated delivery', grow: 1, control: `<select id="date" name="date">${months}</select>` })}
</div>
<div class="row limit">
${switchOf({ id: 'limited', name: 'limited', label: 'Limit the quantity', on: REWARD.limited })}
${stepper({ id: 'quantity', label: 'Quantity', value: REWARD.of, hint: `${REWARD.backers} backers have it` })}
</div>
${group({ label: 'Shipping', body: radioCards('ship', PLACES, REWARD.ship) })}
${group({ label: 'Included items', body: chips('items', ITEMS, REWARD.items) })}
${tick({ name: 'early', label: 'Early bird', say: 'Backers see a label on the reward.', on: REWARD.early })}
</form>
<aside aria-label="Preview">${preview()}
<button class="m button save" form="reward"><span>Save reward</span></button></aside>`
