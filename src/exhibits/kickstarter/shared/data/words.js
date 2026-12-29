export const QUESTIONS = [
  [
    'How do I pledge?',
    'Choose a reward, or pledge without one. If the reward ships, choose your country. You can add add-ons and bonus support on the next page, then enter your payment details to complete your pledge.',
  ],
  ['When is my card charged?', 'If the project reaches its funding goal, your card is charged when the campaign ends.'],
  ['So I’m only charged if funding succeeds?', 'Yes. If the project doesn’t reach its goal, your card is not charged.'],
  [
    'What can others see about my pledge?',
    'The creator sees your profile name, your pledge amount, the reward and add-ons you chose, and your shipping country.',
  ],
  [
    'What if I want to change my pledge?',
    'While the project is live, you can change your amount or your reward from the project page. The new amount replaces the old one.',
  ],
  [
    'If this project is funded, how do I get my reward?',
    'If the creator needs more information to send your reward, they’ll send you a survey.',
  ],
  [
    'Will I be charged more later?',
    'Shipping costs and taxes that aren’t part of your pledge may be charged separately, when the creator is ready to fulfill rewards.',
  ],
]

export const SORTS = {
  Magic: () => 0,
  Popularity: (a, b) => b.backers - a.backers,
  'End Date': (a, b) => a.days - b.days,
  'Most Funded': (a, b) => b.got - a.got,
  'Most Backed': (a, b) => b.backers - a.backers,
}

export const CATS = [
  'Art',
  'Comics',
  'Crafts',
  'Dance',
  'Design',
  'Fashion',
  'Film',
  'Food',
  'Games',
  'Journalism',
  'Music',
  'Photography',
  'Publishing',
  'Technology',
  'Theater',
]
