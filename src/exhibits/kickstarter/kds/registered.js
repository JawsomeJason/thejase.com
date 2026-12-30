const COLORS =
  'ink soft line edge ground paper sunk strong strong-hover on-strong pick pick-ground focus bad good good-ground good-line'.split(' ')

const property = (name, syntax, initial, inherits = true) =>
  `@property --family-${name}{syntax:"${syntax}";inherits:${inherits};initial-value:${initial}}`

export const registered = [
  ...COLORS.map(name => property(name, '<color>', '#888')),
  property('unit', '<length>', '1px'),
  property('size', '<length>', '1px'),
  property('front', '<length>', '0px', false),
].join('\n')
