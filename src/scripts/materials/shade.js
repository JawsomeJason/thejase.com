const CELL = 4;
const MOST = 40;
const MOST_PIXELS = 6e6;
const DRAWN_BY_THE_PROCESSOR = /swiftshader|llvmpipe|softpipe|basic render|software/i;

const VERTEX = `#version 300 es
void main() { vec2 p = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 4. - 1.; gl_Position = vec4(p, 0, 1); }`;

const MAP = `#version 300 es
precision highp float;
uniform vec4 boxes[${MOST}], forms[${MOST}], bites[${MOST}];
uniform int count;
layout(location = 0) out vec4 shape;
layout(location = 1) out vec4 name;
float corner(vec2 d, float r) { d += r; return length(max(d, 0.)) + min(max(d.x, d.y), 0.) - r; }
void main() {
  vec2 p = (gl_FragCoord.xy - .5) * ${CELL}.;
  float far = 1e3, nearest = ${MOST - 1}.;
  for (int i = 0; i < count; i++) {
    vec4 box = boxes[i], form = forms[i], bite = bites[i];
    vec2 d = p - box.xy, a = vec2(d.x * form.y + d.y * form.z, d.y * form.y - d.x * form.z);
    float away = corner(abs(a) - box.zw / 2., form.x);
    if (bite.x != 0.) {
      float cut = corner(box.zw / 2. - abs(bite.xy) - a * sign(bite.xy), form.x + bite.z), r = form.x;
      away = min(-r, max(away, -cut)) + length(max(r + vec2(away, -cut), 0.));
    }
    if (away < far) { far = away; nearest = float(i); }
  }
  shape = vec4(far);
  name = vec4(nearest / 255.);
}`;

const FRAGMENT = `#version 300 es
precision highp float;
uniform sampler2D shape;
uniform sampler2D names;
uniform vec2 grid, lamp;
uniform float high, ratio, lean, reach, soft, dark, far, wide, foot;
uniform vec4 tints[${MOST}];
uniform vec3 ink;
out vec4 color;
const int STEPS = 14;
const float CELL = ${CELL}.;
vec2 on(vec2 p) { return (p / CELL + .5) / grid; }
float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
void main() {
  vec2 p = vec2(gl_FragCoord.x, high - gl_FragCoord.y) / ratio;
  float here = texture(shape, on(p)).r;
  vec2 to = lamp - p;
  float away = length(to);
  float most = reach * (1. - exp(-away * lean / reach));
  vec2 way = to / max(away, 1.);
  float shade = 0., name = texture(names, on(p)).r;
  for (int i = 0; i < STEPS; i++) {
    float part = pow((float(i) + .5) / float(STEPS), 1.5), at = part * most, blur = .7 + soft * at;
    vec2 q = p + way * at;
    float covers = smoothstep(blur, -blur, texture(shape, on(q)).r) * (1. - .9 * part);
    if (covers > shade) { shade = covers; if (covers > .04) name = texture(names, on(q)).r; }
  }
  float edge = max(here, 0.);
  float all = 1. - (1. - dark * mix(1., far, smoothstep(0., .6, away / wide)) * shade) * (1. - foot * exp(-edge / 1.6)) * (1. - .45 * foot * exp(-edge / 6.));
  vec4 tint = tints[int(name * 255. + .5)];
  vec3 c = mix(ink, tint.rgb, tint.a);
  all = clamp(all * (1. + .35 * tint.a) + (hash(gl_FragCoord.xy) - .5) / 255., 0., 1.);
  color = vec4(c * all, all);
}`;

/** The browser gives these lengths as px, as a percentage, or as a calc() with one of each. */
const pxOf = (text, whole) => [...text.matchAll(/([+-]?)\s*([\d.]+)(px|%)/g)].reduce((sum, [, sign, number, unit]) => sum + (sign === "-" ? -1 : 1) * Number(number) * (unit === "%" ? whole / 100 : 1), 0);
function cutOf(style, wide, high) {
  const across = pxOf(style.getPropertyValue("--thejase-tiled-across"), wide), down = pxOf(style.getPropertyValue("--thejase-tiled-down"), high);
  return across && down ? [across, down, Number.parseFloat(style.getPropertyValue("--thejase-tiled-gap") || style.getPropertyValue("--thejase-spacing-gutter")) || 16, 0] : undefined;
}

