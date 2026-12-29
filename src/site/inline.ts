import contact from "../scripts/contact.js?raw";
import early from "../scripts/early.js?raw";
import header from "../scripts/header.js?raw";
import company from "../scripts/company.js?raw";
import order from "../scripts/order.js?raw";
import turn from "../scripts/turn.js?raw";
import wall from "../scripts/wall.js?raw";

export const EARLY_SCRIPT = early;

/** Scripts that stand in the head, because the browser asks them how a page arrives before it paints. */
export const HEAD_SCRIPTS = {
  wall: [order, turn, wall],
  company: [order, turn, company, header],
  contact: [order, turn, contact, header],
};
