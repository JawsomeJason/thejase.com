import { first } from './first.js'

const PICTURE = '.tile figure'
const MAKER = '.tile .by a'
const LINE = '.tile .left'

export const story = {
  words: 'Try a card',
  begin: '.tile h3 a',
  first,
  next: now => (now.page === 'discover' ? MAKER : 'h1'),
  steps: [
    { name: 'Anywhere on the card', press: PICTURE, wait: 300 },
    { name: 'Its own link', press: ['.site .logo', MAKER], wait: 200 },
    { name: 'And the text still selects', in: LINE, key: 'Select', wait: 1300 },
  ],
}

export function selectWhenAsked(view) {
  view.addEventListener('keydown', event => {
    const selection = getSelection()
    const taken = String(selection) && !view.contains(selection.anchorNode)
    if (event.key === 'Select' && event.target.matches(LINE) && !taken) selection.selectAllChildren(event.target)
  })
}
