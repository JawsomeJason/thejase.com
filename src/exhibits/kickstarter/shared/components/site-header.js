import { icon } from './icon.js'

export const siteHeader = categories => `<header class="site">
<div class="bar"><button class="logo" data-go="discover" aria-label="Kickstarter"><svg viewBox="0 0 580 62" aria-hidden="true"><use href="#logo"/></svg></button>
<search class="find">${icon('search')}<input type="search" role="combobox" aria-label="Search projects, creators, and categories" placeholder="Search projects, creators, and categories" autocomplete="off" spellcheck="false" aria-autocomplete="list" aria-expanded="false" aria-controls="hits"><button class="wipe" data-wipe aria-label="Clear" hidden>${icon('cross')}</button><ul class="hits" id="hits" role="listbox" aria-label="Suggestions" hidden></ul></search>
<a class="for">For creators</a><abbr class="me" title="Robin Hale">R</abbr></div>
<div class="cats" role="group" aria-label="Categories"><ul>${categories.map(name => `<li><button data-cat="${name}">${name}</button></li>`).join('')}<li><button data-go="discover">Discover</button></li></ul></div></header>`
