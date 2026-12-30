const MOST = 20;
const REST = 8;

const FRAGMENT = `precision highp float;
uniform vec2 size; uniform float dots; uniform vec3 paper; uniform float isOver; uniform vec3 lamp; uniform int count;
uniform vec4 box[${MOST}]; uniform vec4 form[${MOST}]; uniform vec4 cut[${MOST}]; uniform vec4 print[${MOST}];
const float SHOULDER = 28., FOOT = 30., CORE = 9., STEEP = .3;

float rounded(vec2 p, vec2 b, float r) { vec2 q = abs(p) - b + r; return min(max(q.x, q.y), 0.) + length(max(q, 0.)) - r; }
float swell(float x) { x = min(x, 1.); float y = x * x; return x * (1. + y * (-1. + y * (.6 - y / 7.))) / .457142857; }
float edge(float d, float scale, float foot, float round) {
  /* a shoulder that is wider than the corner is round would fold there */
  float a = min(SHOULDER * scale, max(round * 1.1, 12.)), b = FOOT * scale * abs(foot), c = CORE * scale;
  if (foot < 0.) { d += b; c = min(c, b); a = min(a, 11.); }
  float level = b / (a + b);
  float core = d < 0. ? .5 + .5 * swell(-d / c) : .5 - .5 * swell(d / c);
  float wide = d < 0. ? level + (1. - level) * swell(-d / a) : level * (1. - swell(d / b));
  return mix(wide, core, STEEP);
}
float distanceTo(vec4 box, float round, vec4 cut, vec2 p) {
  vec2 q = p - box.xy;
  float d = rounded(q, box.zw, round);
  if (cut.z > 0.) {
    vec2 e = vec2(d, -rounded(q - cut.xy, vec2(400.), cut.z)) + cut.w;
    d = min(max(e.x, e.y), 0.) + length(max(e, 0.)) - cut.w;
  }
  return d;
}
float height(vec2 p) {
  float sum = 0.;
  for (int i = 0; i < ${MOST}; i++) {
    if (i >= count) break;
    vec2 q = abs(p - box[i].xy) - box[i].zw;
    if (max(q.x, q.y) > max(0., FOOT * form[i].z * form[i].w)) continue;
    sum += form[i].y * edge(distanceTo(box[i], form[i].x, cut[i], p), form[i].z, form[i].w, form[i].x);
  }
  return sum;
}
void main() {
  vec2 p = vec2(gl_FragCoord.x, size.y - gl_FragCoord.y) / dots;
  vec2 slope = vec2(height(p + vec2(.5, 0.)) - height(p - vec2(.5, 0.)), height(p + vec2(0., .5)) - height(p - vec2(0., .5)));
  float light = dot(normalize(vec3(-slope, 1.)), lamp) / lamp.z - 1.;
  float grain = (fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) - .5) / 255.;
  float dark = .2 * (1. - exp(-max(-light, 0.) * 2.6)), bright = .9 * (1. - exp(-max(light, 0.) * 4.));
  vec3 ink = paper; float on = 0., matt = 0., low = 0., line = 0., solid = 0., open = 1.;
  for (int i = 0; i < ${MOST}; i++) {
    if (i >= count) break;
    float d = distanceTo(box[i], form[i].x, cut[i], p);
    float inside = smoothstep(.5, -.5, d * dots + (form[i].w < 0. ? .5 : 0.)) * clamp(distance(print[i].rgb, paper) * 12., 0., 1.);
    ink = mix(ink, print[i].rgb, step(on, inside) * step(.001, inside)); on = max(on, inside); if (form[i].w < 0.) { matt = max(matt, inside); low = max(low, inside * (1. - edge(d, form[i].z, form[i].w, form[i].x))); }
    if (print[i].a == 2.) { solid = max(solid, smoothstep(.5, -.5, d * dots)); open = smoothstep(.5, -.5, d); }
    line = max(line, step(print[i].a, 1.) * print[i].a * (1. - smoothstep(.5, 1.1, abs(d + .5))) * smoothstep(-.12, .3, -light));
  }
  float pale = dot(paper, vec3(.33));
  vec3 shade = mix(paper * vec3(.17, .21, .31), ink * .3, on), glow = mix(mix(paper, vec3(1.), .3 + .7 * pale * pale * pale), mix(ink, vec3(1.), .42), on);
  /* A color that runs down the slope keeps its hue on both sides, so it stays matt. */
  shade = mix(shade, ink * .46, matt); glow = mix(glow, pow(ink, vec3(.68)), matt); bright *= 1. - .2 * matt;
  dark += low * .2;
  dark = clamp(max(dark * (1. + on), line * .62) + grain, 0., 1.); bright = clamp(bright * open * (1. - .45 * isOver) + grain, 0., 1.);
  float cover = max(on, solid) * (1. - isOver);
  vec4 lit = vec4(shade * dark, dark) + vec4(ink * cover, cover) * (1. - dark);
  gl_FragColor = vec4(glow * bright, bright) + lit * (1. - bright);
}`;

