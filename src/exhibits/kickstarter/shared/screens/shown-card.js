import { projectCard } from '../components/project-card.js'

export function cardFor(state) {
  const { kept, now, standing } = state

  const shownCard = p => projectCard(p, { ...standing(p), saved: kept.has(p.id), address: now.address })

  return shownCard
}
