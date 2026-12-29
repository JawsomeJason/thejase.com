const number = tab => (tab.count === undefined ? '' : `<sup>${tab.count}</sup>`)
const badge = tab => (tab.badge ? `<mark>${tab.badge}</mark>` : '')
const opens = (tab, current) =>
  `<button role="tab" id="tab-${tab.id}" data-tab="${tab.id}" aria-controls="panel" aria-selected="${current === tab.id}" tabindex="${current === tab.id ? 0 : -1}">${tab.name}${number(tab) && ` ${number(tab)}`}</button>`
const stands = tab => `<a${tab.current ? ' aria-current="page"' : ''}>${tab.name}${badge(tab)}${number(tab)}</a>`

export function tabRow({ tabs, current, end }) {
  const live = tabs.some(tab => tab.id)
  return `<div class="tabs" role="group" aria-label="Project"><div${live ? ' role="tablist"' : ' tabindex="0"'}>${tabs.map(tab => (tab.id ? opens(tab, current) : stands(tab))).join('')}</div>${end}</div>`
}
