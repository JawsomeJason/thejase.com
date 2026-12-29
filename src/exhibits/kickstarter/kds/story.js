const PLAY = '.play'
const BACK = '.stats [data-go=back]'
const REWARD = '[data-take=early]'
const ON = '[data-next]'
const AGREE = '[name=agree]'
const PLEDGE = '[data-pledge]'

const nextOf = ({ chosen, pledge, wallet }) => ({
  project: () => BACK,
  pledge: ({ step }) =>
    ({ rewards: chosen(pledge()) ? ON : REWARD, adds: ON, pay: wallet.agree ? PLEDGE : AGREE })[step],
  thanks: () => 'h1',
})

export const storyOf = state => ({
  words: 'Back it yourself',
  begin: BACK,
  first: { page: 'project' },
  next: now => nextOf(state)[now.page]?.(now),
  steps: [
    { name: 'The project', press: PLAY, wait: 2600 },
    { name: 'Choose a reward', press: [BACK, REWARD, ON, ON], wait: 300 },
    { name: 'Pledge', press: [AGREE, PLEDGE], wait: 300 },
    { name: 'Thank you', wait: 2200 },
  ],
})
