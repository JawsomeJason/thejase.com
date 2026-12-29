import { fileOf } from "../files.js"
export const picture = (name) => fileOf(name);

const fetched = new Map();

export function fetchPictures(markup) {
  for (const [, source] of markup.matchAll(/<img src="([^"]+)"/g)) {
    if (fetched.has(source)) continue;
    const image = new Image();
    image.src = source;
    fetched.set(source, image);
  }
}

export function whenNear(element, act) {
  const observer = new IntersectionObserver(([{ isIntersecting }]) => {
    if (!isIntersecting) return;
    observer.disconnect();
    act();
  }, { rootMargin: "100%" });
  observer.observe(element);
}
