import contact from "../scripts/contact.js?raw";
import early from "../scripts/early.js?raw";
import lastTile from "../scripts/last-tile.js?raw";
import header from "../scripts/header.js?raw";
import company from "../scripts/company.js?raw";
import move from "../scripts/move.js?raw";
import order from "../scripts/order.js?raw";
import turn from "../scripts/turn.js?raw";
import wall from "../scripts/wall.js?raw";

const holdStill =
  '{const{classList}=document.documentElement;classList.add("still");addEventListener("DOMContentLoaded",()=>requestAnimationFrame(()=>requestAnimationFrame(()=>classList.remove("still"))))}';

export const EARLY_SCRIPT = early;

/** Scripts that stand in the head, because the browser asks them how a page arrives before it paints. */
export const HEAD_SCRIPTS = {
  wall: [holdStill, order, turn, contact, wall, lastTile, move],
  company: [order, turn, company, header, move],
  contact: [order, turn, contact, header, move],
};
