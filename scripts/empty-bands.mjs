/** Runs in a page: each band of its main part, over the whole width, in which nobody sees anything, from `most` px on. */
export function emptyBandsIn(most) {
  const main = document.querySelector("main"), whole = main.getBoundingClientRect(), seen = [];
  const see = ({ top, bottom, width, height }, what) => { if (width > 1 && height > 1) seen.push({ top: top + scrollY, bottom: bottom + scrollY, what }); };
  const words = document.createTreeWalker(main, NodeFilter.SHOW_TEXT), range = document.createRange();
  for (let text; (text = words.nextNode());) {
    if (!text.data.trim() || !text.parentElement.checkVisibility({ visibilityProperty: true, opacityProperty: true }) || text.parentElement.closest("style, script")) continue;
    range.selectNodeContents(text);
    for (const line of range.getClientRects()) see(line, text.data.trim().slice(0, 30));
  }
  for (const node of main.querySelectorAll("*")) {
    if (!node.checkVisibility({ visibilityProperty: true, opacityProperty: true })) continue;
    const { backgroundColor, backgroundImage, borderTopWidth, boxShadow } = getComputedStyle(node), hasGround = !/^(rgba\(.*, 0\)|transparent)$/.test(backgroundColor) || backgroundImage !== "none";
    if (node.matches("img, svg, video, canvas, iframe, input, button") || hasGround || borderTopWidth !== "0px" || boxShadow !== "none") see(node.getBoundingClientRect(), node.className?.toString().slice(0, 30) || node.localName);
  }
  const bands = [];
  let foot = whole.top + scrollY + parseFloat(getComputedStyle(main).paddingTop), above = "the top";
  for (const { top, bottom, what } of seen.sort((one, other) => one.top - other.top)) {
    if (top - foot > most) bands.push(`${Math.round(top - foot)} px between "${above}" and "${what}"`);
    if (bottom > foot) [foot, above] = [bottom, what];
  }
  return bands;
}
