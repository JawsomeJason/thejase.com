import { MOST_PLEDGED } from '../base/text.js'
import { money, whole } from '../base/text.js'
import { shippingFor } from '../data/shipping.js'

export function addPresses(flow) {
  const { bill, kept, now, pledge, project, reminded, reward, wallet } = flow.state
  const { $, $$, announce, find, root, reveal, scale, scroller, slideTo, view, takeFocus } = flow.stage

  const PRESS = {
    go: to => {
      if (to === 'back' || to === 'edit') return flow.step('rewards')
      if (to === 'discover') {
        find.value = ''
        $('.wipe').hidden = true
        return flow.show('discover', { words: '', cat: '' })
      }
      flow.show(to)
    },
    project: flow.visit,
    words: flow.look,
    made: flow.look,
    cat: cat => {
      find.value = ''
      $('.wipe').hidden = true
      flow.show('discover', { words: '', cat })
    },
    tab: flow.setTab,
    step: flow.step,
    next: () => (now.step === 'adds' ? flow.step('pay') : flow.after()),
    open: key => flow.openCard(key, true),
    shut: key => flow.openCard(key, false),
    details: id => {
      flow.setTab('rewards')
      const has = $(`[data-has="${id}"]`, view)
      takeFocus(has)
      slideTo($(`[data-card="tab-${id}"]`, view))
      flow.markReward(id)
    },
    tier: id => {
      flow.markReward(id)
      slideTo($(`[data-has="${id}"]`, view))
    },
    part: n => {
      const h = $(`h3[data-n="${n}"]`, view)
      slideTo(h)
      takeFocus(h)
    },
    take: id => {
      const p = pledge()
      p.reward = id
      p.none = false
      flow.step('rewards')
      takeFocus($('[data-next]', view))
      announce(`Your selection: ${reward(p).name}`)
    },
    more: id => flow.count(id, 1),
    less: id => flow.count(id, -1),
    new: () => {
      flow.fresh(true)
      takeFocus($('.form input', view))
    },
    pledge: (_, button) => flow.send(button),
    play: flow.play,
    sound: flow.turnSound,
    remind: (_, b) => flow.toggle(reminded, now.id, b),
    keep: (id, b) => flow.toggle(kept, id, b),
    copy: async (_, b) => {
      if (!(await flow.copy('https://example.com/projects/' + now.id, b))) return
      b.lastElementChild.textContent = 'Copied'
      announce('Copied')
      setTimeout(() => {
        b.lastElementChild.textContent = 'Copy'
      }, 1800)
    },
    wipe: () => {
      find.value = ''
      flow.suggest()
      takeFocus(find)
    },
  }

  function watchPresses() {
    root.addEventListener('keyup', event => {
      if (event.key === 'Tab' && view.contains(root.activeElement)) reveal(root.activeElement)
    })
    root.addEventListener('focusin', ({ target }) => {
      if (target.name === 'bonus' || target.closest?.('.none .field')) target.select()
    })
    root.addEventListener('click', event => {
      if (event.defaultPrevented) return
      const target = event.target.closest(
        '[data-go],[data-project],[data-made],[data-words],[data-cat],[data-tab],[data-step],[data-next],[data-open],[data-shut],[data-details],[data-tier],[data-part],[data-take],[data-more],[data-less],[data-new],[data-pledge],[data-play],[data-sound],[data-remind],[data-keep],[data-copy],[data-wipe]',
      )
      if (event.target.tagName === 'VIDEO') return flow.play()
      if (!target || target.disabled) return
      if (target.href) {
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
        event.preventDefault()
      }
      const [kind, value] = Object.entries(target.dataset)[0]
      PRESS[kind](value, target)
    })
    root.addEventListener('submit', event => {
      event.preventDefault()
      const form = event.target,
        kind = form.dataset.form,
        p = pledge()
      if (kind === 'card') return
      const sum = whole(form.elements.amount.value)
      if (kind === 'free' || kind === 'none') {
        Object.assign(p, { reward: null, none: true, free: Math.max(1, sum), bonus: 0 })
        if (kind === 'free') return flow.step('pay')
        flow.step('rewards')
        return takeFocus($('[data-next]', view))
      }
      const r = project().rewards.find(x => x.id === kind),
        to = form.elements.to?.value
      if (r.ship && !to) return takeFocus(form.elements.to)
      const least = r.price + (r.ship ? shippingFor(r, to) : 0)
      Object.assign(p, { reward: r.id, none: false, to: to || p.to, bonus: Math.max(0, sum - least) })
      flow.after()
    })
    root.addEventListener('input', ({ target }) => {
      if (target.type === 'range') {
        $('video', view).currentTime = target.value
        return
      }
      if (target.name === 'bonus') {
        const p = pledge()
        p.bonus = 0
        p.bonus = Math.max(0, Math.min(whole(target.value), MOST_PLEDGED - bill().rest))
        return flow.total()
      }
      if (target.name === 'amount' && target.form.dataset.form === 'none')
        $('button', target.form).textContent = `Pledge ${money(Math.max(1, whole(target.value)))}`
    })
    root.addEventListener('change', ({ target }) => {
      const { name, value, form } = target
      if (name === 'to') {
        now.to = value
        const r = project().rewards.find(x => x.id === form.dataset.form)
        form.elements.amount.value = r.price + (value ? shippingFor(r, value) : 0)
        $('.btn', form).disabled = !value
      }
      if (name === 'ships') {
        pledge().to = value
        const top = scroller.scrollTop
        view.innerHTML = flow.screens.pledgePage()
        view.className = 'view'
        scroller.scrollTop = top
        takeFocus($('[name=ships]', view))
      }
      if (name === 'cat') (flow.show('discover', { cat: value }), takeFocus($('[name=cat]', view)))
      if (name === 'sort') (flow.show('discover', { sort: value }), takeFocus($('[name=sort]', view)))
      if (name === 'bonus') {
        target.value = `$${pledge().bonus}`
      }
      if (name === 'amount') {
        const kind = form.dataset.form,
          r = project().rewards.find(x => x.id === kind),
          to = form.elements.to?.value
        const sum = Math.max(r ? r.price + (to ? shippingFor(r, to) : 0) : 1, whole(value))
        target.value = kind === 'none' ? `$${sum}` : sum
        if (kind === 'none') pledge().free = sum
      }
      if (name === 'agree') {
        wallet.agree = target.checked
        $('[data-pledge]', view).disabled = !target.checked
      }
      if (name === 'plan') {
        wallet.plan = value
        for (const r of $$('[name=plan]', view)) r.closest('.opt').classList.toggle('on', r.checked)
      }
      if (name === 'card') {
        wallet.use = +value
        flow.fresh(false)
      }
      if (name === 'remember') wallet.remember = target.checked
    })
    view.addEventListener('keydown', event => {
      if (event.target.getAttribute('role') !== 'tab') return
      const all = Object.keys(flow.screens.TABS),
        at = all.indexOf(now.tab)
      const to = { ArrowRight: at + 1, ArrowLeft: at - 1 + all.length, Home: 0, End: all.length - 1 }[event.key]
      if (to === undefined) return
      event.preventDefault()
      flow.setTab(all[to % all.length])
      takeFocus($(`#tab-${now.tab}`, view))
    })
    scroller.addEventListener(
      'scroll',
      () => {
        const line = scroller.getBoundingClientRect().top + 130 * scale()
        if (now.page !== 'project' || now.tab === 'faq') return
        const heads = now.tab === 'campaign' ? $$('.text h3', view) : $$('.has', view)
        const links = $$(now.tab === 'campaign' ? '.toc button' : '.list button', view)
        const here = Math.max(
          0,
          heads.findLastIndex(h => h.getBoundingClientRect().top <= line),
        )
        links.forEach((b, n) => b.toggleAttribute('aria-current', n === here))
      },
      { passive: true },
    )
  }

  Object.assign(flow, { watchPresses })
}
