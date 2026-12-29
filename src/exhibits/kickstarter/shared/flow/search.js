import { picture } from '../base/pictures.js'
import { esc } from '../base/text.js'
import { icon } from '../components/icon.js'
import { match } from '../data/projects.js'

export function addSearch(flow) {
  const { $, $$, find, hits } = flow.stage

  let active = -1

  function suggest() {
    const words = find.value.trim()
    $('.wipe').hidden = !find.value
    hits.hidden = !words
    find.setAttribute('aria-expanded', Boolean(words))
    find.removeAttribute('aria-activedescendant')
    active = -1
    const list = match(words).slice(0, 4)
    hits.innerHTML = words
      ? `<li role="option" id="h0" data-words="${esc(words)}" aria-selected="false">${icon('search')}<span>${esc(words)}</span></li>${list.length ? `<li class="cap" role="presentation">Projects</li>${list.map((p, n) => `<li role="option" id="h${n + 1}" data-project="${p.id}" aria-selected="false"><img src="${picture(p.pic)}" alt=""><span><strong>${p.title}</strong><small>${p.by}</small></span></li>`).join('')}` : ''}`
      : ''
  }

  function shut() {
    hits.hidden = true
    find.setAttribute('aria-expanded', false)
    find.removeAttribute('aria-activedescendant')
    active = -1
  }

  function look(words) {
    shut()
    find.value = words
    $('.wipe').hidden = !words
    flow.show('discover', { words, cat: '' })
  }

  function visit(id) {
    shut()
    find.value = ''
    $('.wipe').hidden = true
    flow.show('project', { id, tab: 'campaign' })
  }

  function watchSearch() {
    find.addEventListener('input', suggest)
    find.addEventListener('focus', () => find.value.trim() && hits.hidden && suggest())
    find.addEventListener('blur', shut)
    hits.addEventListener('pointerdown', event => event.preventDefault())
    find.addEventListener('keydown', event => {
      const all = $$('[role=option]', hits)
      if (event.key === 'Escape' && !hits.hidden) {
        event.preventDefault()
        event.stopPropagation()
        shut()
      }
      if (/^Arrow(Down|Up)$/.test(event.key)) {
        event.preventDefault()
        if (hits.hidden) return suggest()
        active =
          (active +
            (event.key === 'ArrowDown' ? 1 : -1) +
            all.length +
            (active < 0 && event.key === 'ArrowUp' ? 1 : 0)) %
          all.length
        all.forEach((li, n) => {
          li.classList.toggle('on', n === active)
          li.setAttribute('aria-selected', n === active)
        })
        find.setAttribute('aria-activedescendant', all[active].id)
      }
      if (event.key === 'Enter') {
        event.preventDefault()
        if (active >= 0) all[active].click()
        else if (find.value.trim()) look(find.value.trim())
      }
    })
  }

  function clearSearch() {
    shut()
    find.value = ''
    $('.wipe').hidden = true
  }

  Object.assign(flow, { suggest, look, visit, watchSearch, clearSearch })
}
