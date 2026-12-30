// Follows one pointer from press to release. `move` gets the distance in px, and `end` also the speed in px per ms.
// Return false from `start` to ignore a press.
function onDrag(handle, { start, move, end }) {
  let drag;
  handle.addEventListener("pointerdown", (event) => {
    if (drag || event.button || !event.isPrimary || start?.(event) === false) return;
    handle.setPointerCapture(event.pointerId);
    drag = { id: event.pointerId, trail: [event] };
  });
  handle.addEventListener("pointermove", (event) => {
    if (event.pointerId !== drag?.id) return;
    drag.trail.push(event);
    const [first] = drag.trail;
    move({ x: event.clientX - first.clientX, y: event.clientY - first.clientY }, event);
  });
  for (const type of ["pointerup", "pointercancel", "lostpointercapture"])
    handle.addEventListener(type, (event) => {
      if (event.pointerId !== drag?.id) return;
      const { trail } = drag;
      drag = undefined;
      const [first, last] = [trail[0], trail.at(-1)];
      const recent = trail.find(({ timeStamp }) => event.timeStamp - timeStamp < 80) ?? last;
      const ms = Math.max(8, event.timeStamp - recent.timeStamp);
      end({
        x: last.clientX - first.clientX,
        y: last.clientY - first.clientY,
        speedX: (last.clientX - recent.clientX) / ms,
        speedY: (last.clientY - recent.clientY) / ms,
        isCanceled: type !== "pointerup",
      });
    });
}
