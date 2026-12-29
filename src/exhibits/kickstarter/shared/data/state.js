import { PROJECTS } from './projects.js'
import { shippingFor } from './shipping.js'
export const TEST_CARD = {
  brand: 'mc',
  last: '4444',
  ends: '04/2030',
  number: '5555 5555 5555 4444',
  expiry: '04 / 30',
  code: '444',
  zip: '04101',
}
const START = {
  page: 'project',
  id: 'tumble',
  tab: 'campaign',
  open: '',
  words: '',
  cat: '',
  sort: 'Magic',
  step: 'rewards',
  address: undefined,
}
const newWallet = () => ({
  cards: [{ brand: 'visa', last: '4242', ends: '04/2028' }],
  use: 0,
  remember: false,
  agree: false,
  plan: 'full',
})

export function newState() {
  const now = { ...START }

  const pledges = {},
    kept = new Set(),
    reminded = new Set()

  const wallet = newWallet()

  const project = (id = now.id) => PROJECTS.find(p => p.id === id)

  const pledge = (id = now.id) =>
    (pledges[id] ??= { reward: null, to: 'United States', adds: {}, bonus: 0, free: 10, done: 0 })

  const reward = p => project().rewards.find(r => r.id === p.reward)

  function bill(p = pledge()) {
    const r = reward(p),
      extras = r?.ship ? project().adds.filter(a => p.adds[a.id]) : []
    const base = r ? r.price : p.free
    const shipping = (r?.ship ? shippingFor(r, p.to) : 0) + extras.reduce((n, a) => n + a.ship * p.adds[a.id], 0)
    const added = extras.reduce((n, a) => n + a.price * p.adds[a.id], 0)
    return { r, extras, base, shipping, rest: base + shipping + added, total: base + shipping + added + p.bonus }
  }

  const standing = p => {
    const mine = pledges[p.id]?.done || 0
    return {
      got: p.got + mine,
      backers: p.backers + (mine ? 1 : 0),
      part: Math.min(1, (p.got + mine) / p.goal),
      percent: Math.floor(((p.got + mine) / p.goal) * 100),
    }
  }

  const canAdd = p => Boolean(reward(p)?.ship && project().adds.length)

  const chosen = p => Boolean(p.reward || p.none)

  function startOver(first) {
    Object.assign(now, START, first)
    Object.assign(wallet, newWallet())
    for (const id of Object.keys(pledges)) delete pledges[id]
    kept.clear()
    reminded.clear()
  }

  return { now, pledges, kept, reminded, wallet, project, pledge, reward, bill, standing, canAdd, chosen, startOver }
}