const calm = matchMedia("(prefers-reduced-motion: reduce)");
const plain = matchMedia("(forced-colors: active)");
const surface = document.createElement("canvas");
let dots;
function follow() {
  dots = Math.min(devicePixelRatio, 2);
  matchMedia(`(resolution: ${devicePixelRatio}dppx)`).addEventListener("change", () => {
    follow();
    dispatchEvent(new Event("dots"));
  }, { once: true });
}
let gl, uniform;

const compiled = (type, text) => {
  const shader = gl.createShader(type);
  gl.shaderSource(shader, text);
  gl.compileShader(shader);
  return shader;
};
function start() {
  gl = surface.getContext("webgl", { preserveDrawingBuffer: true, antialias: false });
  if (!gl) return false;
  const program = gl.createProgram();
  gl.attachShader(program, compiled(gl.VERTEX_SHADER, "attribute vec2 at; void main() { gl_Position = vec4(at, 0, 1); }"));
  gl.attachShader(program, compiled(gl.FRAGMENT_SHADER, FRAGMENT));
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return console.error(gl.getShaderInfoLog(gl.getAttachedShaders(program)[1])), false;
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.enable(gl.SCISSOR_TEST);
  const places = {};
  uniform = (name) => (places[name] ??= gl.getUniformLocation(program, name));
  return true;
}

function spring(at, to, step) {
  if (!step || calm.matches) Object.assign(at, { now: to, speed: 0 });
  else {
    at.speed += ((to - at.now) * 190 - at.speed * 21) * step;
    at.now += at.speed * step;
    if (Math.abs(to - at.now) < 0.03 && Math.abs(at.speed) < 0.3) Object.assign(at, { now: to, speed: 0 });
  }
  return at.now !== to;
}

const inks = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
const inkOf = (color) => {
  inks.fillStyle = color;
  inks.fillRect(0, 0, 1, 1);
  return [...inks.getImageData(0, 0, 1, 1).data].slice(0, 3).map((part) => part / 255);
};
const scaleOf = (height) => Math.min(1.5, Math.max(0.45, Math.abs(height) / REST));
const radians = (angle) => ((parseFloat(angle) || 0) * Math.PI) / 180;

const FOOT = 30;   // as in the shader
const heightOf = (style) => Number(style.getPropertyValue("--thejase-formed-now"));
const mostOf = (style) => Number(style.getPropertyValue("--thejase-formed-most") || 1.6 * heightOf(style));
const footOf = (style) => Number(style.getPropertyValue("--thejase-formed-foot") || 1);
/** A length of the outline, which the browser gives as "12px", "40%" or "calc(40% + 12px)". */
const lengthOf = (said, whole) => (parseFloat(said.match(/-?[\d.]+(?=%)/)?.[0] ?? 0) / 100) * whole + parseFloat(said.match(/-?[\d.]+(?=px)/)?.[0] ?? 0) * (/- [\d.]+px/.test(said) ? -1 : 1);

function cutOf(style, w, h, round) {
  const across = lengthOf(style.getPropertyValue("--thejase-tiled-across"), w), down = lengthOf(style.getPropertyValue("--thejase-tiled-down"), h);
  if (!across || !down) return [0, 0, 0, 0];
  const gap = parseFloat(style.getPropertyValue("--thejase-tiled-gap") || style.getPropertyValue("--thejase-spacing-gutter")) || 0;
  return [Math.sign(across) * (w / 2 - Math.abs(across) + 400), Math.sign(down) * (h / 2 - Math.abs(down) + 400), round + gap, round];
}

