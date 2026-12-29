const row = document.querySelector('.grid-window').shadowRoot.querySelector('.tabs > div')
const current = row.querySelector('[aria-current]')
row.scrollLeft = current.offsetLeft + current.offsetWidth - row.offsetLeft - row.clientWidth

export {}
