const ARROWS = { ArrowUp: 0, ArrowRight: 90, ArrowDown: 180, ArrowLeft: 270 };

// Press, pull toward a choice and let go. Or press once, point, and press again. Or use the arrow keys.
export function pullMenu(button) {
  const menu = document.getElementById(button.getAttribute("popovertarget"));
  const items = [...menu.querySelectorAll("[role=menuitem]")];
  const step = 360 / items.length;
  const now = () => items.indexOf(document.activeElement);
  let aim = 0;
  const point = (index) => {
    const item = items[(index + items.length) % items.length];
    aim += (((items.indexOf(item) * step - aim) % 360) + 540) % 360 - 180;
    menu.style.setProperty("--_aim", `${aim}deg`);
    item.focus({ preventScroll: true });
  };
  const letGo = () => { if (now() >= 0) menu.focus({ preventScroll: true }); };
  const where = ({ clientX, clientY }) => {
    const box = (menu.matches(":popover-open") ? menu : button).getBoundingClientRect();
    const x = clientX - box.x - box.width / 2;
    const y = clientY - box.y - box.height / 2;
    return { far: Math.hypot(x, y), index: Math.round((Math.atan2(x, -y) * 180) / Math.PI / step) };
  };
  const hole = () => menu.offsetWidth * 0.2;
  for (const item of items) item.tabIndex = -1;
  menu.tabIndex = -1;

  let pulling = false;
  button.addEventListener("pointerdown", (event) => {
    pulling = false;
    if (!event.button) button.setPointerCapture(event.pointerId);
  });
  button.addEventListener("pointermove", (event) => {
    if (!button.hasPointerCapture(event.pointerId)) return;
    const { far, index } = where(event);
    if (!pulling && far > button.offsetWidth * 0.35 && !menu.matches(":popover-open")) {
      pulling = true;
      menu.showPopover({ source: button });
    }
    if (pulling) far > hole() ? point(index) : letGo();
  });
  button.addEventListener("pointerup", (event) => { if (pulling && where(event).far > hole()) document.activeElement.click(); });
  button.addEventListener("pointercancel", () => { if (pulling) menu.hidePopover(); });
  button.addEventListener("click", (event) => { if (pulling && event.detail) event.preventDefault(); });

  menu.addEventListener("pointermove", (event) => {
    const { far, index } = where(event);
    far > hole() ? point(index) : letGo();
  });
  menu.addEventListener("click", (event) => {
    if (event.target !== menu) return;
    const { far, index } = where(event);
    if (far <= hole()) return menu.hidePopover();
    point(index);
    document.activeElement.click();
  });

  // An arrow points in its own direction first, and then walks round.
  let lastKey, way = 1;
  menu.addEventListener("toggle", ({ newState }) => {
    lastKey = undefined;
    way = 1;
    if (newState === "open" && now() < 0) menu.focus({ preventScroll: true });
  });
  menu.addEventListener("keydown", (event) => {
    if (event.key === "Tab") menu.hidePopover();
    const goal = ARROWS[event.key];
    if (goal === undefined) return;
    event.preventDefault();
    const near = (index) => Math.cos(((index * step - goal) * Math.PI) / 180);
    const at = now();
    if (at < 0) point(Math.round(goal / step));
    else {
      const gain = near(at + 1) - near(at - 1);
      if (event.key !== lastKey && Math.abs(gain) > 0.01) way = Math.sign(gain);
      point(at + way);
    }
    lastKey = event.key;
  });

  const letter = { size: 0.85, turned: 0, flipped: 0 };
  const CHOICES = {
    bigger: () => { letter.size = Math.min(1.25, letter.size + 0.2); },
    smaller: () => { letter.size = Math.max(0.45, letter.size - 0.2); },
    right: () => { letter.turned += 45; },
    left: () => { letter.turned -= 45; },
    flip: () => { letter.flipped += 180; },
    invert: () => { button.classList.toggle("is-inverted"); },
  };
  for (const item of items) {
    item.addEventListener("click", () => {
      CHOICES[item.value]();
      button.style.setProperty("--_size", letter.size);
      button.style.setProperty("--_turned", `${letter.turned}deg`);
      button.style.setProperty("--_flipped", `${letter.flipped}deg`);
      menu.hidePopover();
    });
  }
}
