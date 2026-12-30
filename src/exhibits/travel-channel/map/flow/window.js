export const host = document.querySelector(".travel-channel-map");

const find = (selector) => host.shadowRoot.querySelector(selector);

export const parts = {
  view: find(".view"),
  main: find("[data-page]"),
};

export const wait = { playing: false };
