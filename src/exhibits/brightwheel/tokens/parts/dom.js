/* The elements of the window, and the helpers that write into them. */

export const root = document.querySelector(".tokens-editor");
export const dom = root.shadowRoot;
export const $ = (s) => dom.querySelector(s);
export const [
  win,
  code,
  sizer,
  rows,
  gutter,
  input,
  caret,
  marks,
  suggest,
  details,
  hover,
  quick,
  menu,
  map,
  live,
  phoneProbe,
] = [
  ".win",
  ".code",
  ".sizer",
  ".rows",
  ".gutter",
  "textarea",
  ".caret",
  ".marks",
  ".suggest",
  ".details",
  ".hover",
  ".quick",
  ".menu",
  ".map",
  ".live",
  ".phone-probe",
].map($);
export const mac = /Mac|iP(hone|ad|od)/.test(navigator.platform);
export const still = matchMedia("(prefers-reduced-motion: reduce)");
export const esc = (s) => String(s).replace(/[&<>"]/g, (c) => `&#${c.charCodeAt()};`);
export const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
export const px = (n) => `calc(var(--brightwheel-spacing)*${+n.toFixed(2)})`;
export const icon = (name, extra = "") => `<svg class="i ${extra}" aria-hidden="true"><use href="#${name}"/></svg>`;
export const isPhone = () => getComputedStyle(phoneProbe).display === "none";
export const sheet = $(".sheet");
export const playing = { quiet: false };
export const say = (words) => {
  live.textContent = "";
  if (!playing.quiet) setTimeout(() => (live.textContent = words), 30);
};
export const reveal = (item, box) => {
  const a = item.getBoundingClientRect(), b = box.getBoundingClientRect();
  if (a.top < b.top) box.scrollTop -= b.top - a.top;
  else if (a.bottom > b.bottom) box.scrollTop += a.bottom - b.bottom;
};
export const finder = $(".find");
