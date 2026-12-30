const REACH = 0.85;
const degrees = Math.PI / 180;

// The light on the foil comes from the lamp. A hand on the foil has it for as long as it is there, and gives it back without a jump.
export function foil(card, calm) {
  let at = [-0.6, -0.6], near = 0;
  let goal, wanted = 0, frame, then;
  let isHis = false, apart = [0, 0];
  const { style } = card.closest(".sticker");
  const draw = () => {
    style.setProperty("--_light-x", at[0].toFixed(4));
    style.setProperty("--_light-y", at[1].toFixed(4));
    style.setProperty("--_near", near.toFixed(4));
  };
  const follow = (now) => {
    const share = calm.matches ? 1 : 1 - Math.exp(Math.min(0, then - now) / 70);
    then = now;
    at = at.map((from, i) => from + (goal[i] - from) * share);
    near += (wanted - near) * share;
    draw();
    const rests = Math.abs(goal[0] - at[0]) + Math.abs(goal[1] - at[1]) + Math.abs(wanted - near) < 0.005;
    frame = rests ? undefined : requestAnimationFrame(follow);
  };
  const byHand = (x, y, lean = 1) => {
    isHis = true;
    goal = [x, y].map((n) => Math.max(-1, Math.min(1, n)));
    wanted = lean;
    if (frame) return;
    then = performance.now();
    frame = requestAnimationFrame(follow);
  };
  card.addEventListener("pointermove", ({ clientX, clientY }) => {
    const box = card.getBoundingClientRect();
    byHand(((clientX - box.x) / box.width) * 2 - 1, ((clientY - box.y) / box.height) * 2 - 1);
  });
  for (const event of ["pointerleave", "blur"]) card.addEventListener(event, () => { if (isHis) byHand(...(goal ?? at), 0); });
  card.addEventListener("keydown", (event) => {
    const way = { ArrowLeft: [-0.3, 0], ArrowRight: [0.3, 0], ArrowUp: [0, -0.3], ArrowDown: [0, 0.3] }[event.key];
    if (!way) return;
    event.preventDefault();
    const [x, y] = isHis ? goal : at;
    byHand(x + way[0], y + way[1]);
  });

  const under = (angle) => [Math.sin(angle * degrees) * REACH, -Math.cos(angle * degrees) * REACH];
  return {
    /** Called for each frame of the lamp. `lit` says how straight the light falls on the foil, from 0 to 1. */
    shine(angle, lit) {
      if (isHis) return;
      apart = apart.map((way) => (Math.abs(way) < 0.004 ? 0 : way * 0.85));
      at = under(angle).map((n, i) => n + apart[i]);
      near = lit;
      draw();
    },
    giveBack(angle) {
      if (!isHis) return;
      cancelAnimationFrame(frame);
      frame = undefined;
      isHis = false;
      apart = under(angle).map((n, i) => at[i] - n);
    },
  };
}
