export const host = document.querySelector(".hunters-alley-marketplace");
export const root = host.shadowRoot;
export const app = root.querySelector(".app");
export const status = root.querySelector('[role="status"]');

export const start = () => ({ open: "", tab: 0, loved: new Set(), inCart: [], isCartOpen: false, notes: {}, drafts: {} });
export const state = start();
