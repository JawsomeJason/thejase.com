import { esc } from '../../shared/base/text.js'
import { icon } from '../../shared/components/icon.js'

const chip = (name, value) =>
  `<li data-value="${esc(value)}"><input type="hidden" name="${name}" value="${esc(value)}"><span>${esc(value)}</span><button type="button" tabindex="-1" aria-label="Remove ${esc(value)}">${icon('cross')}</button></li>`

export const multiSelect = ({ id, name, label, hint, chosen }) => `<div class="multi" data-name="${name}">
<label for="${id}">${label}</label>
<div class="box"><div class="inside"><ul class="chips" role="list" aria-label="Chosen">${chosen.map(value => chip(name, value)).join('')}</ul>
<span class="words"><input id="${id}" type="text" role="combobox" placeholder="${hint}" autocomplete="off" autocapitalize="none" autocorrect="off" spellcheck="false" enterkeyhint="enter" aria-autocomplete="list" aria-expanded="false" aria-controls="${id}-list" aria-describedby="${id}-wrong ${id}-sum"><button type="button" class="wipe" tabindex="-1" aria-label="Clear search">${icon('cross')}</button></span></div>
<button type="button" class="turn" tabindex="-1" aria-label="Show the list" aria-expanded="false" aria-controls="${id}-list">${icon('down')}</button></div>
<p class="wrong" id="${id}-wrong"></p><p class="sr" id="${id}-sum"></p>
<div class="sheet" popover="manual"><div><ul id="${id}-list" role="listbox" tabindex="-1" aria-label="${label}" aria-multiselectable="true"></ul><p class="none" hidden></p></div></div></div>`

