import { PROJECTS } from '../shared/data/projects.js'

const early = PROJECTS[0].rewards.find(({ id }) => id === 'early')

export const REWARD = {
  name: 'Tumble',
  price: early.price,
  pic: early.pic,
  date: 'Nov 2026',
  limited: true,
  of: early.of,
  early: true,
  backers: early.backers,
  say: 'One complete Tumble, ready to hang.',
  ship: 'Anywhere in the world',
  items: early.items.map(([name]) => name),
}
export const PICTURES = [
  ['tumble.avif', 'Tumble on a wall'],
  ['tend.avif', 'A marble over the cup'],
  ['shelf.avif', 'Maple rails'],
  ['pair.avif', 'Two Tumbles side by side'],
]
export const MONTHS = ['Aug', 'Sep', 'Oct', 'Nov', 'Dec'].map(m => `${m} 2026`)
export const PLACES = [REWARD.ship, 'Only in the United States', 'No shipping']
export const ITEMS = [...REWARD.items, 'Printable plans', 'Second marble']
