import { PROJECTS } from './projects.js'
const DATES = [
  'Fri, Apr 3 2026 9:12 am EDT',
  'Fri, Apr 3 2026 9:15 am EDT',
  'Sat, Apr 4 2026 4:40 pm EDT',
  'Sun, Apr 5 2026 8:05 am EDT',
]
const SINCE = [
  [
    'Can I paint the rails?',
    'Yes. They come with a thin coat of oil, so sand them lightly first.',
    'Sun, Apr 5 2026 8:20 am EDT',
  ],
  [
    'Which countries do you ship to?',
    'Anywhere the post office goes. You pick your country when you choose a reward.',
    'Mon, Apr 6 2026 10:02 am EDT',
  ],
  ['What if a rail arrives broken?', 'Send us a photo and we will mail you a new one.', 'Mon, Apr 6 2026 10:08 am EDT'],
]
export const FAQ = [...PROJECTS[0].faq.map(([asks, answer], n) => [asks, answer, DATES[n]]), ...SINCE]
