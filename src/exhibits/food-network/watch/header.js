export const link = (attr, text) => `<a role="link" tabindex="0" ${attr}>${text}</a>`
export const dd = (name, options, value, label = name, cls = '') => `<div class="dd ${cls}" data-dd="${name}"><button type="button" role="combobox" aria-haspopup="listbox" aria-expanded="false" aria-label="${label}: ${value}">${value}</button><ul class="pop" role="listbox" aria-label="${label}" hidden>${options.map(o => `<li role="option" tabindex="-1" aria-selected="${o === value}">${o}</li>`).join('')}</ul></div>`

export const STARTS_SIGNED_IN = true
export const searchScope = () => dd('scope', ['Entire Site', 'Recipes'], 'Entire Site', 'Search in', 'scope')
export const account = signedIn => signedIn ? `<span>weekendcook</span>${dd('me', ['My Profile', 'My Recipe Box', 'My Reviews', 'My Settings', 'Sign Out'], '', 'weekendcook').replace('aria-label="weekendcook: "', 'aria-label="weekendcook"')}<br> <a>My Recipe Box</a>` : `<a>My Recipe Box</a><i class="sep"></i>${link('data-signin', 'Sign In')}<i class="sep"></i><a>Register</a>`
