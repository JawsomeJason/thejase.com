const CELL = 4;
const MOST = 40;
const MOST_PIXELS = 6e6;
const DRAWN_BY_THE_PROCESSOR = /swiftshader|llvmpipe|softpipe|basic render|software/i;

const VERTEX = `#version 300 es
void main() { vec2 p = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 4. - 1.; gl_Position = vec4(p, 0, 1); }`;

/* The distance of a point to the outline of one thing. */
const OUTLINE = `float corner(vec2 d, float r) { d += r; return length(max(d, 0.)) + min(max(d.x, d.y), 0.) - r; }
float outline(vec2 p, int i) {
  vec4 box = boxes[i], form = forms[i], bite = bites[i];
  vec2 d = p - box.xy, a = vec2(d.x * form.y + d.y * form.z, d.y * form.y - d.x * form.z);
  float away = corner(abs(a) - box.zw / 2., form.x);
  if (bite.x == 0.) return away;
  float cut = corner(box.zw / 2. - abs(bite.xy) - a * sign(bite.xy), form.x + bite.z), r = form.x;
  return min(-r, max(away, -cut)) + length(max(r + vec2(away, -cut), 0.));
}`;

const MAP = `#version 300 es
precision highp float;
uniform vec4 boxes[${MOST}], forms[${MOST}], bites[${MOST}];
uniform int count;
layout(location = 0) out vec4 shape;
layout(location = 1) out vec4 name;
${OUTLINE}
void main() {
  vec2 p = (gl_FragCoord.xy - .5) * ${CELL}.;
  float far = 1e3, second = 1e3, nearest = ${MOST - 1}.;
  for (int i = 0; i < count; i++) {
    float away = outline(p, i);
    if (away < far) { second = far; far = away; nearest = float(i); } else second = min(second, away);
  }
  shape = vec4(far, second, 0, 0);
  name = vec4(nearest / 255.);
}`;

