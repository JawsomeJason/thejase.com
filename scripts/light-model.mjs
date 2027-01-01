const DOME = { half: 16, high: 110, size: 150, share: 0.36, fade: 0.4, power: 0.42 * 1.8 * 1.14, lowest: 1.963 };
const domeAt = (t) => Math.log(1 + 12 * (1 - (Math.sqrt((1 - Math.min(1, Math.max(0, t))) ** 2 + 0.0625) - 0.25) / 0.7808)) / 2.5649;
export function domeAcross({ rises, slant, along = 0, at }) {
  const long = Math.hypot(slant, along), less = long > DOME.lowest ? DOME.lowest / long : 1, out = slant * less * DOME.high - DOME.half, aside = along * less * DOME.high;
  const heightAt = (a) => rises * domeAt(-Math.max(a, -2 * DOME.half - a) / DOME.half), P = Math.PI / 2;
  return at.map((a) => {
    const step = a > 0 ? 0.02 : -0.02, z = heightAt(a), slope = (heightAt(a + step) - z) / step, up = 1 / Math.hypot(1, slope), tilt = Math.atan2(-slope * up, up);
    const horizon = [-1, 1].map((way) => { let most = Math.max(way * slope, 0); for (let far = 0.05; far < 45; far += far < 6 ? 0.05 : 0.5) most = Math.max(most, (heightAt(a + way * far) - z) / far); return Math.atan(most); });
    const open = (Math.sin(Math.min(P, P - horizon[1] - tilt)) + Math.sin(Math.min(P, P - horizon[0] + tilt))) / 2, sky = open / (1 - 0.8 * (1 - open));
    const to = [out - a, aside, DOME.high - z], whole = Math.hypot(...to), flat = Math.hypot(out - a, aside, DOME.high);
    const lands = Math.max(0, (to[0] * -slope * up + to[2] * up) / whole) * (DOME.high / whole) ** 2 * (whole / DOME.high) ** (3 * (1 - DOME.fade));
    let seen = 1;
    for (let run = 0.1, reach = Math.hypot(to[0], to[1]); run < Math.min(60, reach); run += 0.1) { const part = run / reach, x = Math.min(1, Math.max(0, ((z + to[2] * part - heightAt(a + to[0] * part)) / (DOME.size * part) + 1) / 2)); seen = Math.min(seen, x * x * (3 - 2 * x)); }
    return (((1 - DOME.share) * sky + DOME.share * lands * seen) / (1 - DOME.share + DOME.share * (DOME.high / flat) ** (3 * DOME.fade))) ** DOME.power;
  });
}
