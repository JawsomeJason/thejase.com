import { PROJECTS } from '../data/projects.js'

const nameOf = ({ page, id }) => (page === 'discover' ? page : page === 'pledge' ? `${id}/pledge` : id)

export function addStory(flow) {
  const { now, startOver } = flow.state
  const { $, isQuiet, root, jumpToTop, setQuiet, showInside, view } = flow.stage

  function tell({ first, next, ...story }) {
    const follow = () => {
      const target = isQuiet() && next(now)
      if (target) showInside($(target, view))
    }
    new MutationObserver(follow).observe(view, { childList: true })
    view.addEventListener('change', follow)

    root.host.story = {
      ...story,
      quiet: setQuiet,
      reset() {
        const was = isQuiet()
        setQuiet(true)
        flow.stopSending()
        startOver(first)
        flow.clearSearch()
        flow.show(now.page)
        view.classList.remove('moved')
        jumpToTop()
        setQuiet(was)
      },
    }
  }

  function offer(id) {
    const names = [...PROJECTS.flatMap(p => [p.id, `${p.id}/pledge`]), 'discover']
    const first = nameOf(now)
    root.host.screens = {
      id,
      names: [first, ...names.filter(name => name !== first)],
      now: () => nameOf(now),
      show(name) {
        if (name === nameOf(now)) return
        const [project, page = 'project'] = name.split('/'), was = isQuiet()
        setQuiet(true)
        if (name === 'discover') flow.show('discover', { words: '', cat: '' })
        else flow.show(page, { id: project, ...(page === 'pledge' && { step: 'rewards' }) })
        setQuiet(was)
      },
    }
  }

  Object.assign(flow, { tell, offer })
}
