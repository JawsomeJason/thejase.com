const EDGE_PX = 5;
const STEEPEST_DEGREES = 5;
const RISE_PX = 4;

export const cornerMove = ({ width, height }, degrees, eye) => {
  const [sin, cos] = [Math.sin((degrees * Math.PI) / 180), Math.cos((degrees * Math.PI) / 180)];
  const moves = [[1, 1], [1, -1], [-1, 1], [-1, -1]].flatMap(([right, down]) => {
    const [x, y] = [(right * width) / 2, (down * height) / 2];
    const size = 1 / (1 + (y * sin + x * sin * cos) / eye);
    return [Math.abs(x * cos * size - x), Math.abs((y * cos - x * sin * sin) * size - y)];
  });
  return Math.max(...moves);
};

export const leanFor = (box, eye, more) => {
  let [low, high] = [0, STEEPEST_DEGREES * more];
  if (cornerMove(box, high, eye) <= EDGE_PX * more) return high;
  for (let i = 0; i < 20; i++) {
    const middle = (low + high) / 2;
    if (cornerMove(box, middle, eye) > EDGE_PX * more) high = middle;
    else low = middle;
  }
  return low;
};

export const riseFor = ({ width, height }, more) => (2 * RISE_PX * more) / Math.max(width, height);
