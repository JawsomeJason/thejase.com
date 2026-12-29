export function addCardPress(flow) {
  const { $$, view } = flow.stage

  let pressedAt = [0, 0]

  const dragged = event => Math.hypot(event.clientX - pressedAt[0], event.clientY - pressedAt[1]) > 4

  const beside = event => event.target.closest('.tile') && !event.target.closest('a, button')

  const mainLink = event => event.target.closest('.tile').querySelector('.cover')

  const lower = () => {
    for (const lifted of $$('.tile.lifted', view)) lifted.classList.remove('lifted')
  }

  function watchCards() {
    view.addEventListener('contextmenu', () => setTimeout(lower))
    view.addEventListener('mousedown', event => {
      if (event.target.matches('.cover') || (event.button === 1 && beside(event))) event.preventDefault()
    })
    view.addEventListener('auxclick', event => {
      if (event.button === 1 && beside(event) && !dragged(event)) open(mainLink(event).href, '_blank', 'noopener')
    })
    view.addEventListener('pointerdown', event => {
      pressedAt = [event.clientX, event.clientY]
      lower()
      const menu = event.button === 2 || (event.button === 0 && event.ctrlKey)
      if (menu && beside(event) && !String(getSelection())) event.target.closest('.tile').classList.add('lifted')
    })
    view.addEventListener('click', event => {
      if (!event.target.closest('.tile')) return
      if (event.detail && dragged(event)) return event.preventDefault()
      if (!beside(event)) return
      const link = mainLink(event)
      if (event.metaKey || event.ctrlKey || event.shiftKey) open(link.href, '_blank', 'noopener')
      else flow.visit(link.dataset.project)
    })
  }

  Object.assign(flow, { watchCards })
}
