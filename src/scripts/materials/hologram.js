/* hologram: a black word with a hologram under its surface. Colored flashes slide through the letters when the light moves.
   Use:  <em><span class="word-ink">want</span></em>, on one line, with --thejase-ink: hologram on the em. hologram-ink.css has the options, and it needs contract.css. Then give the span to the script:
         const moveLight = hologram(word), then moveLight(x, y) whenever the light moves: how far it is to the right of the middle of the word and below it, in halves of the window.
         The word may change. A text-transform is not seen, so write capitals as capitals. */

/** The font size, in px, that all lengths of the look are meant for. */
const LOOK_SIZE = 92;
/** The look asks for the distance to the edge of a letter up to here. */
const FARTHEST = 7;
/** Italic letters hang over the box of the word, so the canvas is larger on each side. In em. */
const MARGIN = 0.22;
/** In a small word the pattern stops to shrink, or nobody would see it. */
const zoomOf = (fontSize) => Math.max(fontSize / LOOK_SIZE, 0.5);

/* The look. The graphics card runs this for each pixel. */
const LOOK = `#version 300 es
precision highp float;
uniform sampler2D letters;   // see drawLetters
uniform vec2 size, light;
uniform float zoom, shine, depth, grain;
in vec2 place;               // from 0 to 1 over the canvas
out vec4 color;

float bell(float x, float width) { return exp(-x * x / (width * width)); }
float ripple(float x, float length) { float wave = .5 + .5 * cos(x / length * 6.2831853); return wave * wave; }
float chance(vec2 cell) { vec3 q = fract(vec3(cell.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float fromEdge(vec2 p) { return texture(letters, p * zoom / size).g * float(${FARTHEST}); }

/* From t = 0 to 1: blue, green, red, with white in the middle. Black before and after. */
vec3 spectrum(float t) {
  vec3 hues = vec3(bell(t - .84, .17) + .35 * bell(t - .04, .1), bell(t - .53, .17), bell(t - .22, .16));
  return hues * smoothstep(-.06, .06, t) * smoothstep(-1.06, -.94, -t) + vec3(1.1, 1.07, 1.05) * bell(t - .5, .13);
}

/* Soft round spots, one somewhere in each cell of a grid. A spot reaches over its cell, so each pixel adds up the nine cells around it.
   A spectrum crosses each spot in a direction of its own. The light pushes it on by \`push\`, and a dark pause of 2.6 follows before the next one. */
vec3 flashes(vec2 p, float cell, float seed, vec2 push) {
  vec3 sum = vec3(0);
  for (int i = 0; i < 9; i++) {
    vec2 id = floor(p / cell) + vec2(i % 3, i / 3) - 1.;
    vec2 random = vec2(chance(id + seed), chance(id + seed + 71.7));
    vec2 fromSpot = p - (id + .2 + .6 * random) * cell;
    float angle = chance(id + seed + 7.) * 6.2831853;
    vec2 direction = vec2(cos(angle), sin(angle));
    float across = dot(fromSpot, direction) / (cell * .75);
    float pushed = dot(light, push * (.7 + .6 * random.yx) * sign(direction + .001));
    sum += bell(length(fromSpot), cell * .447) * spectrum(mod(across + pushed + random.x * 3.6, 3.6) - .4);
  }
  return sum;
}

void main() {
  float letter = texture(letters, place).a;
  if (letter == 0.) discard;
  vec2 p = place * size / zoom;

  /* Two patterns lie under the surface, one deep and one near. The deep one slides farther, and that is what looks like depth. */
  vec2 deep = p - light * 90. * depth, near = p - light * 34. * depth;
  vec3 deepFlashes = flashes(deep, 25., 3., vec2(7, 5));
  vec3 nearFlashes = flashes(near, 33., 41., vec2(-5, 6)) * .56;

  /* Fine dark lines: rings around points near the foot of the word, and waves. */
  deepFlashes *= mix(1., ripple(length(vec2(mod(deep.x, 90.) - 45., deep.y - 96.)), 3.4), .84 * grain);
  nearFlashes *= mix(1., ripple(near.y + 2.6 * sin(near.x * .16), 4.6), .875 * grain);

  /* A letter is like a window with a thick frame: its side hides a part of what lies deep, and the rim stays black. */
  deepFlashes *= smoothstep(1.2, 3.4, fromEdge(p - light * 14. * depth));
  float rim = smoothstep(1.2, 2.2, fromEdge(p));

  /* A white streak on the surface, only where a letter is wide. */
  float gloss = bell(mod(p.x + p.y * .7 - dot(light, vec2(380, 260)), 150.) - 75., 5.) * smoothstep(3., 6.5, fromEdge(p));

  vec3 glow = (2.1 * pow(deepFlashes + nearFlashes, vec3(1.5)) * rim + .3 * gloss) * shine;
  vec3 onScreen = clamp(1.055 * pow(glow, vec3(1. / 2.4)) - .055, 0., 1.);
  /* What is dark is clear, so the black text shows through. */
  color = vec4(onScreen, max(onScreen.r, max(onScreen.g, onScreen.b))) * letter;
}`;

/* One triangle that covers the whole canvas. */
const EVERYWHERE = `#version 300 es
out vec2 place;
void main() { place = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2.; gl_Position = vec4(place * 2. - 1., 0, 1); place.y = 1. - place.y; }`;

/** A picture of the word that the look reads: opaque where a letter is, and greener the farther a pixel is from the edge of its letter.
    The outline is drawn again and again over the letters, each time thinner and less green. */
