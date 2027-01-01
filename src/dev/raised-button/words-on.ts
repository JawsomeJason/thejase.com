/* How well the words on a button can be read, from the button as it stands on the page. A browser does not give the dots of a page to a script. So the surface and the shadows that it worked out are painted once more on a canvas, and the dots under the words are read there. */
type Dot = [number, number, number];
const linear = (v: number) => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
const brightness = ([r, g, b]: Dot) => 0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b);
export const contrast = (one: number, other: number) => (Math.max(one, other) + 0.05) / (Math.min(one, other) + 0.05);

interface Shadow { color: string; x: number; y: number; blur: number; spread: number; isInset: boolean }
export function shadowsOf(list: string): Shadow[] {
  if (list === "none") return [];
  return list.split(/,(?![^(]*\))/).map((layer) => {
    const lengths = layer.replace(/[\w-]+\([^)]*\)/, "").match(/-?[\d.]+(?:e-?\d+)?px/g)!.map(parseFloat);
    return { color: /[\w-]+\([^)]*\)/.exec(layer)![0], x: lengths[0]!, y: lengths[1]!, blur: lengths[2] ?? 0, spread: lengths[3] ?? 0, isInset: layer.includes("inset") };
  });
}

export function wordsOn(button: HTMLElement) {
  const view = button.ownerDocument.defaultView!, surface = view.getComputedStyle(button, "::before"), box = button.getBoundingClientRect();
  const wide = button.offsetWidth, high = button.offsetHeight, round = Math.min(parseFloat(surface.borderTopLeftRadius) || 0, high / 2, wide / 2);
  const canvas = Object.assign(document.createElement("canvas"), { width: wide, height: high }), pen = canvas.getContext("2d", { willReadFrequently: true })!;
  const words = view.document.createRange();
  words.selectNodeContents(button);
  const at = words.getBoundingClientRect(), left = Math.round(at.left - box.left), top = Math.round(at.top - box.top);
  const dotsOf = () => { const { data } = pen.getImageData(left, top, Math.max(1, Math.round(at.width)), Math.max(1, Math.round(at.height))); return Array.from({ length: data.length / 4 }, (_, i) => brightness([data[i * 4]!, data[i * 4 + 1]!, data[i * 4 + 2]!])); };
  pen.fillStyle = view.getComputedStyle(button).color;
  pen.fillRect(0, 0, wide, high);
  const ink = dotsOf()[0]!;
  pen.fillStyle = surface.backgroundColor;
  pen.fillRect(0, 0, wide, high);
  const plain = contrast(ink, dotsOf()[0]!), FAR = 4000;
  pen.beginPath();
  pen.roundRect(0, 0, wide, high, round);
  pen.clip();
  for (const { color, x, y, blur, spread } of shadowsOf(surface.boxShadow).filter(({ isInset }) => isInset).reverse()) {
    const inner = Math.max(0, round - spread);
    Object.assign(pen, { shadowColor: color, shadowBlur: blur, shadowOffsetX: x + FAR, shadowOffsetY: y, fillStyle: "#000" });
    pen.beginPath();
    pen.rect(-FAR - 200, -200, wide + 400, high + 400);
    if (wide > 2 * spread && high > 2 * spread) pen.roundRect(-FAR + spread, spread, wide - 2 * spread, high - 2 * spread, inner);
    pen.fill("evenodd");
  }
  return { worst: Math.min(...dotsOf().map((dot) => contrast(ink, dot))), plain };
}
