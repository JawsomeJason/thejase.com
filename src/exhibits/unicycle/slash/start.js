const host = document.querySelector('.uni-slash'), root = host.shadowRoot
const $ = s => root.querySelector(s), app = $('.app'), main = $('.main'), side = $('.side'), view = $('.view'), say = $('[role=status]')
const still = matchMedia('(prefers-reduced-motion: reduce)')
const messageTemplate = view.cloneNode(true)
messageTemplate.querySelector('.blurbs').hidden = true

const BLURBS = [
  ['Attendance - Absence', 'Thanks for letting me know. One absence is fine. Please get the notes from a classmate before we meet again.'],
  ['Attendance - Unexcused', 'I have this one marked as unexcused. If something came up, send me a line about it by Friday.'],
  ['Extensions', 'The due dates are firm, but I grant one extension of 48 hours per term. Tell me which assignment you want to use it on.'],
  ['Extra Credit', 'The only extra credit is the lexicon: 50 new words in your own language, with pronunciation, due the last day of class.'],
  ['Final Exam', 'The final is in our usual room. It covers Lingua Ignota through Klingon. You may bring one page of notes.'],
  ['Grades - Appeal', 'Let’s look at it together. The final is 40% of the grade, so this is far from settled. Book a time with me this week.'],
  ['Grades - Posting', 'Grades go up all at once, a week after the test. If yours is missing after that, write me again.'],
  ['Late Work', 'Late work loses 10% a day and closes after one week.'],
  ['Office Hours - Appointment', 'Those times are full this week. Send me two that work for you and I will confirm one.'],
  ['Office Hours - Schedule', 'Office hours are Tuesdays and Thursdays, 2 to 4pm, in Room 214. No appointment needed.'],
  ['Oral Presentations', 'Presentations run eight minutes. Please say at least one full sentence in the language you chose.'],
  ['Orientation', 'Welcome. Start with the syllabus, then the first reading. The alphabet quiz is not until week three.'],
]
const COMMON = ['Attendance - Unexcused', 'Grades - Posting', 'Late Work', 'Office Hours - Schedule'].map(n => BLURBS.find(b => b[0] === n))
const sign = '\n\n\n--\nDr. Josephine Pepper'
const INBOX = [
  { id: 1, name: 'Mateo Torres', mail: 'mtorres5343', time: '11:15am', subject: 'Office hours', body: 'When can I come to office hours?' },
  { id: 2, name: 'Ben Wu', mail: 'bwu2210', time: '10:52am', subject: 'Test grade', body: 'Hi professor - my friend said she got her grades already, when can I see mine?' },
  { id: 3, name: 'Elmira Perla', mail: 'eperla1187', time: '9:40am', subject: 'What can we do about my grade?', body: 'I know that I’m failing your class and wanted to ask if there is anything I can do before the final.' },
  { id: 4, name: 'Divya Pillai', mail: 'dpillai7702', time: 'Yesterday', subject: 'Due dates', body: 'Are the due dates for homework flexible?? I’m feeling stressed right now and three things are due Friday.' },
]
const unanswered = m => {
  const hi = `Hi ${m.name.split(' ')[0]},\n\n`
  return { ...m, hi, extra: {}, draft: hi + sign, at: hi.length }
}

let mail, open, menu, dismissed, quiet = false

const el = (tag, attrs = {}, ...kids) => {
  const n = document.createElement(tag)
  for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v)
  n.append(...kids)
  return n
}
const icon = id => { const t = el('template'); t.innerHTML = `<svg aria-hidden="true"><use href="#${id}"/></svg>`; return t.content }
const tell = text => { if (!quiet) say.textContent = text }

function field(m, k) {
  const input = el('input', { type: 'text', inputmode: 'email', autocomplete: 'off', spellcheck: 'false', 'data-extra': k })
  input.value = m.extra[k]
  return el('label', { class: 'field' }, el('span', {}, k), input)
}

