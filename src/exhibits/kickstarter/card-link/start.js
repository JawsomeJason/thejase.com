import { PROJECTS } from '../shared/data/projects.js'
import { start } from '../shared/flow/start.js'
import { addCardPress } from './card-press.js'
import { first } from './first.js'
import { selectWhenAsked, story } from './story.js'

const query = new URLSearchParams(location.search)
const id = query.get('project')
const made = query.get('made')
const asked = PROJECTS.some(p => p.id === id) ? { page: 'project', id } : made && { words: made }

const flow = start(document.querySelector('.card-link').shadowRoot, { ...first, ...asked }, !asked)
addCardPress(flow)
flow.watchCards()
flow.tell(story)
flow.offer('card-link')
selectWhenAsked(flow.stage.view)
