import { iconSheet } from '../shared/components/icon-sheet.js'
import { questionsWithLines, tabs2026 } from '../shared/screens/questions-with-lines.js'

export const root = 'grid-window'
export const look = 'columns'
export const icons = () => iconSheet(['bookmark'])
export const top = () => tabs2026()
export const view = () => questionsWithLines()