/** One letter stays one letter, so that a place in the plain words is the same place in the name. */
const plain = text =>
  text
    .normalize('NFC')
    .replace(/./gu, letter => letter.normalize('NFD')[0])
    .toLowerCase()
    .replace(/[’'‘.-]/g, ' ')

const starts = (text, words) => {
  const found = text.indexOf(words)
  const atWord = text.indexOf(` ${words}`) + 1
  if (found < 0) return { rank: 9 }
  if (text === words) return { at: 0, rank: -1 }
  return found === 0 || !atWord ? { at: found, rank: found ? 3 : 0 } : { at: atWord, rank: 1 }
}

const marked = (text, at, length) =>
  `${esc(text.slice(0, at))}<mark>${esc(text.slice(at, at + length))}</mark>${esc(text.slice(at + length))}`

export function findIn(options, others, typed) {
  const words = plain(typed).trim()
  if (!words) return options.map(value => ({ value, html: esc(value) }))
  return options
    .map(value => {
      const own = starts(plain(value), words)
      if (own.rank < 9) return { value, rank: own.rank, html: marked(value, own.at, words.length) }
      const other = others[value] ?? ''
      const second = starts(plain(other), words)
      return second.rank === 9
        ? { rank: 9 }
        : { value, rank: second.rank, html: `${esc(value)} <small>${marked(other, second.at, words.length)}</small>` }
    })
    .filter(({ rank }) => rank < 9)
    .sort((a, b) => a.rank - b.rank)
}

const list = new Intl.ListFormat('en', { type: 'conjunction' })

export function startMultiSelect(field, { options, others = {}, count, nothing, reasonAgainst, say, changed }) {
  const $ = selector => field.querySelector(selector)
  const [box, inside, chips, input, turn, sheet, rows, none] = [
    '.box',
    '.inside',
    '.chips',
    '[role=combobox]',
    '.turn',
    '.sheet',
    '[role=listbox]',
    '.none',
  ].map($)
  const calm = matchMedia('(prefers-reduced-motion: reduce)')
  const isOpen = () => sheet.matches(':popover-open')
  const chosen = () => [...chips.children].map(li => li.dataset.value)
  const rowOf = value => [...rows.children].find(row => row.dataset.value === value)
  const active = () => rows.querySelector('.on')
  let growing
  let telling
  let place = 0
  let isKept = true

  function settle(change) {
    const parts = () => [...chips.children, input.parentNode]
    const before = new Map(parts().map(part => [part, [part.offsetLeft, part.offsetTop]]))
    const from = box.offsetHeight
    isKept = true
    change()
    growing?.cancel()
    if (calm.matches) return
    const to = box.offsetHeight
    if (from !== to) growing = box.animate({ height: [`${from}px`, `${to}px`] }, { duration: 180, easing: 'ease-out' })
    for (const part of parts()) {
      const [left, top] = before.get(part) ?? []
      const timing = { duration: 160, easing: 'ease-out' }
      if (left === undefined) part.animate({ opacity: [0, 1], scale: [0.85, 1] }, timing)
      else if (left !== part.offsetLeft || top !== part.offsetTop)
        part.animate({ translate: [`${left - part.offsetLeft}px ${top - part.offsetTop}px`, '0 0'] }, timing)
    }
  }

  // Safari puts the list back to its start each time the list or the field changes its size. Only a hand may move the place.
  function scrollTo(top) {
    isKept = true
    rows.scrollTop = top
    place = rows.scrollTop
  }
  for (const type of ['wheel', 'touchmove', 'pointerdown']) rows.addEventListener(type, () => (isKept = false), { passive: true })
  rows.addEventListener('scroll', () => {
    if (!isKept) place = rows.scrollTop
    else if (Math.abs(rows.scrollTop - place) > 1) rows.scrollTop = place
  })

  function point(row, block = 'nearest') {
    active()?.classList.remove('on')
    row?.classList.add('on')
    if (!row) return input.removeAttribute('aria-activedescendant')
    input.setAttribute('aria-activedescendant', row.id)
    if (block) {
      const room = rows.clientHeight - row.offsetHeight
      if (block === 'center') scrollTo(row.offsetTop - room / 2)
      else scrollTo(Math.min(row.offsetTop - 8, Math.max(rows.scrollTop, row.offsetTop - room + 8)))
    }
  }

  function draw() {
    const has = new Set(chosen())
    const found = findIn(options, others, input.value)
    rows.innerHTML = found
      .map(({ value, html }) => {
        const reason = reasonAgainst(value)
        return `<li role="option" id="${input.id}-${options.indexOf(value)}" data-value="${esc(value)}" aria-selected="${has.has(value)}"${reason ? ' aria-disabled="true"' : ''}>${icon('check')}<span>${html}</span>${reason ? `<small>${esc(reason)}</small>` : ''}</li>`
      })
      .join('')
    rows.hidden = !found.length
    none.hidden = Boolean(found.length)
    none.textContent = found.length ? '' : `${nothing} “${input.value.trim()}”`
    scrollTo(0)
    point(input.value.trim() ? (rows.querySelector(':scope > :not([aria-disabled])') ?? rows.firstElementChild) : undefined)
    return found.length
  }

  function expand(on) {
    for (const part of [input, turn]) part.setAttribute('aria-expanded', on)
    turn.setAttribute('aria-label', on ? 'Hide the list' : 'Show the list')
  }
  function open() {
    if (isOpen()) return
    draw()
    // The window grows with the page by a transform, which the top layer does not get.
    sheet.firstElementChild.style.zoom = box.getBoundingClientRect().width / box.offsetWidth
    sheet.showPopover()
    expand(true)
    box.scrollIntoView({ block: 'nearest', behavior: calm.matches ? 'auto' : 'smooth' })
  }
  function close() {
    clearTimeout(telling)
    if (!isOpen()) return
    sheet.hidePopover()
    expand(false)
    point()
  }

  const sum = () => count(chips.children.length)
  const total = $(`#${input.id}-sum`)
  const showTotal = () => (total.textContent = sum())
  showTotal()

  function add(values) {
    settle(() => {
      chips.insertAdjacentHTML('beforeend', values.map(value => chip(field.dataset.name, value)).join(''))
      inside.scrollTop = inside.scrollHeight
    })
    for (const value of values) rowOf(value)?.setAttribute('aria-selected', true)
    showTotal()
    say(`${list.format(values)} added, ${sum()}`)
    changed()
  }
  function remove(value) {
    settle(() => chips.querySelector(`[data-value="${CSS.escape(value)}"]`).remove())
    rowOf(value)?.setAttribute('aria-selected', false)
    showTotal()
    say(`${value} removed, ${sum()}`)
    changed()
  }

  function choose(row) {
    const { value } = row.dataset
    clearTimeout(telling)
    if (row.ariaDisabled) return say(`${value}: ${reasonAgainst(value)}`)
    if (chosen().includes(value)) remove(value)
    else add([value])
    if (!input.value) return point(row, '')
    input.value = ''
    draw()
    point(rowOf(value), 'center')
  }

  function step(by) {
    const all = [...rows.children]
    if (!all.length) return
    const at = all.indexOf(active())
    point(all[at < 0 ? (by > 0 ? 0 : all.length - 1) : (at + by + all.length) % all.length])
  }

  input.addEventListener('input', () => {
    if (isOpen()) draw()
    else open()
    clearTimeout(telling)
    telling = setTimeout(() => {
      const found = rows.children.length
      say(found ? `${count(found, true)}` : none.textContent)
    }, 500)
  })

  input.addEventListener('keydown', event => {
    const { key } = event
    // Safari sends the Enter that ends a composition after it, with this code.
    if (event.isComposing || event.keyCode === 229) return
    const atStart = !input.selectionStart && !input.selectionEnd
    const last = chips.lastElementChild?.querySelector('button')
    if (key === 'ArrowDown' || key === 'ArrowUp') {
      if (isOpen()) step(key === 'ArrowDown' ? 1 : -1)
      else {
        open()
        if (!active()) step(key === 'ArrowDown' ? 1 : -1)
      }
    } else if ((key === 'Home' || key === 'End') && isOpen() && !event.shiftKey)
      point(key === 'Home' ? rows.firstElementChild : rows.lastElementChild)
    else if (key === 'Enter') {
      if (!isOpen()) open()
      else if (active()) choose(active())
    } else if (key === 'Escape' && (isOpen() || input.value)) {
      if (isOpen()) close()
      else input.value = ''
    } else if ((key === 'Backspace' || key === 'ArrowLeft') && atStart && last) last.focus()
    else return
    event.preventDefault()
    event.stopPropagation()
  })

  input.addEventListener('paste', event => {
    const parts = event.clipboardData
      .getData('text')
      .split(/[,;\n\t]+/)
      .map(part => part.trim())
      .filter(Boolean)
    if (!parts.length) return
    const known = part => options.find(value => [value, others[value] ?? ''].some(name => plain(name) === plain(part)))
    if (parts.length < 2 && !known(parts[0] ?? '')) return
    event.preventDefault()
    const has = new Set(chosen())
    const fits = part => known(part) && !reasonAgainst(known(part))
    const fresh = [...new Set(parts.filter(fits).map(known))].filter(value => !has.has(value))
    if (fresh.length) add(fresh)
    input.value = parts.filter(part => !fits(part)).join(', ')
    if (input.value) {
      open()
      draw()
      if (!fresh.length) say(none.textContent || `${input.value}: ${reasonAgainst(known(input.value))}`)
    } else if (isOpen()) draw()
  })

  chips.addEventListener('keydown', event => {
    const button = event.target.closest('button')
    const li = button?.parentNode
    const before = li?.previousElementSibling?.querySelector('button')
    const after = li?.nextElementSibling?.querySelector('button')
    const { key } = event
    if (key === 'ArrowLeft') before?.focus()
    else if (key === 'ArrowRight') (after ?? input).focus()
    else if (key === 'Home') chips.querySelector('button').focus()
    else if (key === 'End' || key === 'Escape') input.focus()
    else if (key === 'Backspace' || key === 'Delete') {
      const next = key === 'Delete' ? (after ?? before) : (before ?? after)
      remove(li.dataset.value)
      ;(next ?? input).focus()
    } else {
      if (key.length === 1 && key !== ' ' && !event.metaKey && !event.ctrlKey) input.focus()
      return
    }
    event.preventDefault()
    event.stopPropagation()
  })
  chips.addEventListener('focusin', close)

  // A press keeps the focus where it is, so that no keyboard of a phone jumps up and no word is lost.
  field.addEventListener('mousedown', event => {
    if (event.target !== input && !event.target.closest('label')) event.preventDefault()
  })
  let touch = false
  field.addEventListener('pointerdown', ({ pointerType }) => (touch = pointerType === 'touch'))

  box.addEventListener('click', ({ target, detail }) => {
    const button = target.closest('button')
    if (button?.parentNode.dataset.value) {
      const li = button.parentNode
      const next = (li.nextElementSibling ?? li.previousElementSibling)?.querySelector('button') ?? input
      const wasFocused = button.matches(':focus')
      remove(li.dataset.value)
      if (!detail || wasFocused) next.focus()
      return
    }
    if (button === turn) {
      if (!touch) input.focus()
      if (isOpen()) close()
      else open()
      return
    }
    if (button) {
      input.value = ''
      if (isOpen()) draw()
    }
    input.focus()
    if (!button) open()
  })

  rows.addEventListener('click', ({ target }) => {
    const row = target.closest('[role=option]')
    if (row) choose(row)
  })
  rows.addEventListener('pointermove', ({ target, pointerType }) => {
    const row = target.closest('[role=option]')
    if (pointerType === 'mouse' && row && row !== active()) point(row, '')
  })

  function leave() {
    close()
    input.value = ''
  }
  field.addEventListener('focusout', ({ relatedTarget }) => {
    if (!field.contains(relatedTarget) && document.hasFocus()) leave()
  })
  document.addEventListener('pointerdown', event => {
    if (isOpen() && !event.composedPath().some(part => part === box || part === sheet)) leave()
  })

  // The box pushes the list down while it grows. The rows go the other way, so that the row under the pointer stays there.
  let height = box.offsetHeight
  new ResizeObserver(() => {
    const more = box.offsetHeight - height
    height = box.offsetHeight
    const isBelow = rows.getBoundingClientRect().top > box.getBoundingClientRect().top
    if (isOpen()) scrollTo(isBelow ? place + more : place)
  }).observe(box)

  return {
    input,
    chosen,
    set(values) {
      leave()
      chips.innerHTML = values.map(value => chip(field.dataset.name, value)).join('')
      showTotal()
    },
  }
}