function drawLetters(word, wide, high, style, pixels) {
  const picture = document.createElement("canvas"), pen = picture.getContext("2d", { willReadFrequently: true });   // on the processor, where many strokes are faster
  const fontSize = parseFloat(style.fontSize), margin = MARGIN * fontSize;
  const type = { font: `${style.fontStyle} ${style.fontWeight} ${fontSize}px ${style.fontFamily}`, letterSpacing: style.letterSpacing, textRendering: "optimizeLegibility", lineJoin: "round", fillStyle: "#0f0" };
  Object.assign(pen, type);
  const { fontBoundingBoxAscent: up, fontBoundingBoxDescent: down } = pen.measureText("");
  const width = wide + 2 * margin, height = up + down + 2 * margin;
  const top = (high - height) / 2;   // in a grid or a flex box the word is as high as its line, and not as its letters
  Object.assign(picture, { width: Math.ceil(width * pixels), height: Math.ceil(height * pixels) });
  Object.assign(pen, type);   // a new size has cleared the pen
  pen.scale(pixels, pixels);
  pen.translate(margin, margin + up);
  pen.scale(wide / pen.measureText(word.textContent).width || 1, 1);   // Firefox sets the letters of a page a little closer than those of a canvas
  pen.fillText(word.textContent, 0, 0);
  pen.globalCompositeOperation = "source-atop";
  const step = 0.25;
  for (let far = FARTHEST; far > 0; far -= step) {
    pen.strokeStyle = `rgb(0 ${((far - step / 2) / FARTHEST) * 255} 0)`;
    pen.lineWidth = Math.max(0.01, 2 * (far * zoomOf(fontSize) - 0.75 / pixels));   // the soft edge of a letter is 0.75 pixels of the screen wide
    pen.strokeText(word.textContent, 0, 0);
  }
  return { picture, width, height, top, left: -margin };
}

/** Gives nothing without a graphics card: the processor would draw each picture, and the page would stutter. */
function openCanvas(canvas) {
  const gl = canvas.getContext("webgl2", { antialias: false });
  if (!gl || /swiftshader|llvmpipe|softpipe|basic render|software/i.test(gl.getParameter(gl.getExtension("WEBGL_debug_renderer_info")?.UNMASKED_RENDERER_WEBGL ?? gl.RENDERER))) return;
  const program = gl.createProgram();
  for (const [kind, source] of [[gl.VERTEX_SHADER, EVERYWHERE], [gl.FRAGMENT_SHADER, LOOK]]) {
    const shader = gl.createShader(kind);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return;
  gl.useProgram(program);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  for (const [key, value] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, key, value);
  return { gl, set: (name, ...numbers) => gl[`uniform${numbers.length}f`](gl.getUniformLocation(program, name), ...numbers) };
}

export function hologram(word) {
  const canvas = Object.assign(document.createElement("canvas"), { ariaHidden: "true" });
  const { gl, set } = openCanvas(canvas) ?? {};
  if (!gl) return () => {};
  const style = getComputedStyle(word);
  let light = [-0.18, 0.3], goal = light, isMoving = false, lastTime, drawnWidth;

  const draw = () => {
    for (const option of ["shine", "depth", "grain"]) set(option, Number(style.getPropertyValue(`--thejase-hologram-${option}`)));
    set("light", ...light);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };

  const fit = () => {
    if (canvas.parentNode !== word) word.append(canvas);
    Object.assign(canvas.style, { width: "100%", height: "100%" });   // its own size is the size of the word, also where the word is turned
    const { width: wide, height: high } = getComputedStyle(canvas);
    const { picture, width, height, top, left } = drawLetters(word, parseFloat(wide), parseFloat(high), style, Math.min(3, devicePixelRatio));
    Object.assign(canvas, { width: picture.width, height: picture.height });
    Object.assign(canvas.style, { top: `${top}px`, left: `${left}px`, width: `calc(100% + ${-2 * left}px)`, height: `${height}px` });
    drawnWidth = width;
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, picture);
    set("size", width, height);
    set("zoom", zoomOf(parseFloat(style.fontSize)));
    draw();
  };

  const step = (time) => {
    const share = 1 - Math.exp(-Math.min(Math.max(time - lastTime, 0), 50) / 45);   // the light gets to its goal in about 0.2 s
    lastTime = time;
    light = light.map((from, i) => from + (goal[i] - from) * share);
    isMoving = Math.hypot(goal[0] - light[0], goal[1] - light[1]) >= 0.0008;
    if (isMoving) requestAnimationFrame(step);
    else light = goal;
    draw();
  };

  /* In the next frame, so that a page may give a new word another size first. */
  const refit = () => requestAnimationFrame(fit);
  const letters = new MutationObserver(refit);
  /* Firefox may set the same letters in another font of the system later, and it sends no event for that. The width of the canvas follows the word. */
  const size = new ResizeObserver(([{ contentRect }]) => { if (Math.abs(contentRect.width - drawnWidth) > 0.5) refit(); });
  document.fonts.ready.then(() => {
    fit();
    letters.observe(word, { characterData: true, childList: true, subtree: true });
    size.observe(canvas);
    addEventListener("resize", refit);
  });
  canvas.addEventListener("webglcontextlost", () => {
    letters.disconnect();
    size.disconnect();
    removeEventListener("resize", refit);
    canvas.remove();
  });

  return (x, y) => {
    goal = [x, y];
    if (isMoving) return;
    isMoving = true;
    lastTime = performance.now();
    requestAnimationFrame(step);
  };
}
