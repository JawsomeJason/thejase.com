/**
 * The light on a sheet of paper beside a raised or pressed thing, worked out from its shape and not from the CSS.
 * It walks across the middle of one side. `a` is the distance to the outline in px, more than 0 outside. The side goes on without an end, which holds near its middle.
 */
const LAMP = { high: 220, size: 24, share: 0.36 };
const STEP = 0.05;

/** How high the sheet is at `a`: it swells up from the paper to the rim, and in a hollow from the floor to the rim. */
const curve = (t) => (Math.exp(3 * Math.min(1, Math.max(0, t))) - 1) / (Math.exp(3) - 1);
export const shapeOf = ({ high, rim }) => (high >= 0 ? (a) => high * curve(1 - a / rim) : (a) => (a >= 0 ? 0 : high * (1 - curve(1 + a / rim))));

/**
 * The light at each place of `at`, as a part of the light on flat paper there.
 * `out` is how far the lamp hangs outside of this side (below 0 over the thing), `along` how far to the side of its middle.
 */
export function lightAcross({ high, rim, out, along = 0, fade = 0.4, wide = 40, at }) {
  const heightAt = shapeOf({ high, rim }), { high: tall, size, share } = LAMP;
  return at.map((a) => {
    /* Swells up has a crisp rim: at the outline itself the slope belongs to the side that slopes. */
    const z = heightAt(a), slope = (heightAt(a + 0.01) - heightAt(a - 0.01)) / 0.02, up = 1 / Math.hypot(1, slope), aside = -slope * up;
    const horizon = [-1, 1].map((way) => {
      let most = way * -slope > 0 ? 0 : Math.abs(slope);   // the tangent of what hides the sky on this side
      for (let far = STEP; far < 60; far += far < 6 ? STEP : 0.5) most = Math.max(most, (heightAt(a + way * far) - z) / far);
      return most;
    });
    /* The part of the room that a place sees, weighted by its own slope. */
    const [back, ahead] = horizon.map((one) => Math.PI / 2 - Math.atan(one)), tilt = Math.atan2(aside, up);
    const open = (Math.sin(Math.min(Math.PI / 2, ahead - tilt)) + Math.sin(Math.min(Math.PI / 2, back + tilt))) / 2, sky = open / (1 - 0.8 * (1 - open));
    const to = [out - a, along, tall - z], whole = Math.hypot(...to), flat = Math.hypot(out - a, along, tall);
    const lands = Math.max(0, (to[0] * aside + to[2] * up) / whole) * (tall / whole) ** 2 * (whole / tall) ** (3 * (1 - fade));
    /* The lamp is a ball, and what stands before it hides a part of it. */
    const way = to[0] >= 0 ? 1 : 0, rises = Math.atan2(to[2], Math.abs(to[0])), half = Math.asin(size / whole);
    const seen = Math.min(1, Math.max(0, (rises - Math.atan(horizon[way])) / (2 * half) + 0.5));
    const lamp = share * lands * seen, all = 1 - share + share * (tall / flat) ** (3 * fade);
    return ((1 - share) * sky + lamp) / all;
  });
}
/** Light as a screen shows it, in levels of 255 less than the flat paper beside it. */
export const levels = (light, paper = 241) => paper * (1 - light ** 0.42);