function showList() {
  open = menu = null
  const t = $('#list').content.cloneNode(true), rows = t.querySelector('.rows')
  for (const m of mail) {
    const b = el('button', { type: 'button', 'data-open': m.id },
      el('span', {}, m.name), el('span', { class: 'dot' }, m.subject), el('span', { class: 'pre muted' }, m.body), el('span', { class: 'time muted' }, m.time))
    rows.append(el('li', {}, b))
  }
  if (!mail.length) t.querySelector('.tabs .on').classList.remove('dot')
  view.className = 'view'
  view.replaceChildren(t)
  main.scrollTop = 0
  host.dispatchEvent(new Event('screen'))
}

function showMessage(m) {
  open = m; menu = null; dismissed = -1
  const t = messageTemplate.cloneNode(true)
  const q = s => t.querySelector(s)
  q('h2').textContent = m.subject
  q('.sender').textContent = m.name
  q('time').textContent = m.time
  q('.body').textContent = m.body
  q('.chip').textContent = `${m.name} <${m.mail}@example.edu>`
  for (const k of ['Cc', 'Bcc']) if (k in m.extra) { q('.to').after(field(m, k)); q(`[data-field=${k}]`).remove() }
  q('textarea').value = m.draft
  view.className = 'view message'
  view.replaceChildren(...t.children)
  main.scrollTop = 0
  host.dispatchEvent(new Event('screen'))
  const box = $('textarea')
  box.setSelectionRange(m.at, m.at)
  size(box)
  hint(box)
}

const hint = box => { $('.hint').hidden = box.value !== open.hi + sign }

const showFold = () => $('.fold').setAttribute('aria-expanded', side.offsetWidth > 0)
const size = box => { box.style.height = 'auto'; box.style.height = box.scrollHeight + 'px' }

function slashAtWordStart(text, caret, afterBlurb) {
  const from = text.lastIndexOf('/', caret - 1)
  if (from < 0 || from >= caret || (from && from !== afterBlurb && !/\s/.test(text[from - 1]))) return null
  const query = text.slice(from + 1, caret)
  return /^\s|\n|\s\s|.{31}/.test(query) ? null : { from, query }
}

function matches(query) {
  const words = query.toLowerCase().split(' ').filter(Boolean)
  if (!words.length) return []
  const starts = name => {
    let rest = name.toLowerCase().split(/[\s-]+/)
    return words.every(w => { const i = rest.findIndex(p => p.startsWith(w)); if (i < 0) return false; rest = rest.slice(i + 1); return true })
  }
  const lead = b => b[0].toLowerCase().startsWith(words[0]) ? 0 : 1
  return BLURBS.filter(b => starts(b[0])).sort((a, b) => lead(a) - lead(b))
}

function update() {
  const box = $('textarea')
  if (!box) return
  const hit = box.selectionStart === box.selectionEnd && slashAtWordStart(box.value, box.selectionStart, open.afterBlurb)
  if (!hit) { dismissed = -1; return close() }
  if (hit.from === dismissed) return
  if (menu && menu.from === hit.from && menu.query === hit.query) return
  const found = hit.query ? matches(hit.query) : COMMON
  if (/\s$/.test(hit.query) && !found.length) return close()
  menu = { ...hit, found, options: [...found, ...BLURBS], active: found.length ? 0 : -1, passive: !app.classList.contains('used') }
  draw(box)
}

function draw(box) {
  const list = $('.blurbs')
  let i = 0
  const group = (items, label, heading) => el('div', { role: 'group', 'aria-label': label },
    ...(heading ? [el('h3', { 'aria-hidden': 'true' }, heading)] : []),
    el('ul', { role: 'presentation' }, ...items.map(b => el('li', { role: 'option', id: 'o' + i, 'data-i': i++ }, b[0]))))
  list.replaceChildren(
    ...(!menu.query ? [group(COMMON, 'Commonly Used', 'Commonly Used')] : menu.found.length ? [group(menu.found, 'Matching blurbs')] : []),
    group(BLURBS, 'All Blurbs (A-Z)', 'All Blurbs (A-Z)'))
  list.hidden = false
  box.setAttribute('aria-controls', 'blurbs')
  const mirror = $('.mirror'), mark = el('span', {}, '/')
  mirror.replaceChildren(box.value.slice(0, menu.from), mark)
  list.style.top = mark.offsetTop + mark.offsetHeight + 6 + 'px'
  list.style.left = Math.max(0, Math.min(mark.offsetLeft, box.clientWidth - list.offsetWidth)) + 'px'
  list.scrollTop = 0
  select(menu.active)
  const count = menu.query ? `${menu.found.length} of ${BLURBS.length} blurbs match.` : `${BLURBS.length} blurbs.`
  tell(menu.active < 0 ? `No match. All ${BLURBS.length} blurbs listed.` : `${count} ${menu.options[menu.active][0]}`)
}

