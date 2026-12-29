import { question } from './question.js'

const none = '<p>Looks like there aren’t any frequently asked questions yet. Ask the project creator directly.</p>'
const ask =
  '<aside class="ask"><h3>Don’t see the answer to your question?</h3><p>Ask the project creator directly.</p><a class="btn black still">Ask a question</a></aside>'

export const questionList = faq =>
  `<h2>Frequently Asked Questions</h2><section>${faq ? faq.map(([asks, answer, when]) => question({ asks, answer, when })).join('') : none}</section>${ask}`
