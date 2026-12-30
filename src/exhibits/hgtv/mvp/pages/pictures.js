const pictures = new Map()

export function fetchPictures(html) {
  for (const [, src] of html.matchAll(/<img src="([^"]+)"/g)) {
    if (pictures.has(src)) continue
    const picture = new Image()
    picture.src = src
    pictures.set(src, picture)
  }
}

export function whenNear(element, act) {
  const observer = new IntersectionObserver(([{ isIntersecting }]) => {
    if (!isIntersecting) return
    observer.disconnect()
    act()
  }, { rootMargin: "100%" })
  observer.observe(element)
}
