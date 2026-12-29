// Page
const root = document.querySelector('.pagerduty-real').shadowRoot
const $ = (s, from = root) => from.querySelector(s)
const $$ = (s, from = root) => [...from.querySelectorAll(s)]
const app = $('.app'), page = $('.page'), view = $('.view'), invite = $('[data-invite]'), list = $('.people')
const [nameBox, emailBox, roleBox] = ['#name', '#email', '#role'].map(s => $(s))
const safe = text => String(text).replace(/[&<>"]/g, c => `&#${c.charCodeAt()};`)
const many = (n, word = 'User') => `${n} ${word}${n === 1 ? '' : 's'}`
let quiet = false
const focus = el => { if (!quiet) el?.focus({ preventScroll: true }) }

// People
const ROLES = ['Admin', 'User', 'Limited User', 'Read-Only User']
const KINDS = { mail: 'Email', call: 'Phone', sms: 'SMS', cell: 'Push' }
const newUser = (name, email, role, more = {}) => ({
  name, email, role, title: '', policies: [], phone: [], text: [], mails: [],
  rules: [['mail', 0], ['mail', 0]], invited: true, news: true, ...more
})
const mobile = name => `+1 415-555-01${10 + name.charCodeAt(0) % 80} (Mobile)`
const old = (name, title, role, calls = 0, sms = 0, policies = []) => newUser(name, `${name.split(' ')[0].toLowerCase()}@example.com`, role, {
  title, policies, invited: false,
  phone: calls ? [mobile(name)] : [], text: sms ? [mobile(name)] : [],
  rules: [['mail', 0], ['mail', 0], ...Array(calls).fill(['call', 5]), ...Array(sms).fill(['sms', 0])]
})
const users = [
  old('Ada Lindqvist', 'CTO', 'Admin', 1),
  old('Ben Okoro', 'Developer', 'User', 2, 1, ['Checkout', 'Search API']),
  old('Carla Mendes', 'Support', 'User', 0, 1),
  newUser('Dev Anand', 'dev@example.com', 'User'),
  old('Elin Berg', '', 'Limited User', 1),
  old('Farid Haddad', 'Ops Manager', 'Account Owner', 1, 1, ['Checkout']),
  old('Grace Tan', 'Developer', 'Admin', 2, 2, ['Checkout']),
  newUser('Hugo Marsh', 'hugo@example.com', 'Read-Only User'),
  old('Ines Duarte', 'DBA', 'User', 1)
]
const everyone = structuredClone(users)
let me = users[5]
const mails = u => [`${u.email} (Work)`, ...u.mails]
const clock = () => new Date().toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', timeZone: 'America/Los_Angeles' })

// Reading a list
const ADDRESS = /[^\s@,;:<>"()[\]]+@[^\s@,;:<>"()[\]]*[^\s@,;:<>"()[\].]/g
const plain = text => text.match(ADDRESS)?.[0] === text
const asRole = text => ROLES.find(r => r.toLowerCase() === text.toLowerCase().replace(/[_ -]+/g, ' ').replace('read only', 'read-only'))
const HEADING = /^((full|first|last|user) ?)?name$|^e-?mail( address)?$|^role$|^(job )?title$|^phone$|^address$|^type$/i
const EXTRA = /^\+?[\d\s().-]{5,}$|^(phone|sms|email)$/i
function split(text, marks) {
  const quoted = text.split('"').length % 2 === 1
  const parts = ['']
  let inside = false
  for (const c of text) {
    if (c === '"' && quoted) inside = !inside
    if (!inside && marks.includes(c)) parts.push('')
    else parts[parts.length - 1] += c
  }
  return parts.map(p => p.trim()).filter(Boolean)
}
const tidy = text => {
  const name = text.replace(/["<>]|\([^)]*\)/g, '').replace(/^[\s|'–—-]+|[\s:|'–—-]+$/g, '').replace(/^([^,]+),\s*([^,]+)$/, '$2 $1').replace(/\s+/g, ' ')
  return /[\p{L}\p{N}]/u.test(name) ? name : ''
}
function readCell(cell) {
  const found = [...cell.matchAll(ADDRESS)]
  if (!found.length) return cell.includes('@') ? [{ junk: cell }] : asRole(cell) ? [{ role: asRole(cell) }] : [{ text: tidy(cell), raw: cell }]
  const parts = []
  let at = 0
  for (const m of found) {
    const name = tidy(cell.slice(at, m.index))
    at = m.index + m[0].length
    if (!name && parts.at(-1)?.email.toLowerCase() === m[0].toLowerCase()) continue
    parts.push({ email: m[0].replace(/^'/, ''), name })
  }
  const rest = tidy(cell.slice(at))
  if (rest && parts.length === 1 && !parts[0].name) parts[0].name = rest
  else if (rest) parts.push({ text: rest, raw: rest })
  return parts
}
function readList(text) {
  const found = [], unread = []
  for (const raw of text.replace(/mailto:/gi, '').split(/[\r\n\u2028]+/)) {
    const line = raw.replace(/^\s*(?:[-*•·]|\d+[.)])\s+/, '').replace(/^\s*(to|cc|bcc):\s*/i, '')
    let records = split(line, ';')
    const bare = r => plain(r.replace(/[<>]/g, ''))
    if (records.length > 1 && records.some(bare) && records.some(r => !r.includes('@'))) records = [line]
    for (const record of records) {
      const tabs = record.includes('\t')
      const cells = split(record, tabs ? '\t' : records.length === 1 ? ',;' : ',')
      if (!cells.length || cells.every(c => HEADING.test(c))) continue
      const items = cells.flatMap(readCell)
      const mails = items.filter(i => i.email)
      if (!mails.length) { unread.push(tabs ? cells.join(' ') : record.trim()); continue }
      const swapped = items.length > 2 && items.length % 2 === 0 && items.every((i, n) => n % 2 ? i.text : i.email && !i.name)
      let waiting = [], last = null
      for (const item of items) {
        if (item.role) { if (last) last.role = item.role; continue }
        if (item.junk) { unread.push([...waiting.map(w => w.raw), item.junk].join(', ')); waiting = []; continue }
        if (item.text !== undefined) {
          if (last && !last.name && (swapped || mails.length === 1)) last.name = item.text
          else if (!(last && mails.length === 1 && (tabs || EXTRA.test(item.raw)))) waiting.push(item)
          continue
        }
        const first = waiting.map(w => w.text)
        if (!item.name) item.name = (mails.length === 1 ? first.splice(0) : first.splice(-1)).join(' ')
        else if (mails.length === 1 && first.length === 1 && !/\s/.test(item.name)) item.name += ` ${first.pop()}`
        if (!tabs) unread.push(...waiting.slice(0, first.length).map(w => w.raw))
        waiting = []
        found.push(last = { name: item.name, email: item.email })
      }
      unread.push(...waiting.map(w => w.raw))
    }
  }
  return { found, unread }
}

// Components
const icon = (id, w = 14) => `<svg class="i" viewBox="0 0 ${w} 14" aria-hidden="true"><use href="#${id}"/></svg>`
const face = '<span class="face"><svg><use href="#face"/></svg></span>'
const button = (text, attributes = '', look = '') => `<button class="btn ${look}" tabindex="0" ${attributes}>${text}</button>`
const link = (text, attributes) => `<button class="a" tabindex="0" ${attributes}>${text}</button>`
const input = attributes => `<input class="in" autocomplete="off" spellcheck="false" ${attributes}>`
const select = (choices, chosen, attributes) => `<select class="in" ${attributes}>${choices.map(c => `<option${c === chosen ? ' selected' : ''}>${safe(c)}`).join('')}</select>`
const card = (title, content) => `<section class="card"><h2>${title}</h2><div>${content}</div></section>`
const row = (label, content = '', attributes = 'class="row"') => `<div ${attributes}><b>${label}</b>${content}</div>`
const kinds = rules => Object.entries(KINDS).map(([kind, word]) => `<span>${icon(kind, kind === 'sms' ? 16 : 14)}<span class="sr">${word}</span>${rules.filter(r => r[0] === kind).length}</span>`).join('')
const person = (p, reachable) => `<li>${icon('man')}${p.name === p.email ? `<span class="all"><b>${safe(p.email)}</b></span>` : `<span><b>${safe(p.name)}</b></span><span class="em">${safe(p.email)}</span>`}<span>${p.role}</span><button type="button" tabindex="${reachable ? 0 : -1}" aria-label="Remove ${safe(p.name)}">×</button></li>`
const saveOrCancel = button('Save', '', 'go') + button('Cancel', 'type="button" data-undo')
const plus = (kind, text) => link(`${icon('plus')} ${text}`, `data-plus="${kind}"`)

// State
let people = [], shown = null, tab = 0, perPage = 25, query = '', opener = null
let saying
function say(text) {
  const boxes = $$('[role=status]')
  const box = invite.hidden ? boxes.at(-1) : boxes[0]
  clearTimeout(saying)
  boxes.forEach(b => b.textContent = '')
  if (quiet) return
  saying = setTimeout(() => box.textContent = text, 60)
}

// Windows
function openWindow(html, label, done) {
  const back = root.activeElement, below = invite.hidden ? page : invite
  const veil = document.createElement('div')
  veil.className = 'veil come'
  veil.innerHTML = `<div class="win" role="dialog" aria-modal="true" aria-label="${safe(label)}" tabindex="-1">${html}<button class="x" tabindex="0" aria-label="Close" data-shut>×</button></div>`
  below.inert = true
  app.append(veil)
  veil.shut = sure => {
    veil.remove()
    below.inert = false
    if (sure) done()
    else focus(back?.closest('.people') ? nameBox : back)
  }
  return veil
}
function confirm(title, text, yes, no, done) {
  const veil = openWindow(`<header><h2>${title}</h2></header><div class="pad"><p>${safe(text)}</p></div><footer>${button(yes, 'data-yes')}${button(no, 'data-shut', 'go')}</footer>`, `${title} ${text}`, done)
  focus($('.go', veil))
}
const HELP = {
  roles: ['Understanding PagerDuty user roles', `<dl><dt>Account Owner</dt><dd><ul><li>Everything an Admin can do<li>Access all billing information<li>Change the account owner<li>Delete the account</ul></dd><dt>Admin</dt><dd><ul><li>Add new users<li>Delete users; cannot delete the account owner<li>Edit a user's profile/password<li>Add/edit/delete on-call schedules, escalation policies, services and teams<li>Trigger, acknowledge &amp; resolve incidents<li>API Access keys</ul></dd><dt>User</dt><dd><ul><li>Add/edit/delete on-call schedules, escalation policies, services and teams<li>Trigger, acknowledge &amp; resolve incidents</ul></dd><dt>Limited</dt><dd><ul><li>Create overrides (can only create overrides for schedules which they are on-call for)<li>Trigger, acknowledge &amp; resolve incidents</ul></dd></dl>`],
  many: ['Adding multiple users at once', `<p>Our Users page has an easy to use form for inviting new users to your account. Just click on the green <b>Add Users</b> button.</p><p>Enter the name of the user you would like to invite, their email, and the role you would like them to take. Once that information is entered, click <b>Add</b> to add them to the list of users to be invited.</p><p>If you entered an attribute incorrectly, you can delete any of the users-to-be by clicking the "x" on their tag. When you have added all of the users you would like to invite, click on the <b>Send Invites</b> button.</p><p>Once the data has been processed, you will get a message saying how many users were invited, and which ones were not able to be created (if any).</p>`]
}
function help(id) {
  const [title, text] = HELP[id]
  const veil = openWindow(`<header><h2>${title}</h2></header><div class="pad" tabindex="0">${text}</div>`, title)
  focus($('.pad', veil))
}

// Invite window
function tell(text, ok, field) {
  const bar = $('#bar')
  bar.hidden = !text
  bar.className = `bar${ok ? ' ok' : ''}`
  bar.textContent = text ?? ''
  for (const box of [nameBox, emailBox]) {
    box.toggleAttribute('aria-invalid', false)
    box.removeAttribute('aria-describedby')
  }
  if (field) {
    field.setAttribute('aria-invalid', 'true')
    field.setAttribute('aria-describedby', 'bar')
    focus(field)
  }
  if (text) say(text)
}
function drawPeople() {
  list.innerHTML = people.map((p, n) => person(p, !n || people.length <= 10)).join('')
  list.hidden = !people.length
  $('.none').hidden = !!people.length
  $('[data-send]').disabled = !people.length
}
function take(found) {
  const added = [], twice = []
  for (const { name, email, role = roleBox.value } of found) {
    if (people.some(p => p.email.toLowerCase() === email.toLowerCase())) twice.push(name || email)
    else { const person = { name: name || email, email, role }; people.push(person); added.push(person) }
  }
  drawPeople()
  return { added, twice }
}
function showLast(count) { list.scrollTop = list.children[people.length - count]?.offsetTop - 3 }
function clearForm() { nameBox.value = emailBox.value = ''; roleBox.value = 'User' }
function takeList({ found, unread }, field, keep) {
  const { added, twice } = take(found)
  const bad = unread.length ? ` ${many(unread.length)} NOT Added: [${unread.join(', ')}]` : ''
  const again = twice.length ? `${bad && '.'} Email has already been taken: [${twice.join(', ')}]` : ''
  keep(unread.join('; '))
  const text = `${many(added.length)} Added.${bad}${again}`
  if (unread.length) tell(text, false, field)
  else { roleBox.value = 'User'; tell(text, !twice.length); focus(nameBox) }
  showLast(added.length)
  return !unread.length && !twice.length
}
function addFromFields() {
  const name = nameBox.value.trim(), email = emailBox.value.trim()
  const field = email ? emailBox : nameBox
  if (!plain(email)) {
    const read = readList(email || name)
    if (read.found.length) {
      if (email && name && read.found.length === 1 && !read.found[0].name) read.found[0].name = name
      if (email) nameBox.value = ''
      return takeList(read, field, rest => field.value = rest)
    }
  }
  if (!name) return tell('Name cannot be empty.', false, nameBox)
  if (!email) return tell('Email cannot be empty.', false, emailBox)
  if (!plain(email)) return tell('Email is invalid.', false, emailBox)
  const { added } = take([{ name, email }])
  if (!added.length) return tell('Email has already been taken.', false, emailBox)
  tell()
  clearForm()
  say(`${name} added`)
  showLast(1)
  focus(nameBox)
  return true
}
function remove(n) {
  const [gone] = people.splice(n, 1)
  drawPeople()
  tell()
  say(`${gone.name} removed`)
  people.length ? reach(Math.min(n, people.length - 1)) : focus(nameBox)
}
function reach(n) {
  const all = $$('button', list), to = all[Math.max(0, Math.min(n, all.length - 1))]
  if (all.length > 10) all.forEach(b => b.tabIndex = b === to ? 0 : -1)
  focus(to)
  const row = to.parentElement
  if (row.offsetTop < list.scrollTop) list.scrollTop = row.offsetTop - 3
  else if (row.offsetTop + row.offsetHeight > list.scrollTop + list.clientHeight) list.scrollTop = row.offsetTop + row.offsetHeight - list.clientHeight + 3
}
function changed() { root.host.dispatchEvent(new Event('screen')) }
function openInvite(from) {
  opener = from
  invite.hidden = false
  invite.classList.add('come')
  page.inert = true
  changed()
  focus(nameBox)
}
function closeInvite() {
  people = []
  clearForm(); tell(); drawPeople()
  invite.hidden = true
  page.inert = false
  changed()
  focus(opener?.isConnected ? opener : $('[data-add]'))
}
function leaveInvite() {
  if (!people.length) return closeInvite()
  confirm('Are you sure?', `${many(people.length)} will not be invited.`, 'Discard', 'Keep Adding', closeInvite)
}
function send() {
  if ((nameBox.value.trim() || emailBox.value.trim()) && !addFromFields()) return
  const bad = [], good = []
  for (const p of people) {
    const known = users.some(u => u.email.toLowerCase() === p.email.toLowerCase())
    if (known || !/\.[a-z]{2,}$/i.test(p.email)) bad.push(p.name)
    else good.push(newUser(p.name, p.email, p.role))
  }
  users.push(...good)
  users.sort((a, b) => a.name.localeCompare(b.name))
  tellUsers()
  closeInvite()
  query = ''
  showUsers()
  note(`${many(good.length)} Created.${bad.length ? ` ${many(bad.length)} NOT Created: [${bad.join(', ')}]` : ''}`, !bad.length)
  focus($('[data-add]'))
}

// Users screen
function note(text, ok, policies = []) {
  const bar = $('.note')
  bar.hidden = false
  bar.className = `bar note${ok ? ' ok' : ''}`
  bar.innerHTML = safe(text) + (policies.length ? `<ul>${policies.map(p => `<li>Escalation Policy: <span class="a">${p}</span></li>`).join('')}</ul>` : '')
  say([text, ...policies.map(p => `Escalation Policy: ${p}`)].join('. '))
  page.scrollTop = 0
}
function drawTable() {
  const q = query.trim().toLowerCase()
  const hits = users.filter(u => [u.name, u.email].some(t => t.toLowerCase().includes(q)))
  const some = hits.slice(0, perPage)
  $('.count b').textContent = `${some.length ? 1 : 0}-${some.length} of ${hits.length}`
  $('tbody').innerHTML = some.map(u => {
    const n = users.indexOf(u)
    const acts = [
      u.invited && link(`Resend Invite<span class="sr"> to ${safe(u.name)}</span>`, `data-again="${n}"`),
      u !== me && link(`Delete<span class="sr"> ${safe(u.name)}</span>`, `data-delete="${n}"`)
    ]
    return `<tr><td class="pic">${face}</td><td><button class="a to" role="link" tabindex="0" data-user="${n}">${safe(u.name)}</button><span class="under">${safe(u.email).replace('@', '<wbr>@')}</span></td><td class="email"><span class="a mail">${safe(u.email)}</span></td><td class="kind job">${u.title}</td><td>${u.role}</td><td class="kind"><div class="kinds">${kinds(u.rules)}</div></td><td class="acts">${acts.filter(Boolean).join('<i> | </i>')}</td></tr>`
  }).join('')
}
function showUsers() {
  shown = null
  view.innerHTML = `<div class="body"><div class="main"><div class="head"><h1 tabindex="-1">Users</h1><div class="find">${icon('look')}${input(`id="find" type="text" role="searchbox" aria-label="Search" placeholder="Search..." value="${safe(query)}"`)}</div></div><div class="bar note" hidden></div><div class="count"><b></b><label>Per Page: ${select([25, 50, 100], perPage, 'id="per"')}</label></div><table><thead><tr><th><span class="sr">Photo</span></th><th>User</th><th class="email">Email</th><th class="kind job">Job Title</th><th>Role</th><th class="kind">Notification Rules</th><th>Actions</th></tr></thead><tbody></tbody></table></div><aside class="aside">${card('Invite your team', button(`${icon('mail')} Add Users`, 'data-add', 'go'))}${card('Resources', `<ul><li>${link('Adding multiple users at once', 'data-help="many"')}</li><li>${link('Understanding user roles', 'data-help="roles"')}</li></ul>`)}</aside></div>`
  drawTable()
}
function deleteUser(n) {
  const u = users[n]
  if (u.policies.length) return note('The user cannot be deleted as they are currently in use', false, u.policies)
  confirm('Are you sure?', `${u.name} will be deleted.`, 'Delete', 'Cancel', () => {
    users.splice(users.indexOf(u), 1)
    drawTable()
    note('1 User Deleted.', true)
    const all = $$('[data-delete]')
    focus(all.find(b => +b.dataset.delete >= n) ?? all.at(-1) ?? $('h1'))
  })
}

// Profile screen
const TABS = ['Contact Information', 'Notification Rules', 'User Settings']
const contacts = (label, all, more) => row(label, `<div>${all.map(c => `<p>${safe(c)}</p>`).join('')}${more}</div>`, 'class="row cut"')
const PANES = [
  u => [
    row('Name', `<span>${safe(u.name)}</span>`),
    row('Title', `<span>${u.title}</span>`),
    row('Bio'),
    row('Time Zone', '<span>(UTC-08:00) Pacific Time (US &amp; Canada) [account default]</span>'),
    row('Current Time', `<span>${clock()}</span>`),
    contacts('Phone', u.phone, plus('phone', 'Add Phone Number')),
    contacts('SMS', u.text, plus('text', 'Add SMS Number')),
    contacts('Email', mails(u), plus('mails', 'Add Email Address'))
  ].join(''),
  u => {
    const to = { mail: ['email me at', mails(u)[0]], call: ['phone me at', u.phone[0]], sms: ['text me at', u.text[0]] }
    const line = ([kind, minutes, where]) => `<li>${icon(kind, kind === 'sms' ? 16 : 14)}<b>${minutes ? many(minutes, 'minute') : 'Immediately'}</b> after it's assigned to me, ${to[kind][0]} <b>${safe(where ?? to[kind][1])}</b></li>`
    const [first, second, ...rest] = u.rules
    return `<div class="rules"><h2>When an incident is assigned to me...</h2><ul>${[first, ...rest].map(line).join('')}</ul><div class="plus">${plus('rule', 'Add Notification Rule')}</div><h2>Before I go on-call or off-call...</h2><ul><li>${icon('mail')}<b>1 day</b> before I go <b>on-call or off-call</b> email me at <b>${safe(mails(u)[0])}</b></li></ul></div>`
  },
  u => [
    row('Login Email', `<span class="a">${safe(u.email)}</span>`),
    row('Role', `<span>${u.role}</span>${u === me ? '' : `<button class="pencil" tabindex="0" aria-label="Edit Role" data-edit>${icon('pen', 16)}</button>`}`, 'class="row" data-role'),
    row('Schedule Color', '<span><span class="hue">Green</span></span>'),
    row('News', `<span>${u.news ? 'Receiving' : 'Not receiving'} email updates about new features and announcements &nbsp;${link(u.news ? 'Unsubscribe' : 'Subscribe', 'data-news')}</span>`)
  ].join('')
]
function drawPane() { $('.pane').innerHTML = PANES[tab](shown) }
function showUser(u) {
  shown = u
  tab = 0
  view.innerHTML = `<div class="body"><div class="main"><div class="who">${face}<h1 tabindex="-1">${safe(u.name)}</h1></div><div class="tabs" role="tablist" aria-label="${safe(u.name)}">${TABS.map((t, n) => `<button role="tab" id="tab${n}" aria-controls="pane" aria-selected="${!n}" tabindex="${n ? -1 : 0}">${t}</button>`).join('')}</div><div class="pane" id="pane" role="tabpanel" aria-labelledby="tab0"></div></div></div>`
  drawPane()
  changed()
}
function pickTab(n) {
  tab = n
  $$('[role=tab]').forEach((b, i) => { b.setAttribute('aria-selected', i === n); b.tabIndex = i === n ? 0 : -1 })
  $('.pane').setAttribute('aria-labelledby', `tab${n}`)
  drawPane()
  focus($(`#tab${n}`))
}
function editRole() {
  const row = $('[data-role]')
  row.className = 'row edit'
  row.innerHTML = `<b>Role</b><form class="edit-form" method="dialog" data-form="role">${select(ROLES, shown.role, 'aria-label="Role"')}${saveOrCancel}</form>`
  focus($('select', row))
}
function openPlus(button) {
  const kind = button.dataset.plus
  const form = document.createElement('form')
  form.className = 'edit-form'
  form.method = 'dialog'
  form.noValidate = true
  form.dataset.form = kind
  const labels = select(kind === 'mails' ? ['Work', 'Home'] : ['Mobile', 'Work', 'Home'], '', 'aria-label="Label"')
  const reach = [...mails(shown), ...shown.phone, ...shown.text.map(t => `SMS ${t}`)]
  const number = `<span>+</span><span class="two">${input('aria-label="Country code" value="1" inputmode="numeric"')}</span><span class="num">${input('aria-label="Phone number" data-first inputmode="tel"')}</span>${labels}`
  form.innerHTML = {
    phone: number,
    text: number,
    mails: `<span class="long">${input('aria-label="Email address" data-first inputmode="email" autocapitalize="none"')}</span>${labels}`,
    rule: `<span class="two">${input('aria-label="Minutes" data-first value="0" inputmode="numeric"')}</span><span><b>minutes</b> after an incident is assigned to me, contact me via</span><span class="long">${select(reach, '', 'aria-label="Contact me via"')}</span>`
  }[kind] + saveOrCancel
  button.replaceWith(form)
  focus($('[data-first]', form))
}
const wrong = (box, text) => {
  const bar = $('.bar', box.form) ?? box.form.appendChild(document.createElement('div'))
  bar.className = 'bar'
  bar.id = 'wrong'
  bar.textContent = text
  box.setAttribute('aria-invalid', 'true')
  box.setAttribute('aria-describedby', 'wrong')
  say(text)
  focus(box)
}
function saveForm(form) {
  const kind = form.dataset.form, box = $('[data-first]', form), choice = $('select', form)
  if (kind === 'role') {
    shown.role = choice.value
    drawPane()
    say(`Role ${shown.role}`)
    return focus($('[data-edit]'))
  }
  const value = box.value.trim()
  if (kind === 'rule') {
    if (!/^\d{1,4}$/.test(value)) return wrong(box, 'Minutes is not a number.')
    const n = choice.selectedIndex, count = mails(shown).length
    const icon = n < count ? 'mail' : n < count + shown.phone.length ? 'call' : 'sms'
    shown.rules.push([icon, +value, choice.value.replace(/^SMS /, '')])
  } else if (kind === 'mails') {
    if (!plain(value)) return wrong(box, value ? 'Email is invalid.' : 'Email cannot be empty.')
    shown.mails.push(`${value} (${choice.value})`)
  } else {
    if (!/^[\d\s().-]{5,20}$/.test(value)) return wrong(box, value ? 'Phone number is invalid.' : 'Phone number cannot be empty.')
    shown[kind].push(`+${$('.two input', form).value.replace(/\D/g, '') || 1} ${value} (${choice.value})`)
  }
  drawPane()
  say('Saved')
  focus($(`[data-plus=${kind}]`))
}
function undoForm(form) {
  drawPane()
  focus($(form.dataset.form === 'role' ? '[data-edit]' : `[data-plus=${form.dataset.form}]`))
}

// Flow
function go(where) {
  closeMenus()
  where === 'users' ? showUsers() : showUser(where)
  page.scrollTop = 0
  focus($('h1'))
}
function closeMenus() { $$('.menu').forEach(m => { m.hidden = true; m.previousElementSibling.setAttribute('aria-expanded', 'false') }) }
function openMenu(button) {
  const was = button.getAttribute('aria-expanded') === 'true'
  closeMenus()
  if (was) return
  button.nextElementSibling.hidden = false
  button.setAttribute('aria-expanded', 'true')
}
const top = () => $$('.veil:not([hidden])').at(-1)
const isOpen = select => { try { return select.matches(':open') } catch { return false } }
const use = () => { if (!quiet) app.classList.add('used') }
root.addEventListener('click', event => {
  const hit = event.target
  const at = s => hit.closest(s)
  if (!at('[data-menu]')) closeMenus()
  const b = at('button')
  if (!b || b.getAttribute('aria-disabled')) {
    if (hit.matches('.veil')) hit === invite ? leaveInvite() : hit.shut()
    return
  }
  const d = b.dataset
  if ('menu' in d) openMenu(b)
  else if ('team' in d) { const box = at('.menu').previousElementSibling; $('span', box).textContent = b.textContent; closeMenus(); focus(box) }
  else if (d.go) go(d.go === 'me' ? me : d.go)
  else if (d.user) go(users[d.user])
  else if ('add' in d) openInvite(b)
  else if (d.help) help(d.help)
  else if (d.again) note(`Invitation sent to ${users[d.again].email}`, true)
  else if (d.delete) deleteUser(+d.delete)
  else if ('close' in d) leaveInvite()
  else if ('send' in d) send()
  else if ('shut' in d) at('.veil').shut()
  else if ('yes' in d) at('.veil').shut(true)
  else if ('edit' in d) editRole()
  else if (d.plus) openPlus(b)
  else if ('undo' in d) undoForm(b.form)
  else if ('news' in d) { shown.news = !shown.news; drawPane(); say(shown.news ? 'Subscribed' : 'Unsubscribed'); focus($('[data-news]')) }
  else if (b.role === 'tab' || b.getAttribute('role') === 'tab') pickTab($$('[role=tab]').indexOf(b))
  else if (at('.people')) remove($$('button', list).indexOf(b))
})
root.addEventListener('submit', event => {
  event.preventDefault()
  event.target.matches('.add') ? addFromFields() : saveForm(event.target)
})
root.addEventListener('input', event => {
  if (event.target.id === 'find') {
    query = event.target.value
    $('.note').hidden = true
    drawTable()
    say($('.count b').textContent)
  } else event.target.removeAttribute('aria-invalid')
})
root.addEventListener('change', event => {
  if (event.target.id !== 'per') return
  perPage = +event.target.value
  drawTable()
  say($('.count b').textContent)
})
for (const box of [nameBox, emailBox]) box.addEventListener('paste', event => {
  const text = event.clipboardData?.getData('text/plain') ?? ''
  if (plain(text.trim())) return
  const read = readList(text)
  if (!read.found.length && !/[\r\n\t;]/.test(text.trim())) return
  event.preventDefault()
  takeList(read, box, rest => box.setRangeText(rest, box.selectionStart, box.selectionEnd, 'end'))
})
root.addEventListener('pointerdown', event => {
  use()
  const win = event.target.closest('.win')
  if (win && event.pointerType === 'mouse' && !event.target.closest('button,input,select,label,.pad,.people') && !win.contains(root.activeElement?.closest('input,select,button'))) {
    event.preventDefault()
    focus(win.closest('[data-invite]') ? nameBox : $('button', win))
  }
})
root.addEventListener('keydown', event => {
  const { key, target } = event
  if (event.isComposing) return
  if (!['Tab', 'Shift', 'Escape'].includes(key)) use()
  if (target.matches('select') && isOpen(target)) return
  const veil = top()
  const stop = () => event.preventDefault()
  if (key === 'Tab' && veil && app.classList.contains('used')) {
    const all = $$('button,input,select,[tabindex="0"]', veil).filter(el => !el.disabled && el.tabIndex === 0 && el.checkVisibility())
    all.sort((a, b) => a.matches('.x') - b.matches('.x'))
    const next = all[all.indexOf(target) + (event.shiftKey ? -1 : 1)]
    if (!next) return   // past either end the keyboard goes on to the page
    stop()
    focus(next)
    if (next.matches('input')) next.select()
    return
  }
  if (key === 'Enter' && target.matches('form select')) { stop(); target.form.matches('.add') ? addFromFields() : saveForm(target.form); return }
  if (key === 'Escape') {
    const menu = $('.menu:not([hidden])'), form = target.closest('.edit-form')
    if (veil) { stop(); veil === invite ? leaveInvite() : veil.shut() }
    else if (menu) { stop(); const b = menu.previousElementSibling; closeMenus(); focus(b) }
    else if (form) { stop(); undoForm(form) }
    return
  }
  if (target.closest('.people')) {
    const n = $$('button', list).indexOf(target)
    if (key === 'Delete' || key === 'Backspace') { stop(); remove(n) }
    const to = { ArrowDown: n + 1, ArrowUp: n - 1, Home: 0, End: people.length - 1 }[key]
    if (to !== undefined) { stop(); reach(to) }
    return
  }
  const menu = target.closest('[data-menu]')?.nextElementSibling ?? target.closest('.menu')
  if (menu && (key === 'ArrowDown' || key === 'ArrowUp')) {
    stop()
    if (menu.hidden) openMenu(menu.previousElementSibling)
    const all = $$('button, a', menu), step = key === 'ArrowDown' ? 1 : -1, n = all.indexOf(target)
    focus(all[n < 0 ? (step > 0 ? 0 : all.length - 1) : (n + step + all.length) % all.length])
    return
  }
  if (target.matches('[role=tab]')) {
    const to = { ArrowRight: tab + 1, ArrowLeft: tab + 2, Home: 0, End: 2 }[key]
    if (to !== undefined) { stop(); pickTab(to % 3) }
  }
})
root.addEventListener('focusout', event => { if (event.relatedTarget && !event.relatedTarget.closest?.('.menu,[data-menu]')) closeMenus() })

// The play
root.host.story = {
  words: 'Invite your own team',
  begin: '#name',
  steps: [
    { name: 'Type a name', type: { '#name': 'Mira Sato', '#email': 'mira@example.com' }, wait: 500 },
    { name: 'Press Enter', key: 'Enter', wait: 1200 },
    { name: 'Paste a list', paste: 'Jonas Weber <jonas@example.com>\nPriya Nair <priya@example.com>\nTom Reilly <tom@example.com>\nLucia Romero <lucia@example.com>', wait: 2200 },
    { name: 'Send invites', press: '[data-send]', wait: 1600 },
  ],
  reset() {
    $$('.veil').forEach(veil => { if (veil !== invite) veil.remove() })
    users.splice(0, users.length, ...structuredClone(everyone))
    me = users[5]
    query = ''
    app.classList.remove('used')
    closeMenus()
    closeInvite()
    showUsers()
    invite.classList.remove('come')
    invite.hidden = false
    invite.inert = false
    page.inert = true
    changed()
  },
  quiet(on) {
    quiet = on
    if (on) say('')
  }
}
function tellUsers() {
  const invited = users.filter(u => !everyone.some(e => e.email === u.email)).map(u => u.name)
  document.dispatchEvent(new CustomEvent('pagerduty:invited', { detail: invited }))
}
const nameOf = u => `users/${u.name.toLowerCase().replaceAll(' ', '-')}`
const screenNow = () => !invite.hidden ? 'new' : $('.who') && everyone.some(e => e.email === shown.email) ? nameOf(shown) : 'users'
root.host.screens = {
  id: 'invite',
  names: ['new', 'users', ...everyone.map(nameOf)],
  now: screenNow,
  show(name) {
    if (name === screenNow()) return
    const was = quiet
    quiet = true
    if (name === 'new') openInvite($('[data-add]'))
    else {
      if (!invite.hidden) closeInvite()
      name === 'users' ? showUsers() : showUser(users.find(u => nameOf(u) === name))
    }
    quiet = was
  },
}
showUsers()

export {};
