/** A plain weave, drawn by a rule. Pure: the same numbers give the same cloth. Returns how much light each dot sends back, from 0 to 1, as a square tile without a seam.
 *  pitch   from thread to thread, in dots. warp is a little wider than weft, as in the linen of the photograph
 *  uneven  how much the distance and the thickness of the threads vary, as a part of the pitch
 *  depth   how dark a pore is: 0 is a flat sheet, 1 is black */
export function weave({ size, pitch, uneven = 0.12, depth = 0.4, seed = 7 }) {
  let state = seed * 7919 + 1;
  const random = () => { state = (state + 0x6d2b79f5) | 0; let t = Math.imul(state ^ (state >>> 15), 1 | state); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const bell = () => (random() + random() + random() + random() - 2) * 1.73;
  /* An even number of threads, so that over and under meet at the seam. Each thread bends and swells along its way. */
  const threads = (step) => {
    const count = 2 * Math.max(2, Math.round(size / step / 2)), half = size / count / 2, gaps = Array.from({ length: count }, () => Math.max(0.55, 1 + uneven * bell())), all = gaps.reduce((sum, gap) => sum + gap, 0);
    let at = 0;
    const each = gaps.map((gap) => {
      const middle = ((at + gap / 2) * size) / all, thick = Math.max(0.6, 1 + 1.3 * uneven * bell()), tone = 1 + 0.6 * uneven * bell(), waves = [1, 2, 3, 5, 9].map((n) => [n, bell() * uneven, random() * 6.283]);
      at += gap;
      const way = Float32Array.from({ length: size }, (_, along) => waves.reduce((sum, [n, high, from]) => sum + high * Math.sin((6.283 * n * along) / size + from), 0));
      return { tone, at: way.map((w) => middle + 0.5 * w * half), wide: way.map((w) => 0.93 * thick * (1 + 0.25 * w) * half) };
    });
    /* For each dot across, the threads that can be the nearest one. */
    const near = Array.from({ length: size }, (_, x) => each.map((thread, i) => [i, Math.min(Math.abs(x - thread.at[0]), size - Math.abs(x - thread.at[0]))]).sort((one, other) => one[1] - other[1]).slice(0, 3).map(([i]) => i));
    return { each, half, near };
  };
  const warp = threads(pitch * 1.08), weft = threads(pitch * 0.94), light = new Float32Array(size * size), lie = [0, 0], far = [0, 0];
  const nearest = ({ each, near }, x, along, k) => { far[k] = 1e9; for (const i of near[x]) { let away = Math.abs(x + 0.5 - each[i].at[along]); away = Math.min(away, size - away); if (away < far[k]) { far[k] = away; lie[k] = i; } } };
  const around = (away, wide) => { const t = away / wide; return t < 1 ? Math.sqrt(1 - t * t) : 0; };   // the round side of a thread
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    nearest(warp, x, y, 0);
    nearest(weft, y, x, 1);
    const one = warp.each[lie[0]], other = weft.each[lie[1]], up = (lie[0] + lie[1]) % 2 ? 0.38 : -0.38;
    const a = around(far[0], one.wide[y]) * (0.62 + up * Math.cos((Math.PI / 2) * Math.min(1, far[1] / weft.half))), b = around(far[1], other.wide[x]) * (0.62 - up * Math.cos((Math.PI / 2) * Math.min(1, far[0] / warp.half)));
    const tone = a > b ? one.tone : other.tone, fibre = 1 + 0.5 * uneven * (random() - 0.5);
    light[y * size + x] = Math.min(1, Math.max(0, 1 - depth * (1 - Math.min(1, Math.max(a, b) * 1.12) ** 0.8) - 0.5 * depth * (1 - Math.min(1, tone * fibre))));
  }
  return light;
}
