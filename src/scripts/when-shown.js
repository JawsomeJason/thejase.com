// A browser may load a page ahead, before somebody asks for it. What moves, plays or changes the address waits here until the page is shown.
globalThis.whenShown = (start) => {
  if (document.prerendering) document.addEventListener("prerenderingchange", start, { once: true });
  else start();
};
