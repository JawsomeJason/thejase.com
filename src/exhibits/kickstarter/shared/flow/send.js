import { TEST_CARD } from '../data/state.js'
import { calm } from './stage.js'

export function addSend(flow) {
  const { bill, pledge, project, standing, wallet } = flow.state
  const { $, isQuiet, view } = flow.stage

  let sending

  function send(button) {
    if (isQuiet()) return finish()
    button.innerHTML = '<span class="spin"></span><span class="sr">Pledging</span>'
    button.setAttribute('aria-busy', 'true')
    view.inert = true
    sending = setTimeout(finish, 1100)
  }

  function stopSending() {
    clearTimeout(sending)
    view.inert = false
  }

  function finish() {
    if (wallet.use === 'new') {
      wallet.use = wallet.remember ? wallet.cards.push(TEST_CARD) - 1 : 0
      wallet.remember = false
    }
    const p = pledge()
    const before = standing(project()).part
    p.done = bill(p).total
    wallet.agree = false
    view.inert = false
    flow.show('thanks')
    if (calm.matches) return
    fillFrom(before)
    flow.confetti()
  }

  function fillFrom(before) {
    const pals = $('.pals', view)
    const now = pals.style.getPropertyValue('--_part')
    pals.classList.add('waiting')
    pals.style.setProperty('--_part', before)
    pals.getBoundingClientRect()
    pals.classList.remove('waiting')
    pals.style.setProperty('--_part', now)
  }

  Object.assign(flow, { send, stopSending })
}
