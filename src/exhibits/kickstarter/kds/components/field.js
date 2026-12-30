const note = (id, hint) => `<p class="note" id="${id}-note"><span>${hint}</span><strong></strong></p>`

export const field = ({ id, label, hint = '', grow, control }) =>
  `<div class="m field" style="--grow:${grow}"><label for="${id}">${label}</label>${control}${hint && note(id, hint)}</div>`

export const group = ({ label, body, grow = 1 }) =>
  `<fieldset class="field" style="--grow:${grow}"><legend class="m">${label}</legend>${body}</fieldset>`

export { note }
