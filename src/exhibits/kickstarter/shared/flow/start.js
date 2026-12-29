import { newState } from '../data/state.js'
import { discoverScreen } from '../screens/discover.js'
import { pledgeScreen } from '../screens/pledge.js'
import { projectScreen } from '../screens/project.js'
import { thanksScreen } from '../screens/thanks.js'
import { addConfetti } from './confetti.js'
import { addCopy } from './copy.js'
import { addFilm } from './film.js'
import { addMoves } from './moves.js'
import { addPresses } from './presses.js'
import { addSearch } from './search.js'
import { addSend } from './send.js'
import { newStage } from './stage.js'
import { addStory } from './story.js'

const PARTS = [addConfetti, addCopy, addFilm, addSend, addMoves, addSearch, addPresses, addStory]

function newFlow(page) {
  const state = newState()
  const screens = { ...projectScreen(state), ...pledgeScreen(state), ...thanksScreen(state), ...discoverScreen(state) }
  const flow = { state, screens, stage: newStage(page) }
  for (const add of PARTS) add(flow)
  return flow
}

export function start(page, first = {}, drawn = true) {
  const flow = newFlow(page)
  const { now } = flow.state
  const { $, find, view } = flow.stage
  Object.assign(now, first)
  if (now.words) {
    find.value = now.words
    $('.wipe').hidden = false
  }
  if (!drawn) view.innerHTML = flow.PAGES[now.page]()
  flow.watchSearch()
  flow.watchFilm()
  flow.watchPresses()
  return flow
}
