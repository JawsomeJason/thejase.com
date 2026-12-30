const NAMES = ['claim', 'claim number', 'claim id', 'claim no', 'claim #']
const FEWEST = 2
const DATE_OR_AMOUNT = /^(\d{1,4}[/.-]\d{1,2}[/.-]\d{1,4}|[$(-]*\d[\d,]*\.\d+\)?|\$.*)$/

const isNumber = cell => /\d/.test(cell) && !DATE_OR_AMOUNT.test(cell)

const tidy = text => text.replace(/[\u00a0\u202f\s]+/g, ' ').trim()

/** Cells as a spreadsheet copies them: a cell with a tab, a break or a quote in it stands in quotes. */
export function split(text, mark) {
  const rows = [[]]
  let cell = '', quoted = false, fresh = true
  const endCell = () => { rows.at(-1).push(cell); cell = ''; fresh = true }
  for (let at = 0; at < text.length; at++) {
    const sign = text[at]
    if (quoted) {
      if (sign !== '"') cell += sign
      else if (text[at + 1] === '"') { cell += '"'; at++ }
      else quoted = false
    }
    else if (sign === '"' && fresh) { quoted = true; fresh = false }
    else if (sign === mark) endCell()
    else if (sign === '\n' || sign === '\r') {
      if (sign === '\r' && text[at + 1] === '\n') at++
      endCell()
      rows.push([])
    }
    else { cell += sign; fresh = false }
  }
  endCell()
  if (rows.at(-1).length === 1 && !rows.at(-1)[0]) rows.pop()   // a spreadsheet ends its last row with a break
  return rows
}

function markOf(text, least) {
  if (text.includes('\t')) return '\t'
  const first = text.split(/[\r\n]/).find(line => line.trim()) ?? ''
  return [',', ';'].find(mark => split(first, mark)[0].length >= least) ?? '\t'
}

/**
 * Counts the claims in cells from the clipboard or from a file. A row with a claim number is a claim. The number stands in the column "Claim", or in the first one when there is no header.
 * Gives { claims, without }: how many, and how many rows have cells but no claim number. Or { refused } with a reason.
 */
export function read(text, least = FEWEST + 1) {
  if (!text.trim()) return { refused: 'nothing' }
  const rows = split(text.replace(/^\ufeff/, ''), markOf(text, least)).map(cells => cells.map(tidy)).filter(cells => cells.some(Boolean))
  if (rows.length === 1 && rows[0].filter(Boolean).length === 1) return { refused: 'one cell' }
  const place = rows[0].findIndex(cell => NAMES.includes(cell.toLowerCase()))
  if (place >= 0) rows.shift()
  const claims = rows.filter(cells => cells.length >= FEWEST && isNumber(cells[Math.max(place, 0)] ?? '')).length
  return claims ? { claims, without: rows.length - claims } : { refused: 'no claims' }
}

/** What a paste holds. Excel puts a picture of the cells beside their text, so the text goes first. */
export function readClipboard(data) {
  const text = data.getData('text/plain')
  if (text.trim()) return read(text)
  if (data.files.length) return data.files[0].type.startsWith('image/') ? { refused: 'picture' } : { file: data.files[0] }
  return { refused: 'nothing' }
}

/** What a file holds. A workbook is a packed folder and not text. */
export async function readFile(file) {
  const start = new Uint8Array(await file.slice(0, 4).arrayBuffer())
  if (file.type.startsWith('image/')) return { refused: 'picture' }
  if ((start[0] === 0x50 && start[1] === 0x4b) || start[0] === 0xd0) return { refused: 'workbook' }
  return read(await file.text(), FEWEST)
}
