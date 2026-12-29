import { money, option } from '../base/text.js'
import { face } from '../components/face.js'
import { icon } from '../components/icon.js'
import { cardBrand, choice, paymentField } from '../components/payment-card.js'
import { question } from '../components/question.js'
import { quantity, rewardRow } from '../components/reward-row.js'
import { summary } from '../components/summary.js'
import { SHIPPING, shippingFor } from '../data/shipping.js'
import { TEST_CARD } from '../data/state.js'
import { QUESTIONS } from '../data/words.js'

export function pledgeScreen(state) {
  const { bill, canAdd, chosen, now, pledge, project, reward, wallet } = state

  const STEPS = [
    ['rewards', 'Rewards'],
    ['adds', 'Add-ons'],
    ['pay', 'Payment'],
  ]

  function steps(mine) {
    const at = STEPS.findIndex(([id]) => id === now.step)
    const step = ([id, name], n) =>
      n < at && (id !== 'adds' || canAdd(mine))
        ? `<button data-step="${id}">${name}</button>`
        : `<span${n === at ? ' aria-current="step"' : ''}>${name}</span>`
    return `<nav aria-label="Pledge"><ol class="steps">${STEPS.map((entry, n) => `<li>${n ? icon('next') : ''}${step(entry, n)}</li>`).join('')}</ol></nav>`
  }

  const risk = `<section class="risk"><h3>${icon('seal')}Rewards aren’t guaranteed.</h3><p>You are supporting an ambitious creative project that has yet to be developed. It’s important to consider that, despite a creator’s efforts, there’s a risk that your reward may not be fulfilled. We urge you to consider this risk prior to pledging. Kickstarter is not responsible for reward fulfillment or refunds.</p><p><a>Learn more about accountability</a></p><h4>Frequently Asked Questions</h4>${QUESTIONS.map(([asks, answer]) => question({ asks, answer, sign: icon('down') })).join('')}</section>`

  function pledgePage() {
    const p = project()
    const mine = pledge()
    const choosing = now.step === 'rewards'
    return `<header class="slim"><button class="logo" data-go="discover" aria-label="Kickstarter"><svg viewBox="0 0 580 62" aria-hidden="true"><use href="#logo"/></svg></button></header>
<hgroup class="whose"><h1><button data-go="project">${p.title}</button></h1><p ${face(p.by, p.color)}>${p.by}</p></hgroup>
<section class="pay">${steps(mine)}
<section>${{ rewards: chooseReward, adds: chooseAdds, pay: choosePay }[now.step](p, mine)}</section>
<aside${choosing ? ' class="first"' : ''}><section class="sums"${choosing && !chosen(mine) ? ' hidden' : ''}>${summary(bill(mine), mine, now.step, wallet.agree)}</section>
${risk}</aside></section>`
  }

  function chooseReward(p, mine) {
    const r = reward(mine)
    const rest = p.rewards.filter(x => x !== r)
    const button = x =>
      `<button class="btn black" data-take="${x.id}">Pledge ${money(x.price)}<span class="sr"> for ${x.name}</span></button>`
    return `<h2 tabindex="-1">Select your reward</h2><p class="sub">Pick which reward you’d like to pledge for</p>
<form class="box none" data-form="none" novalidate><hgroup><h3>Pledge without a reward</h3><p>Support the project for no reward, just because it speaks to you.</p></hgroup><input class="field" name="amount" aria-label="Pledge amount" inputmode="numeric" autocomplete="off" value="$${mine.free}"><button class="btn black">Pledge ${money(mine.free)}</button></form>
<header class="ships"><h3>Available rewards</h3><label>Ships to<select class="field" name="ships">${Object.keys(
      SHIPPING,
    )
      .map(country => option(country, mine.to))
      .join('')}</select></label></header>
${(r ? [r, ...rest] : rest).map(x => rewardRow(x, shippingFor(x, mine.to), button(x), x === r)).join('')}`
  }

  const chooseAdds = (p, mine) =>
    `<h2 tabindex="-1">Select optional add-ons</h2><p class="sub">Here are some items that are available to add to your pledge.</p>${p.adds.map(a => rewardRow(a, a.ship, quantity(a, mine.adds[a.id] || 0))).join('')}`

  function choosePay(p, mine) {
    const adding = wallet.use === 'new'
    const big = bill(mine).total > 125
    if (!big) wallet.plan = 'full'
    const plans =
      choice({ name: 'plan', value: 'full', chosen: wallet.plan === 'full', content: 'Pledge in full' }) +
      choice({
        name: 'plan',
        value: 'time',
        chosen: wallet.plan === 'time',
        off: !big,
        content: `Pledge Over Time ${big ? '' : '<em>Available for pledges over $125</em>'}<small>You will be charged for your pledge over three payments, at no extra cost.</small>`,
      })
    const cards = wallet.cards
      .map((card, n) =>
        choice({
          name: 'card',
          value: n,
          chosen: wallet.use === n,
          content: `${cardBrand(card.brand)}<span class="ends">Card ending in ${card.last}<small>Expires ${card.ends}</small></span>`,
        }),
      )
      .join('')
    return `<h2 tabindex="-1">Confirm your payment method</h2><p class="sub">We won’t charge you at this time. If the project reaches its funding goal, your payment method will be charged when the campaign ends. You’ll receive a confirmation email at <strong>robin@example.com</strong> when your pledge is successfully processed.</p><p class="sub">Any shipping costs and applicable taxes will be charged separately, when the creator is ready to begin fulfillment.</p>
<fieldset class="box"><legend>Collection plan</legend>${plans}</fieldset>
<fieldset class="box"><legend>Payment</legend>${cards}<button class="more" data-new aria-expanded="${adding}">${icon('plus')}New payment method</button>
<form class="form" data-form="card" novalidate${adding ? '' : ' hidden'}>${paymentField('Card number', TEST_CARD.number, cardBrand(TEST_CARD.brand))}${paymentField('Expiration date', TEST_CARD.expiry)}${paymentField('Security code', TEST_CARD.code, icon('cvc'))}${paymentField('Country', 'United States')}${paymentField('ZIP code', TEST_CARD.zip)}<label class="check"><input type="checkbox" name="remember"${wallet.remember ? ' checked' : ''}>Remember this payment method</label></form></fieldset>`
  }

  return { pledgePage }
}