function sheetOf(things, root) {
  const [first] = things;
  const isField = first.matches("input, textarea");
  const canvas = Object.assign(document.createElement("canvas"), { className: "formed-sheet" });
  canvas.setAttribute("aria-hidden", "true");
  const paper = canvas.getContext("2d");
  const shapes = things.map((node) => ({ node, now: NaN, speed: 0, isPulled: node.matches(":has(> .parallax)") }));
  let width, high, room, isOver, then, until, running = false;

  function measure() {
    const [w, h] = root ? [root.clientWidth, root.clientHeight] : [first.offsetWidth, first.offsetHeight];
    const styles = things.map((node) => getComputedStyle(node));
    isOver = !root && styles[0].getPropertyValue("--thejase-formed-over").trim() === "1";
    canvas.classList.toggle("is-over", isOver);
    room = Math.ceil(Math.max(...styles.map((style) => FOOT * footOf(style) * scaleOf(mostOf(style))))) + 2;
    width = Math.ceil(w + 2 * room);
    high = Math.ceil(h + 2 * room);
    const [left, top] = isField ? [first.offsetLeft, first.offsetTop] : [-first.clientLeft, -first.clientTop];
    Object.assign(canvas.style, { left: `${(root ? 0 : left) - room}px`, top: `${(root ? 0 : top) - room}px`, width: `${width}px`, height: `${high}px` });
    canvas.width = Math.round(width * dots);
    canvas.height = Math.round(high * dots);
    const all = root?.getBoundingClientRect();
    shapes.forEach((shape, at) => {
      const { node } = shape, style = styles[at];
      const [wide, tall] = [node.offsetWidth, node.offsetHeight];
      const said = style.borderTopLeftRadius;
      const box = node.getBoundingClientRect();
      shape.round = Math.min(said.includes("%") ? wide : parseFloat(said) || 0, wide / 2, tall / 2);
      shape.box = root ? [box.x + box.width / 2 - all.x + room, box.y + box.height / 2 - all.y + room, wide / 2, tall / 2] : [width / 2, high / 2, wide / 2, tall / 2];
      shape.cut = cutOf(style, wide, tall, shape.round);
      shape.foot = footOf(style) * (node.matches(".formed-inside") ? -1 : 1);   // the shader puts the foot of a negative one inside the outline
      shape.isSolid = style.getPropertyValue("--thejase-formed-color") !== "";
    });
  }

  function draw(step) {
    if (gl.isContextLost()) return false;
    let area = null;
    let moving = false;
    for (const shape of shapes) {
      const style = getComputedStyle(shape.node);
      const [before, printed] = [shape.now, shape.print];
      if (Number.isNaN(before)) shape.now = heightOf(style);
      if (spring(shape, heightOf(style), shape.isPulled ? 0 : step)) moving = true;
      shape.print = style.getPropertyValue("--thejase-formed-print");
      if (before === shape.now && printed === shape.print) continue;
      if (printed !== shape.print) {
        shape.ink = inkOf(shape.print);
        moving = true;
      }
      const [x, y, w, h] = shape.box;
      const own = [x - w - room, y - h - room, x + w + room, y + h + room];
      area = area ? own.map((side, i) => (i < 2 ? Math.min : Math.max)(side, area[i])) : own;
    }
    if (!step) area = [0, 0, width, high];
    if (area) paint(area);
    return moving;
  }

  function paint([left, top, right, bottom]) {
    const [w, h] = [canvas.width, canvas.height];
    if (surface.width < w || surface.height < h) Object.assign(surface, { width: Math.max(surface.width, w), height: Math.max(surface.height, h) });
    const x = Math.max(0, Math.floor(left * dots)), y = Math.max(0, Math.floor(top * dots));
    const wide = Math.min(w, Math.ceil(right * dots)) - x, tall = Math.min(h, Math.ceil(bottom * dots)) - y;
    if (wide <= 0 || tall <= 0) return;
    const each = (read) => new Float32Array(shapes.flatMap(read));
    const style = getComputedStyle(root ?? first);
    const turn = radians(style.getPropertyValue("--thejase-light-direction")) - (root ? 0 : radians(style.rotate));
    gl.viewport(0, 0, w, h);
    gl.scissor(x, h - y - tall, wide, tall);
    gl.uniform2f(uniform("size"), w, h);
    gl.uniform1f(uniform("dots"), dots);
    gl.uniform1f(uniform("isOver"), isOver ? 1 : 0);
    gl.uniform3fv(uniform("paper"), inkOf(style.getPropertyValue("--thejase-formed-sheet") || style.getPropertyValue("--thejase-color-background")));
    gl.uniform3f(uniform("lamp"), Math.sin(turn) * Math.SQRT1_2, -Math.cos(turn) * Math.SQRT1_2, Math.SQRT1_2);
    gl.uniform1i(uniform("count"), shapes.length);
    gl.uniform4fv(uniform("box"), each((s) => s.box));
    gl.uniform4fv(uniform("form"), each((s) => [s.round, s.now, scaleOf(s.now), s.foot]));
    gl.uniform4fv(uniform("cut"), each((s) => s.cut));
    gl.uniform4fv(uniform("print"), each((s) => [...s.ink, isField ? 1 : s.isSolid ? 2 : 0]));
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    paper.clearRect(x, y, wide, tall);
    paper.drawImage(surface, x, surface.height - h + y, wide, tall, x, y, wide, tall);
  }

  function frame(now) {
    const step = Math.min((now - then) / 1000, 1 / 30) || 1 / 120;
    then = now;
    if (draw(step) || now < until) requestAnimationFrame(frame);
    else running = false;
  }
  const wake = () => {
    until = performance.now() + 100;   // a hover can reach the style a frame after its event
    if (running) return;
    running = true;
    then = performance.now();
    requestAnimationFrame(frame);
  };
  const hand = root ?? first.closest("a, button") ?? first;
  for (const kind of ["pointerover", "pointerout", "focusin", "focusout", "pointerdown", "transitionrun"]) hand.addEventListener(kind, wake, { passive: true });
  for (const kind of ["pointerup", "pointercancel"]) addEventListener(kind, wake, { passive: true });
  addEventListener("lamp", ({ detail: near }) => {
    if (!near) return whenIdle(() => draw(0));
    if (!near.contains(first)) return;
    const { top, bottom } = canvas.getBoundingClientRect();
    if (bottom > 0 && top < innerHeight) draw(0);
  });
  addEventListener("pull", ({ detail }) => {
    if (shapes.some(({ node, isPulled }) => isPulled && detail.includes(node))) draw(1);
  });
  const again = () => {
    measure();
    draw(0);
  };
  addEventListener("dots", again);
  addEventListener("pageshow", wake);

  if (isField) first.after(canvas);
  else (root ?? first).append(canvas);
  const sizes = new ResizeObserver(again);
  for (const node of new Set([...(root ? [root] : []), ...things])) sizes.observe(node);
  again();
  for (const node of things) node.classList.add("is-drawn");
}

