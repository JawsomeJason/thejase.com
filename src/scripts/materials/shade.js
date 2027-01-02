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
  float far = 1e3, second = 1e3, nearest = ${MOST - 1}., next = ${MOST - 1}.;
  for (int i = 0; i < count; i++) {
    float away = outline(p, i);
    if (away < far) { second = far; next = nearest; far = away; nearest = float(i); } else if (away < second) { second = away; next = float(i); }
  }
  shape = vec4(far, second, 0, 0);
  name = vec4(nearest / 255., next / 255., 0, 0);
}`;

const FRAGMENT = `#version 300 es
precision highp float;
uniform sampler2D shape;
uniform sampler2D names;
uniform vec2 grid;
uniform float high, ratio;
uniform float rises[${MOST}];
/* A low sun behind haze that stands where the pointer is, and the light of the room. Each place sees it from its own side, and it gets no weaker with the distance. */
uniform vec4 boxes[${MOST}], forms[${MOST}], bites[${MOST}], prints[${MOST}];
uniform float haze, share, rim, highest;   // how wide the sun is, by its distance, and how much of the light on flat paper is its
uniform vec2 at;        // where it stands
uniform float longest;  // how long a shade gets at the most, for each px of height
uniform float near;     // so far from the pointer the sun has gone two thirds of its way down
uniform vec3 shine, dark;   // the light and the shade of a plateau
uniform vec3 paper, hour;   // the paper as it is lit, and what this hour does to a printed color
uniform vec4 shapes[${MOST}];   // half of the short side of a dome, or 0. Then the strength of the wide light and shade of a dome or a plateau, and how far they go. Last 1 for a plateau
out vec4 color;
const float CELL = ${CELL}., BLEND = 10.;   // px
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
/* The way from a place to the sun, 1 long: straight up under the pointer, and lower the farther the pointer is away. */
vec3 sunFrom(vec2 p) { vec2 to = at - p; return normalize(vec3(to * longest / length(vec2(length(to), near)), 1.)); }
/* A dome is steep at the foot and round at the top. It has no rim and no flat face. */
float domeOf(float t) { return log(1. + 12. * (1. - (sqrt((1. - t) * (1. - t) + .0625) - .25) / .7808)) / 2.5649; }
/* The way to the outline of a dome runs round where two sides come together, so no crease goes over it. */
float dist(vec2 p, int i) {
  float away = outline(p, i), middle = shapes[i].x;
  if (middle == 0. || away > 0.) return away;
  vec2 d = p - boxes[i].xy, a = boxes[i].zw / 2. - abs(vec2(d.x * forms[i].y + d.y * forms[i].z, d.y * forms[i].y - d.x * forms[i].z));
  vec2 from = pow(clamp(1. - a / middle, 0., 1.), vec2(6.));   // the outline of a square with round corners, smaller and smaller up to the top
  return max(away, middle * (pow(from.x + from.y, 1. / 6.) - 1.));
}
/* The one place that knows the shapes: how high the sheet is, \`a\` px outside of the outline of a thing. */
float lift(float a, int which) { float e = rises[which], middle = shapes[which].x; return e * (middle > 0. ? domeOf(clamp(-a / middle, 0., 1.)) : curve(partOf(a, e))); }
float slopeOf(float a, int which) { float e = rises[which], t = partOf(a, e); return shapes[which].x > 0. ? (lift(a - .25, which) - lift(a + .25, which)) * 2. : t > 0. && t < 1. ? e / widthOf(e) * steepness(t) : 0.; }
/* The light that a thing or the paper sends to the eye, by the paper far from everything. */
float lightAt(vec2 p, int which, int beside) {
  float second = outline(p, beside);
  float e = rises[which], a = dist(p, which), middle = shapes[which].x, w = middle > 0. ? middle / 2. : widthOf(e), z = lift(a, which), slope = slopeOf(a, which);
  vec3 sun = sunFrom(p), way = middle > 0. ? normalize(vec3(sun.xy * shapes[which].z, sun.z)) : sun;
  vec2 away = vec2(dist(p + vec2(.5, 0), which) - dist(p - vec2(.5, 0), which), dist(p + vec2(0, .5), which) - dist(p - vec2(0, .5), which));
  away /= middle > 0. ? 1. : max(length(away), 1e-4);   // on the round top of a dome the way gets shorter, and so does its slope
  /* In a narrow gap the higher of two edges counts. */
  float other = middle > 0. || beside == which ? 0. : lift(second, beside);
  if (other > z && a > 0.) { z = other; slope = -slopeOf(second, beside); }
  float up = 1. / sqrt(1. + slope * slope);
  vec3 normal = vec3(away * slope * up, up);
  /* How much of the room can be seen over the rise on one side and on the other. */
  float inward = 0., outward = 0., tilt = atan(slope);
  if (abs(a) < w * 3. + 24.) for (int i = 0; i < 6; i++) {
    float far = w * (.12 + float(i) * float(i) * .09);
    inward = max(inward, (lift(a - far, which) - z) / far);
    outward = max(outward, (max(lift(a + far, which), middle == 0. && beside != which && a > -w ? lift(second - far, beside) : 0.) - z) / far);
  }
  float sky = .5 * (cos(max(atan(inward), max(tilt, 0.)) - tilt) + cos(max(atan(outward), max(-tilt, 0.)) + tilt));
  /* White paper sends light back into its own corners (each bounce sends on .8 of the light that found no way out). */
  sky = sky / (1. - .8 * (1. - sky));
  float lands = max(0., dot(normal, way)) / way.z, seen = 1., reach = (highest - z) / way.z;
  if (lands > 0. && z < highest - .05) for (int i = 0; i < 16; i++) {
    float gone = reach * (float(i) + .6) / 16.;
    vec2 q = p + way.xy * gone;
    ivec2 two = ivec2(texture(names, on(q)).rg * 255. + .5);   // the map is coarse, so the higher of the two nearest things counts, and no step of the map is seen
    for (int k = 0; k < 2; k++) {
      float there = dist(q, two[k]), rise = slopeOf(there, two[k]);
      seen = min(seen, smoothstep(-1., 1., (z + way.z * gone - lift(there, two[k])) / sqrt(1. + rise * rise) / max(haze * gone, .002)));
    }
  }
  float light = (1. - share) * sky + share * lands * seen;
  return middle > 0. ? pow(light, shapes[which].y) : light;
}
vec4 reliefAt(vec2 p, int which, int beside) {
  float edge = clamp(.5 - outline(p, which) * ratio, 0., 1.), bright = lightAt(p, which, beside);
  /* Like a film, it nears full white softly and never hits it. Up to four fifths of it, the light is as it falls. */
  float white = 1. / max(dot(toLight(paper), vec3(.2126, .7152, .0722)), .001), knee = .82 * white;
  if (bright > knee) bright = knee + (white - knee) * (1. - exp(-(bright - knee) / (white - knee)));
  vec4 print = prints[which];
  vec3 is = toLight(mix(paper, print.rgb * hour, print.a * edge)), now = clamp(toScreen(is * bright) + (hash(gl_FragCoord.xy) - .5) / 255., 0., 1.);
  if (print.a * edge > .004) return vec4(now, 1);
  /* On plain paper it only darkens or lightens what lies under it, so the grain of the sheet stays. */
  float was = dot(paper, vec3(.2126, .7152, .0722)), will = dot(now, vec3(.2126, .7152, .0722));
  return will <= was ? vec4(0, 0, 0, 1. - will / was) : vec4(vec3((will - was) / max(1. - was, .001)), (will - was) / max(1. - was, .001));
}
/* A plateau. Over its crisp rim lie a wide glow toward the light and a wide shade away from it: the outline of the thing, moved and blurred like a bell curve. aspects/relief.css has the same two for a page without this drawing. */
float covers(float d, float blur) { float x = -d / blur, t = 1. / (1. + .2316419 * abs(x)), tail = .3989423 * exp(-x * x / 2.) * t * (.3193815 + t * (-.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274)))); return x > 0. ? 1. - tail : tail; }
vec4 over(vec4 top, vec4 under) { return top + under * (1. - top.a); }
vec4 plateauAt(vec2 p, int which, int beside) {
  vec4 ground = reliefAt(p, which, beside);
  float e = rises[which], strength = shapes[which].w * shapes[which].y, inside = clamp(.5 - outline(p, which) * ratio, 0., 1.);
  if (strength <= 0. || e < .05 || inside >= 1.) return ground;
  vec3 sun = sunFrom(p);
  /* The lower the sun, the longer the shade. A long one is wider and paler. */
  float along = length(sun.xy) / sun.z, h = e * shapes[which].z, large = .7 + .3 * haze / .1673, wide = h * (.7 + .3 * along) * large, glowWide = .9 * h * (.8 + .2 * along) * large;   // more haze than the site has makes both wider
  vec2 far = sun.xy / sun.z * h;
  float shade = max(covers(texture(shape, on(p + far)).r, 1.2 * wide), covers(texture(shape, on(p + .3 * far)).r, 1.5 * wide)) * .14245 * strength / max(1., .75 + .25 * along);
  float glow = covers(texture(shape, on(p - .7 * far)).r, glowWide) * .7 * min(1., strength) * clamp(1.25 - .25 * along, .55, 1.);
  vec4 lit = over(vec4(shine * glow, glow), over(vec4(dark * shade, shade), ground));
  return mix(clamp(lit + (hash(gl_FragCoord.xy + 7.) - .5) / 255. * lit.a, 0., 1.), ground, inside);
}
void main() {
  vec2 p = vec2(gl_FragCoord.x, high - gl_FragCoord.y) / ratio;
  ivec2 two = ivec2(texture(names, on(p)).rg * 255. + .5);
  /* A thing of the height 0 is the paper itself, and so is an empty place of the map. It has no say at the rim of a thing that stands out. */
  if (abs(rises[two.x]) < .05) two.x = two.y; else if (abs(rises[two.y]) < .05) two.y = two.x;
  float one = outline(p, two.x), other = outline(p, two.y);
  if (other < one) { two = two.yx; float nearer = other; other = one; one = nearer; }
  color = plateauAt(p, two.x, two.y);
  /* Where a place lies as far from one thing as from the next, both have a say. So no line runs between them. */
  float both = one > 0. && two.x != two.y ? .5 - .5 * smoothstep(0., BLEND, other - one) : 0.;
  if (both > .002) color = mix(color, plateauAt(p, two.y, two.x), both);
}
`;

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

  const rises = new Float32Array(MOST), shapes = new Float32Array(MOST * 4);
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
    Object.assign(canvas.style, { inlineSize: `${size[0]}px`, blockSize: `${size[1]}px`, insetInlineStart: isBody ? "0" : `calc(50% - ${size[0] / 2}px)` });
    arrange();
  };
  /** Measures where each thing stands and how far it is turned, and draws the map of them. */
  const arrange = () => {
    things = nodes.filter((node) => node.offsetWidth).slice(0, MOST - 1).map((node) => outlineOf(node, [origin[0] - scrollX, origin[1] - scrollY])).filter(({ rises }) => rises > 0);
    const [columns, rows] = size.map((one) => Math.ceil(one / CELL) + 1), count = things.length;
    gl.useProgram(mapping);
    gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
    for (const [i, format, layout, type] of [[0, gl.RG16F, gl.RG, gl.HALF_FLOAT], [1, gl.RG8, gl.RG, gl.UNSIGNED_BYTE]]) {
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
    things.forEach(({ node, wide, high }, i) => {
      const style = getComputedStyle(node), read = (name) => Number(style.getPropertyValue(`--thejase-${name}`)), shape = style.getPropertyValue("--thejase-relief-shape");
      shapes.set(shape === "dome" ? [Math.min(wide, high) / 2, read("dome-strength"), read("dome-reach"), 0] : shape === "plateau" ? [0, read("plateau-strength"), read("plateau-reach"), 1] : [0, 1, 1, 0], i * 4);
    });
    gl.uniform4fv(place("shapes"), shapes);
    set("grid", columns, rows);
    set("high", canvas.height);
    set("ratio", ratio);
  };
  return {
    canvas,
    fit,
    arrange,
    /** Reads how far each thing stands out at this moment. CSS moves the depth (formed.css). */
    rise() {
      things.forEach(({ node }, i) => { rises[i] = (node.matches(".tile, .sticker") ? Number(getComputedStyle(node).getPropertyValue("--thejase-relief-rise")) : heightOf(node)); });
      gl.uniform1fv(place("rises"), rises);
      set("highest", Math.max(0.1, ...rises));
    },
    /** The color that is printed on each thing, while somebody touches it. */
    print(printOf) {
      const prints = new Float32Array(MOST * 4);
      things.forEach(({ node }, i) => prints.set(printOf(node), i * 4));
      gl.uniform4fv(place("prints"), prints);
    },
    draw(part, { at: [x, y], ...looks }) {
      const rows = part === "page" ? [[0, size[1]]] : (part?.map((node) => node.getBoundingClientRect()) ?? [{ top: 0, bottom: innerHeight }]).map(({ top, bottom }) => [top, bottom].map((edge) => edge + scrollY - origin[1]));
      const [from, to] = [Math.max(0, Math.min(...rows.map(([top]) => top)) - 40), Math.min(size[1], Math.max(...rows.map(([, bottom]) => bottom)) + 40)];
      if (to <= from) return;
      const foot = Math.floor((size[1] - to) * ratio);
      gl.scissor(0, foot, canvas.width, Math.ceil((size[1] - from) * ratio) - foot);
      set("at", x - origin[0], y - origin[1]);
      for (const [name, value] of Object.entries(looks)) set(name, ...[value].flat());
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    finish: () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4)),
  };
}
