/* The grain that only the lamp shows. Each small hill of the paper throws its shade away from the lamp: none right under it, the most where the light grazes.
   It lies over the tiles too, and it only darkens, so black letters stay clean. It draws when the lamp moves or the page scrolls. lamp.js loads it when --thejase-paper-hills is more than 0 and the lamp moves. */
const NOISE = `#version 300 es
precision highp float; out vec4 c;
float h(vec2 p, float n) { p = mod(p, n); vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float v(vec2 p, float n) { vec2 i = floor(p), f = fract(p); f = f * f * f * (f * (f * 6. - 15.) + 10.); return mix(mix(h(i, n), h(i + vec2(1, 0), n), f.x), mix(h(i + vec2(0, 1), n), h(i + 1., n), f.x), f.y); }
float hill(vec2 p) { p /= 512.; return .75 * v(p * 48., 48.) + .4 * v(p * 96. + 7., 96.) + .1 * v(p * 192. + 3., 192.); }
void main() { vec2 p = gl_FragCoord.xy; c = vec4((vec2(hill(p + vec2(1, 0)) - hill(p - vec2(1, 0)), hill(p + vec2(0, 1)) - hill(p - vec2(0, 1))) * 2.2 + .5), 0, 1); }`;
const SHEET = `#version 300 es
precision highp float; uniform sampler2D slope; uniform vec2 lamp; uniform float high, ratio; out vec4 c;
void main() { vec2 p = vec2(gl_FragCoord.x, high - gl_FragCoord.y) / ratio, to = lamp - p; float away = length(to);
  vec2 n = (texture(slope, p * 2. / 512.).rg - .5) * 2.;
  float grazes = away / sqrt(away * away + 48400.), pale = mix(1., .55, smoothstep(300., 1400., away));
  float dark = max(0., dot(n, to / max(away, 1.))) * grazes * pale;
  float a = min(.055, dark * .09); c = vec4(vec3(.2, .157, .125) * a, a); }`;
const VERTEX = "#version 300 es\nvoid main() { vec2 p = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 4. - 1.; gl_Position = vec4(p, 0, 1); }";
let canvas, gl, at, goal, waits, ratio, on = false, place = {};
const make = (code) => { const p = gl.createProgram(); for (const [kind, text] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, code]]) { const s = gl.createShader(kind); gl.shaderSource(s, text); gl.compileShader(s); gl.attachShader(p, s); } gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error("graze: " + gl.getProgramInfoLog(p)); return p; };
const home = () => [scrollX - innerWidth * .6, scrollY - innerHeight * 1.2];
const fit = () => { const { clientWidth: w } = document.documentElement, h = document.body.offsetHeight; ratio = Math.min(devicePixelRatio, 2, Math.sqrt(9e6 / (w * h))); canvas.width = Math.round(w * ratio); canvas.height = Math.round(h * ratio); canvas.style.width = `${w}px`; canvas.style.height = `${h}px`; gl.viewport(0, 0, canvas.width, canvas.height); ask(); };
const draw = () => { waits = false; if (!on) return; const to = goal ?? home(), way = [to[0] - at[0], to[1] - at[1]], rests = Math.hypot(...way) < .5; at = rests ? to : [at[0] + way[0] * .14, at[1] + way[1] * .14];
  const from = Math.max(0, scrollY - 300), end = Math.min(canvas.height / ratio, scrollY + innerHeight + 300); gl.scissor(0, Math.floor((canvas.height / ratio - end) * ratio), canvas.width, Math.ceil((end - from) * ratio));
  gl.uniform2f(place.lamp, ...at); gl.uniform1f(place.high, canvas.height); gl.uniform1f(place.ratio, ratio); gl.drawArrays(gl.TRIANGLES, 0, 3); if (!rests) ask(); };
const ask = () => { if (!waits && on) { waits = true; requestAnimationFrame(draw); } };
const start = () => { canvas = Object.assign(document.createElement("canvas"), { ariaHidden: "true", className: "paper-hills" }); canvas.style.cssText = "position:absolute;z-index:2147480000;inset:0 auto auto 0;pointer-events:none;max-width:none"; gl = canvas.getContext("webgl2", { antialias: false, preserveDrawingBuffer: true, powerPreference: "low-power" }); if (!gl) return false;
  const noise = make(NOISE), sheet = make(SHEET), t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 512, 512, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); gl.viewport(0, 0, 512, 512); gl.useProgram(noise); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.useProgram(sheet); for (const n of ["lamp", "high", "ratio"]) place[n] = gl.getUniformLocation(sheet, n); gl.enable(gl.SCISSOR_TEST); document.body.append(canvas); at = home();
  addEventListener("pointermove", ({ clientX, clientY, pointerType }) => { if (pointerType !== "touch") { goal = [clientX + scrollX, clientY + scrollY]; ask(); } }, { passive: true }); document.addEventListener("pointerleave", () => { goal = undefined; ask(); }); addEventListener("scroll", ask, { passive: true }); new ResizeObserver(() => on && fit()).observe(document.body); return true; };
/** Shows the hills or hides them, and says whether they can be shown. */
export function graze(wants) {
  on = wants;
  if (on && !canvas && !start()) on = false;
  if (canvas) canvas.hidden = !on;
  document.documentElement.toggleAttribute("data-grazes", on);
  if (on) fit();
}