const FRAGMENT = `#version 300 es
precision highp float;
uniform sampler2D shape;
uniform sampler2D names;
uniform vec2 grid, lamp;
uniform float high, ratio, lean, reach, far, wide;
uniform vec4 tints[${MOST}];
uniform float rises[${MOST}];
uniform vec2 steps[4];   // foot, key, ambient, lit: how far each lies aside, and how soft it is
uniform vec4 inks[4];
/* The physical lamp: a ball of light that hangs over the paper, and the light of the room. */
uniform vec4 boxes[${MOST}], forms[${MOST}], bites[${MOST}], prints[${MOST}];
uniform float physical, tall, size, share, gain, fade, rim, highest;
uniform vec3 sun;   // where the light comes from while no lamp hangs here, or 0
uniform vec3 paper;
uniform vec2 plateaus[${MOST}];   // how strong the wide glow and the wide shade of each thing are, and how far they go. 0 for a thing that is no plateau
uniform float close;   // 1 while the lamp is at the mouse, 0 while it is far away
out vec4 color;
const float CELL = ${CELL}.;
vec2 on(vec2 p) { return (p / CELL + .5) / grid; }
float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
${OUTLINE}
/* The sheet swells up from the paper to a crisp rim at the outline of a thing, and its top is flat. A lower thing has a narrower edge. */
float curve(float t) { return (exp(3. * t) - 1.) / (exp(3.) - 1.); }
float steepness(float t) { return 3. * exp(3. * t) / (exp(3.) - 1.); }
float widthOf(float e) { return max(rim * abs(e) / 11., .5); }
float partOf(float a, float e) { return clamp(1. - a / widthOf(e), 0., 1.); }
vec3 toLight(vec3 c) { return mix(c / 12.92, pow((c + .055) / 1.055, vec3(2.4)), step(.04045, c)); }
vec3 toScreen(vec3 c) { return mix(c * 12.92, 1.055 * pow(max(c, 1e-6), vec3(1. / 2.4)) - .055, step(.0031308, c)); }
/* The light that a thing or the paper sends to the eye, by the paper far from everything. */
float lightAt(vec2 p, int which, float second) {
  float e = rises[which], a = outline(p, which), w = widthOf(e), t = partOf(a, e), z = e * curve(t), slope = t > 0. && t < 1. ? e / w * steepness(t) : 0.;
  vec2 away = vec2(outline(p + vec2(.5, 0), which) - outline(p - vec2(.5, 0), which), outline(p + vec2(0, .5), which) - outline(p - vec2(0, .5), which));
  away /= max(length(away), 1e-4);
  /* In a narrow gap the higher of two edges counts. */
  float other = e * curve(partOf(second, e));
  if (other > z && a > 0.) { z = other; slope = -e / w * steepness(partOf(second, e)); }
  float up = 1. / sqrt(1. + slope * slope);
  vec3 normal = vec3(away * slope * up, up);
  /* How much of the room can be seen over the rise on one side and on the other. */
  float inward = 0., outward = 0., tilt = atan(slope);
  if (abs(a) < w * 3. + 24.) for (int i = 0; i < 6; i++) {
    float far = w * (.12 + float(i) * float(i) * .09);
    inward = max(inward, (e * curve(partOf(a - far, e)) - z) / far);
    outward = max(outward, (max(e * curve(partOf(a + far, e)), a > -w ? e * curve(partOf(second - far, e)) : 0.) - z) / far);
  }
  float sky = .5 * (cos(max(atan(inward), max(tilt, 0.)) - tilt) + cos(max(atan(outward), max(-tilt, 0.)) + tilt));
  /* White paper sends light back into its own corners (each bounce sends on .8 of the light that found no way out). */
  sky = sky / (1. - .8 * (1. - sky));
  bool isStill = sun.z > 0.;
  vec3 to = isStill ? sun * (tall - z) / sun.z : vec3(lamp - p, tall - z);
  float whole = length(to), lands = isStill ? max(0., dot(normal, sun)) * .5 / sun.z : max(0., dot(normal, to)) * tall * tall / (whole * whole * whole) * pow(whole / tall, 3. * (1. - fade)), seen = 1., reach = (highest - z) / to.z;
  if (lands > 0. && z < highest - .05) for (int i = 0; i < 16; i++) {
    float part = reach * (float(i) + .6) / 16.;
    vec2 q = p + to.xy * part;
    int at = int(texture(names, on(q)).r * 255. + .5);
    float high = rises[at], along = partOf(outline(q, at), high), rise = along > 0. && along < 1. ? high / widthOf(high) * steepness(along) : 0.;
    seen = min(seen, smoothstep(-1., 1., (z + to.z * part - high * curve(along)) / sqrt(1. + rise * rise) / max(size * part, .002)));
  }
  return (1. - share) * sky + share * gain * lands * seen;
}
vec4 physicalAt(vec2 p) {
  int which = int(texture(names, on(p)).r * 255. + .5);
  vec2 walls = texture(shape, on(p)).rg;
  float edge = clamp(.5 - outline(p, which) * ratio, 0., 1.), bright = lightAt(p, which, walls.g);
  bright /= 1. - share + share * .5;   // the paper has its own color where half of the lamp arrives
  /* Like a film, it nears full white softly and never hits it. Up to four fifths of it, the light is as it falls. */
  float white = 1. / max(dot(toLight(paper), vec3(.2126, .7152, .0722)), .001), knee = .82 * white;
  if (bright > knee) bright = knee + (white - knee) * (1. - exp(-(bright - knee) / (white - knee)));
  vec4 print = prints[which];
  vec3 is = toLight(mix(paper, print.rgb, print.a * edge)), now = clamp(toScreen(is * bright) + (hash(gl_FragCoord.xy) - .5) / 255., 0., 1.);
  if (print.a * edge > .004) return vec4(now, 1);
  /* On plain paper it only darkens or lightens what lies under it, so the grain of the sheet stays. */
  float was = dot(paper, vec3(.2126, .7152, .0722)), will = dot(now, vec3(.2126, .7152, .0722));
  return will <= was ? vec4(0, 0, 0, 1. - will / was) : vec4(vec3((will - was) / max(1. - was, .001)), (will - was) / max(1. - was, .001));
}
/* A plateau. Over its crisp rim lie a wide glow toward the light and a wide cool shade away from it: the outline of the thing, moved and blurred like a bell curve. aspects/relief.css has the same two for a page without this drawing. */
float covers(float d, float blur) { float x = -d / blur, t = 1. / (1. + .2316419 * abs(x)), tail = .3989423 * exp(-x * x / 2.) * t * (.3193815 + t * (-.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274)))); return x > 0. ? 1. - tail : tail; }
vec4 over(vec4 top, vec4 under) { return top + under * (1. - top.a); }
vec4 plateauAt(vec2 p) {
  int which = int(texture(names, on(p)).r * 255. + .5);
  vec4 ground = physicalAt(p);
  float e = rises[which], strength = plateaus[which].x, inside = clamp(.5 - outline(p, which) * ratio, 0., 1.);
  if (strength <= 0. || e < .05 || inside >= 1.) return ground;
  /* While the lamp is far away a shade is as long as the thing is high, times its reach. With the lamp at the mouse, a shade near it is short, and one farther away is longer, wider and paler. */
  vec2 to = lamp - p, way = mix(vec2(-.5, -.8660254), to / max(length(to), 1.), close);
  float along = mix(1., clamp(length(to) / tall, .1, 2.4), close), h = e * plateaus[which].y;
  vec2 far = way / max(length(way), .001) * h * along;
  float large = .7 + .3 * size / tall * (220. / 24.), wide = h * mix(1., (.7 + .3 * along) * large, close), glowWide = .9 * h * mix(1., (.8 + .2 * along) * large, close);   // a larger lamp than that of the site makes both wider
  float shade = max(covers(texture(shape, on(p + far)).r, 1.2 * wide), covers(texture(shape, on(p + .3 * far)).r, 1.5 * wide)) * .14245 * strength / mix(1., max(1., .75 + .25 * along), close);
  float glow = covers(texture(shape, on(p - .7 * far)).r, glowWide) * .7 * min(1., strength) * mix(1., clamp(1.25 - .25 * along, .55, 1.), close);
  vec4 lit = over(vec4(vec3(.9835, .9815, .979) * glow, glow), over(vec4(vec3(.2268, .2541, .3749) * shade, shade), ground));
  return mix(clamp(lit + (hash(gl_FragCoord.xy + 7.) - .5) / 255. * lit.a, 0., 1.), ground, inside);
}
/* The other lamp, drawn by taste: the four layers of .relief-recipe, turned away from the lamp. */
vec4 drawnAt(vec2 p) {
  int which = int(texture(names, on(p)).r * 255. + .5);
  vec2 to = lamp - p;
  float away = length(to), most = reach * (1. - exp(-away * lean / reach)), rise = rises[which], grown = .85 + most / (.4 * reach), pale = mix(1., mix(1., far, .5), smoothstep(0., .6, away / wide));
  vec2 way = to / max(away, 1.), side = way * min(1., away / 90.) * rise * grown;
  float below = smoothstep(-.2, .7, way.y);   // the eye expects light from above, so the lit side fades while the lamp hangs lower
  vec4 tint = tints[which], sum = vec4(0);
  for (int i = 3; i >= 0; i--) {
    float d = texture(shape, on(p + side * steps[i].x)).r, covers = 1. / (1. + exp(1.7 * d / max(abs(rise) * steps[i].y * mix(1., grown, .5), .4)));
    vec4 layer = inks[i];
    if (i < 3) layer = vec4(mix(layer.rgb, tint.rgb, tint.a * .8), layer.a * pale * (1. + .35 * tint.a));
    layer.a *= i == 3 ? 1. - .85 * below : i == 2 ? 1. + 1.2 * below : 1.;
    float share = layer.a * covers;
    sum = vec4(layer.rgb * share, share) + sum * (1. - share);
  }
  return clamp(sum + (hash(gl_FragCoord.xy) - .5) / 255., 0., 1.);
}
void main() {
  vec2 p = vec2(gl_FragCoord.x, high - gl_FragCoord.y) / ratio;
  color = physical > 0. ? plateauAt(p) : drawnAt(p);
}
`;

