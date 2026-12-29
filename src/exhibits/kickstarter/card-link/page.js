import { iconSheet } from '../shared/components/icon-sheet.js'
import { siteHeader } from '../shared/components/site-header.js'
import { newState } from '../shared/data/state.js'
import { CATS } from '../shared/data/words.js'
import { first } from './first.js'
import { discoverScreen } from '../shared/screens/discover.js'

export const root = 'card-link'
export const icons = () => iconSheet()
export const top = () => siteHeader(CATS)
export function view() {
  const state = newState()
  Object.assign(state.now, first)
  return discoverScreen(state).discoverPage()
}
