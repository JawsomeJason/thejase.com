const BRANDS = { visa: ['Visa', 'VISA'], mc: ['Mastercard', 'MC'] }

export const cardBrand = brand => `<abbr class="brand ${brand}" title="${BRANDS[brand][0]}">${BRANDS[brand][1]}</abbr>`
export const choice = ({ name, value, chosen, off, content }) =>
  `<label class="opt${chosen ? ' on' : ''}${off ? ' off' : ''}"><input type="radio" name="${name}" value="${value}"${chosen ? ' checked' : ''}${off ? ' disabled' : ''}>${content}</label>`
export const paymentField = (label, value, more = '') =>
  `<label>${label}<input class="field" value="${value}" readonly autocomplete="off">${more}</label>`
