export const question = ({ asks, answer, when, sign = '' }) =>
  `<details><summary>${asks}${sign}</summary><p>${answer}</p>${when ? `<p><small>Last updated: ${when}</small></p>` : ''}</details>`
