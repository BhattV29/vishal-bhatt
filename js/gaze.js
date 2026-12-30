/* The eyeball in the hero: a blue iris as a glass ball, with charts and dials moving in it, after the Pinterest clip "Reflection in eye".
   Drawn from nothing. js/opening.js lets it form in the centre out of the last energy of the burst (form); when the film ends
   ("hero-ready") the css rolls it to the left, where it uncovers the name. The iris is painted once; the reflections, a flat drawing
   bent over the ball, and the light change after that. It rests while out of view.
   All sizes are shares of the radius of the ball; y points up in the shaders and down in the drawings. */
(() => {
  const root = document.documentElement, hero = document.querySelector(".hero"), box = hero.querySelector(".gaze"), canvas = box.querySelector("canvas");
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches, LOOP = 6;      // seconds for one round of the reflections
  const clamp = v => Math.max(0, Math.min(1, v)), ease = v => v * v * (3 - 2 * v), span = (t, a, b) => ease(clamp((t - a) / (b - a))), mix = (a, b, t) => a + (b - a) * t, TAU = Math.PI * 2;
  let seed = 11; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647), many = (n, f) => Array.from({ length: n }, (_, i) => f(i));
  const HEAD = `precision highp float; varying vec2 uv; uniform vec2 size, mid; uniform float R;
  float h3(vec3 p) { p = fract(p * .3183099 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
  float noise(vec3 x) { vec3 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f);
    return mix(mix(mix(h3(i), h3(i + vec3(1,0,0)), f.x), mix(h3(i + vec3(0,1,0)), h3(i + vec3(1,1,0)), f.x), f.y),
               mix(mix(h3(i + vec3(0,0,1)), h3(i + vec3(1,0,1)), f.x), mix(h3(i + vec3(0,1,1)), h3(i + vec3(1,1,1)), f.x), f.y), f.z); }
  float fbm(vec3 p) { float s = 0., a = .5; for (int i = 0; i < 5; i++) { s += a * noise(p); p = p * 2.03 + 7.1; a *= .5; } return s; }
  float S(float a, float b, float x) { return smoothstep(a, b, x); }
  float bell(float x, float w) { return exp(-x * x / (w * w)); }
  vec2 place() { return (vec2(uv.x, uv.y) * size - mid) / R; }`;

  const IRIS = HEAD + `
  void main() {
    vec2 p = place(); float r = length(p), wob = fbm(vec3(p / max(r, .001) * 3.2, 2.)); vec2 dir = p / max(r, .001);
    vec2 turn = dir + .045 * vec2(noise(vec3(p * 7., 1.)), noise(vec3(p * 7., 4.)));
    float wide = noise(vec3(turn * 9., r * 1.3)), fib = noise(vec3(turn * 24., r * 2.1)), fine = noise(vec3(turn * 62., r * 3.4)), hair = noise(vec3(dir * 130., r * 4.));
    float collar = .450 + .16 * (wob - .5) + .075 * (noise(vec3(dir * 11., 3.)) - .5), inner = S(collar + .02, collar - .03, r);
    vec3 light = vec3(.090, .440, .760), blue = vec3(.030, .165, .430), outer = vec3(.075, .300, .560), deep = vec3(.008, .030, .115);
    vec3 col = mix(blue, light, S(.35, .85, wide * .55 + fib * .5)); col = mix(col, outer, S(.60, .86, r + .10 * (fib - .5)) * .75);
    col = mix(col, deep, .85 * S(.52, .80, 1. - fib) * S(.95, .55, r)); col *= .62 + .78 * fine; col *= .82 + .36 * hair;
    float crypt = S(.60, .80, noise(vec3(turn * 6.5, r * 2.6 + 5.))) * S(collar, collar + .08, r) * S(.86, .68, r); col = mix(col, deep, crypt * .62);
    vec3 rays = mix(vec3(.020, .090, .270), vec3(.240, .640, .900), pow(noise(vec3(dir * 40., r * 1.4)), 1.5)) * (.55 + .65 * hair); col = mix(col, rays, inner);
    col += vec3(.16, .50, .72) * bell(r - collar, .011 + .012 * wide) * pow(noise(vec3(dir * 9., 7.)), 1.6) * 1.1;
    col *= 1. - .50 * bell(r - collar - .035, .022) * S(.3, .7, wide); col += vec3(.07, .24, .36) * bell(r - .80, .045) * (.25 + .6 * fib);
    col *= .74 + .75 * S(-.2, .9, dot(p, normalize(vec2(-.35, -.8))));                                                   // light gathers away from the window
    col = mix(col, vec3(.012, .030, .105), S(.80, 1.0, r) * .92);
    col = mix(vec3(.003, .010, .030), col, S(.232, .262, r + .008 * (noise(vec3(dir * 16., 1.)) - .5)));
    gl_FragColor = vec4(pow(max(col, 0.), vec3(.86)), 1.);
  }`;

  const TOGETHER = HEAD + `
  uniform sampler2D iris, shown; uniform vec2 look; uniform float t, open, form;                                         // look: where the pupil stands; form: 0 not there, 1 complete
  void main() {
    vec2 p = place(); float r = length(p), px = 1.6 / R; vec2 dir = p / max(r, .001);
    float halo = exp(-max(r - 1., 0.) * 4.6) * S(1.56, 1.05, r) * .46 * S(.55, 1., form); vec3 col = vec3(.10, .46, .86) * halo; float a = halo * .55;      // the glow round it
    if (r < 1.05) {
      float dome = sqrt(max(0., 1. - r * r)), pull = (.018 * sin(t * 1.0472) + .05 * open) * S(1., .25, r) * S(0., .2, r);      // the pupil breathes, and widens for the charts
      vec2 q = (p - look * dome) * (1. - pull / max(r, .05)); vec3 ball = texture2D(iris, (q * R + mid) / size).rgb;
      vec2 f = p - look * dome; float fr = length(f), on = S(.985, .90, r); vec2 h = f * (.80 + .235 * fr * fr) * .5 + .5; float o = .0022 + .002 * r;      // the reflections follow the curve
      vec3 seen = vec3(texture2D(shown, h + vec2(o, 0.)).r, texture2D(shown, h).g, texture2D(shown, h - vec2(o, 0.)).b);
      vec3 soft = texture2D(shown, h + vec2(.006, .004)).rgb + texture2D(shown, h - vec2(.006, .004)).rgb + texture2D(shown, h + vec2(-.005, .007)).rgb + texture2D(shown, h - vec2(-.005, .007)).rgb;
      ball *= 1. - .34 * open * on; ball += (seen * 1.02 + soft * .10) * on * mix(1., .55, S(.6, 1., r)) * S(.72, 1., form);
      // glass: a window on the right, light along the rim, a soft shine above
      float v = (p.y + .20) / .66, l = mix(.45, .345, v), rr = .715 - .155 * v * v, pane = S(l - .012, l + .014, p.x) * S(rr + .014, rr - .014, p.x) * S(-.02, .03, v) * S(1.02, .95, v);
      ball = mix(ball, vec3(.34, .68, .98) * (.80 + .22 * v), pane * (.42 + .26 * v) * S(.8, 1., form));
      float rim = pow(S(.72, 1., r), 3.); ball += vec3(.12, .52, .95) * rim * (.35 + .85 * S(.1, 1., dot(dir, normalize(vec2(-.6, .8)))) + .55 * S(.3, 1., dot(dir, normalize(vec2(.55, -.85)))));
      vec2 k = (p - vec2(-.34, .66)) * mat2(.86, -.5, .5, .86); ball += vec3(.55, .80, 1.) * exp(-dot(k * vec2(2.6, 8.), k * vec2(2.6, 8.))) * .34;
      // forming: it spreads from the pupil outwards behind a burning edge
      float torn = fbm(vec3(dir * 2.6, r * 3. - t * 2.)) - .5, front = form * 1.32 - .16, d = front + torn * .30 * S(1.05, .75, front) - r, there = form >= 1. ? 1. : S(-.01, .035, d);
      float burn = form >= 1. ? 0. : bell(d - .01, .075) * S(1.20, .95, front) * S(0., .06, form); ball += vec3(.30, .80, 1.) * burn * 1.5;
      float disc = S(1. + px, 1. - px, r); there *= disc; col = mix(col, ball, there); a = mix(a, 1., there);
      col += vec3(.16, .62, 1.) * burn * (1. - there) * disc; a = max(a, burn * .5 * disc);
    }
    gl_FragColor = vec4(min(col, 1.), min(a, 1.));
  }`;

  /* ---------- The reflections: a flat drawing, 2 wide and 2 high ---------- */
  const SHEET = 800, sheet = document.createElement("canvas"), c = sheet.getContext("2d"); sheet.width = sheet.height = SHEET;
  const WHITE = "205,232,245", CYAN = "110,215,240", GREEN = "120,245,190";
  const ink = (rgb, a, w = .006) => { c.strokeStyle = c.fillStyle = `rgba(${rgb},${a})`; c.lineWidth = w; };
  const line = (...p) => { c.beginPath(); c.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.stroke(); };
  const arc = (x, y, r, a, b) => { c.beginPath(); c.arc(x, y, r, a, b); c.stroke(); };
  const text = (s, x, y, h, a = .8, rgb = WHITE) => { c.save(); c.translate(x, y); c.scale(.001, .001); c.fillStyle = `rgba(${rgb},${a})`; c.font = `600 ${h * 1000}px "Red Hat Text", Arial, sans-serif`; c.fillText(s, 0, 0); c.restore(); };
  const bars = (x, y, w, h, n, t, k, rgb = WHITE) => { ink(rgb, .85 * k); for (let i = 0; i < n; i++) { const v = .18 + .82 * Math.abs(Math.sin(i * 1.7 + k * 3) * Math.cos(i * .61 + 1) * (.8 + .2 * Math.sin(t * TAU / LOOP * 3 + i * 2))); c.fillRect(x + w * i / n, y - h * v * k, w / n * .62, h * v * k); } };
  const wave = (x, y, w, h, kind, t, part, rgb = WHITE, a = .9, thick = .007) => { ink(rgb, a, thick); c.beginPath(); const n = 70, f = t * TAU / LOOP; for (let i = 0; i <= n * part; i++) { const u = i / n, v = kind === 0 ? Math.asin(Math.sin(u * 27 + f * 2)) * .5 * (.7 + .4 * Math.sin(u * 9)) : kind === 1 ? Math.sin(u * 9 + f) * .3 + Math.sin(u * 23 - f * 2) * .16 : Math.sin(u * 60 + f * 3) * Math.sin(u * 17 + f) * .8; i ? c.lineTo(x + w * u, y - h * v) : c.moveTo(x, y - h * v); } c.stroke(); };
  const table = (x, y, w, rows, cols, t, a) => { for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) { const v = Math.abs(Math.sin(i * 12.9 + j * 78.2 + Math.floor(t * 4) % 24 * (i % 3 === 0 ? 1.3 : 0))); text((v * 9.9).toFixed(j % 2 ? 2 : 1), x + j * w / cols, y + i * .043, .031, a * (.5 + v * .5)); } };

  function dial(x, y, r, a, t) {
    if (a <= 0 || r <= 0) return; const f = t * TAU / LOOP; c.save(); c.globalAlpha = a; c.translate(x, y); c.scale(r, r);
    const g = c.createRadialGradient(0, 0, 0, 0, 0, 1.1); g.addColorStop(0, "rgba(4,24,36,.75)"); g.addColorStop(.8, "rgba(4,24,36,.4)"); g.addColorStop(1, "rgba(4,24,36,0)"); c.fillStyle = g; c.beginPath(); c.arc(0, 0, 1.1, 0, TAU); c.fill();
    c.shadowColor = "#4ed4ff"; c.shadowBlur = 9;
    ink(WHITE, .9, .035); arc(0, 0, .98, f + .4, f + 5.2); ink(CYAN, .85, .075); arc(0, 0, .80, -f * 2, -f * 2 + 2.3); arc(0, 0, .80, -f * 2 + 2.9, -f * 2 + 4.1); ink(WHITE, .8, .03); arc(0, 0, .68, 0, TAU); ink(CYAN, .7, .10); arc(0, 0, .55, f * 3, f * 3 + 1.2); arc(0, 0, .55, f * 3 + 2.4, f * 3 + 4.4);
    ink(WHITE, .9, .035); arc(0, 0, .40, -f, -f + 5); ink(CYAN, .9, .05); arc(0, 0, .22, 0, TAU); c.shadowBlur = 0; ink(WHITE, .55, .02); for (let i = 0; i < 60; i++) { const b = i / 60 * TAU + f; line(Math.cos(b) * .87, Math.sin(b) * .87, Math.cos(b) * .93, Math.sin(b) * .93); }
    ink(WHITE, .7, .022); line(-1.25, 0, -1.02, 0); line(1.02, 0, 1.25, 0); c.restore();
  }
  /* One moment of the round, 0 to 6 seconds. Its last half second leads back to its first */
  function reflect(t) {
    c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = "source-over"; c.fillStyle = "#000"; c.fillRect(0, 0, SHEET, SHEET); c.setTransform(SHEET / 2, 0, 0, SHEET / 2, SHEET / 2, SHEET / 2); c.lineCap = "round"; c.globalCompositeOperation = "lighter";
    const calm = Math.max(1 - span(t, 1.45, 1.8), span(t, 5.45, 5.95)), full = span(t, 1.55, 2.0) * (1 - span(t, 5.4, 5.9)), step = a => span(t, a, a + .35) * (1 - span(t, 5.4, 5.9));
    if (calm > 0) {                                            // a few thin lines round the small dial
      c.save(); c.globalAlpha = calm; const s = Math.sin(t * TAU / LOOP) * .015; ink(CYAN, .8, .009); line(-.42 + s, -.30, -.12 + s, -.315, -.02 + s, -.29, .12 + s, -.27, .2, -.265); ink(WHITE, .7, .007); [-.08, -.03, .02, .07].forEach((y, i) => line(-.44 - (i % 2) * .05, y, -.29, y)); line(-.27, -.16, -.27, .12); line(-.22, .02, -.12, .02); line(-.72, .50, -.55, .505); line(.0, .53, .09, .53); line(.38, .32, .56, .31); line(.43, .345, .52, .34); line(.48, -.16, .58, -.15);
      wave(-.62, .43, .5, .02, 1, t, 1, CYAN, .5, .005); table(-.62, -.02, .13, 3, 1, t, .5); table(.44, .36, .2, 2, 2, t, .55); c.restore();
    }
    if (full > 0) {
      c.save(); c.globalAlpha = full; const p = [1.55, 1.65, 1.75, 1.85, 1.95].map(step);
      // left: waves in a frame, a table, a dark bar
      ink(WHITE, .55, .005); line(-.72, -.54, -.72, -.20, -.36, -.23); line(-.72, -.54, -.36, -.57, -.36, -.23); wave(-.70, -.41, .32, .07, 1, t, p[1]); ink(WHITE, .35, .03); line(-.70, -.605, -.40, -.63); table(-.31, -.55, .15, 7, 1, t, .75 * p[2]);
      ink(WHITE, .5, .02); line(-.72, -.135, -.55, -.14); ink(WHITE, .4, .005); line(-.74, -.12, -.74, .36); wave(-.73, .06, .58, .085, 0, t, p[0], WHITE, .95, .010); wave(-.73, .285, .58, .03, 1, t, p[2], WHITE, .8);
      // above: figures and bars between bright verticals
      ink(WHITE, .95, .013); line(-.17, -.72, -.11, -.28); line(.33, -.66, .40, -.37); table(-.09, -.80, .42, 5, 4, t, .75 * p[1]); bars(-.07, -.42, .40, .17, 26, t, p[1]); ink(WHITE, .8, .007); line(-.07, -.40, .33, -.385); line(-.03, -.345, .25, -.335); c.beginPath(); c.arc(-.03 + .28 * (.5 + .5 * Math.sin(t * TAU / LOOP * 2)), -.34, .011, 0, TAU); c.fill();
      arc(.50, -.47, .045, 0, TAU); arc(.50, -.47, .025, t, t + 4); wave(.56, -.47, .24, .07, 2, t, p[2]); ink(WHITE, .7, .012); line(.46, -.385, .80, -.36);
      // right: a wave, bars, small labels
      wave(.60, .04, .30, .05, 1, t, p[2]); table(.60, -.10, .22, 3, 2, t, .6 * p[3]); bars(.56, .42, .28, .14, 16, t, p[3]); text("DATA", .56, .225, .034, .75 * p[3]); text("TEST 04", .66, .225, .034, .75 * p[3]);
      // below: blocks, bars and gauges
      ink(WHITE, .8 * p[3], .028); line(-.70, .46, -.50, .46); line(-.46, .46, -.24, .46); line(-.70, .51, -.60, .51); line(-.55, .51, -.24, .51); wave(-.66, .67, .44, .05, 2, t, p[4]); bars(.02, .80, .34, .13, 22, t, p[4]); text("REQUIREMENTS", -.10, .555, .036, .8 * p[3]); text("RESULT", .22, .555, .036, .8 * p[3]); [.13, .24, .35].forEach((x, i) => { ink(CYAN, .85 * p[4], .008); arc(x, .625, .036, -1.6, -1.6 + TAU * (.55 + .35 * Math.sin(t * TAU / LOOP + i * 2))); }); table(.42, .57, .22, 4, 2, t, .6 * p[4]);
      // in the pupil: a grid of points, one line from the left and a green one to the right, each led by a bright point
      for (let i = 0; i < 9; i++) for (let j = 0; j < 9; j++) { const v = .5 + .5 * Math.sin(i * 1.9 + j * 2.7 + t * TAU / LOOP * 2); ink("90,185,235", v * .85 * p[1]); c.beginPath(); c.arc(.015 + i * .032, -.17 + j * .032, .0062 + v * .004, 0, TAU); c.fill(); }
      ink(WHITE, .5, .005); c.setLineDash([.008, .018]); line(-.02, -.13, -.02, .40); c.setLineDash([]);
      const run = mix(-.9, -.115, span(t, 1.7, 2.7)); c.shadowColor = "#bfefff"; c.shadowBlur = 14; ink("240,250,255", .95, .015); line(-.95, .335, run, .335); c.beginPath(); c.arc(run, .335, .024, 0, TAU); c.fill(); const far = mix(-.03, .92, span(t, 1.9, 2.8)); ink(GREEN, .75, .010); line(-.03, -.125, far, -.085); ink("225,255,240", .95); c.beginPath(); c.arc(-.03, -.125, .018, 0, TAU); c.fill(); c.shadowBlur = 0;
      c.restore();
    }
    // the dial: small, growing, gone, and back in front of the charts
    const s = Math.sin(t * TAU / LOOP * 2) * .006;
    dial(.185 + s, -.005, mix(.20, .34, span(t, 1.05, 1.7)), 1 - span(t, 1.62, 1.85), t); dial(mix(.27, .185 + s, span(t, 5.4, 6)), mix(.035, -.005, span(t, 5.4, 6)), mix(mix(.10, .30, span(t, 2.9, 3.5)), .20, span(t, 5.3, 6)), span(t, 2.85, 3.15), t);
    return full;
  }

  /* ---------- Putting it together ---------- */
  let gl, iris, together, irisMap, shownMap, frame_, S_ = 0, R = 0, form = root.classList.contains("building") ? 0 : 1;
  function setUp() {
    gl = canvas.getContext("webgl", { antialias: false, alpha: true, premultipliedAlpha: true }); if (!gl) throw new Error("no WebGL");
    const make = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
    const vertex = make(gl.VERTEX_SHADER, "attribute vec2 p; varying vec2 uv; void main() { uv = p * .5 + .5; gl_Position = vec4(p, 0., 1.); }");
    const program = src => { const p = gl.createProgram(); gl.attachShader(p, vertex); gl.attachShader(p, make(gl.FRAGMENT_SHADER, src)); gl.bindAttribLocation(p, 0, "p"); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)); const at = {}; return { p, u: n => (n in at ? at[n] : (at[n] = gl.getUniformLocation(p, n))) }; };
    iris = program(IRIS); together = program(TOGETHER);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    const map = () => { const m = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, m); [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]].forEach(a => gl.texParameteri(gl.TEXTURE_2D, ...a)); return m; };
    irisMap = map(); shownMap = map(); frame_ = gl.createFramebuffer(); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
  }
  const shape = p => { gl.useProgram(p.p); gl.uniform2f(p.u("size"), S_, S_); gl.uniform2f(p.u("mid"), S_ / 2, S_ / 2); gl.uniform1f(p.u("R"), R); };
  function paint() {                                           // the iris, once for each size of the window
    const w = box.offsetWidth; if (!w) return; S_ = canvas.width = canvas.height = Math.round(w * Math.min(devicePixelRatio || 1, 2, 1500 / w)); R = S_ / 3.2;      // .gaze is 3.2 times as wide as the radius of the ball
    gl.bindTexture(gl.TEXTURE_2D, irisMap); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, S_, S_, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.bindFramebuffer(gl.FRAMEBUFFER, frame_); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, irisMap, 0); gl.viewport(0, 0, S_, S_); shape(iris); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }
  function draw(t) {
    if (!S_) return; const open = reflect(t);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, shownMap); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, sheet); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, irisMap);
    shape(together); gl.uniform1i(together.u("iris"), 0); gl.uniform1i(together.u("shown"), 1); gl.uniform1f(together.u("t"), t); gl.uniform1f(together.u("open"), open); gl.uniform1f(together.u("form"), form); gl.uniform2f(together.u("look"), look[0], -look[1]);
    gl.viewport(0, 0, S_, S_); gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  let t = 0, last = 0, seen = true, running = false, held = false;
  const ready = () => !root.classList.contains("building");
  /* Where it looks (x to the right, y down): straight ahead in the centre; at the name from the moment that appears; at the mouse while it
     moves over the hero, and back to the name when it rests or leaves */
  const ASIDE = .34, FURTHEST = .42, NOTICE = 380, REST = 1400;      // shares of the radius: at the name, at the mouse; milliseconds: the name begins to show (css), the mouse counts as resting
  const upright = matchMedia("(max-width: 820px), (max-aspect-ratio: 1/1)"), atName = () => (upright.matches ? [0, ASIDE] : [ASIDE, .02]);
  let look = form ? atName() : [0, 0], since = -1e4, mouse = null, moved = -1e4;      // since: when the roll to the left began
  let known = null;                                            // the browser also reports a resting mouse when the page moves under it: only a new place counts
  hero.addEventListener("pointermove", e => {
    if (e.pointerType !== "mouse") return;
    if (known && Math.hypot(e.clientX - known[0], e.clientY - known[1]) >= 1) { mouse = [e.clientX, e.clientY]; moved = performance.now(); }
    known = [e.clientX, e.clientY];
  });
  hero.addEventListener("pointerleave", () => { mouse = null; });
  function turn(now, dt) {
    let goal = now - since < NOTICE ? [0, 0] : atName(), slow = 330;
    if (mouse && now - moved < REST && now - since > 2600) {
      const b = box.getBoundingClientRect(), x = mouse[0] - b.left - b.width / 2, y = mouse[1] - b.top - b.height / 2, far = Math.hypot(x, y) || 1, much = FURTHEST * (1 - Math.exp(-far / (b.width / 3.2)));
      goal = [x / far * much, y / far * much]; slow = 120;
    }
    const k = 1 - Math.exp(-dt / slow); look = look.map((v, i) => v + (goal[i] - v) * k);
  }
  const step = now => { if (!seen || held || !ready()) { running = false; return; } const dt = Math.min(100, now - last); t = (t + dt / 1000) % LOOP; last = now; turn(now, dt); draw(t); requestAnimationFrame(step); };
  const run = () => { if (!running && !still && gl && seen && !held && ready()) { running = true; last = performance.now(); requestAnimationFrame(step); } };
  const fail = e => { console.error(e); gl = null; hero.classList.add("no-gaze"); };      // the name goes back to the centre
  try {
    setUp(); paint(); draw(still ? 4 : 0);
    addEventListener("hero-ready", () => { form = 1; since = performance.now(); look = [0, 0]; run(); });
    let waiting = 0; addEventListener("resize", () => { clearTimeout(waiting); waiting = setTimeout(() => { if (gl) { if (still) look = atName(); paint(); draw(still ? 4 : t); } }, 150); });
    new IntersectionObserver(e => { seen = e.at(-1).isIntersecting; run(); }).observe(hero);
    canvas.addEventListener("webglcontextlost", () => fail("the eyeball lost its canvas")); run();
    window.heroGaze = { form(k, v) { form = k; t = v; look = [0, 0]; draw(t); }, at(v) { held = true; draw(v); }, go() { held = false; run(); } };      // for checking: heroGaze.at(3) shows second 3
  } catch (e) { fail(e); }
})();
