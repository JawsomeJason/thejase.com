const NARROW = 6
const WIDE = 12

function line(n) {
  const kind = n > NARROW ? 'beyond' : ''
  const first = n === 1 ? '<span class="first">1</span>' : ''
  const next =
    n === NARROW ? `<span class="beyond">${n + 1}</span><span class="narrow">${n + 1}</span>` : `<span>${n + 1}</span>`
  return `<li${kind && ` class="${kind}"`}>${first}${next}</li>`
}
const outer = Array.from({ length: WIDE }, (_, n) => line(n + 1)).join('')
const rows = '<li class="row">1</li><li class="row end">−1</li>'

export const gridLines = () => `<ol class="grid-lines" aria-hidden="true">${outer}${rows}</ol>
<ol class="grid-lines inside" aria-hidden="true"><li><span class="first">1</span><span>2</span></li><li><span>3</span></li><li class="row second">2</li>${rows}</ol>`
