/* Skills. Once the light at the end of the projects corridor has filled the screen, the word SKILLS is seen far away on the white page.
   It comes closer with every scroll, stands large, and goes on past the visitor; a sentence is behind it.
   Then the same cards move through five scenes as the visitor scrolls, and backwards on the way up:
   1 a ribbon of cards flies across the sentence; 2 the cards form two piles and wander from one to the other; the card under the cursor, or tapped, comes to the middle of the screen;
   3 they stand in a ring; 4 the ring becomes a tunnel the visitor flies through, into blue; 5 the grid, which is ordinary HTML.
   Every scene is only a list of places (position, direction, size, bend) for the cards; draw() blends from one to the next.
   The skills are written in index.html (.deck), their pictures in js/skills-art.js. Own WebGL code, no library.
   Without WebGL, or with reduced motion, only the grid is shown. */
(() => {
  const section = document.querySelector(".skills"), $ = s => section.querySelector(s), art = window.skillArt;
  const cards = [...section.querySelectorAll(".deck > li")].map((el, i) => ({ i, el, name: el.querySelector("b").textContent, lift: 0 }));
  const N = cards.length, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), span = (v, a, b) => clamp((v - a) / (b - a)), ease = t => t * t * (3 - 2 * t), mix = (a, b, t) => a + (b - a) * t;

  /* ---------- The grid and the opened card ---------- */
  const sheet = $("dialog");
  const painted = art.ready().then(() => cards.forEach(c => { c.art = art.draw(c.el.dataset.art); c.el.querySelector(".art").append(c.art); }));
  cards.forEach(c => c.el.querySelector("button").addEventListener("click", () => {
    const copy = art.draw(c.el.dataset.art), used = c.el.querySelector(".used");
    sheet.querySelector(".art").replaceChildren(copy); $("#skill-name").textContent = c.name;
    sheet.querySelector(".line").textContent = c.el.querySelector(".line").textContent; sheet.querySelector(".used").textContent = used ? "Used at " + used.textContent : "";
    sheet.showModal(); document.documentElement.style.overflow = "hidden";
  }));
  sheet.addEventListener("close", () => { document.documentElement.style.overflow = ""; });
  sheet.addEventListener("click", e => { if (e.target === sheet || e.target.closest(".shut")) sheet.close(); });

  /* ---------- The moving scenes ---------- */
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  const FLOAT = 3;                                             // seconds for one soft move up and down of a card under the cursor, here and in the piles
  cards.forEach(c => {
    const button = c.el.querySelector("button"), picture = button.querySelector(".art"); let drift = null;
    button.addEventListener("pointerenter", e => { if (e.pointerType === "mouse") { drift?.cancel(); drift = picture.animate({ translate: ["0 0", "0 -9px", "0 0", "0 9px", "0 0"], easing: ["ease-out", "ease-in", "ease-out", "ease-in", "linear"] }, { duration: FLOAT * 1000, iterations: Infinity }); } });
    button.addEventListener("pointerleave", () => { if (!drift) return; const from = getComputedStyle(picture).translate; drift.cancel(); drift = null; picture.animate({ translate: [from, "0 0"] }, { duration: 300, easing: "ease-out" }); });
  });

  const ride = $(".ride"), scene = $(".scene"), canvas = scene.querySelector("canvas"), gl = canvas.getContext("webgl2", { alpha: true, antialias: true, premultipliedAlpha: true });
  if (!gl) return;
  section.classList.add("moving");

  // The moments, in screens of scrolling. 0 is when the sentence stands complete; the word SKILLS comes before that, so below 0
  const OPENING = 1.75;                                        // screens for the word SKILLS; .ride in css/skills.css is this much longer
  const FIRST = -.12, APPROACH = .85;                          // where the word is first seen, just after the screen has turned white, and how many screens of scrolling it takes to stand large
  const AT = { leave: [-.85, -.3], arrive: [-.64, -.16], ribbon: [-.02, 2.15], split: [1.35, 1.95], piles: [1.95, 2.75], shuffle: [2.5, 4.1], ring: [4.05, 4.75], tunnel: [5.35, 6.05], fly: [5.9, 8] };
  const LENS = 2, CARD = [3.2, 2], SPACE = 1.07;               // LENS 2: at distance d the window is d high

  // Small vector tools
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], times = (a, s) => [a[0] * s, a[1] * s, a[2] * s], plus = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
  const unit = a => times(a, 1 / (Math.hypot(...a) || 1)), cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  function facing(x, up) {                                      // a direction (quaternion) from the card's x axis and roughly where its top is
    x = unit(x); const y = unit(sub(up, times(x, dot(x, up)))), z = cross(x, y), t = x[0] + y[1] + z[2]; let q;
    if (t > 0) { const s = Math.sqrt(t + 1) * 2; q = [(y[2] - z[1]) / s, (z[0] - x[2]) / s, (x[1] - y[0]) / s, s / 4]; }
    else if (x[0] > y[1] && x[0] > z[2]) { const s = Math.sqrt(1 + x[0] - y[1] - z[2]) * 2; q = [s / 4, (y[0] + x[1]) / s, (z[0] + x[2]) / s, (y[2] - z[1]) / s]; }
    else if (y[1] > z[2]) { const s = Math.sqrt(1 + y[1] - x[0] - z[2]) * 2; q = [(y[0] + x[1]) / s, s / 4, (z[1] + y[2]) / s, (z[0] - x[2]) / s]; }
    else { const s = Math.sqrt(1 + z[2] - x[0] - y[1]) * 2; q = [(z[0] + x[2]) / s, (z[1] + y[2]) / s, s / 4, (x[1] - y[0]) / s]; }
    return { q, z };
  }
  function between(a, b, t) {
    let d = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3], s = 1; if (d < 0) { d = -d; s = -1; }
    let u = 1 - t, v = t; if (d < .9995) { const w = Math.acos(d), n = Math.sin(w); u = Math.sin(u * w) / n; v = Math.sin(v * w) / n; }
    const q = a.map((k, i) => k * u + b[i] * v * s), l = Math.hypot(...q); return q.map(k => k / l);
  }
  const angles = (yaw, pitch, roll) => {                        // turn about the upright axis, then tip, then roll in the picture plane
    const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch), cr = Math.cos(roll), sr = Math.sin(roll), x = [cy, 0, -sy], y = [sy * sp, cp, cy * sp];
    const r = v => [v[0] * cr - v[1] * sr, v[0] * sr + v[1] * cr, v[2]]; return facing(r(x), r(y)).q;
  };
  const blend = (a, b, t, hop = 0) => (t <= 0 ? a : t >= 1 ? b : { p: a.p.map((v, i) => mix(v, b.p[i], t) + (i === 2 ? hop * Math.sin(t * Math.PI) : 0)), q: between(a.q, b.q, t), size: mix(a.size, b.size, t), bend: mix(a.bend, b.bend, t), show: mix(a.show, b.show, t), shade: mix(a.shade, b.shade, t), cast: mix(a.cast, b.cast, t) });

  // A smooth line through points, measured, so cards can be spaced evenly along it
  function track(points, closed) {
    const n = points.length, dots = [], P = i => (closed ? points[(i + n) % n] : points[clamp(i, 0, n - 1)]);
    for (let i = 0; i < (closed ? n : n - 1); i++) for (let k = 0; k < 24; k++) { const t = k / 24, [a, b, c, d] = [P(i - 1), P(i), P(i + 1), P(i + 2)]; dots.push([0, 1, 2].map(j => .5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3))); }
    dots.push(closed ? dots[0] : points[n - 1]); const far = [0]; for (let i = 1; i < dots.length; i++) far.push(far[i - 1] + Math.hypot(...sub(dots[i], dots[i - 1])));
    const long = far.at(-1);
    const spot = s => {
      if (closed) s = ((s % long) + long) % long;
      if (s <= 0) { const t = unit(sub(dots[1], dots[0])); return plus(dots[0], times(t, s)); } if (s >= long) { const t = unit(sub(dots.at(-1), dots.at(-2))); return plus(dots.at(-1), times(t, s - long)); }
      let a = 0, b = far.length - 1; while (b - a > 1) { const m = (a + b) >> 1; if (far[m] <= s) a = m; else b = m; } const t = (s - far[a]) / (far[b] - far[a]); return dots[a].map((v, j) => mix(v, dots[b][j], t));
    };
    return { long, spot, way: s => unit(sub(spot(s + .25), spot(s - .25))), at: i => far[Math.round(i * 24)] };
  }
  // A card lying on such a line, bent along it like paper
  function along(line, s, dir, size) {
    const w = CARD[0] * size, { q, z } = facing(times(line.way(s), dir), [0, 1, 0]), turn = sub(line.way(s + w / 2), line.way(s - w / 2));
    return { p: line.spot(s), q, size, bend: clamp(dot(turn, z) / w, -.9, .9), show: 1, shade: 1, cast: 0 };
  }

  /* ---------- The places in each scene; measured again when the window changes ---------- */
  let clear = -1, W = 1, H = 1,      /* clear: where the sentence beside the piles ends, from -1 to 1 */
     wide = 1.8, narrow = false, size = 1, ribbon, ringLine, ringSize, tunnel = [], EXTRA = 0;
  const onScreen = (x, y, d) => [x * wide * d / LENS, y * d / LENS, -d];      // x and y from -1 to 1 across the window, d the distance
  function measure() {
    W = scene.clientWidth; H = scene.clientHeight; const line = $(".pile .say"); clear = (line.offsetLeft + line.offsetWidth) / W * 2 - 1; wide = W / H; narrow = W < 821; size = clamp(wide / 1.6, .56, 1);
    const d = Math.min(narrow ? 2 : 1.75, devicePixelRatio || 1); canvas.width = Math.round(W * d); canvas.height = Math.round(H * d);
    ribbon = track([[-.62, -2, 11], [-.5, -.95, 12], [-.2, -.42, 13.5], [.4, -.1, 15], [1.25, .02, 13.5], [1.5, .02, 9.5], [.9, -.02, 6.6], [.1, -.02, 5.9], [-.7, .02, 6.6], [-1.42, .1, 9.5], [-1.35, .22, 13.5], [-.7, .37, 16], [0, .5, 17], [.7, .64, 17.5], [1.4, .8, 18], [2.4, 1.05, 18.5]].map(p => onScreen(...p)));
    const A = Math.max(4.2 * wide, 3), B = 15; ringLine = track(Array.from({ length: 40 }, (_, k) => { const a = k / 40 * 2 * Math.PI; return [A * Math.sin(a), .1 * 3, -(3 + B * Math.cos(a))]; }), true); ringSize = ringLine.long / (N * CARD[0] * SPACE);
    const each = 6, r = narrow ? 3.1 : 3.9, s = 2 * Math.PI * r / (each * CARD[0] * 1.26), rows = 6; tunnel = [];
    for (let row = 0; row < rows; row++) for (let k = 0; k < each; k++) tunnel.push({ row, a: (k + row * .37) / each * 2 * Math.PI, d: 5.2 + row * 3.7, r, s, spin: row % 2 ? -.5 : .6 }); EXTRA = tunnel.length - N;
  }
  // The piles stand like the ones in the picture Vishal sent: tall cards, one behind the other like files in a drawer, turned steeply
  // to the side. LEAN holds the measured directions of a card's lower edge and of its side; u counts from the outer end to the inner one (8)
  const LEAN = { left: facing([.832, -.389, .395], [.186, .863, .469]).q, right: facing([.621, -.482, .618], [-.253, .624, .739]).q };
  function stacked(side, u, x, y, d) {
    const step = [.068 * 1.76 / wide * size, .071 * size], way = side === "left" ? u - 8 : 8 - u;
    return { p: onScreen(x + step[0] * way, y + step[1] * way, d), q: LEAN[side], size: .0934 * d * size, bend: 0, show: 1, shade: 1, cast: 1 };
  }
  // on phones both piles keep to the middle of the screen, clear of the sentence above
  const pileLeft = u => stacked("left", u, ...(narrow ? [-.3, -.34] : [-.34, -.325]), 8.4 + u * .25), pileRight = u => stacked("right", u, ...(narrow ? [.36, .1] : [.29, .243]), 13 - u * .28);
  function pile(u) {                                            // u counts along both piles; in the middle a card is on its way from one to the other
    const half = N / 2; if (u <= half - 2) return pileLeft(u); if (u >= half + 1) return pileRight(N - 1 - u);
    return blend(pileLeft(half - 2), pileRight(N - 2 - half), ease((u - half + 2) / 3), 1.2);
  }
  // A card taken out of a pile: flat to the visitor, a bit under half as high as the screen, in the middle or as far right of it as the sentence needs
  function lifted(sway) {
    const d = 7, s = narrow ? Math.min(.86 * wide * d / CARD[0], .36 * d / CARD[1]) : Math.min(.46 * d / CARD[1], .42 * wide * d / CARD[0]), half = CARD[0] * s / d / wide;      // half: of its width, where the window reaches from -1 to 1
    const x = narrow ? 0 : Math.max(0, clear + .04 + half);
    return { p: onScreen(x, sway * .022, d), q: [0, 0, 0, 1], size: s, bend: 0, show: 1, shade: 1, cast: 1 };
  }
  // Is the point x, y of the scene on this card?
  function isOn({ p, q, size }, x, y) {
    const turn = v => { const a = q.slice(0, 3), b = cross(a, plus(cross(a, v), times(v, q[3]))); return plus(v, times(b, 2)); };
    const ray = [(x / W * 2 - 1) * wide / LENS, (1 - y / H * 2) / LENS, -1], n = turn([0, 0, 1]), across = dot(ray, n); if (Math.abs(across) < .001) return false;
    const at = sub(times(ray, dot(p, n) / across), p); return Math.abs(dot(at, turn([1, 0, 0]))) < CARD[0] * size / 2 && Math.abs(dot(at, turn([0, 1, 0]))) < CARD[1] * size / 2;
  }
  function inTunnel(t, fly, time) {
    const a = t.a + t.spin * (fly * 1.5 + time * .06), d = t.d - fly * 25.5, x = [-Math.sin(a), Math.cos(a), 0], inward = [-Math.cos(a), -Math.sin(a), 0], tip = .5;
    const side = Math.max(span(-Math.cos(a), -.1, .75), span(Math.cos(a), .8, .97) * .8), far = span(d, 9, 25);      // the left side and the far right stay dark, so the words there can be read
    return { p: [t.r * Math.cos(a), t.r * Math.sin(a), -d], q: facing(x, plus([0, 0, -Math.cos(tip)], times(inward, Math.sin(tip)))).q, size: t.s, bend: .92 / t.r, show: span(d, 1.1, 2.4), shade: (1 - far * .75) * (narrow ? .42 : 1 - side * .84), cast: 0 };
  }

  /* ---------- Drawing ---------- */
  const program = gl.createProgram(); [[gl.VERTEX_SHADER, `#version 300 es
    in vec2 a; uniform vec3 p; uniform vec4 q; uniform vec2 card; uniform float bend, wide, lens, pad; out vec2 uv; out float light;
    vec3 turn(vec3 v) { return v + 2. * cross(q.xyz, cross(q.xyz, v) + q.w * v); }
    void main() { uv = a * (card + pad * 2.); float k = abs(bend) < .001 ? .001 : bend; vec3 v = vec3(sin(uv.x * k) / k, uv.y, (1. - cos(uv.x * k)) / k), n = turn(vec3(-sin(uv.x * k), 0, cos(uv.x * k)));
      vec3 w = p + turn(v); light = abs(dot(n, normalize(w))); gl_Position = vec4(w.x * lens / wide, w.y * lens, -w.z - .4, -w.z); }`],
    [gl.FRAGMENT_SHADER, `#version 300 es
    precision highp float; in vec2 uv; in float light; uniform vec2 card; uniform sampler2D art; uniform float show, shade, shadow, corner; out vec4 colour;
    void main() { vec2 d = abs(uv) - card * .5 + corner; float edge = length(max(d, 0.)) + min(max(d.x, d.y), 0.) - corner;
      if (shadow > 0.) { colour = vec4(0, 0, 0, shadow * show * pow(1. - smoothstep(-.35, .55, edge), 1.6)); return; }
      float soft = max(fwidth(edge), .0001), a = clamp(.5 - edge / soft, 0., 1.) * show; vec2 t = uv / card + .5; if (!gl_FrontFacing) t.x = 1. - t.x;
      colour = vec4(texture(art, vec2(t.x, 1. - t.y)).rgb * mix(.72, 1., smoothstep(0., .6, light)) * shade * (1. - .13 * smoothstep(-2.6, -1.2, edge / soft)) * a, a); }      // the darker rim keeps white cards visible on the white page`]].forEach(([kind, code]) => { const s = gl.createShader(kind); gl.shaderSource(s, code); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(s)); gl.attachShader(program, s); });
  gl.linkProgram(program); gl.useProgram(program);
  const U = {}; for (const n of ["p", "q", "card", "bend", "wide", "lens", "pad", "show", "shade", "shadow", "corner"]) U[n] = gl.getUniformLocation(program, n);
  const STEPS = 20, strip = []; for (let i = 0; i <= STEPS; i++) strip.push(i / STEPS - .5, .5, i / STEPS - .5, -.5);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(strip), gl.STATIC_DRAW); const spot = gl.getAttribLocation(program, "a"); gl.enableVertexAttribArray(spot); gl.vertexAttribPointer(spot, 2, gl.FLOAT, false, 0, 0);
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  const finer = gl.getExtension("EXT_texture_filter_anisotropic");
  function paint({ p, q, size, bend, show, shade, cast }, texture) {
    if (show <= .003 || p[2] > 1.5) return;
    const w = CARD[0] * size, h = CARD[1] * size; gl.bindTexture(gl.TEXTURE_2D, texture); gl.uniform4fv(U.q, q); gl.uniform2f(U.card, w, h); gl.uniform1f(U.bend, bend); gl.uniform1f(U.show, show); gl.uniform1f(U.shade, shade); gl.uniform1f(U.corner, h * .05);
    if (cast > .01) { gl.uniform3f(U.p, p[0] + .12, p[1] - .34, p[2] - .05); gl.uniform1f(U.pad, .55); gl.uniform1f(U.shadow, cast * .13); gl.drawArrays(gl.TRIANGLE_STRIP, 0, strip.length / 2); }
    gl.uniform3fv(U.p, p); gl.uniform1f(U.pad, .02); gl.uniform1f(U.shadow, 0); gl.drawArrays(gl.TRIANGLE_STRIP, 0, strip.length / 2);
  }

  /* ---------- The words ---------- */
  const lines = [...scene.querySelectorAll(".claim > span")], claim = $(".claim"), title = $(".word-skills"), outside = document.querySelector(".projects .outside"), streak = $("#streak feGaussianBlur"), night = $(".night"), glow = $(".glow"), blue = $(".blue"), pileWords = $(".pile"), marks = [...scene.querySelectorAll("mark")], round = $(".round"), deep = $(".deep"), figures = [...deep.querySelectorAll("dd")];
  const totals = [N, document.querySelectorAll(".works > li").length], say = deep.querySelector(".say");
  say.innerHTML = say.textContent.trim().split(/\s+/).map(w => `<span>${w}</span>`).join(" "); const words = [...say.children];
  const part = (el, a, y = 0) => { el.style.visibility = a > .01 ? "visible" : "hidden"; el.style.opacity = a; el.style.transform = y ? `translateY(${y}px)` : ""; };
  title.innerHTML = [...title.textContent].map(l => `<span>${l}</span>`).join(""); const letters = [...title.children];

  /* ---------- The grid comes out of the blue light at the end of the tunnel ----------
     The browser keeps it at the top of the window during the last screen of the ride (css); here it is first unseen, then comes forward. */
  const END = 7.1, shelf = $(".shelf"), inShelf = [shelf.querySelector("h2"), shelf.querySelector(".deck")];      // END: where the page rests before the last cards, when the sentence in the tunnel is lit
  let shown = "";
  function showShelf(p) {
    const blue = span(p, 7.5, 7.75), near = span(p, 7.52, 7.95), size = mix(.62, 1, 1 - (1 - near) ** 2.4), ahead = p > 5.8 ? .002 : 0, now = `${blue} ${near} ${ahead}`;      // ahead: too faint to see, but the browser already draws the cards, so their first appearance does not stutter
    if (now === shown) return; shown = now;
    shelf.style.opacity = Math.max(blue, ahead); shelf.style.pointerEvents = near > .9 ? "" : "none";
    inShelf.forEach(e => { e.style.opacity = Math.max(ease(near), ahead); e.style.transformOrigin = `50% ${H * .5 - e.offsetTop}px`; e.style.transform = size < 1 ? `scale(${size})` : ""; });      // both grow from the middle of the window
  }

  /* ---------- One picture ---------- */
  let at = null, time = 0, last = 0, running = false, seen = false, ready = false, light = true;
  const goal = () => clamp((scrollY - ride.offsetTop - section.offsetTop) / innerHeight - OPENING, -1 - OPENING, 8);
  function draw() {
    showShelf(at); const p = at, go = k => span(p, ...AT[k]), fly = go("fly") ** 1.25, dark = span(p, 5.5, 5.95);

    // words
    const near = clamp((p + OPENING - FIRST) / APPROACH), gone = go("leave"), come = 1 - go("arrive"), s = go("split") ** 1.6;
    const slit = (letters[2].offsetLeft + letters[2].offsetWidth + letters[3].offsetLeft) / 2;      // between I and L, where the visitor goes through
    const loom = Math.exp(gone ** 1.3 * 2.5 - (narrow ? 1.9 : 2.6) * (1 - near) ** 1.1), grey = Math.round(mix(176, 0, span(near, .3, 1)));
    const inRoom = p + OPENING < 0 && +outside.style.opacity < .99;      // still in the corridor: the word is never seen there
    title.style.visibility = near > 0 && gone < 1 && !inRoom ? "visible" : "hidden"; title.style.opacity = span(near, 0, .14) * (1 - span(gone, .25, .85)); title.style.color = `rgb(${grey}, ${grey}, ${grey})`;
    title.style.transformOrigin = `${slit}px 50%`; title.style.transform = `translateX(${(W / 2 - slit) * (1 - near)}px) scale(${loom})`; title.style.filter = near < 1 ? `blur(${((1 - near) * .9 / loom).toFixed(2)}px)` : "";
    const veil = span(p + OPENING, -.17, -.05); scene.style.backgroundColor = `rgba(255, 255, 255, ${veil})`; section.style.pointerEvents = veil < 1 ? "none" : ""; section.style.backgroundColor = p + OPENING <= 0 ? "" : p < 5.7 ? "#fff" : p < 7.7 ? "#050609" : "var(--sky)";      // the colour behind the scene, so no other shows at its edge;      // unseen until the light of the corridor has filled the screen
    const off = s * W * .95; claim.style.visibility = s < 1 && come < 1 ? "visible" : "hidden"; lines.forEach((l, i) => { l.style.transform = `translateX(${i % 2 ? -off : off}px)`; });
    claim.style.transform = come ? `scale(${mix(1, .55, come ** 1.6)})` : "";      // the sentence comes from behind the word
    streak.setAttribute("stdDeviation", `${(Math.sin(Math.min(1, s * 1.6) * Math.PI / 2) * 60).toFixed(1)} 0`); claim.style.filter = s > .001 && s < 1 ? "url(#streak)" : ""; claim.style.opacity = (1 - span(s, .55, 1)) * ease(1 - come);
    part(pileWords, span(p, 2.3, 2.7) * (1 - span(p, 4, 4.25))); marks.forEach((m, i) => m.style.setProperty("--lit", span(p, 2.75 + i * .2, 3 + i * .2)));
    part(round, span(p, 4.55, 4.8) * (1 - span(p, 5.3, 5.5)), (1 - ease(span(p, 4.55, 4.85))) * 30); part(deep, span(p, 5.75, 6) * (1 - span(p, 7.25, 7.55)));
    words.forEach((w, i) => { w.style.opacity = .26 + .74 * span(p, 5.95 + i / words.length * .95, 6.05 + i / words.length * .95); }); figures.forEach((f, i) => { const n = String(Math.round(totals[i] * ease(span(p, 5.8, 6.5)))); if (f.textContent !== n) f.textContent = n; });
    night.style.opacity = dark; blue.style.opacity = span(p, 7.55, 7.98); const reach = LENS * 3.4 / Math.max(.05, 25 - fly * 25) * H / 2; glow.style.visibility = dark > 0 ? "visible" : "hidden"; glow.style.opacity = span(p, 5.45, 5.75); glow.style.transform = `scale(${p >= 7.98 ? 60 : Math.min(60, reach / 100)})`;
    if (light !== (dark < .5)) { light = dark < .5; scene.classList.toggle("light", light); dispatchEvent(new Event("scroll")); }      // so the menu button stays readable

    // cards
    if (!ready) return;
    gl.viewport(0, 0, canvas.width, canvas.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.uniform1f(U.wide, wide); gl.uniform1f(U.lens, LENS);
    const gap = CARD[0] * size * SPACE, from = ribbon.at(0), to = ribbon.at(11.6) + (N - 1) * gap, front = mix(from, to, go("ribbon")), shift = mix(1.6, -2.6, go("shuffle")), all = [];
    const later = (k, i, n = N) => { const [a, b] = AT[k], long = (b - a) * .55; return ease(span(p, a + (b - a - long) * i / (n - 1), a + (b - a - long) * i / (n - 1) + long)); };
    const spin = (p - 4) * 3.2 + time * .25;
    cards.forEach((c, i) => {
      const t2 = later("piles", i), t3 = later("ring", i), t4 = later("tunnel", i); let w = t2 < 1 ? along(ribbon, front - i * gap, -1, size) : null;
      if (t2 > 0 && t3 < 1) { const q = pile(i + shift); w = w ? blend(w, q, t2, 2.6) : q; }
      if (t3 > 0 && t4 < 1) { const r = along(ringLine, (i - N / 2) * ringLine.long / N + spin, 1, ringSize); r.show = span(-r.p[2], 1.2, 3); w = t3 < 1 ? blend(w, r, t3, 1.5) : r; }
      if (t4 > 0) { const t = inTunnel(tunnel[i], fly, time); w = t4 < 1 ? blend(w, t, t4) : t; }
      c.place = w;
      if (c.lift > 0) {      // on its way it fades in before the piles while it fades out in its place, so nothing jumps from behind the others to the front
        const up = blend(w, lifted(Math.sin((time - c.since) * 2 * Math.PI / FLOAT)), ease(c.lift)); all.push([{ ...up, show: up.show * span(c.lift, 0, .4) }, c.texture, c === held ? 100 : 50]);
        w = { ...w, show: w.show * (1 - span(c.lift, .25, .7)) };
      }
      all.push([w, c.texture, 0]);
    });
    if (p > AT.tunnel[0]) for (let k = 0; k < EXTRA; k++) { const w = inTunnel(tunnel[N + k], fly, time); w.show *= span(p, 5.5, 5.95); all.push([w, cards[(k * 7 + 3) % N].texture, 0]); }
    all.sort((a, b) => a[0].p[2] + a[2] - b[0].p[2] - b[2]).forEach(([w, t]) => paint(w, t));
  }
  /* ---------- Taking a card out of the piles: under the cursor, or tapped on a touch screen; only while the page stands still ----------
     A card comes once the cursor has rested on its place in the pile for REST seconds, so sweeping over the narrow strips at the
     edges does not call up every card in turn. It stays while the cursor is on that place or on the large card, gives way directly
     to another card, and goes back when the cursor is on neither. */
  const REST = .11, GRACE = .25;      // GRACE: how long the card waits before it goes back, so a small gap between two cards does not send it away
  let mouse = null, tapped = null, held = null, next = null, nextAt = 0;
  const inPiles = () => at !== null && Math.abs(goal() - at) < .004 && at > AT.piles[0] && at < AT.ring[1];
  const cardAt = ([x, y]) => cards.filter(c => c.place && c.place.cast > .3 && isOn(c.place, x, y)).sort((a, b) => b.place.p[2] - a.place.p[2])[0] || null;      // the nearest one, by the places in the pile
  const onHeld = point => held && held.lift > .5 && isOn(lifted(0), ...point);
  const pointOf = e => { const b = scene.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
  function hold() {
    if (!inPiles()) { held = next = tapped = null; return; }
    const want = !mouse ? tapped : onHeld(mouse) ? held : cardAt(mouse);      // the large card comes before the places hidden behind it
    if (want !== next) { next = want; nextAt = time; }
    if (next !== held && (tapped || time - nextAt >= (next ? REST : GRACE))) { held = next; if (held) held.since = time; }
  }
  addEventListener("pointermove", e => { if (e.pointerType === "mouse" && seen) { mouse = document.querySelector(".orb-wrap.open") ? null : pointOf(e); tapped = null; run(); } }, { passive: true });
  document.documentElement.addEventListener("pointerleave", () => { mouse = null; run(); });
  scene.addEventListener("click", e => {
    if (e.pointerType === "mouse" || !inPiles()) return;
    const point = pointOf(e); mouse = null; if (!onHeld(point)) tapped = cardAt(point); run();
  });

  function frame(now) {
    const dt = Math.min(50, now - last); last = now; time += dt / 1000; const g = goal(); at = at === null || Math.abs(g - at) > 2.5 ? g : at + (g - at) * (1 - Math.exp(-dt / 110)); if (Math.abs(g - at) < .0005) at = g;
    cards.forEach(c => { c.lift = clamp(c.lift + (c === held ? dt / 280 : -dt / 240)); });
    draw(); hold(); const moving = held || next || cards.some(c => c.lift > 0);      // a held card keeps floating
    running = seen && (at !== g || moving || at > AT.ring[0]) && !(at === 8 && g === 8); if (running) requestAnimationFrame(frame);
  }
  function run() { if (!running && seen) { running = true; last = performance.now(); requestAnimationFrame(frame); } }
  const follow = () => { if (seen) run(); else { at = goal(); showShelf(at); } };      // also when the visitor jumps past the scenes
  addEventListener("scroll", follow, { passive: true });
  addEventListener("resize", () => { measure(); run(); });
  new IntersectionObserver(e => { seen = e.at(-1).isIntersecting; follow(); }, { rootMargin: "20% 0px" }).observe(ride);
  /* ---------- The Skills links ----------
     They do not travel through the projects: the window fades to white, the page opens where the word is still small and pale, and the
     word comes closer by itself. Any scroll, key or touch of the visitor takes over at once. From another page the curtain comes first. */
  const FADE = 450, COMING = 2000, LARGE = .8;                 // milliseconds; LARGE: where the word stands large, as .arrive in css/skills.css
  let coming = 0;
  const jump = v => scrollTo({ top: section.offsetTop + v * innerHeight, behavior: "instant" });
  function come() {
    const mine = ++coming, begin = performance.now(), stop = () => { if (coming === mine) coming++; ["wheel", "touchstart", "keydown", "pointerdown"].forEach(n => removeEventListener(n, stop)); };
    ["wheel", "touchstart", "keydown", "pointerdown"].forEach(n => addEventListener(n, stop, { passive: true }));
    const step = now => { if (coming !== mine) return; const t = clamp((now - begin) / COMING); jump(LARGE * ease(t)); if (t < 1) requestAnimationFrame(step); else stop(); };
    requestAnimationFrame(step);
  }
  const small = () => { jump(0); at = goal(); run(); };
  document.addEventListener("click", async e => {
    const link = e.target.closest('a[href="#skills"]'); if (!link || e.ctrlKey || e.metaKey || e.shiftKey || e.button) return;
    e.preventDefault(); if (document.querySelector(".haze")) return;
    const haze = document.createElement("div"); haze.className = "haze"; document.body.append(haze);
    await haze.animate({ opacity: [0, 1] }, { duration: FADE, easing: "ease-in-out", fill: "forwards" }).finished;
    small(); await new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)));
    come(); await haze.animate({ opacity: [1, 0] }, { duration: FADE, easing: "ease-out", fill: "forwards" }).finished; haze.remove();
  });
  // arriving from the About or Contact page
  if (location.hash === "#skills" && performance.getEntriesByType("navigation")[0]?.type === "navigate") {
    let waiting = true; const hold = () => { if (waiting) { small(); requestAnimationFrame(hold); } }; hold();      // the browser would go to the large word by itself
    Promise.all([new Promise(done => (document.readyState === "complete" ? done() : addEventListener("load", done))), window.curtainLifted, painted]).then(() => setTimeout(() => { waiting = false; come(); }, 150));
  }

  // One scroll leads from the sentence in the tunnel through its last cards to the grid
  stepScroll({ section, stops: () => [OPENING + END, OPENING + 8].map(v => v * innerHeight), times: [2000], settle: true });
  measure();
  painted.then(() => {
    measure();      // again, now that the lettering has loaded
    cards.forEach(c => {
      c.texture = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, c.texture); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c.art); gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); if (finer) gl.texParameterf(gl.TEXTURE_2D, finer.TEXTURE_MAX_ANISOTROPY_EXT, 8);
    });
    ready = true; run();
  });
})();
