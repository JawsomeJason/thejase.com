import { gridLines } from '../components/grid-lines.js'
import { icon } from '../components/icon.js'
import { questionList } from '../components/question-list.js'
import { BACK } from '../components/stats.js'
import { tabRow } from '../components/tab-row.js'
import { FAQ } from '../data/april-2026.js'
const tabs = [
  { name: 'Campaign' },
  { name: 'Rewards' },
  { name: 'Creator' },
  { name: 'FAQ', count: FAQ.length, current: true },
  { name: 'Updates', count: 0 },
  { name: 'Comments', count: 0 },
  { name: 'Community' },
]
const end = `<a class="btn black still">${BACK}</a><a class="remind">${icon('bookmark')}Remind me</a>`

export const tabs2026 = () => tabRow({ tabs, end })
export const questionsWithLines = () => `<section class="asked">${questionList(FAQ)}</section>${gridLines()}`