/* A thing on the table turns with its name, so the turn stands on the parent of both. */
const turnOf = (node) => { let turn = 0; for (let at = node; at; at = at.parentElement) turn += parseFloat(getComputedStyle(at).rotate) || 0; return turn * (Math.PI / 180); };
function outlineOf(node, [left, top]) {
  const box = node.getBoundingClientRect(), style = getComputedStyle(node), [wide, high] = [node.offsetWidth, node.offsetHeight];
  const corner = Math.min(pxOf(style.borderTopLeftRadius, Math.min(wide, high)), wide / 2, high / 2);
  return { node, x: box.left + box.width / 2 - left, y: box.top + box.height / 2 - top, wide, high, corner, cut: cutOf(style, wide, high), turn: turnOf(node), rises: Number(style.getPropertyValue("--thejase-formed-now")) };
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
  const canvas = Object.assign(document.createElement("canvas"), { className: "formed-shade", ariaHidden: "true" });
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

  const tints = new Float32Array(MOST * 4);
  let origin = [0, 0], size = [0, 0], ratio = 1, things = [];
  const isBody = host === document.body;
  const fit = () => {
    const end = isBody ? document.querySelector(".table, footer")?.getBoundingClientRect().top + scrollY : host.offsetHeight;
    origin = isBody ? [0, 0] : [0, host.getBoundingClientRect().top + scrollY];
    size = [document.documentElement.clientWidth, Math.ceil(end)];
    ratio = Math.min(devicePixelRatio, 2, Math.sqrt(MOST_PIXELS / (size[0] * size[1])));
    canvas.width = Math.round(size[0] * ratio);
    canvas.height = Math.round(size[1] * ratio);
    Object.assign(canvas.style, { inlineSize: `${size[0]}px`, blockSize: `${size[1]}px`, insetInlineStart: isBody ? "0" : "calc(50% - 50vw)" });
    things = nodes.filter((node) => node.offsetWidth).slice(0, MOST - 1).map((node) => outlineOf(node, [origin[0] - scrollX, origin[1] - scrollY])).filter(({ rises }) => rises > 0);
    const [columns, rows] = size.map((one) => Math.ceil(one / CELL) + 1), count = things.length;
    gl.useProgram(mapping);
    gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
    for (const [i, format, layout, type] of [[0, gl.R16F, gl.RED, gl.HALF_FLOAT], [1, gl.R8, gl.RED, gl.UNSIGNED_BYTE]]) {
      gl.activeTexture(gl.TEXTURE0 + i);
      gl.texImage2D(gl.TEXTURE_2D, 0, format, columns, rows, 0, layout, type, null);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, gl.TEXTURE_2D, textures[i], 0);
    }
    gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1]);
    const lists = { boxes: ({ x, y, wide, high }) => [x, y, wide, high], forms: ({ corner, turn }) => [corner, Math.cos(turn), Math.sin(turn), 0], bites: ({ cut }) => cut ?? [0, 0, 0, 0] };
    if (count) for (const [name, of] of Object.entries(lists)) gl.uniform4fv(gl.getUniformLocation(mapping, name), things.flatMap(of));
    gl.uniform1i(gl.getUniformLocation(mapping, "count"), count);
    gl.viewport(0, 0, columns, rows);
    gl.scissor(0, 0, columns, rows);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.useProgram(program);
    set("grid", columns, rows);
    set("high", canvas.height);
    set("ratio", ratio);
  };
  return {
    canvas,
    fit,
    color(tintOf) {
      things.forEach(({ node }, i) => tints.set(tintOf(node), i * 4));
      gl.uniform4fv(place("tints"), tints);
    },
    draw({ at: [x, y], ...looks }) {
      const from = Math.max(0, scrollY - origin[1] - 40), to = Math.min(size[1], scrollY - origin[1] + innerHeight + 40);
      if (to <= from) return;
      gl.scissor(0, Math.floor((size[1] - to) * ratio), canvas.width, Math.ceil((to - from) * ratio));
      set("lamp", x - origin[0], y - origin[1]);
      for (const [name, value] of Object.entries(looks)) set(name, ...[value].flat());
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    finish: () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4)),
  };
}