const inkOf = (color) => {
  const spot = new OffscreenCanvas(1, 1).getContext("2d");
  spot.fillStyle = color;
  spot.fillRect(0, 0, 1, 1);
  return [...spot.getImageData(0, 0, 1, 1).data].map((part) => part / 255);
};

/** The browser gives these lengths as px, as a percentage, or as a calc() with one of each. */
const pxOf = (text, whole) => [...text.matchAll(/([+-]?)\s*([\d.]+)(px|%)/g)].reduce((sum, [, sign, number, unit]) => sum + (sign === "-" ? -1 : 1) * Number(number) * (unit === "%" ? whole / 100 : 1), 0);
function cutOf(style, wide, high) {
  const across = pxOf(style.getPropertyValue("--thejase-tile-across"), wide), down = pxOf(style.getPropertyValue("--thejase-tile-down"), high);
  return across && down ? [across, down, Number.parseFloat(style.getPropertyValue("--thejase-tile-gap") || style.getPropertyValue("--thejase-spacing-gutter")) || 16, 0] : undefined;
}

/* A thing on the table turns with its name, so the turn stands on the parent of both. */
const turnOf = (node) => { let turn = 0; for (let at = node; at; at = at.parentElement) turn += parseFloat(getComputedStyle(at).rotate) || 0; return turn * (Math.PI / 180); };
const heightOf = (node) => Number(getComputedStyle(node, "::before").getPropertyValue("--thejase-relief-now"));
function outlineOf(node, [left, top]) {
  const box = node.getBoundingClientRect(), style = getComputedStyle(node), [wide, high] = [node.offsetWidth, node.offsetHeight];
  const corner = Math.min(pxOf(style.borderTopLeftRadius, Math.min(wide, high)), wide / 2, high / 2);
  return { node, x: box.left + box.width / 2 - left, y: box.top + box.height / 2 - top, wide, high, corner, cut: cutOf(style, wide, high), turn: turnOf(node), rises: heightOf(node) };
}
const programOf = (gl, fragment) => {
  const program = gl.createProgram();
  for (const [kind, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, fragment]]) {
    const shader = gl.createShader(kind);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  return program;
};

