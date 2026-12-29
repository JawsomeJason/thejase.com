export const link = (words, screen) =>
  screen ? `<a href="#mvp/${screen}">${words}</a>` : `<a>${words}</a>`

export const across = (words, company, screen) =>
  `<a href="/${company}/#mvp/${screen}" data-to="${company}">${words}</a>`
