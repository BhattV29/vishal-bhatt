/* Projects. The opening: a black screen, a blue dot drops in, .PROJECTS slides out from behind it, and the view goes through the
   dot into the corridor. One scroll brings the whole heading, the next one goes through the dot; scrolling up does the same backwards.
   Then a wireframe corridor. Scrolling walks down it; the projects hang on its walls, floor and ceiling and throw their
   colour onto the lines around them. The one just ahead is named at the lower left. Selecting a picture takes it off the wall:
   it flies forward, bending like cloth; the cells of the corridor fill with flickering 0s and 1s, and its details arrive beside it as
   the same digits, which turn into words. A small button turns the corridor from black to white.
   After the last project the corridor goes on to its end; daylight grows there and the visitor walks out into it.
   Everything about the projects is written in index.html (.works); nothing here has to change to add one.
   Own WebGL code, no library. Without WebGL the plain list in index.html is shown instead. */
(() => {
  const section = document.querySelector(".projects"), stage = section.querySelector(".stage"), canvas = stage.querySelector("canvas");
  const gl = canvas.getContext("webgl2", { antialias: false, alpha: false, powerPreference: "high-performance" });
  if (!gl) return;
  section.classList.add("ready");
  const still = matchMedia("(prefers-reduced-motion: reduce)"), $ = s => section.querySelector(s);
  const works = [...section.querySelectorAll(".works > li")].map((el, i) => ({
    i, el, name: el.querySelector("h3").textContent, src: el.querySelector("img").getAttribute("src"),
    shape: el.querySelector("img").width / el.querySelector("img").height, colour: el.dataset.colour, glow: el.dataset.colour.match(/\w\w/g).map(h => (parseInt(h, 16) / 255) ** 1.6), rgb: el.dataset.colour.match(/\w\w/g).map(h => parseInt(h, 16) / 255),
    fly: 0, out: false, on: 0 }));
  const N = works.length;

  const title = $(".title");
  // Adjust these: distance between two pictures, how far ahead of the visitor the named one hangs, screens of scrolling for each
  const GAP = 6, AHEAD = 3.05, PACE = 1.2;
  const FAR = .7;                                      // size of the next picture while it waits in the distance; it blooms once the visitor has walked past the one before
  const PLACES = ["right", "left", "floor", "right", "ceiling", "left"];      // where the pictures hang, in turn
  const SIGHT = 40, SLICES = 110, LIGHTS = 6;
  const { sin, cos, PI } = Math, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), ease = t => t * t * (3 - 2 * t);
  const EXIT = still.matches ? .45 : .9, WAY_OUT = 9;    // screens of scrolling for the way out; how far the end of the corridor is behind the last project
  const LEAD = 2.3;                                    // screens of scrolling for the opening
  section.style.height = `${100 + LEAD * 100 + (N - 1) * PACE * 100 + EXIT * 100}svh`;

  /* ---------- Shaders ---------- */
  // Every point is given as x, y in the corridor and z along it; the corridor itself winds gently
  const WAY = `uniform float cam, aspect, lens; uniform vec2 eye; uniform mat3 look;
    vec2 wind(float s) { return vec2(.8 * sin(s * .13) + .22 * sin(s * .29 + 1.), .3 * sin(s * .11 + 2.)); }
    vec2 lean(float s) { return vec2(.104 * cos(s * .13) + .0638 * cos(s * .29 + 1.), .033 * cos(s * .11 + 2.)); }
    vec3 place(vec3 p) { float d = p.z - cam; vec2 c = wind(p.z) - wind(cam) - lean(cam) * d; return look * vec3(p.xy + c - eye, -d); }
    vec4 shot(vec3 v) { return vec4(v.x * lens / aspect, v.y * lens, -1.005 * v.z - .1, -v.z); }`;
  const program = (v, f) => {
    const p = gl.createProgram();
    [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]].forEach(([type, code]) => { const s = gl.createShader(type); gl.shaderSource(s, "#version 300 es\nprecision highp float;\n" + code); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); gl.attachShader(p, s); });
    gl.bindAttribLocation(p, 0, "at"); gl.linkProgram(p);
    const known = {}; return { p, u: n => (known[n] ??= gl.getUniformLocation(p, n)) };
  };
  const walls = program(`in vec3 at; uniform vec2 room; uniform vec3 lamp[${LIGHTS}], tint[${LIGHTS}]; out float d; out vec2 g; out vec3 glow; flat out float side; ${WAY}
    void main() { float s = floor(cam / .5) * .5 - .5 + at.z * ${SIGHT.toFixed(1)}; float a = at.x * 2. - 1.;
      vec3 q = at.y < .5 ? vec3(a * room.x, -room.y, s) : at.y < 1.5 ? vec3(room.x, a * room.y, s) : at.y < 2.5 ? vec3(-a * room.x, room.y, s) : vec3(-room.x, -a * room.y, s);
      side = mod(at.y, 2.); d = q.z - cam; glow = vec3(0.); for (int i = 0; i < ${LIGHTS}; i++) { vec3 o = q - lamp[i]; float r = dot(o, o); glow += tint[i] / (1. + r * 1.5 + r * r * .25); }      // worked out at the corners of a fine mesh: much cheaper than for every pixel
      g = vec2(at.x * (at.y == 0. || at.y == 2. ? 8. : 5.), s / .62); gl_Position = shot(place(q)); }`,
    `in float d; in vec2 g; in vec3 glow; flat in float side; uniform float lit, dim, reach, time, end, sun; uniform vec3 accent; out vec4 colour;
    float chance(vec2 v) { return fract(sin(dot(v, vec2(127.1, 311.7))) * 43758.5453); }
    // one 0 or 1 in every quarter of a cell; each changes at its own pace
    float digit(vec2 at) { vec2 id = floor(at), f = fract(at) - .5; f = side > .5 ? f.yx : f; float own = chance(id), beat = floor(time * (1.5 + own * 4.) + own * 9.); if (chance(id + beat * .37) < .42) return 0.;
      vec2 soft = vec2(fwidth(at.x) + fwidth(at.y)); float ring = abs(length(f * vec2(1.55, 1.)) - .27), bar = max(abs(f.x) - .035, abs(f.y) - .28), shape = chance(id + beat) > .5 ? ring - .045 : bar;
      return (1. - smoothstep(0., soft.x * .8 + .01, shape)) * clamp(1.4 - soft.x * 2.2, 0., 1.) * (.35 + .65 * own); }
    void main() { if (d > end) discard; vec2 w = fwidth(g), l = abs(fract(g - .5) - .5) / w;
      vec2 thin = (1. - smoothstep(.35, 1.25, l)) * clamp(1.5 - w * 2.2, 0., 1.); float wire = max(thin.x, thin.y), haze = exp(-max(d, 0.) * .075), shown = smoothstep(reach, reach - 5., d);
      vec3 dark = vec3(.012) + glow * .13 + wire * (vec3(.6) + glow * 1.5) * haze * shown;
      vec3 light = vec3(.955) * (1. - .05 * (1. - haze)) - (1. - normalize(glow + .001)) * min(dot(glow, vec3(.33)), 1.) * .16 - wire * vec3(.32) * haze * shown;
      float day = sun * exp(-max(end - d, 0.) * .34);      // daylight falling in from the end
      dark += day * vec3(.5, .56, .66) * (.42 + wire * 1.1); light += day * .06; vec3 c = mix(dark, light, lit); c = mix(c, vec3(mix(.008, .965, lit)), dim * .86);
      if (dim > .01) c = mix(c, mix(accent, accent * .75, lit), digit(g * 2.) * dim * haze * .5); colour = vec4(c, 1.); }`);
  const sheets = program(`in vec3 at; uniform vec3 spot, across, up; uniform vec4 front; uniform float fly, time, still; out vec2 uv; out float d, bend; ${WAY}
    void main() { vec2 a = at.xy - .5; vec3 q = spot + across * a.x + up * a.y; vec3 from = place(q);
      float t = clamp(fly * 1.5 - (a.x * .3 + .5 * .3 + (.5 - a.y) * .2), 0., 1.); t = t * t * t * (t * (6. * t - 15.) + 10.); float air = sin(t * 3.14159);
      vec3 to = vec3(front.x + a.x * front.z, front.y + a.y * front.w, -2.); to.z += .02 * sin(time * 1.3 + a.x * 5.) * (1. - still);
      vec3 v = mix(from, to, t); v.z += air * (.1 * sin(a.x * 7. + fly * 7.) + .16 * cos(a.y * 5. + fly * 4.)); v.y += air * .1 * sin(a.x * 5. + 1.);
      uv = vec2(at.x, 1. - at.y); d = mix(q.z - cam, 0., t); bend = air; gl_Position = shot(v); }`,
    `in vec2 uv; in float d, bend; uniform sampler2D art; uniform float lit, dim, show, time, hover; out vec4 colour;
    void main() { float row = floor(uv.y * 90.), n = fract(sin(row * 91.7 + floor(time * 14.)) * 4375.5), slip = bend * bend * step(.62, n) * (n - .62) * .16 * smoothstep(.45, 0., uv.x);
      vec4 here = texture(art, uv); if (here.a < .004) discard;      // pictures may be see-through
      vec3 c = vec3(texture(art, uv + vec2(slip, 0.)).r, here.g, texture(art, uv - vec2(slip, 0.)).b);
      float haze = exp(-max(d - 2., 0.) * .055); vec3 back = vec3(mix(.012, .955, lit)) * here.a; c = mix(back, c * (1. + .1 * hover), haze); vec2 rim = min(uv, 1. - uv) / fwidth(uv); colour = vec4(mix(c, back, dim * .8), here.a) * show * clamp(min(rim.x, rim.y), 0., 1.); }`);

  // The light at the end: a glare round the opening, drawn over everything else
  const glare = program(`in vec3 at; out vec2 p; void main() { p = at.xy * 2. - 1.; gl_Position = vec4(p, 0., 1.); }`,
    `in vec2 p; uniform vec2 where, half_; uniform float sun, aspect; out vec4 colour;
    void main() { vec2 o = (p - where) * vec2(aspect, 1.), q = max(abs(o) - half_, 0.); float far = length(q) / (half_.y + .02), near = length(o) / (half_.y * 2.6 + .05);
      float ray = .5 + .5 * sin(atan(o.y, o.x) * 9.) * sin(atan(o.y, o.x) * 5. + 1.); float k = sun * (exp(-far * 1.5) * .5 + exp(-near * 1.1) * (.2 + .14 * ray)); colour = vec4(vec3(.86, .93, 1.) * k, 0.); }`);

  /* ---------- Shapes: four long strips for the corridor, one fine sheet for the pictures ---------- */
  const grid = (cols, rows, put) => { const v = [], t = []; for (let r = 0; r <= rows; r++) for (let c = 0; c <= cols; c++) v.push(...put(c / cols, r / rows)); for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) { const i = r * (cols + 1) + c, j = i + cols + 1; t.push(i, i + 1, j, i + 1, j + 1, j); } return { v, t }; };
  const mesh = ({ v, t }) => { const a = gl.createVertexArray(); gl.bindVertexArray(a); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(t), gl.STATIC_DRAW); gl.bindVertexArray(null); return { a, n: t.length }; };
  const tube = { v: [], t: [] };
  [0, 1, 2, 3].forEach(k => { const g = grid(12, SLICES, (x, z) => [x, k, z ** 1.5]), from = tube.v.length / 3; tube.v.push(...g.v); tube.t.push(...g.t.map(i => i + from)); });
  const tubeMesh = mesh(tube), sheetMesh = mesh(grid(28, 28, (x, y) => [x, y, 0])), plain = mesh(grid(1, 1, (x, y) => [x, y, 0]));

  /* ---------- Pictures ---------- */
  const load = () => works.forEach(w => {
    const img = new Image();
    img.onload = () => { w.art = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, w.art); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img); gl.generateMipmap(gl.TEXTURE_2D);
      const fine = gl.getExtension("EXT_texture_filter_anisotropic"); if (fine) gl.texParameterf(gl.TEXTURE_2D, fine.TEXTURE_MAX_ANISOTROPY_EXT, 8);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T].forEach(k => gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE)); run(); };
    img.src = w.src;
  });

  /* ---------- Size ---------- */
  let sharp = 1, slow = 0;                             // on a slow computer the scene is drawn a little coarser
  let W = 1, H = 1, lens = 1.5, room = [2.2, 1.4], narrow = false, clear = 4;
  function measure() {
    W = stage.clientWidth; H = stage.clientHeight; narrow = W < 821;
    const d = Math.min(1.5, devicePixelRatio || 1) * sharp; canvas.width = Math.round(W * d); canvas.height = Math.round(H * d);
    lens = 1.42; room = [clamp(1.4 * W / H * .94, .95, 2.35), 1.4];
    // how far on a picture must lie on the floor to be seen above the large name, wherever that starts in this window
    const name = title.getBoundingClientRect().bottom - stage.getBoundingClientRect().top - parseFloat(getComputedStyle(title).fontSize) * 1.12; clear = clamp(room[1] * lens / 2 / Math.max(.05, name / H - .5) * 1.08, 3.4, 7);
    measureGate(); drawGate(passed); run();
  }
  // Picture n of the endless corridor: where it hangs. The projects repeat further on, so the corridor never looks finished
  function hang(n) {
    const w = works[((n % N) + N) % N], s = n * GAP + AHEAD, side = PLACES[((n % N) + N) % N % PLACES.length], [x, y] = room, off = .025;
    const upright = side === "right" || side === "left", full = Math.min(upright ? 1.78 : x * 1.25, (upright ? 2.2 : 2) / (upright ? w.shape : 1 / w.shape)), away = n - at, open = clamp((.7 - away) / .48), bloom = away <= .22 ? 1 : open ** 2 * (3 - 2 * open) + .1 * sin(open * PI) * open, big = full * (FAR + (1 - FAR) * bloom), h = upright ? big : big / w.shape, wide = h * w.shape;
    // a wall picture hangs just far enough ahead to be seen whole; one on the floor fades as the visitor walks up to it, so it never lies behind the next name
    const on = upright ? s + clamp(x * lens * H / W * (narrow ? 1.24 : 1.06) - AHEAD + wide / 2, 0, 1.6) : s, floor = s - AHEAD + clear + h / 2, seen = side === "floor" ? clamp((floor - cam - (clear + h / 2 - 2.9)) / 1.6) : 1;
    return { n, w, s, seen, bloom: clamp(bloom), ...(side === "right" ? { spot: [x - off, .1, on], across: [0, 0, -wide], up: [0, h, 0] } : side === "left" ? { spot: [off - x, .1, on], across: [0, 0, wide], up: [0, h, 0] }
      : side === "floor" ? { spot: [0, off - y, floor], across: [wide, 0, 0], up: [0, 0, h] } : { spot: [0, y - off, s], across: [wide, 0, 0], up: [0, 0, -h] }) };
  }
  // The same bending as in the shader, to know where a picture is on the screen
  const wind = s => [.8 * sin(s * .13) + .22 * sin(s * .29 + 1), .3 * sin(s * .11 + 2)], lean = s => [.104 * cos(s * .13) + .0638 * cos(s * .29 + 1), .033 * cos(s * .11 + 2)];
  function onScreen(q) {
    const d = q[2] - cam, a = wind(q[2]), b = wind(cam), l = lean(cam), v = [q[0] + a[0] - b[0] - l[0] * d - eye[0], q[1] + a[1] - b[1] - l[1] * d - eye[1], -d], z = -(turn[2] * v[0] + turn[5] * v[1] + turn[8] * v[2]);
    return z < .12 ? null : [((turn[0] * v[0] + turn[3] * v[1] + turn[6] * v[2]) * lens * H / W / z + 1) / 2 * W, (1 - (turn[1] * v[0] + turn[4] * v[1] + turn[7] * v[2]) * lens / z) / 2 * H];
  }

  /* ---------- The opening ---------- */
  const outside = $(".outside"), ENDS = (N - 1) * GAP + AHEAD + WAY_OUT; let leave = 0;      // where the corridor ends; how far the visitor is on the way out
  const gate = $(".gate"), dot = gate.querySelector(".dot"), word = gate.querySelector("p"), BLUE = "31, 63, 255";
  word.innerHTML = [...word.textContent].map(c => `<span><b>${c}</b></span>`).join("");
  const letters = [...word.querySelectorAll("b")]; let shape = null, through = 0, passed = 0;      // through: 0 to 1 while going through the dot
  const span = (v, a, b) => clamp((v - a) / (b - a)), glide = t => 1 - (1 - t) ** 3;
  const bounce = t => { const n = 7.5625, d = 2.75; return t < 1 / d ? n * t * t : t < 2 / d ? n * (t -= 1.5 / d) * t + .75 : t < 2.5 / d ? n * (t -= 2.25 / d) * t + .9375 : n * (t -= 2.625 / d) * t + .984375; };
  function measureGate() {
    gate.style.display = "";                           // it cannot be measured while hidden; drawGate() hides it again
    const size = parseFloat(getComputedStyle(word).fontSize), r = size * .088, gap = size * .075, long = word.offsetWidth, left = (W - long - gap - 2 * r) / 2, base = H * .5 + size * .364;
    shape = { size, r, x: left + r, y: base - r, textX: left + 2 * r + gap, textY: base - size * .864 };
  }
  // -1 to 0: the section comes into view. 0 to 1: the opening itself
  const opening = () => { const v = scrollY - section.offsetTop; return v < 0 ? Math.max(-1, v / innerHeight) : Math.min(1, v / (LEAD * innerHeight)); };
  function drawGate(v) {
    const { r, x, y, textX, textY } = shape, fall = still.matches ? 1 : span(v, -.5, .07), out = still.matches ? 1 : span(v, .1, .46);
    through = still.matches ? (v > .6 ? 1 : 0) : span(v, .58, .985); gate.style.display = through === 1 ? "none" : ""; canvas.style.visibility = through ? "" : "hidden"; if (through === 1) { canvas.style.clipPath = ""; return; }
    const drop = (bounce(fall) - 1) * H * .62, squash = fall < 1 && fall > .3 ? Math.max(0, 1 - Math.abs(drop) / (H * .05)) * .28 : 0, side = (1 - glide(span(out, 0, .8))) * (W / 2 - x);      // the dot starts in the middle and makes room for the word
    const zoom = through ** 1.35, big = Math.exp(Math.log(Math.hypot(W, H) * .56 / r) * zoom), aim = ease(span(zoom, 0, .55)), cx = x + side + (W / 2 - x) * aim, cy = y + drop + (H / 2 - y) * aim, R = r * big;
    const fill = 1 - span(R, H * .035, H * .2), ring = Math.min(R * .07, 26) * (through ? 1 : 0), edge = 1 - span(zoom, .75, 1);
    dot.style.cssText = `width:${2 * R}px;height:${2 * R}px;transform:translate(${cx - R}px,${cy - R + squash * R}px) scale(${1 + squash * .7},${1 - squash});background:rgba(${BLUE},${fill});box-shadow:0 0 0 ${ring}px rgba(${BLUE},${edge}),0 0 0 220vmax #020203`;
    canvas.style.clipPath = `circle(${R + 2}px at ${cx}px ${cy - 2}px)`;      // nothing of the corridor shows outside the dot
    const gone = span(big, 1.6, 5.5); word.style.visibility = gone === 1 || !out ? "hidden" : ""; word.style.opacity = 1 - gone;
    word.style.transformOrigin = `${x - textX}px ${y - textY}px`; word.style.transform = `translate(${cx - x + textX}px,${cy - y - drop + textY}px) scale(${big})`;
    letters.forEach((l, k) => { const e = glide(span(out, .06 + k * .1, .3 + k * .1)); l.style.transform = e < 1 ? `translateX(${-106 * (1 - e)}%)` : ""; });      // each slides into its own place, the next close behind
  }

  /* ---------- Where the visitor is ---------- */
  const start = () => section.offsetTop + LEAD * innerHeight, spotOf = i => start() + i * innerHeight * PACE + 1, progress = () => clamp((scrollY - start()) / (innerHeight * PACE), 0, N - 1), exit = () => (still.matches ? 0 : clamp((scrollY - spotOf(N - 1)) / (innerHeight * EXIT)));
  const go = (i, how) => scrollTo({ top: spotOf(i), behavior: how || (still.matches ? "instant" : "smooth") });
  let at = 0, cam = 0, eye = [0, 0], turn = new Float32Array(9), time = 0, enter = 0, dim = 0, lit = 0, bright = false, current = -1, mx = 0, my = 0, mouse = null, over = null;
  let seen = false, running = false, last = 0, before = 0, opened = null, last2 = null, hangs = [];

  function draw() {
    const calm = still.matches ? 0 : 1, yaw = mx * .1 + sin(time * .23) * .012 * calm, pitch = my * -.06 + sin(time * .19) * .008 * calm, cy = cos(yaw), sy = sin(yaw), cx = cos(pitch), sx = sin(pitch);
    cam = at * GAP - (1 - ease(enter)) * 2.4 - (1 - ease(through)) * 8 + clamp(leave / .84) ** 1.2 * (ENDS + .6 - (N - 1) * GAP);      // the corridor rushes towards the visitor while the dot opens eye = [mx * .16, -my * .1];
    turn.set([cy, sx * sy, -cx * sy, 0, cx, sx, sy, -sx * cy, cx * cy]);
    gl.viewport(0, 0, canvas.width, canvas.height); const door = ease(clamp((leave - .03) / .07)), sun = door * (.3 + .7 * ease(clamp((leave - .05) / .42))),      /* dark until the visitor walks on from the last project; then the doorway lights up at once and its glow builds */ sky = .012 + (.955 - .012) * lit, day = [.93, .97, 1].map(c => sky + (c - sky) * door); gl.clearColor(...day, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.enable(gl.DEPTH_TEST);
    const first = Math.floor((cam - AHEAD - 1.5) / GAP), all = []; for (let n = first; n < first + 12; n++) if (n < N) all.push(hang(n));      // nothing hangs behind the last project
    hangs = all.filter(h => h.s > cam - 1.6 && h.s < cam + SIGHT);
    const shared = p => { gl.useProgram(p.p); gl.uniform1f(p.u("cam"), cam); gl.uniform1f(p.u("aspect"), W / H); gl.uniform1f(p.u("lens"), lens); gl.uniform2fv(p.u("eye"), eye); gl.uniformMatrix3fv(p.u("look"), false, turn); gl.uniform1f(p.u("lit"), lit); };
    shared(walls); gl.uniform2fv(walls.u("room"), room); gl.uniform1f(walls.u("dim"), dim); gl.uniform1f(walls.u("end"), ENDS - cam); gl.uniform1f(walls.u("sun"), sun * (1 - dim * .8)); gl.uniform1f(walls.u("time"), time); gl.uniform3fv(walls.u("accent"), (opened || last2 || works[0]).rgb); gl.uniform1f(walls.u("reach"), 2 + ease(clamp(enter * 1.25)) * (SIGHT + 4));
    const near = hangs.slice(0, LIGHTS), glow = ease(clamp(enter * 2 - .7)); gl.uniform3fv(walls.u("lamp"), near.flatMap(h => h.spot)); gl.uniform3fv(walls.u("tint"), near.flatMap(h => h.w.glow.map(c => c * glow * h.w.on * h.seen * (.45 + .55 * h.bloom) * (isOut(h) ? 1 - h.w.fly * .8 : 1))));
    gl.bindVertexArray(tubeMesh.a); gl.drawElements(gl.TRIANGLES, tubeMesh.n, gl.UNSIGNED_SHORT, 0);
    shared(sheets); gl.uniform1f(sheets.u("time"), time); gl.uniform1f(sheets.u("still"), 1 - calm); gl.uniform1i(sheets.u("art"), 0); gl.bindVertexArray(sheetMesh.a);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    const paint = h => { if (!h.w.art || (!h.seen && !h.w.fly)) return; const away = isOut(h) ? h.w.fly : 0; gl.bindTexture(gl.TEXTURE_2D, h.w.art); gl.uniform3fv(sheets.u("spot"), h.spot); gl.uniform3fv(sheets.u("across"), h.across); gl.uniform3fv(sheets.u("up"), h.up); gl.uniform4fv(sheets.u("front"), front(h.w)); gl.uniform1f(sheets.u("fly"), away);
      gl.uniform1f(sheets.u("dim"), away ? 0 : dim); gl.uniform1f(sheets.u("show"), h.w.on * (away ? 1 : h.seen * (.85 + .15 * h.bloom)) * ease(clamp(enter * 2.2 - .7 - Math.max(0, h.s - cam) * .012))); gl.uniform1f(sheets.u("hover"), over === h.n ? 1 : 0); gl.drawElements(gl.TRIANGLES, sheetMesh.n, gl.UNSIGNED_SHORT, 0); };
    const flying = hangs.filter(h => isOut(h) && h.w.fly > .001); [...hangs].reverse().forEach(h => { if (!flying.includes(h)) paint(h); });
    gl.clear(gl.DEPTH_BUFFER_BIT); flying.sort((a, b) => a.w.out - b.w.out).forEach(paint);
    if (sun > .01 && dim < .98 && ENDS - cam > .05) {
      const o = onScreen([0, 0, ENDS]), z = Math.max(.12, ENDS - cam); shared(glare); gl.disable(gl.DEPTH_TEST); gl.blendFunc(gl.ONE, gl.ONE);
      gl.uniform2f(glare.u("where"), o ? o[0] / W * 2 - 1 : 0, o ? 1 - o[1] / H * 2 : 0); gl.uniform2f(glare.u("half_"), room[0] * lens / z, room[1] * lens / z); gl.uniform1f(glare.u("sun"), sun * (1 - dim) * (1 - .6 * lit));
      gl.bindVertexArray(plain.a); gl.drawElements(gl.TRIANGLES, plain.n, gl.UNSIGNED_SHORT, 0);
    }
    gl.disable(gl.BLEND); gl.bindVertexArray(null);
    const flood = clamp((leave - .6) / .2), ground = ease(clamp((leave - .83) / .15)); outside.style.visibility = flood ? "visible" : ""; outside.style.opacity = ease(flood); outside.firstElementChild.style.opacity = ground;
    const away = leave > .1, white = flood > .55; if (away !== section.classList.contains("leaving")) section.classList.toggle("leaving", away);
    if (white !== outside.classList.contains("light")) { outside.classList.toggle("light", white); dispatchEvent(new Event("scroll")); }      // so the menu button turns black on the light
    walked.style.transform = `scaleY(${clamp(at / (N - 1))})`;
    const now = clamp(Math.round(at), 0, N - 1); if (now !== current && enter > .35) name(now);
  }
  const isOut = h => h.w.from === h.n;
  // Where an opened picture stands: on the left half, or on a phone at the top. In view space, two units away
  function front(w) {
    const high = 2 * 2 / lens, wide = high * W / H, h = narrow ? Math.min(high * .36, wide * .86 / w.shape) : Math.min(high * .72, wide * .47 / w.shape);
    return [narrow ? 0 : wide * -.205, narrow ? high * .245 : 0, h * w.shape, h];
  }

  /* ---------- Name at the lower left, list at the right ---------- */
  const ticks = $(".ticks"), walked = $(".walked");
  works.forEach(w => { const li = document.createElement("li"), b = document.createElement("button"); b.type = "button"; b.innerHTML = "<span></span><i></i>"; b.firstChild.textContent = w.name; b.addEventListener("click", () => go(w.i)); li.append(b); ticks.append(li); });
  function name(i) {
    const w = works[i], up = i > current, old = title.firstElementChild, fresh = document.createElement("span"); current = i;
    fresh.textContent = w.name; title.append(fresh);
    if (old) { old.getAnimations().forEach(a => a.cancel()); while (title.children.length > 2) title.firstElementChild.remove(); if (still.matches) title.firstElementChild.remove(); else { const gone = title.firstElementChild; gone.animate([{ opacity: .5, transform: "none" }, { opacity: 0, transform: `translateY(${up ? -90 : 90}%)` }], { duration: 480, easing: "cubic-bezier(.5, 0, .2, 1)", fill: "forwards" }).onfinish = () => gone.remove(); } }
    if (!still.matches) fresh.animate([{ opacity: 0, transform: `translateY(${old ? (up ? 90 : -90) : 40}%)` }, { opacity: 1, transform: "none" }], { duration: 560, easing: "cubic-bezier(.2, .8, .2, 1)" });
    $(".count").textContent = `${String(i + 1).padStart(2, "0")} / ${String(N).padStart(2, "0")}`; section.style.setProperty("--accent", w.colour);
    $(".open").setAttribute("aria-label", `Open ${w.name}`);
    [...ticks.children].forEach((li, k) => (k === i ? li.setAttribute("aria-current", "true") : li.removeAttribute("aria-current")));
  }

  /* ---------- Time ---------- */
  function frame(now) {
    if (!seen) { running = false; return; }
    const dt = clamp((now - last) / 1000, 0, .05), calm = !still.matches, soft = s => (calm ? 1 - Math.exp(-dt / s) : 1); last = now; if (calm) time += dt;
    slow = now - before > 24 ? slow + 1 : Math.max(0, slow - 2); before = now; if (slow > 90 && sharp > .75) { slow = 0; sharp -= .15; measure(); }
    const goal = calm ? progress() : Math.round(progress()); leave += (exit() - leave) * soft(.14); if (Math.abs(exit() - leave) < .0003) leave = exit(); at += (goal - at) * soft(.16); if (Math.abs(goal - at) < .0003) at = goal;
    const m = mouse && !opened ? mouse : { x: 0, y: 0 }; mx += (m.x - mx) * soft(.4); my += (m.y - my) * soft(.4);
    const v = opening(); passed += (v - passed) * soft(.1); if (Math.abs(v - passed) < .0004) passed = v; drawGate(passed);
    const inside = through > .93; if (inside !== section.classList.contains("entered")) { section.classList.toggle("entered", inside); section.classList.toggle("lit", bright && inside); dispatchEvent(new Event("scroll")); }
    if (through > 0) enter = calm ? Math.min(1, enter + dt / 1.5) : 1;
    dim += ((opened ? 1 : 0) - dim) * soft(.2); lit += ((bright ? 1 : 0) - lit) * soft(.12);
    works.forEach(w => { if (w.art) w.on = calm ? Math.min(1, w.on + dt / .6) : 1; w.fly = calm ? clamp(w.fly + (w.out ? dt / .95 : -dt / .75)) : w.out ? 1 : 0; if (!w.out && !w.fly) w.from = null; });
    if (through > 0) { draw(); if (mouse) point(); }
    if (!calm && passed === v && (!through || (enter === 1 && works.every(w => w.art)))) { running = false; return; }
    requestAnimationFrame(frame);
  }
  const run = () => { if (seen && !running) { running = true; last = before = performance.now(); requestAnimationFrame(frame); } };

  /* ---------- Pointing at a picture ---------- */
  const tag = $(".tag"), inside = () => section.classList.contains("entered");
  const hit = (x, y) => hangs.filter(h => h.s < cam + 17 && h.seen > .5 && h.w.art).find(h => {
    const pts = [[-.5, -.5], [.5, -.5], [.5, .5], [-.5, .5]].map(([a, b]) => onScreen(h.spot.map((v, k) => (k === 2 ? Math.max(cam + .2, v + h.across[k] * a + h.up[k] * b) : v + h.across[k] * a + h.up[k] * b)))); if (pts.some(p => !p)) return false;
    let inside = false; for (let i = 0, j = 3; i < 4; j = i++) { const [a, b] = pts[i], [c, d] = pts[j]; if (b > y !== d > y && x < (c - a) * (y - b) / (d - b) + a) inside = !inside; } return inside; });
  function point() {
    const h = !opened && leave < .1 && mouse.on && inside() && enter > .8 ? hit(mouse.px, mouse.py) : null; over = h ? h.n : null; canvas.style.cursor = h ? "pointer" : "";
    tag.classList.toggle("on", !!h); if (h) { tag.lastChild.textContent = h.w.name; tag.style.setProperty("--accent", h.w.colour); tag.style.transform = `translate(${Math.min(W - tag.offsetWidth - 12, mouse.px + 16)}px, ${mouse.py + 14}px)`; }
  }
  stage.addEventListener("pointermove", e => { if (e.pointerType !== "mouse") return; const b = stage.getBoundingClientRect(); mouse = { px: e.clientX - b.left, py: e.clientY - b.top, x: (e.clientX - b.left) / W * 2 - 1, y: (e.clientY - b.top) / H * 2 - 1, on: e.target === canvas }; if (still.matches) point(); });
  stage.addEventListener("pointerleave", () => { if (mouse) { mouse = { ...mouse, x: 0, y: 0, on: false }; point(); } });
  canvas.addEventListener("click", e => { const b = stage.getBoundingClientRect(), h = leave < .1 && hit(e.clientX - b.left, e.clientY - b.top); if (h) show(h); });

  /* ---------- Text that arrives as 0s and 1s ----------
     Every letter keeps its own place from the start, so nothing jumps; until its turn comes it shows a flickering digit.
     Screen readers get the finished text at once. */
  let decoding = 0;
  function decode(parts) {
    const me = ++decoding; if (still.matches) return;
    const letters = []; let wait = 260;
    const undo = parts.map((el, n) => {
      const saved = [...el.childNodes], said = document.createElement("span"), seen = document.createElement("span"); said.className = "said"; said.textContent = el.textContent; seen.setAttribute("aria-hidden", "true");
      el.textContent.split(/(\s+)/).forEach(word => { if (!word.trim()) { seen.append(word); return; } const w = document.createElement("span"); w.className = "word-of"; [...word].forEach(c => { const l = document.createElement("i"); l.className = "bit"; l.textContent = c; w.append(l); letters.push({ l, from: 0, to: 0, n }); }); seen.append(w); });
      const own = letters.filter(o => o.n === n), pace = Math.min(15, 620 / own.length); own.forEach((o, k) => { o.from = wait + k * pace * .55; o.to = wait + 230 + k * pace + Math.random() * 170; }); wait += el.matches("dt") ? 30 : el.matches("li") ? 115 : 95;
      el.replaceChildren(said, seen); el.classList.add("coming"); return () => { el.replaceChildren(...saved); el.classList.remove("coming"); };
    });
    const start = performance.now(); let tick = -1;
    const step = now => {
      if (me !== decoding) return;                     // another project was opened meanwhile
      const t = now - start, beat = Math.floor(t / 55); let left = false;
      letters.forEach(o => { if (o.done) return; left = true; if (t >= o.to) { o.done = true; o.l.className = "set"; o.l.removeAttribute("data-bit"); } else if (t >= o.from && beat !== tick) o.l.dataset.bit = Math.random() < .5 ? 0 : 1; });
      parts.forEach((el, n) => { if (!el.lit && letters.some(o => o.n === n && t >= o.from)) { el.lit = true; el.classList.remove("coming"); } });
      tick = beat; if (left) requestAnimationFrame(step); else { undo.forEach(f => f()); parts.forEach(el => delete el.lit); }
    };
    requestAnimationFrame(step);
  }

  /* ---------- Taking a picture off the wall ---------- */
  const sheet = $("dialog"); let openedAt = 0;
  const nearest = i => hangs.filter(h => h.w.i === i).sort((a, b) => Math.abs(a.s - cam - AHEAD) - Math.abs(b.s - cam - AHEAD))[0] || hang(i);
  function show(h) {
    const w = h.w; works.forEach(o => { if (o !== w) o.out = false; }); w.from = h.n; w.out = true; opened = last2 = w; over = null; tag.classList.remove("on");
    section.style.setProperty("--accent", w.colour);
    sheet.querySelector(".body").replaceChildren(...[...w.el.children].filter(c => c.tagName !== "IMG").map(c => { const k = c.cloneNode(true); if (k.tagName === "H3") { const t = document.createElement("h2"); t.id = "work-name"; t.textContent = k.textContent; return t; } return k; }));
    const box = sheet.querySelector(".card"); box.scrollTop = 0; decode([...box.querySelectorAll("h2, .about-it, dt, dd, .body ul li")]);
    openedAt = scrollY; if (!sheet.open) sheet.showModal(); section.classList.add("opened"); run();
  }
  $(".open").addEventListener("click", () => show(nearest(current)));
  sheet.querySelector(".close").addEventListener("click", () => sheet.close());
  sheet.addEventListener("click", e => { if (!e.target.closest(".card, .close")) sheet.close(); });
  sheet.addEventListener("close", () => { decoding++; works.forEach(w => (w.out = false)); opened = null; section.classList.remove("opened"); if (current >= 0) section.style.setProperty("--accent", works[current].colour); run(); });
  addEventListener("scroll", () => { if (sheet.open && Math.abs(scrollY - openedAt) > 80) sheet.close(); run(); }, { passive: true });

  /* ---------- From the hero to the page with the About Me button in one step (js/steps.js) ----------
     It stops there, and the projects come only with a new scroll after a short pause. Where the hero is higher than the window, scrolling is free until its lower edge is seen. */
  const hero = document.querySelector(".hero"), note = document.querySelector("#note"), REST = 420;
  if (hero && note) stepScroll({ section: note, stops: () => [Math.max(0, hero.offsetHeight - innerHeight) - note.offsetTop, 0], times: [1200], pause: k => (k ? REST : 160) });

  /* ---------- The opening in two steps (js/steps.js): the page before, the complete heading, the corridor ---------- */
  const HEADING = .5;                                  // where in the opening the heading stands complete
  stepScroll({ section, stops: () => [-innerHeight, HEADING * LEAD * innerHeight, LEAD * innerHeight + 2], times: [1700, 1500], settle: true, pause: k => (k ? 160 : REST) });

  /* ---------- Black or white ---------- */
  const lamp = $(".lamp");
  lamp.addEventListener("click", () => { bright = !bright; section.classList.toggle("lit", bright && inside()); lamp.setAttribute("aria-pressed", bright); dispatchEvent(new Event("scroll")); run(); });

  new ResizeObserver(measure).observe(stage);
  new IntersectionObserver(all => { seen = all[all.length - 1].isIntersecting; run(); }).observe(stage);
  new IntersectionObserver((all, me) => { if (all.some(e => e.isIntersecting)) { me.disconnect(); load(); } }, { rootMargin: "120% 0px" }).observe(section);      // pictures load shortly before they are needed
  measure();
})();