export async function sheetOn(host, nodes) {
  const canvas = Object.assign(document.createElement("canvas"), { className: "relief-shade", ariaHidden: "true" });
  const gl = canvas.getContext("webgl2", { antialias: false, preserveDrawingBuffer: true, powerPreference: "low-power" });
  if (!gl || DRAWN_BY_THE_PROCESSOR.test(gl.getParameter(gl.getExtension("WEBGL_debug_renderer_info")?.UNMASKED_RENDERER_WEBGL ?? gl.RENDERER))|| !gl.getExtension("EXT_color_buffer_float") && !gl.getExtension("EXT_color_buffer_half_float")) return;
  const program = programOf(gl, FRAGMENT), mapping = programOf(gl, MAP);
  const { COMPLETION_STATUS_KHR: isDone } = gl.getExtension("KHR_parallel_shader_compile") ?? {};
  while (isDone && ![program, mapping].every((one) => gl.getProgramParameter(one, isDone))) await new Promise((next) => { setTimeout(next, 30); });
  if (![program, mapping].every((one) => gl.getProgramParameter(one, gl.LINK_STATUS))) return;
  gl.useProgram(program);
  const places = new Map(), place = (name) => places.get(name) ?? places.set(name, gl.getUniformLocation(program, name)).get(name);
  const set = (name, ...values) => gl[`uniform${values.length}f`](place(name), ...values);
  const texture = (unit, smooth) => {
    gl.activeTexture(gl.TEXTURE0 + unit);
    const made = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, made);
    for (const [key, value] of [[gl.TEXTURE_MIN_FILTER, smooth], [gl.TEXTURE_MAG_FILTER, smooth], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, key, value);
    return made;
  };
  const textures = [texture(0, gl.LINEAR), texture(1, gl.NEAREST)], frame = gl.createFramebuffer();
  gl.uniform1i(place("shape"), 0);
  gl.uniform1i(place("names"), 1);
  gl.enable(gl.SCISSOR_TEST);

  const tints = new Float32Array(MOST * 4), rises = new Float32Array(MOST), plateaus = new Float32Array(MOST * 2);
  let origin = [0, 0], size = [0, 0], ratio = 1, things = [];
  const isBody = host === document.body;
  const fit = () => {
    origin = isBody ? [0, 0] : [0, host.getBoundingClientRect().top + scrollY];
    /* A sheet reaches the next one, or the footer. Without them it reaches the end of the page, or of the window when the page is shorter. */
    const next = document.querySelector(isBody ? ".table, body > footer" : "body > footer");
    const end = (next?.getBoundingClientRect().top ?? Math.max(document.documentElement.getBoundingClientRect().bottom, innerHeight)) + scrollY - origin[1];
    size = [document.documentElement.clientWidth, Math.ceil(end)];
    ratio = Math.min(devicePixelRatio, 2, Math.sqrt(MOST_PIXELS / (size[0] * size[1])));
    canvas.width = Math.round(size[0] * ratio);
    canvas.height = Math.round(size[1] * ratio);
    Object.assign(canvas.style, { inlineSize: `${size[0]}px`, blockSize: `${size[1]}px`, insetInlineStart: isBody ? "0" : "calc(50% - 50vw)" });
    arrange();
  };
  /** Measures where each thing stands and how far it is turned, and draws the map of them. */
  const arrange = () => {
    things = nodes.filter((node) => node.offsetWidth).slice(0, MOST - 1).map((node) => outlineOf(node, [origin[0] - scrollX, origin[1] - scrollY])).filter(({ rises }) => rises > 0);
    const [columns, rows] = size.map((one) => Math.ceil(one / CELL) + 1), count = things.length;
    gl.useProgram(mapping);
    gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
    for (const [i, format, layout, type] of [[0, gl.RG16F, gl.RG, gl.HALF_FLOAT], [1, gl.R8, gl.RED, gl.UNSIGNED_BYTE]]) {
      gl.activeTexture(gl.TEXTURE0 + i);
      gl.texImage2D(gl.TEXTURE_2D, 0, format, columns, rows, 0, layout, type, null);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, gl.TEXTURE_2D, textures[i], 0);
    }
    gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1]);
    const lists = { boxes: ({ x, y, wide, high }) => [x, y, wide, high], forms: ({ corner, turn }) => [corner, Math.cos(turn), Math.sin(turn), 0], bites: ({ cut }) => cut ?? [0, 0, 0, 0] };
    if (count) for (const [name, of] of Object.entries(lists)) gl.uniform4fv(gl.getUniformLocation(mapping, name), things.flatMap(of));
    const flat = count ? Object.fromEntries(Object.entries(lists).map(([name, of]) => [name, things.flatMap(of)])) : {};
    gl.uniform1i(gl.getUniformLocation(mapping, "count"), count);
    gl.viewport(0, 0, columns, rows);
    gl.scissor(0, 0, columns, rows);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.useProgram(program);
    for (const [name, list] of Object.entries(flat)) gl.uniform4fv(place(name), list);
    things.forEach(({ node }, i) => { const style = getComputedStyle(node), read = (name) => style.getPropertyValue(`--thejase-${name}`); plateaus.set(read("relief-shape") === "plateau" ? [read("plateau-strength"), read("plateau-reach")].map(Number) : [0, 1], i * 2); });
    gl.uniform2fv(place("plateaus"), plateaus);
    set("grid", columns, rows);
    set("high", canvas.height);
    set("ratio", ratio);
  };
  return {
    canvas,
    fit,
    arrange,
    /** Takes the four layers of .relief-recipe (styles/materials/formed.css). `recipe` is the computed shadow of a thing that is 10 px high, with the light from the top. */
    follow(recipe) {
      const layers = [...recipe.matchAll(/(color\([^)]*\)|\w+\([^)]*\)) ([-\d.]+)px ([-\d.]+)px ([-\d.]+)px [-\d.]+px(?! inset)/g)];
      if (layers.length !== 4) throw new Error(`lamp: .relief-recipe has ${layers.length} shadows, and shade.js knows foot, key, ambient and lit`);
      gl.uniform2fv(place("steps"), layers.flatMap(([, , , down, blur]) => [down / 10, blur / 20]));
      gl.uniform4fv(place("inks"), layers.flatMap(([, ink]) => inkOf(ink)));
    },
    /** Reads how far each thing stands out at this moment. CSS moves the depth (formed.css). */
    rise(share) {
      things.forEach(({ node }, i) => { rises[i] = (node.matches(".tile, .sticker") ? Number(getComputedStyle(node).getPropertyValue("--thejase-relief-rise")) : heightOf(node)) * share; });
      gl.uniform1fv(place("rises"), rises);
      set("highest", Math.max(0.1, ...rises));
    },
    /** The color that is printed on each thing, while somebody touches it. */
    print(printOf) {
      const prints = new Float32Array(MOST * 4);
      things.forEach(({ node }, i) => prints.set(printOf(node), i * 4));
      gl.uniform4fv(place("prints"), prints);
    },
    color(tintOf) {
      things.forEach(({ node }, i) => tints.set(tintOf(node), i * 4));
      gl.uniform4fv(place("tints"), tints);
    },
    /** Draws the window, or the bands of the page in which `things` stand, or with "page" all of it. Under a lamp that stands still a scroll draws nothing, so there each band has to be whole. */
    draw(part, { at: [x, y], ...looks }) {
      const rows = part === "page" ? [[0, size[1]]] : (part?.map((node) => node.getBoundingClientRect()) ?? [{ top: 0, bottom: innerHeight }]).map(({ top, bottom }) => [top, bottom].map((edge) => edge + scrollY - origin[1]));
      const [from, to] = [Math.max(0, Math.min(...rows.map(([top]) => top)) - 40), Math.min(size[1], Math.max(...rows.map(([, bottom]) => bottom)) + 40)];
      if (to <= from) return;
      const foot = Math.floor((size[1] - to) * ratio);
      gl.scissor(0, foot, canvas.width, Math.ceil((size[1] - from) * ratio) - foot);
      set("lamp", x - origin[0], y - origin[1]);
      for (const [name, value] of Object.entries(looks)) set(name, ...[value].flat());
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    finish: () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4)),
  };
}
