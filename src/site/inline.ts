import contact from "../scripts/contact.js?raw";

/** Scripts that stand in the head, because the browser asks them how a page arrives before it paints. */
export const HEAD_SCRIPTS = {
  contact: [contact],
};
