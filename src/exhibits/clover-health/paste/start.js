import { read, readClipboard, readFile } from './lib/rows.js'
import { folders, saved, SHEET } from './sheet.js'

const host = document.querySelector('.paste-cells')
const root = host.shadowRoot
const $ = id => root.getElementById(id)
const el = (tag, props = {}, ...children) => {
  const node = Object.assign(document.createElement(tag), props)
  node.append(...children)
  return node
}
const many = (count, one, more) => `${count.toLocaleString('en-US')} ${count === 1 ? one : more}`
const isMac = /Mac|iP/.test(navigator.platform)
const key = letter => `${isMac ? 'Command' : 'Control'} ${letter}`
const isTouch = matchMedia('(pointer: coarse)').matches

const LAST = { row: SHEET.length - 1, col: SHEET[0].length - 1 }
const cells = $('cells')
const nodes = [...cells.querySelectorAll('[data-row]')]
const range = root.querySelector('.range'), copied = root.querySelector('.copied')
let from, to

const edges = () => ({
  top: Math.min(from.row, to.row), bottom: Math.max(from.row, to.row),
  left: Math.min(from.col, to.col), right: Math.max(from.col, to.col),
})
const gridArea = ({ top, left, bottom, right }) => `${top + 2} / ${left + 2} / ${bottom + 3} / ${right + 3}`
const placeOf = ({ dataset }) => ({ row: +dataset.row, col: +dataset.col })

function select(start, end = start) {
  from = start
  to = end
  const { top, bottom, left, right } = edges()
  for (const node of nodes) {
    const { row, col } = placeOf(node)
    const isIn = (row < 0 || (row >= top && row <= bottom)) && (col < 0 || (col >= left && col <= right))
    if (row < 0 || col < 0) node.classList.toggle('on', isIn && row !== col)
    else node.setAttribute('aria-selected', isIn)
  }
  range.style.gridArea = gridArea(edges())
  cells.setAttribute('aria-activedescendant', `c${to.row}-${to.col}`)
}
const selectAll = () => select({ row: 0, col: 0 }, LAST)

const startOf = ({ row, col }) => ({ row: Math.max(row, 0), col: Math.max(col, 0) })
const endOf = ({ row, col }) => ({ row: row < 0 ? LAST.row : row, col: col < 0 ? LAST.col : col })
let pressed
cells.addEventListener('pointerdown', event => {
  const node = event.target.closest('[data-row]')
  if (!node || event.button) return
  pressed = placeOf(node)
  select(event.shiftKey ? from : startOf(pressed), endOf(pressed))
  cells.setPointerCapture(event.pointerId)
  answer(cells)
})
cells.addEventListener('pointermove', event => {
  if (!pressed) return
  const node = root.elementFromPoint(event.clientX, event.clientY)?.closest('[data-row]')
  if (!node) return
  const over = placeOf(node)
  select(from, endOf({ row: pressed.row < 0 ? -1 : Math.max(over.row, 0), col: pressed.col < 0 ? -1 : Math.max(over.col, 0) }))
})
for (const type of ['pointerup', 'pointercancel']) cells.addEventListener(type, () => { pressed = undefined })

const STEPS = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] }
const within = (value, last) => Math.min(last, Math.max(0, value))
cells.addEventListener('keydown', event => {
  const isCommand = event.metaKey || event.ctrlKey
  if (isCommand && event.key.toLowerCase() === 'a') { event.preventDefault(); selectAll(); return }
  if (isCommand && event.key.toLowerCase() === 'c') { event.preventDefault(); copyCells(cells); return }
  if (event.key === 'Escape') { endCopy(); return }
  const step = STEPS[event.key]
  if (!step || event.altKey) return
  event.preventDefault()
  const far = isCommand ? SHEET.length : 1
  const next = { row: within(to.row + step[0] * far, LAST.row), col: within(to.col + step[1] * far, LAST.col) }
  select(event.shiftKey ? from : next, next)
})

let answers = 0
const answer = node => { node.dataset.answer = ++answers }

