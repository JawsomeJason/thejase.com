import { picture } from '../shared/base/pictures.js'
import { iconSheet } from '../shared/components/icon-sheet.js'
import { PROJECTS } from '../shared/data/projects.js'
import { multiSelect } from './components/multi-select.js'
import { countryCount } from './countries.js'
import { draft, rateRow, saved, zoneCard } from './zones.js'

const project = PROJECTS.find(({ id }) => id === 'tumble')

export const root = 'countries-window'
export const icons = () => iconSheet(['logo', 'cross', 'down', 'check', 'plus', 'info'])
export const top = () => `<header class="bar"><span class="logo"><svg viewBox="0 0 580 62" role="img" aria-label="Kickstarter"><use href="#logo"/></svg></span>
<img src="${picture(project.pic)}" alt=""><strong>${project.title}</strong><span class="where">Pledge manager</span></header>`
export const view = () => `<h1>Shipping by weight</h1>
<p class="lead">Backers pay the rate of their zone for the weight of their order.</p>
<section class="zones" aria-label="Shipping zones"><ul class="saved" role="list">${saved.map(zoneCard).join('')}</ul>
<button type="button" class="btn line add-zone" hidden><svg class="i" aria-hidden="true"><use href="#plus"/></svg>Add a zone</button>
<form class="edit" aria-labelledby="edit-title" novalidate>
<h2 id="edit-title">New zone</h2>
${multiSelect({ id: 'countries', name: 'country', label: 'Countries in this zone', hint: 'Search countries', chosen: draft.countries, sum: countryCount(draft.countries.length) })}
<fieldset><legend class="sr">Rates by weight</legend><div class="rates">${draft.rates.map(rateRow).join('')}</div></fieldset>
<button type="button" class="more"><svg class="i" aria-hidden="true"><use href="#plus"/></svg>Add another range</button>
<div class="ends"><button type="button" class="btn line cancel">Cancel</button><button class="btn black save"><span>Save zone</span></button></div>
</form></section>
<div class="toast" popover="manual" role="region" aria-label="Notification"><svg class="i" aria-hidden="true"><use href="#check"/></svg><p></p><button type="button" aria-label="Close"><svg class="i" aria-hidden="true"><use href="#cross"/></svg></button></div>`
