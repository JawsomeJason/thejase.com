import { iconSheet } from '../shared/components/icon-sheet.js'
import { siteHeader } from '../shared/components/site-header.js'
import { CATS } from '../shared/data/words.js'
import { newState } from '../shared/data/state.js'
import { projectScreen } from '../shared/screens/project.js'

export const root = 'kickstarter-real'
export const icons = () => iconSheet()
export const top = () => siteHeader(CATS)
export const view = () => projectScreen(newState()).projectPage()