function select(i) {
  const box = $('textarea'), list = $('.blurbs')
  menu.active = i
  for (const li of list.querySelectorAll('li')) li.setAttribute('aria-selected', li.dataset.i == i)
  if (i < 0) return box.removeAttribute('aria-activedescendant')
  box.setAttribute('aria-activedescendant', 'o' + i)
  const li = list.querySelector('#o' + i)
  const top = li.offsetTop, low = top + li.offsetHeight
  if (i === 0) list.scrollTop = 0
  else if (top < list.scrollTop) list.scrollTop = top
  else if (low > list.scrollTop + list.clientHeight) list.scrollTop = low - list.clientHeight
}

function close() {
  if (!menu) return
  menu = null
  $('.blurbs').hidden = true
  const box = $('textarea')
  box.removeAttribute('aria-activedescendant')
  box.removeAttribute('aria-controls')
  tell('')
}

function take(i) {
  const box = $('textarea'), [name, text] = menu.options[i], { from, query } = menu
  close()
  if (!quiet) box.focus({ preventScroll: true })
  box.setSelectionRange(from, from + 1 + query.length)
  // execCommand keeps the insert on the browser's undo stack.
  if (quiet || !document.execCommand('insertText', false, text)) box.setRangeText(text, box.selectionStart, box.selectionEnd, 'end')
  open.afterBlurb = box.selectionStart
  keep(box)
  tell(`${name} added.`)
}

function keep(box) {
  open.draft = box.value
  open.at = box.selectionStart
  size(box)
  hint(box)
}

function showSent(m) {
  $('[data-done]').classList.add('done')
  const answer = $('.msg').cloneNode(true)
  answer.querySelector('.sender').textContent = 'You'
  answer.querySelector('.sender + .muted').textContent = `to ${m.name}`
  answer.querySelector('time').textContent = '11:20am'
  answer.querySelector('.body').textContent = m.draft.replace(/\n{3,}/g, '\n\n')
  $('.reply').replaceWith(answer)
}

function finish(sent, touch) {
  const m = open, card = $('.card'), at = mail.indexOf(m)
  close()
  if (quiet) return showSent(m)
  let ghost
  if (card) {
    ghost = card.cloneNode(true)
    ghost.classList.add('leaving')
    ghost.style.top = card.offsetTop + 'px'
    ghost.querySelector('[data-done]')?.classList.add('done')
    ghost.setAttribute('aria-hidden', 'true')
    ghost.inert = true
    ghost.querySelectorAll('[id]').forEach(n => n.removeAttribute('id'))
  }
  mail.splice(at, 1)
  const next = mail[at] || mail[0]
  if (next) showMessage(next); else showList()
  if (ghost) {
    view.append(ghost)
    ghost.addEventListener('animationend', () => ghost.remove())
    if (still.matches) ghost.remove()
  }
  const target = !next ? $('.rows') : touch ? $('h2') : $('textarea')
  target.focus({ preventScroll: true })
  tell(`${sent}. ${next ? `${next.subject}, from ${next.name}.` : 'No open messages.'}`)
}

function use() { if (!quiet) app.classList.add('used') }

