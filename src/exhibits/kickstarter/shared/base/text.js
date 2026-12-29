export const MOST_PLEDGED = 10000
export const esc = text => String(text).replace(/[&<>"]/g, c => `&#${c.charCodeAt()};`)
export const money = (n, cents) => '$' + n.toLocaleString('en-US', cents ? { minimumFractionDigits: 2 } : {})
export const whole = text => Math.min(MOST_PLEDGED, parseInt(String(text).replace(/\..*|\D/g, ''), 10) || 0)
export const people = n => `${n.toLocaleString('en-US')} ${n === 1 ? 'backer' : 'backers'}`
export const option = (value, picked, text = value) =>
  `<option value="${value}"${value === picked ? ' selected' : ''}>${text}</option>`
