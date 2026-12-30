// Moves `part`, { at, speed }, toward `goal` like a spring that never overshoots. Exact for any frame length.
// Returns false once it has settled.
function spring(part, goal, stiffness, ms) {
  const away = part.at - goal;
  const most = stiffness * Math.abs(away);
  const speed = part.speed * away < 0 ? Math.max(-most, Math.min(most, part.speed)) : part.speed;
  const push = speed + stiffness * away;
  const left = Math.exp(-stiffness * ms);
  part.at = goal + (away + push * ms) * left;
  part.speed = (speed - stiffness * push * ms) * left;
  const isMoving = Math.abs(part.at - goal) + Math.abs(part.speed) * 50 > 0.02;
  if (!isMoving) Object.assign(part, { at: goal, speed: 0 });
  return isMoving;
}

// Returns a function that starts a loop. It calls `draw` with the ms since the last frame until `draw` returns false.
function loop(draw) {
  let isRunning, last;
  const next = (now) => {
    const ms = Math.min(50, Math.max(0, now - last));
    last = now;
    isRunning = draw(ms);
    if (isRunning) requestAnimationFrame(next);
  };
  return () => {
    if (isRunning) return;
    isRunning = true;
    last = performance.now();
    requestAnimationFrame(next);
  };
}
