import { icon } from '../../shared/components/icon.js'

export const menu = (label, items) => `<div class="m menu"><button type="button" class="more" id="more-button" aria-label="${label}" aria-haspopup="menu" aria-expanded="false" popovertarget="more-menu">${icon('more')}</button>
<div id="more-menu" popover><div focusgroup="menu nomemory" aria-labelledby="more-button">${items
  .map(({ act, text, off }, i) => `<button type="button" data-act="${act}"${i ? '' : ' autofocus'}${off ? ' aria-disabled="true"' : ''}>${text}${off ? `<small>${off}</small>` : ''}</button>`)
  .join('')}</div></div></div>`