let textCopiedHere
const picked = () => {
  const { top, bottom, left, right } = edges()
  return SHEET.slice(top, bottom + 1).map(row => row.slice(left, right + 1))
}
function endCopy() {
  copied.hidden = true
  $('told').textContent = ''
}
function showCopy() {
  const rows = picked()
  textCopiedHere = rows.map(row => row.join('\t')).join('\n')
  copied.hidden = false
  copied.style.gridArea = gridArea(edges())
  $('told').textContent = rows.length * rows[0].length === 1 ? '1 cell copied' : `${many(rows.length, 'row', 'rows')} copied`
  answer($('told'))
}
root.addEventListener('copy', event => {
  if (event.target.matches('input')) return
  event.preventDefault()
  showCopy()
  event.clipboardData.setData('text/plain', textCopiedHere)
  event.clipboardData.setData('text/html', el('table', {}, ...picked().map(row => el('tr', {}, ...row.map(cell => el('td', { textContent: cell }))))).outerHTML)
})
function copyCells(next) {
  const bait = el('textarea', { value: '.', className: 'unseen' })   // Safari copies only when something is marked in a field
  $('area').append(bait)
  bait.select()
  const isDone = document.execCommand('copy')
  bait.remove()
  if (!isDone) $('told').textContent = `Press ${key('C')} to copy`
  next.focus({ preventScroll: true })
}
$('copy').addEventListener('click', event => {
  if (!event.isTrusted) return showCopy()
  copyCells(event.detail ? cells : $('copy'))   // Safari gives a pressed button no focus, and the paste needs one in here
})
$('all').addEventListener('click', () => {
  endCopy()
  selectAll()
  $('told').textContent = 'All cells selected'
  answer($('told'))
})

const REFUSED = {
  nothing: ['Nothing came in', 'Copy the rows in the spreadsheet and paste again.'],
  'one cell': ['Only one cell came in', 'Select all the rows, copy them and paste again.'],
  'no claims': ['No claim numbers came in', 'Copy the rows with their claim numbers and paste again.'],
  picture: ['A picture came in', 'Copy the cells themselves and paste again.'],
  workbook: ['This file is a workbook', 'Open it, copy the cells and paste them here.'],
}
function say(look, title, more) {
  const said = $('said')
  said.className = 'said'
  said.offsetWidth   // so that the same number lights up a second time
  said.className = `said ${look}`
  answer(said)
  said.replaceChildren(el('b', { textContent: title }), el('p', { textContent: more }))
}
function show({ refused, claims, without }) {
  $('again').hidden = false
  if (refused) return say('refused', ...REFUSED[refused])
  say('added', `${many(claims, 'claim', 'claims')} added`, without ? `${many(without, 'row', 'rows')} without a claim number left out.` : '')
}
async function takeFile(file) {
  show(await readFile(file).catch(() => ({ refused: 'nothing' })))
}
root.addEventListener('paste', event => {
  if (event.target.closest('.system')) return
  event.preventDefault()
  const result = readClipboard(event.clipboardData)
  if (result.file) return takeFile(result.file)
  endCopy()
  show(result)
})
// Safari pastes only into a field, so the keys for a paste bring the focus there first.
root.addEventListener('keydown', event => {
  if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'v' && !event.target.closest('.system')) $('target').focus({ preventScroll: true })
})
$('paste').addEventListener('click', () => {
  if (textCopiedHere) {
    const text = textCopiedHere
    endCopy()
    return show(read(text))
  }
  $('target').focus({ preventScroll: true })   // reading the clipboard here would make the browser ask, so the visitor pastes
  if (isTouch) say('', 'Press and hold here', 'Then choose Paste.')
  else say('', `Press ${key('V')}`, 'The cells go into this area.')
})
const forget = () => { textCopiedHere = undefined }
addEventListener('copy', forget, true)
addEventListener('blur', forget)
$('target').addEventListener('beforeinput', event => event.preventDefault())
$('target').addEventListener('input', () => { $('target').value = '' })
root.addEventListener('dragover', event => { event.preventDefault(); $('area').classList.add('over') })
root.addEventListener('dragleave', event => { if (!root.contains(event.relatedTarget)) $('area').classList.remove('over') })
root.addEventListener('drop', event => {
  event.preventDefault()
  $('area').classList.remove('over')
  const [file] = event.dataTransfer.files
  if (file) takeFile(file)
})

const desk = root.querySelector('.desk')
let disk = folders(), folder = 'Desktop', chosen, opened
function openWindow(id, by, first) {
  opened = { window: $(id), by }
  opened.window.hidden = false
  desk.inert = true
  first.focus({ preventScroll: true })
}
function closeWindow() {
  if (!opened) return
  opened.window.hidden = true
  desk.inert = false
  opened.by.focus({ preventScroll: true })
  opened = undefined
}
for (const button of root.querySelectorAll('[data-cancel]')) button.addEventListener('click', closeWindow)