const isDrawn = (node) => getComputedStyle(node).getPropertyValue("--thejase-formed-drawn").trim() !== "0";
const whenIdle = (then) => (window.requestIdleCallback ?? setTimeout)(then);
/* Asking for the fonts makes the browser lay out the whole page, so that waits for the first paint too. */
const afterPaint = (then) => requestAnimationFrame(() => setTimeout(() => document.fonts.ready.then(then), 60));
const begin = () => {
  follow();
  const plainly = () => document.querySelectorAll(".formed:not(.is-drawn)").forEach((node) => node.classList.add("is-plain"));
  if (!start()) return plainly();
  const sheets = new Map();
  for (const root of document.querySelectorAll(".formed-together")) {
    const things = [...root.querySelectorAll(".formed")].filter((node) => isDrawn(node) && node.closest(".formed-together") === root && !node.parentElement.closest(".formed"));
    if (things.length) sheets.set(root, () => sheetOf(things, root));
  }
  for (const node of document.querySelectorAll(".formed")) {
    const isShared = [...sheets.keys()].some((root) => root !== node && root.contains(node) && root.matches(".formed-together") && !node.parentElement.closest(".formed"));
    if (!isShared && isDrawn(node) && heightOf(getComputedStyle(node))) sheets.set(node, () => sheetOf([node]));
  }
  const waiting = [...sheets.values()];
  const next = () => {
    if (!waiting.length) return;
    waiting.shift()();
    whenIdle(next);
  };
  surface.addEventListener("webglcontextlost", () => {
    waiting.length = 0;
    for (const sheet of document.querySelectorAll(".formed-sheet")) sheet.remove();
    for (const node of document.querySelectorAll(".is-drawn")) node.classList.remove("is-drawn");
    plainly();
  });
  next();
};
if (document.querySelector(".formed")) {
  if (plain.matches) plain.addEventListener("change", () => afterPaint(begin), { once: true });
  else afterPaint(begin);
}
