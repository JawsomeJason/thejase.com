// A slider that turns round. By key it goes from the last mark on to the first, and a hand turns it by how far it went round, so it never jumps to where it was taken.
export function knob(label) {
  const input = label.querySelector("input");
  const face = label.querySelector("span");
  const step = Number(input.step);
  const set = (degrees) => {
    const value = ((Math.round(degrees / step) * step) % 360 + 360) % 360;
    if (value === Number(input.value)) return;
    input.value = value;
    input.dispatchEvent(new Event("input", { bubbles: true }));
  };
  input.addEventListener("keydown", (event) => {
    const way = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[event.key];
    if (!way) return;
    event.preventDefault();
    set(Number(input.value) + way * step);
  });

  let last, free;
  const angleOf = ({ clientX, clientY }) => {
    const box = face.getBoundingClientRect();
    return (Math.atan2(clientX - box.x - box.width / 2, box.y + box.height / 2 - clientY) * 180) / Math.PI;
  };
  face.addEventListener("pointerdown", (event) => {
    if (event.button) return;
    face.setPointerCapture(event.pointerId);
    last = angleOf(event);
    free = Number(input.value);
  });
  face.addEventListener("pointermove", (event) => {
    if (!face.hasPointerCapture(event.pointerId)) return;
    const now = angleOf(event);
    free += (((now - last) % 360) + 540) % 360 - 180;
    last = now;
    set(free);
  });
}
