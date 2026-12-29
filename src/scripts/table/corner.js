// Tells the card how large its tag is.
export function corner(card) {
  const tag = card.querySelector("div");
  const input = card.querySelector("input");
  new ResizeObserver(() => {
    card.style.setProperty("--_cut-inline", `${tag.offsetWidth}px`);
    card.style.setProperty("--_cut-block", `${tag.offsetHeight}px`);
  }).observe(tag);
  if (!CSS.supports("field-sizing: content")) input.addEventListener("input", () => { input.size = Math.max(3, input.value.length); });
  // The whole word is taken, so that typing puts a new one there.
  // select() takes the focus too, so it must not come after the next Tab.
  input.addEventListener("focus", () => setTimeout(() => document.activeElement === input && input.select()));
}
