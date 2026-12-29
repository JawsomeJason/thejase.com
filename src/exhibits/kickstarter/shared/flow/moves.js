import { MOST_PLEDGED } from '../base/text.js'
import { money } from '../base/text.js'
import { summary } from '../components/summary.js'
import { quantity } from '../components/reward-row.js'

export function addMoves(flow) {
  const { bill, canAdd, now, pledge, project, wallet } = flow.state
  const { $, $$, announce, root, scroller, site, view, takeFocus } = flow.stage

  const PAGES = {
    project: flow.screens.projectPage,
    pledge: flow.screens.pledgePage,
    thanks: flow.screens.thanksPage,
    discover: flow.screens.discoverPage,
  }

  function show(page, change = {}) {
    flow.stopConfetti()
    Object.assign(now, { page, open: '', to: '' }, change)
    site.hidden = page === 'pledge'
    view.classList.remove('moved')
    view.innerHTML = PAGES[page]()
    view.getBoundingClientRect()
    view.classList.add('moved')
    scroller.scrollTop = 0
    for (const b of $$('.cats button'))
      b.toggleAttribute('aria-current', page === 'discover' && b.dataset.cat === now.cat && Boolean(now.cat))
    const title = $('[tabindex="-1"]', view.querySelector('.pay') || view)
    takeFocus(title)
    root.host.dispatchEvent(new Event('screen'))
  }

  const step = name => show('pledge', { step: name })

  const after = () => step(canAdd(pledge()) ? 'adds' : 'pay')

  function redraw(selector, html, focus) {
    $(selector, view).outerHTML = html
    if (focus) takeFocus($(focus, view))
  }

  function total() {
    const sum = $('.total dd', view)
    if (sum) sum.textContent = money(bill().total)
  }

  function setTab(name) {
    now.tab = name
    now.open = ''
    for (const t of $$('[role=tab]', view)) {
      const open = t.dataset.tab === name
      t.setAttribute('aria-selected', open)
      t.tabIndex = open ? 0 : -1
    }
    const panel = $('#panel', view)
    panel.setAttribute('aria-labelledby', `tab-${name}`)
    panel.className = flow.screens.TABS[name].look
    panel.innerHTML = flow.screens.TABS[name].draw(project())
    const top = $('.trust', view)
    scroller.scrollTop = Math.min(scroller.scrollTop, top.offsetTop + top.offsetHeight)
  }

  function openCard(key, open) {
    const [at, id] = key.split('-'),
      was = now.open
    now.open = open ? key : ''
    now.to = ''
    if (was && was !== key) {
      const [a, i] = was.split('-')
      redraw(
        `[data-card="${was}"]`,
        flow.screens.shownReward(
          project().rewards.find(r => r.id === i),
          a,
        ),
      )
    }
    redraw(
      `[data-card="${key}"]`,
      flow.screens.shownReward(
        project().rewards.find(r => r.id === id),
        at,
      ),
      open ? `[data-card="${key}"] form :is(select,input)` : `[data-open="${key}"]`,
    )
  }

  function count(id, by) {
    const p = pledge(),
      a = project().adds.find(x => x.id === id),
      was = p.adds[id] || 0
    if (by > 0 && bill().total + a.price + a.ship > MOST_PLEDGED) return
    p.adds[id] = Math.max(0, Math.min(10, was + by))
    $(`[data-pick="${id}"] > :last-child`, view).outerHTML = quantity(a, p.adds[id])
    $('.sums', view).innerHTML = summary(bill(p), p, now.step, wallet.agree)
    takeFocus($(`[data-${by > 0 || !p.adds[id] ? 'more' : 'less'}="${id}"]`, view))
    announce(`${p.adds[id]} ${a.name}. Total amount ${money(bill().total)}`)
  }

  const fresh = open => {
    wallet.use = open ? 'new' : wallet.use
    $('.form', view).hidden = !open
    $('[data-new]', view).setAttribute('aria-expanded', open)
    for (const r of $$('[name=card]', view)) {
      r.checked = !open && +r.value === wallet.use
      r.closest('.opt').classList.toggle('on', r.checked)
    }
  }

  const markReward = id => {
    for (const b of $$('.list button', view)) b.toggleAttribute('aria-current', b.dataset.tier === id)
  }

  function toggle(set, id, button) {
    set.has(id) ? set.delete(id) : set.add(id)
    button.setAttribute('aria-pressed', set.has(id))
  }

  Object.assign(flow, { PAGES, show, step, after, total, setTab, openCard, count, fresh, markReward, toggle })
}
