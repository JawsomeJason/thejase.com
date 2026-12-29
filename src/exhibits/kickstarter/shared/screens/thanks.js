import { cardFor } from './shown-card.js'
import { money } from '../base/text.js'
import { face } from '../components/face.js'
import { icon } from '../components/icon.js'
import { PROJECTS } from '../data/projects.js'

export function thanksScreen(state) {
  const { pledge, project, standing } = state
  const shownCard = cardFor(state)

  function thanksPage() {
    const p = project()
    const s = standing(p)
    return `<section class="thanks"><article class="box"><h1 tabindex="-1">Thank you, Robin Hale!</h1><p>You just backed:</p><p><button data-go="project">${p.title}</button></p><p ${face(p.by, p.color)}>By ${p.by}</p><p>Your <strong>${money(pledge().done, true)}</strong> pledge brings this project one step closer to becoming a reality. If the project reaches its funding goal, your card will be charged on <strong>${p.due}</strong>. Check your email for more details.</p><button class="edit" data-go="edit">Edit your pledge</button></article>
<article class="box"><h2>Next steps</h2><p>If the project reaches its funding goal, and the creator needs more information from you to fulfill your reward, they’ll send you a survey. Once your reward is ready to be fulfilled, you’ll redeem your pledge by paying shipping and tax.</p></article>
<section class="pals" style="--_part:${s.part.toFixed(4)}"><h2>Tell your friends</h2><p>Inspire them to support this project with you</p><p class="goal fund"><span>$0</span><span>${money(p.goal)} goal</span></p><p class="tip">${money(s.got)}<small>${(s.backers - 1).toLocaleString('en-US')} people + <strong>You</strong></small></p><p class="share"><a>${icon('fb', 'solid')}Share</a><a>${icon('bird', 'solid')}Tweet</a><a>${icon('fly', 'solid')}Post</a><button data-copy>${icon('link')}<span>Copy</span></button></p></section></section>
<section class="recs"><header><h2>More projects are coming to life—be part of them</h2><button data-go="discover">View more</button></header><p>Here are a few recommendations just for you</p><ul class="grid">${PROJECTS.filter(
      x => x !== p,
    )
      .slice(0, 4)
      .map(shownCard)
      .join('')}</ul></section>`
  }

  return { thanksPage }
}
