import { money } from '../base/text.js'
import { icon } from './icon.js'

const agreement = agree =>
  `<p class="yes"><strong>Backing means supporting a creative project, regardless of the outcome.</strong></p><label class="check"><input type="checkbox" name="agree"${agree ? ' checked' : ''}>I understand that rewards or reimbursements aren’t guaranteed by either Kickstarter or the creator.</label><button class="btn black" data-pledge${agree ? '' : ' disabled'}>Pledge</button><p class="tiny">By submitting your pledge, you agree to Kickstarter’s <a>Terms of Use</a>, and <a>Privacy Policy</a>, and for our payment processor, Stripe, to charge your payment method.</p>`

export function summary(b, p, stage, agree) {
  const pay = stage === 'pay'
  const row = (name, price, kind = '') => `<dl class="row${kind}"><dt>${name}</dt><dd>${money(price, pay)}</dd></dl>`
  const extras = b.extras
    .map(a => row(`<span>${p.adds[a.id]}</span>${a.name}`, a.price * p.adds[a.id], ' extra'))
    .join('')
  const bonus = pay
    ? p.bonus && row('Bonus support', p.bonus)
    : `<p class="row"><label for="bonus">Bonus support${icon('info')}</label><input class="field" id="bonus" name="bonus" inputmode="numeric" autocomplete="off" value="$${p.bonus}"></p>`
  return `<h3>Reward</h3>${row(b.r ? b.r.name : 'Pledge without a reward', b.base)}
${extras && `<h3>Add-ons</h3>${extras}`}
${bonus || ''}
${b.r?.ship ? `<h3>Shipping</h3>${row(p.to, b.shipping)}` : ''}
${row(`Total amount${icon('info')}`, b.total, ' total')}
${pay ? agreement(agree) : `<button class="btn black" data-next>${stage === 'adds' ? 'Continue to payment' : 'Continue'}</button>`}`
}