function setMenu(isOpen) {
  $('file-menu').hidden = !isOpen
  $('file').setAttribute('aria-expanded', isOpen)
}
$('file').addEventListener('click', () => setMenu($('file-menu').hidden))
root.addEventListener('pointerdown', event => { if (!event.target.closest('.menu')) setMenu(false) })
root.addEventListener('keydown', event => {
  if (event.key !== 'Escape') return
  closeWindow()
  if ($('file-menu').hidden) return
  setMenu(false)
  $('file').focus()
})
$('save-as').addEventListener('click', () => {
  setMenu(false)
  openWindow('saver', $('file'), $('save-name'))
  $('save-name').select()
})
$('saver').addEventListener('submit', event => {
  event.preventDefault()
  const typed = $('save-name').value.trim() || 'claims'
  const name = /\.csv$/i.test(typed) ? typed : `${typed}.csv`
  const where = $('save-where').value
  disk[where] = [saved(name), ...disk[where].filter(file => file.name.toLowerCase() !== name.toLowerCase())].sort((a, b) => a.name.localeCompare(b.name))
  $('name').textContent = name
  $('saved').textContent = `Saved in ${where}`
  closeWindow()
})

function showFolder(name) {
  folder = name
  for (const button of root.querySelectorAll('[data-folder]')) button.setAttribute('aria-pressed', button.dataset.folder === name)
  $('files').replaceChildren(
    el('legend', { className: 'unseen', textContent: `Files in ${name}` }),
    ...disk[name].map((file, at) => el('label', { ondblclick: () => $('open').click() },
      el('input', { type: 'radio', name: 'file', value: at, onchange: () => { $('open').disabled = false } }), el('span', { textContent: file.name }), el('span', { textContent: file.date, className: file.date === 'Today' ? 'today' : '' }))))
  $('open').disabled = true
}
for (const button of root.querySelectorAll('[data-folder]')) button.addEventListener('click', () => showFolder(button.dataset.folder))
$('choose').addEventListener('click', () => {
  showFolder('Desktop')
  openWindow('opener', $('choose'), root.querySelector('[data-folder]'))
})
$('opener').addEventListener('submit', event => {
  event.preventDefault()
  const mine = $('files').querySelector(':checked')
  if (!mine) return
  setChosen(disk[folder][mine.value])
  closeWindow()
  $('upload').focus({ preventScroll: true })
})
function setChosen(file) {
  chosen = file
  $('chosen').textContent = file?.name ?? 'Upload a file from your computer.'
  $('upload').hidden = !file
}
$('upload').addEventListener('click', () => {
  const { text } = chosen
  setChosen()
  $('choose').focus({ preventScroll: true })
  show(read(text))
})

function reset() {
  setMenu(false)
  closeWindow()
  disk = folders()
  $('save-name').value = 'claims.csv'
  $('save-where').value = 'Downloads'
  $('name').textContent = 'Untitled spreadsheet'
  $('saved').textContent = 'Not saved'
  setChosen()
  endCopy()
  textCopiedHere = undefined
  selectAll()
  $('again').hidden = true
  say('', 'Paste cells here', `Copy the rows in the spreadsheet, then press ${isTouch ? 'Paste' : key('V')}.`)
}
$('again').addEventListener('click', () => {
  reset()
  $('copy').focus({ preventScroll: true })
})
reset()

host.story = {
  words: 'Paste them yourself',
  begin: '#copy',
  steps: [
    { name: 'Save a file', press: ['#file', '#save-as', '#save'], wait: 900 },
    { name: 'Search for it', press: ['#choose', '[data-folder=Documents]', '[data-folder=Downloads]', '#files label:has(.today) input', '#open'], wait: 700 },
    { name: 'Upload it', press: '#upload', wait: 2200 },
    { name: 'Or copy the cells', press: '#copy', wait: 700 },
    { name: 'And paste them', press: '#paste', wait: 2600 },
  ],
  reset,
  quiet(on) {
    for (const id of ['said', 'told']) $(id).setAttribute('role', on ? 'none' : 'status')
  },
}
export {}
