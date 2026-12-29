const calm = matchMedia("(prefers-reduced-motion: reduce)");
const main = document.querySelector(".thing-page > main");
const stage = main.querySelector(".stage");
const wait = (ms) => new Promise((done) => setTimeout(done, ms));

const inputOf = (selector) => stage.querySelector(selector);
const put = (input, value) => {
  input.value = value;
  input.dispatchEvent(new Event("input", { bubbles: true }));
};
const PLAYS = {
  knob() {
    const input = inputOf(".dial input");
    const from = Number(input.value);
    const turns = [15, 30, 45, 60, 75].map((by, at) => setTimeout(put, at * 330, input, (from + by) % 360));
    const stop = () => turns.forEach(clearTimeout);
    return { lasts: 2000, stop, back: () => { stop(); put(input, from); } };
  },
  bump() {
    const bump = inputOf(".bump");
    bump.open = true;
    return { lasts: 1200, back: () => { bump.open = false; } };
  },
  corner() {
    const input = inputOf(".corner input");
    const word = input.value;
    put(input, `${word} here`);
    return { lasts: 1200, back: () => put(input, word) };
  },
  menu() {
    // An open menu takes the focus, and it may not take it from somebody who is on the way through the list.
    if (document.activeElement !== document.body) return;
    const menu = inputOf(".pull-choices");
    menu.showPopover({ source: inputOf(".pull") });
    return { lasts: 1500, back: () => menu.hidePopover() };
  },
  frame() {
    const box = inputOf(".scrolls");
    box.scrollTo({ top: box.clientHeight * 0.45, behavior: "smooth" });
    return { lasts: 1100, back: () => box.scrollTo({ top: 0, behavior: "smooth" }) };
  },
  foil() {
    const card = inputOf(".foil-card");
    const point = (x, y) => {
      const box = card.getBoundingClientRect();
      card.dispatchEvent(new PointerEvent("pointermove", { clientX: box.x + box.width * x, clientY: box.y + box.height * y }));
    };
    point(1, 0.2);
    const across = setTimeout(point, 500, 0.1, 0.8);
    const stop = () => clearTimeout(across);
    return { lasts: 1200, stop, back: () => { stop(); point(0.6, 0.3); card.dispatchEvent(new PointerEvent("pointerleave")); } };
  },
  lcars() {
    const routines = [...stage.querySelectorAll(".lcars [type=radio]")];
    const chosen = routines.findIndex(({ checked }) => checked);
    routines[(chosen + 1) % routines.length].checked = true;
    return { lasts: 1200, back: () => { routines[chosen].checked = true; } };
  },
  film() {
    const film = inputOf(".small-film");
    film.querySelector(".film-play").click();
    return { lasts: 2400, back: () => { film.querySelector("video").pause(); film.classList.add("is-cover"); } };
  },
  color() {
    const input = inputOf(".tint input");
    const from = Number(input.value);
    const moves = Array.from({ length: 30 }, (_, at) => setTimeout(put, at * 50, input, from - (at + 1) * 5));
    const stop = () => moves.forEach(clearTimeout);
    return { lasts: 2200, stop, back: () => { stop(); put(input, from); } };
  },
  chat() {
    const plug = inputOf(".chat-plug");
    plug.click();
    // A press on the plug itself puts it back in already.
    const back = (pressed) => { if (pressed !== plug && plug.ariaChecked === "false") plug.click(); };
    return { lasts: 1400, stop: back, back };
  },
  strip() {
    const strip = inputOf(".next-strip");
    strip.classList.add("is-open");
    const back = () => strip.classList.remove("is-open");
    return { lasts: 1000, stop: back, back };
  },
};

if (!calm.matches) {
  let isHis = false, made;
  const take = (event) => {
    if (isHis || !event.isTrusted) return;
    isHis = true;
    // What the visitor presses stays as it looks. Pressed elsewhere, the thing goes back.
    if (stage.contains(event.target)) made?.stop?.(event.target);
    else made?.back();
  };
  for (const type of ["pointerdown", "keydown", "wheel"]) addEventListener(type, take, { passive: true, capture: true });
  setTimeout(async () => {
    if (isHis || document.hidden) return;
    made = PLAYS[main.dataset.thing]?.();
    if (!made) return;
    await wait(made.lasts);
    if (!isHis) made.back();
    isHis = true;
  }, 700);
}