let touched = false
root.addEventListener('pointerdown', e => {
  use()
  touched = e.pointerType === 'touch'
  if (e.target.closest('.blurbs')) e.preventDefault()
  if (menu && e.target.matches('textarea')) menu.passive = false
})
root.addEventListener('keydown', e => {
  use()
  touched = false
  if (e.isComposing) return
  const box = e.target.matches('textarea') && e.target
  if (box && e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
    e.preventDefault()
    if (!e.repeat) finish('Sent and marked done', false)
    return
  }
  if (!box || !menu || e.metaKey || e.ctrlKey || e.altKey) return
  if (e.key === 'Tab' && menu.passive) { dismissed = menu.from; return close() }
  const n = menu.options.length
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
    menu.passive = false
    select(menu.active < 0 ? (e.key === 'ArrowDown' ? 0 : n - 1) : (menu.active + (e.key === 'ArrowDown' ? 1 : n - 1)) % n)
    tell(`${menu.options[menu.active][0]}, ${menu.active + 1} of ${n}`)
  } else if ((e.key === 'Enter' || (e.key === 'Tab' && !e.shiftKey)) && menu.active >= 0) take(menu.active)
  else if (e.key === 'Escape') { dismissed = menu.from; close(); e.stopPropagation() }
  else return
  e.preventDefault()
})
root.addEventListener('input', e => {
  use()
  if (e.target.dataset.extra) open.extra[e.target.dataset.extra] = e.target.value
  else { keep(e.target); update() }
})
root.addEventListener('keyup', e => { if (e.target.matches('textarea') && /^(Arrow|Home|End|Page)/.test(e.key)) moved(e.target) })
root.addEventListener('pointerup', e => { if (e.target.matches('textarea')) requestAnimationFrame(() => moved(e.target)) })
function moved(box) { if (box.isConnected) { open.at = box.selectionStart; update() } }
root.addEventListener('focusout', e => { if (e.target.matches('textarea') && e.relatedTarget) close() })

root.addEventListener('click', e => {
  use()
  const option = e.target.closest('[role=option]'), button = e.target.closest('button')
  if (option) return take(+option.dataset.i)
  if (!button) { if (!e.target.closest('textarea')) close(); return }
  const d = button.dataset
  const removesMessage = 'send' in d || 'done' in d || 'trash' in d
  const isRepeatClick = e.detail > 1
  if (isRepeatClick && removesMessage) return
  const touch = touched && e.detail > 0
  if ('send' in d) finish('Sent and marked done', touch)
  else if ('done' in d) finish('Marked done', touch)
  else if ('trash' in d) finish('Deleted', touch)
  else if ('fold' in d) {
    app.dataset.side = side.offsetWidth ? 'closed' : 'open'
    showFold()
  }
  else if ('back' in d) { const id = open.id; showList(); $(`[data-open="${id}"]`).focus({ preventScroll: true }) }
  else if (d.open) { showMessage(mail.find(m => m.id == d.open)); (touch ? $('h2') : $('textarea')).focus({ preventScroll: true }) }
  else if (d.field) {
    open.extra[d.field] = ''
    const row = field(open, d.field)
    $('.to').after(row)
    button.remove()
    row.lastChild.focus({ preventScroll: true })
  } else if ('discard' in d) {
    open.draft = open.hi + sign
    open.at = open.hi.length
    showMessage(open)
    ;(touch ? $('h2') : $('textarea')).focus({ preventScroll: true })
    tell('Draft discarded.')
  }
})

function reset() {
  mail = INBOX.map(unanswered)
  app.classList.remove('used')
  delete app.dataset.side
  tell('')
  showMessage(mail[0])
  showFold()
}

host.story = {
  words: 'Answer Mateo yourself',
  begin: 'textarea',
  steps: [
    { name: 'Type /o', type: '/o', wait: 1400 },
    { name: 'Press ↓', key: 'ArrowDown', wait: 1200 },
    { name: 'Press Enter', key: 'Enter', wait: 2600 },
    { name: 'Send', press: '[data-send]', wait: 900 },
  ],
  reset,
  quiet(on) {
    if (on) tell('')
    quiet = on
  },
}

reset()
new ResizeObserver(() => {
  showFold()
  const box = $('textarea')
  if (!box) return
  size(box)
  if (menu) draw(box)
}).observe(main)
document.fonts.ready.then(() => { const box = $('textarea'); if (box) { size(box); if (menu) draw(box) } })

host.screens = {
  id: 'slash',
  names: ['message', 'list'],
  now: () => open ? 'message' : 'list',
  show(name) {
    if (name === host.screens.now()) return
    if (name === 'list') showList()
    else mail.length ? showMessage(mail[0]) : reset()
  },
}

export {};
