import { icon } from '../components/icon.js'

export function addFilm(flow) {
  const { $, view, takeFocus } = flow.stage

  function play() {
    const film = $('video', view)
    if (film.paused) film.play().catch(() => {})
    else film.pause()
    $('.play', view).hidden = true
    $('.reel', view).hidden = false
    takeFocus($('.reel button', view))
  }

  function turnSound(_, button) {
    const film = $('video', view)
    film.muted = !film.muted
    button.setAttribute('aria-pressed', !film.muted)
    button.innerHTML = icon(film.muted ? 'silent' : 'sound')
  }

  const clock = s => `0:${String(Math.floor(s)).padStart(2, '0')}`

  function watchFilm() {
    for (const kind of ['play', 'pause', 'timeupdate', 'loadedmetadata'])
      view.addEventListener(
        kind,
        ({ target }) => {
          if (target.tagName !== 'VIDEO') return
          const button = $('.reel button', view),
            range = $('.reel input', view)
          button.innerHTML = icon(target.paused ? 'play' : 'pause', 'solid')
          button.setAttribute('aria-label', target.paused ? 'Play' : 'Pause')
          range.max = target.duration || 1
          range.value = target.currentTime
          range.setAttribute('aria-valuetext', clock(target.currentTime))
          $('.reel output', view).textContent = clock(target.currentTime)
          $('.reel > span', view).textContent = clock(target.duration || 0)
        },
        true,
      )
    new IntersectionObserver(([seen]) => {
      if (!seen.isIntersecting) $('video', view)?.pause()
    }).observe($('.stage'))
  }

  Object.assign(flow, { play, turnSound, watchFilm })
}
