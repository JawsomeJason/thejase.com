import { picture } from '../base/pictures.js'
import { money } from '../base/text.js'
import { face } from '../components/face.js'
import { icon } from '../components/icon.js'
import { questionList } from '../components/question-list.js'
import { amountOf, rewardCard } from '../components/reward-card.js'
import { BACK, number, pledged } from '../components/stats.js'
import { tabRow } from '../components/tab-row.js'
import { SHIPPING, shippingFor } from '../data/shipping.js'

export function projectScreen(state) {
  const { now, pledges, project, reminded, standing } = state

  const backButton = `<button class="btn black" data-go="back">${BACK}</button>`

  const film = p =>
    `<video src="${picture(p.film)}" poster="${picture(p.pic)}" preload="none" playsinline muted aria-label="${p.title}"><track kind="captions" src="${picture(p.lines)}" srclang="en" label="English" default></video><button class="play" data-play aria-label="Play video">${icon('play', 'solid')}</button><div class="reel" hidden><button data-play aria-label="Pause">${icon('pause', 'solid')}</button><output>0:00</output><input type="range" min="0" max="1" step="0.01" value="0" aria-label="Seek"><span>${p.lasts}</span><button data-sound aria-pressed="false" aria-label="Sound">${icon('silent')}</button></div>`

  const tabsOf = p => [
    { id: 'campaign', name: 'Campaign' },
    { id: 'rewards', name: 'Rewards' },
    { name: 'Creator', badge: 'New' },
    { id: 'faq', name: 'FAQ', count: p.faq?.length },
    { name: 'Updates', count: p.counts[0] },
    { name: 'Comments', count: p.counts[1] },
    { name: 'Community' },
  ]

  function projectPage() {
    const p = project()
    const s = standing(p)
    const mine = pledges[p.id]?.done
    return `${mine ? `<p class="back"><span><strong>You’re a backer!</strong> You pledged ${money(mine)}.</span><button class="btn black" data-go="edit">Manage your pledge</button></p>` : ''}
<header class="top"><hgroup><h1 tabindex="-1">${p.title}</h1><p>${p.say}</p></hgroup>
<figure class="film">${p.film ? film(p) : `<img src="${picture(p.pic)}" alt="">`}</figure>
<section class="stats fund" style="--_part:${s.part.toFixed(4)}"><dl>${pledged(money(s.got), p.goal)}${number(s.backers.toLocaleString('en-US'), 'backers')}${number(p.days, 'days to go')}</dl>
${mine ? '' : backButton}
<p class="acts"><button class="btn line" data-remind aria-pressed="${reminded.has(p.id)}">${icon('save')}Remind me</button></p><p class="icons">${icon('fb', 'solid')}${icon('bird', 'solid')}${icon('fly', 'solid')}${icon('mail')}${icon('embed')}</p>
<p class="all"><strong>All or nothing.</strong> This project will only be funded if it reaches its goal by ${p.ends}.</p></section>
<ul class="where"><li>${icon('love', 'solid')}Project We Love</li><li>${icon('compass')}${p.kind}</li><li>${icon('pin', 'solid')}${p.place}</li></ul></header>
<ul class="trust"><li><svg aria-hidden="true"><use href="#t1"/></svg>Kickstarter connects creators with backers to fund projects.</li><li><svg aria-hidden="true"><use href="#t2"/></svg>Rewards aren’t guaranteed, but creators must regularly update backers.</li><li><svg aria-hidden="true"><use href="#t3"/></svg>You’re only charged if the project meets its funding goal by the campaign deadline.</li></ul>
${tabRow({ tabs: tabsOf(p), current: now.tab, end: mine ? '' : backButton })}
<section id="panel" class="${TABS[now.tab].look}" role="tabpanel" aria-labelledby="tab-${now.tab}">${TABS[now.tab].draw(p)}</section>`
  }

  const PARTS = {
    p: text => `<p>${text}</p>`,
    l: text =>
      `<ul>${text
        .split('|')
        .map(item => `<li>${item}</li>`)
        .join('')}</ul>`,
    i: text => {
      const [name, caption] = text.split(':')
      return `<figure><img loading="lazy" src="${picture(`${name}.avif`)}" alt=""><figcaption>${caption}</figcaption></figure>`
    },
  }

  const storyPart = part => PARTS[part[0]](part.slice(2))

  const shownReward = (r, at) =>
    rewardCard(r, at, {
      open: now.open === `${at}-${r.id}`,
      to: now.to,
      countries: Object.keys(SHIPPING).map(country => [country, shippingFor(r, country)]),
      extras: Boolean(r.ship && project().adds.length),
    })

  const campaign =
    p => `<nav class="toc" aria-label="Story">${p.story.map(([name], n) => `<button data-part="${n}"${n ? '' : ' aria-current="true"'}>${name}</button>`).join('')}</nav>
<article class="text"><h2>Story</h2>${p.story.map(([name, ...parts], n) => `<h3 data-n="${n}" tabindex="-1">${name}</h3>${parts.map(storyPart).join('')}`).join('')}</article>
<aside><section ${face(p.by, p.color)}><h3>${p.by}</h3><p>${p.made}</p><p>${p.about}</p></section>
<h3>Support</h3><form class="free" data-form="free" novalidate><h4>Make a pledge without a reward</h4><label for="free">Pledge amount</label><div class="sum"><input id="free" name="amount" inputmode="numeric" autocomplete="off" value="10"></div><p><strong>Back it because you believe in it.</strong>Support the project for no reward, just because it speaks to you.</p><button class="btn black">Continue</button></form>
<h3>Available rewards</h3>${p.rewards.map(r => shownReward(r, 'side')).join('')}</aside>`

  const item = (name, note, pic) =>
    `<li><p>${name}<small>${note}</small></p>${pic ? `<img loading="lazy" src="${picture(pic)}" alt="">` : ''}</li>`

  const addOns = p =>
    `<h4>Optional add-ons</h4><ul>${p.adds.map(a => item(a.name, `+${money(a.price)}`, a.pic)).join('')}</ul>`

  const tiers =
    p => `<nav class="list" aria-label="Available rewards"><h3>Available rewards</h3>${p.rewards.map((r, n) => `<button data-tier="${r.id}"${n ? '' : ' aria-current="true"'}>${r.name}<small>${money(r.price)} &nbsp;${amountOf(r.items.length)}</small></button>`).join('')}</nav>
${p.rewards.map(r => `${shownReward(r, 'tab')}<section class="has" data-has="${r.id}" tabindex="-1" aria-label="${r.name}"><p>${r.say}</p><h4>${amountOf(r.items.length)}</h4><ul>${r.items.map(([name, pic, n = 1]) => item(name, `Quantity: ${n}`, pic)).join('')}</ul>${r.ship && p.adds.length ? addOns(p) : ''}</section>`).join('')}`

  const TABS = {
    campaign: { look: 'story', draw: campaign },
    rewards: { look: 'tiers', draw: tiers },
    faq: { look: 'asked', draw: p => questionList(p.faq) },
  }

  return { projectPage, shownReward, TABS }
}
