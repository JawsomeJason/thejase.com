import { cardFor } from './shown-card.js'
import { option } from '../base/text.js'
import { PROJECTS, match } from '../data/projects.js'
import { CATS, SORTS } from '../data/words.js'

export function discoverScreen(state) {
  const { now } = state
  const shownCard = cardFor(state)

  function discoverPage() {
    const all = !now.words && !now.cat
    const found = (now.words ? match(now.words) : PROJECTS)
      .filter(p => !now.cat || p.cats.includes(now.cat))
      .toSorted(SORTS[now.sort])
    const count = all ? '644,064 projects' : `${found.length} ${found.length === 1 ? 'project' : 'projects'}`
    return `<form class="show"><label>Show me <select class="field" name="cat">${option('', now.cat, 'All Categories')}${CATS.map(name => option(name, now.cat)).join('')}</select></label> projects on <span>Earth</span> <label>sorted by <select class="field" name="sort">${Object.keys(
      SORTS,
    )
      .map(name => option(name, now.sort))
      .join('')}</select></label></form>
<section class="found"><h2 tabindex="-1">Explore <strong>${count}</strong></h2><ul class="grid">${found.map(shownCard).join('')}</ul></section>`
  }

  return { discoverPage }
}
