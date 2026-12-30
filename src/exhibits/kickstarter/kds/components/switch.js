export const switchOf = ({ id, name, label, on }) =>
  `<label class="m switch"><input type="checkbox" role="switch" id="${id}"${name ? ` name="${name}"` : ''}${on ? ' checked' : ''}><span>${label}</span></label>`
