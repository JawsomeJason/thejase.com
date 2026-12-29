import sheet from "./menus.css?inline";
import words from "./menus.json";

/* The menus open under the pointer, by key and by touch. menus.json has their entries.
   Without this script the page stands still. */
const WAIT = 140;
const BARS = { hgtv: ".tabs", "diy-network": ".cats", "cooking-channel": ".nav", "food-network": "nav", "travel-channel": ".nav" };
const plain = (words) => words.trim().toLowerCase().replaceAll("\u2019", "'");
const make = (tag, className, ...inside) => {
  const element = document.createElement(tag);
  if (className) element.className = className;
  element.append(...inside);
  return element;
};

const wake = (site, { kind, menus }) => {
  const root = site.shadowRoot;
  const page = root.querySelector("[inert]");
  const bar = root.querySelector(BARS[site.dataset.site]);
  root.append(make("style", "", sheet));
  page.removeAttribute("inert");
  page.style.position = "relative";

  const items = [...bar.children].flatMap((item) => {
    const name = Object.keys(menus).find((menu) => plain(menu) === plain(item.textContent));
    if (!name) return [];
    const button = make("button", "opens", ...item.childNodes);
    button.type = "button";
    item.append(button);
    item.classList.add("has-menu");
    return [{ item, button, menu: menus[name] }];
  });

  let timer;
  const soon = (what) => { clearTimeout(timer); timer = setTimeout(what, WAIT); };

  /* HGTV: the menu is the orange bar itself. Leave the tabs, and the bar goes back to the tab the page is on. */
  const asBar = () => {
    const sub = root.querySelector(".sub");
    const own = items.find(({ item }) => item.classList.contains("on"));
    sub.id = "sub";
    const show = (chosen) => {
      if (chosen.item.classList.contains("on")) return;
      for (const { item, button } of items) {
        item.classList.toggle("on", item === chosen.item);
        button.setAttribute("aria-expanded", item === chosen.item);
      }
      sub.replaceChildren(...chosen.menu.map((name) => make("b", "comes", name)));
    };
    for (const one of items) {
      one.button.setAttribute("aria-controls", "sub");
      one.button.setAttribute("aria-expanded", one === own);
      one.button.addEventListener("click", () => {
        clearTimeout(timer);
        one.button.focus({ preventScroll: true });   // Safari does not do it by itself
        show(one);
      });
      one.item.addEventListener("pointerenter", ({ pointerType }) => { if (pointerType === "mouse") soon(() => show(one)); });
    }
    for (const part of [bar, sub]) {
      part.addEventListener("pointerleave", ({ pointerType, relatedTarget }) => {
        if (pointerType === "mouse" && !bar.contains(relatedTarget) && !sub.contains(relatedTarget)) { clearTimeout(timer); timer = setTimeout(() => show(own), 500); }
      });
      part.addEventListener("pointerenter", () => clearTimeout(timer));
    }
  };

  const asFlyouts = () => {
    const fly = make("div", `fly ${site.dataset.site}`);
    fly.id = "fly";
    fly.hidden = true;
    let open = null;
    const close = (focus) => {
      if (!open) return;
      open.item.classList.remove("open");
      open.button.setAttribute("aria-expanded", "false");
      if (focus) open.button.focus({ preventScroll: true });
      open = null;
      fly.hidden = true;
    };
    const show = (one) => {
      if (open === one) return;
      close();
      open = one;
      one.item.classList.add("open");
      one.button.setAttribute("aria-expanded", "true");
      fly.replaceChildren(...one.menu.flatMap(([title, names]) => [
        ...(title ? [make("h3", "", title)] : []),
        make("ul", names.length > 4 ? "split" : "", ...names.map((name) => make("li", "", name))),
      ]));
      /* The bar cuts off what hangs out of it, so the menu hangs from the page. Its place is measured, because an old site may be drawn larger than it was. */
      page.append(fly);
      fly.style.left = fly.style.top = "0px";
      fly.hidden = false;
      const from = fly.getBoundingClientRect();
      const scale = from.width / fly.offsetWidth || 1;
      const at = one.item.getBoundingClientRect();
      const all = page.getBoundingClientRect();
      fly.style.left = `${Math.max(Math.min(at.left - from.left, all.right - from.left - from.width - 4 * scale), 4 * scale) / scale}px`;
      fly.style.top = `${(at.bottom - from.top) / scale}px`;
    };
    for (const one of items) {
      one.button.setAttribute("aria-expanded", "false");
      one.button.setAttribute("aria-controls", "fly");
      let byPointer = false;
      one.item.addEventListener("pointerenter", ({ pointerType }) => {
        if (pointerType !== "mouse") return;
        byPointer = true;
        soon(() => show(one));
      });
      one.item.addEventListener("pointerleave", ({ pointerType }) => { byPointer = false; if (pointerType === "mouse") soon(() => close()); });
      one.button.addEventListener("click", () => {
        clearTimeout(timer);
        one.button.focus({ preventScroll: true });
        if (open === one && !byPointer) close();
        else show(one);
      });
    }
    fly.addEventListener("pointerenter", () => clearTimeout(timer));
    fly.addEventListener("pointerleave", ({ pointerType }) => { if (pointerType === "mouse") soon(() => close()); });
    root.addEventListener("keydown", (event) => {
      if (event.key !== "Escape" || !open) return;
      event.preventDefault();
      close(true);
    });
    document.addEventListener("pointerdown", (event) => { if (open && !event.composedPath().includes(fly) && !event.composedPath().includes(open.item)) close(); });
    bar.addEventListener("focusout", ({ relatedTarget }) => { if (relatedTarget && !bar.contains(relatedTarget)) close(); });
  };

  bar.addEventListener("keydown", (event) => {
    const at = items.findIndex(({ button }) => button === event.target);
    const to = { ArrowRight: at + 1, ArrowLeft: at - 1, Home: 0, End: items.length - 1 }[event.key];
    if (at < 0 || to === undefined) return;
    event.preventDefault();
    items.at(to % items.length).button.focus({ preventScroll: true });
  });
  if (kind === "bar") asBar();
  else asFlyouts();
};

const menus = words;
for (const site of document.querySelectorAll(".slot.old > [data-site]")) if (menus[site.dataset.site] && site.shadowRoot) wake(site, menus[site.dataset.site]);
