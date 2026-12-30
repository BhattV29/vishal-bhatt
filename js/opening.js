/* Hero opening: an eye opens, a technical dial builds up round it, the view dives through the pupil and a blue tunnel, a line falls past
   four words, and a burst of energy gathers into the eyeball (js/gaze.js). When the film ends, that rolls aside and uncovers the name. After "Logo intro" by Impinge Grafix, drawn here from nothing: no video, no pictures.
   The HTML already holds the finished picture (css: .hero), so skipping, or any failure, simply shows it. It plays once in a visit; a
   click, key, scroll or touch skips it. All times are seconds in the film; all sizes are shares of U, the width the scene is drawn for. */
(() => {
  const root = document.documentElement, hero = document.querySelector(".hero"), film = hero.querySelector(".film");
  const glCanvas = film.querySelector(".light-layer"), canvas = film.querySelector(".line-layer"), c = canvas.getContext("2d");
  const WORDS = ["listen.", "analyse.", "test.", "deliver."];
  const FORM = [12.35, 13.75], END = 14.5;                      // FORM: the eyeball comes together; END: it rolls to the left and the name appears (css)
  const clamp = v => Math.max(0, Math.min(1, v)), span = (t, a, b) => clamp((t - a) / (b - a)), ease = v => v * v * (3 - 2 * v), mix = (a, b, t) => a + (b - a) * t;
  let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647), many = (n, f) => Array.from({ length: n }, (_, i) => f(i));
  const TAU = Math.PI * 2;

  /* ---------- Light: the eye, the tunnel's glow and the energy ---------- */
  const SHADER = `
  precision highp float; uniform vec2 size; uniform float U, t;
  float h3(vec3 p) { p = fract(p * .3183099 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
  float noise(vec3 x) { vec3 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f);
    return mix(mix(mix(h3(i), h3(i + vec3(1,0,0)), f.x), mix(h3(i + vec3(0,1,0)), h3(i + vec3(1,1,0)), f.x), f.y),
               mix(mix(h3(i + vec3(0,0,1)), h3(i + vec3(1,0,1)), f.x), mix(h3(i + vec3(0,1,1)), h3(i + vec3(1,1,1)), f.x), f.y), f.z); }
  float fbm(vec3 p) { float s = 0., a = .5; for (int i = 0; i < 4; i++) { s += a * noise(p); p = p * 2.03 + 7.1; a *= .5; } return s; }
  float veins(vec3 p) { float s = 0., a = .6; for (int i = 0; i < 4; i++) { s += a * pow(1. - abs(2. * noise(p) - 1.), 7.); p = p * 1.9 + 3.7; a *= .62; } return s; }
  float S(float a, float b, float x) { return smoothstep(a, b, x); }

  vec3 eye(vec2 q) {
    float dive = S(4.85, 5.5, t), z = (1. + .025 * t) * exp(dive * dive * 2.6); vec2 p = q / z;
    float o = S(.45, 1.15, t), n = p.y > 0. ? p.y / .84 : -p.y / .74, shape = n < 1. ? pow(cos(n * 1.5708), .85) : 0.;
    float mid = mix(-.2 + .07 * p.y * p.y, 0., o), d = .335 * o * shape - abs(p.x - mid), out_ = max(0., -d);
    // skin
    float grain = fbm(vec3(p * 9., 1.)) - .5;
    vec3 skin = vec3(.040, .090, .120) + vec3(.050, .165, .185) * exp(-dot(p - vec2(.27, .02), p - vec2(.27, .02)) * 4.5) + vec3(.02, .10, .17) * exp(-dot(p - vec2(-.42, -.2), p - vec2(-.42, -.2)) * 3.);
    skin *= 1. + grain * .22; skin *= mix(.30, 1., S(0., .15, out_)); skin *= 1. - .35 * exp(-pow((out_ - .17) / .035, 2.)) * S(1., .2, n) * mix(.4, 1., o);      // the fold beside the lid
    skin += vec3(.05, .16, .22) * exp(-pow((out_ - .012) / .008, 2.)) * o * S(1., .5, n);                                                                    // the wet rim
    skin += vec3(.01, .13, .27) * S(.1, -.95, p.y) * mix(.35, 1., S(.8, 2., t));
    // eyeball
    float r = length(p), a = atan(p.y, p.x);
    vec3 ball = mix(vec3(.07, .18, .26), vec3(.10, .53, .78), S(-.16, -.36, p.y)); ball *= .8 + .35 * fbm(vec3(p * 7., 4.)); ball *= S(-.01, .07, d) * .75 + .25;
    vec2 dir = p / max(r, .001);
    float fib = fbm(vec3(dir * 16., r * 5.)), fine = noise(vec3(dir * 46., r * 9.));
    vec3 iris = vec3(.012, .035, .06) + vec3(.05, .13, .19) * pow(fib, 1.6) * S(.1, .2, r) + vec3(.55, .75, 1.) * pow(fine * fib * 1.7, 3.) * (.12 + 2.6 * dive) * S(.1, .15, r) * S(.31, .2, r);
    iris += vec3(1., .5, .26) * pow(fine, 4.) * dive * 1.3 * exp(-pow((r - .15) / .03, 2.));
    iris *= S(.315, .27, r) * .7 + .3; iris = mix(vec3(.10, .11, .135) * exp(-r * r * 70.) * (1. - dive), iris, S(.095, .125, r));
    iris += vec3(.16, .3, .42) * S(.05, .03, abs(p.x)) * S(.035, .015, abs(p.y - .185)) * .35 * (1. - dive);      // a window, reflected
    ball = mix(ball, iris, S(.312, .296, r));
    vec3 col = mix(skin, ball, S(-.004, .006, d));
    col = mix(col, col * .35 + vec3(.008, .02, .035), S(1.05, 1.7, t) * S(.35, .29, r) * S(.02, -.02, d));        // the dial darkens what lies behind it
    float beam = exp(-abs(q.x + .2 - .2 * o) * 9.); col += vec3(.06, .25, .56) * beam * mix(.75, .2, S(.3, 1.4, t)) * (.6 + .4 * S(-1., 1., -q.y));
    return col * (1. - .45 * S(.55, 1.5, length(q * vec2(.8, .7))));
  }
  vec3 tunnel(vec2 q) {
    vec2 m = q - vec2(.12 * sin(t * 1.7), .1 * cos(t * 1.3)); float r = length(m) + .02; vec2 dir = m / r;
    float f = fbm(vec3(dir * 2.2, log(r) * 1.4 - t * 2.2)), g = fbm(vec3(q * 1.3, t * .5));
    vec3 col = mix(vec3(.012, .07, .19), vec3(.03, .26, .56), S(.2, .75, g)) + vec3(.14, .46, .80) * pow(f, 2.) * S(.05, .5, r);
    col += vec3(.35, .62, .9) * pow(noise(vec3(r * 9. - t * 7., dir * 1.1)), 6.) * S(.1, .6, r) * .55;
    return col + vec3(.10, .48, .95) * exp(-abs(q.x + .28 + .1 * sin(t)) * 5.) * .6;
  }
  vec3 calm(vec2 q) { return mix(vec3(.055, .15, .235), vec3(.095, .125, .17), S(1., -.9, q.y)) * (1. - .35 * S(.5, 1.7, length(q))); }
  vec3 burst(vec2 q, vec3 back) {
    float r = length(q), grow = S(11.4, 11.85, t), R = grow * grow * 2.6, gone = S(11.75, 12.7, t); vec2 dir = q / max(r, .001);
    vec3 night = vec3(.022, .024, .075) + vec3(.07, .06, .27) * exp(-dot(q * vec2(1.2, 1.) + vec2(0., .95), q * vec2(1.2, 1.) + vec2(0., .95)) * 2.2);
    vec3 p = vec3(dir * 3.2, r * 2.6 - (t - 11.) * 2.1); float w = fbm(p * 1.4); float v = veins(p + w * 1.3), cloud = fbm(vec3(q * 3.2, t) + w);
    float edge = R * (.72 + .55 * w), inside = S(edge, edge - .25, r), rim = exp(-pow((r - edge) / .13, 2.)) * S(0., .3, grow) * (1. - gone);
    float left = mix(1., S(.34 + .3 * gone, .86, cloud + .16 * v), S(0., .75, gone)) * (1. - S(12.3, 12.95, t));               // it tears into patches and goes out
    float core = (.35 + 1.1 * fbm(vec3(q * 11., t * 2.))) * exp(-pow(r * (.75 + .6 * noise(vec3(dir * 1.7, t))) / (.17 * (1. - S(12.75, 13.35, t)) + .001), 2.)) * S(11.9, 12.2, t) * (1. - S(13.1, 13.35, t));      // the last of it burns where the eyeball forms
    vec3 e = vec3(.0, .16, .52) * (.35 + cloud) + vec3(.05, .55, 1.) * v * .95 + vec3(.55, .85, 1.) * pow(v, 3.) * .5;
    vec3 col = mix(back, night, max(inside, S(11.7, 11.95, t))); col = mix(col, col * .4 + e, inside * left);
    col += vec3(.18, .68, 1.) * rim * (.45 + v); col += (vec3(.03, .35, .8) + vec3(.4, .8, 1.) * v) * core * 1.2;
    return col + vec3(.5, .85, 1.) * exp(-r * 7.) * S(11.4, 11.55, t) * S(12., 11.6, t);
  }
  void main() {
    vec2 q = (gl_FragCoord.xy - size * .5) / U; vec3 col = vec3(0.);
    if (t < 5.75) col = eye(q);
    if (t > 5.25 && t < 7.85) col = mix(col, tunnel(q), S(5.25, 5.7, t));
    if (t > 7.3) col = mix(col, calm(q), S(7.35, 7.8, t));
    if (t > 11.35) col = burst(q, col);
    float flash = exp(-pow((t - 4.52) / .1, 2.)); col = mix(col, vec3(.06, .60, 1.) + vec3(.6, .34, 0.) * exp(-abs(q.x) * 9.) + vec3(.12, .10, 0.) * fbm(vec3(q * 2., t)), flash * .85);
    col += vec3(.1, .4, .8) * exp(-pow((t - 5.5) / .16, 2.)) * .5;
    col += (h3(vec3(gl_FragCoord.xy, t)) - .5) * .014;      // fine grain, so the dark blends show no steps
    gl_FragColor = vec4(col, 1.);
  }`;
  let gl, at = {};
  function light() {
    gl = glCanvas.getContext("webgl", { antialias: false, alpha: false, powerPreference: "high-performance" }); if (!gl) throw new Error("no WebGL");
    const make = (type, text) => { const s = gl.createShader(type); gl.shaderSource(s, text); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
    const p = gl.createProgram(); gl.attachShader(p, make(gl.VERTEX_SHADER, "attribute vec2 p; void main() { gl_Position = vec4(p, 0., 1.); }")); gl.attachShader(p, make(gl.FRAGMENT_SHADER, SHADER)); gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    gl.useProgram(p); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.bindAttribLocation(p, 0, "p"); const a = gl.getAttribLocation(p, "p"); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
    ["size", "U", "t"].forEach(n => (at[n] = gl.getUniformLocation(p, n)));
  }

  let W = 0, H = 0, U = 0, D = 1, share = 1, PIXELS = 1.1e6;      // PIXELS: how fine the light is drawn; it is lowered by itself on slow computers
  function measure() {
    W = hero.clientWidth; H = hero.clientHeight; U = Math.min(W, H * .645); D = Math.min(2, devicePixelRatio || 1);
    canvas.width = Math.round(W * D); canvas.height = Math.round(H * D);
    share = Math.min(D, Math.sqrt(PIXELS / (W * H))); glCanvas.width = Math.round(W * share); glCanvas.height = Math.round(H * share);
  }

  /* ---------- Lines: lashes, the dial, streaks, the falling line, the net ---------- */
  const digits = n => many(n, () => Math.floor(rnd() * 10)).join("");
  const LASHES = many(64, i => ({ side: i % 2 ? 1 : -1, y: -.62 + 1.2 * ((i >> 1) + rnd() * .7) / 32, long: .06 + rnd() * .065, bend: rnd() * .05 + .02, thick: .0022 + rnd() * .0025 }));
  // nodes: [x, y, ring size, warm, appears at]; lines join them by number
  const NODES = [[-.31, -.40, .036, 1, 1.0], [-.27, -.62, .008, 0, 1.0], [-.03, -.64, .012, 0, .95], [-.07, -.48, .016, 1, 1.35], [-.15, -.41, .017, 0, 1.3], [-.31, -.17, .02, 0, 1.15], [-.44, -.16, .011, 0, 1.2], [.05, -.50, .007, 0, 1.7],
    [-.19, .37, .034, 0, 1.05], [.20, .37, .023, 1, 1.6], [.45, .38, .021, 0, 1.9], [.31, .65, .021, 0, 1.0], [-.17, .67, .022, 1, 1.8], [-.27, .36, .01, 0, 1.5], [-.18, .77, .01, 0, 2], [.36, .30, .009, 0, 2.1]];
  const JOINS = [[1, 0], [2, 3], [2, 4], [0, 6], [0, 5], [6, 5], [7, 3], [10, 11], [10, 15], [9, 15], [13, 8], [12, 14], [0, 4]];
  const COLUMNS = many(26, i => { const top = i < 11; return { x: top ? -.02 + (i % 11) * .0125 : [-.24, -.215, -.02, .0, .03, .055, .085, .11, .135, .165, .19, .215, .24, .265, .29][i - 11], y: top ? -.45 : .36 + rnd() * .06, long: top ? .06 + rnd() * .12 : .1 + rnd() * .22, text: digits(28), up: top, warm: !top && (i % 5 === 1 || i % 5 === 2), at: 1.1 + rnd() * .9, big: false }; });
  const NUMBERS = [[-.03, -.52, 5, 1.3, .03], [.09, -.49, 4, 1.8, .032], [.19, .46, 5, 1.5, .034], [.23, .49, 4, 1.9, .046], [-.13, .45, 6, 1.4, .024]].map(([x, y, n, at_, s]) => ({ x, y, n, at: at_, s }));
  const CIRCUIT = many(34, () => { const x = .10 + Math.round(rnd() * 9) * .0135, y = -.38 - Math.round(rnd() * 30) * .0125; return { x, y, w: rnd() < .4 ? .0135 * Math.ceil(rnd() * 3) : 0, h: .0125 * Math.ceil(rnd() * 5), warm: rnd() < .22, at: .85 + rnd() * 1.4 }; });
  const PUPIL = many(210, () => ({ a: rnd() * TAU, r: .105 + rnd() * .115, l: .004 + rnd() * .016, across: rnd() < .45, b: .25 + rnd() * .75 }));
  const RINGS = many(34, i => ({ z: i / 34, a: rnd() * TAU, l: .4 + rnd() * 2.2, w: .02 + rnd() * .075, s: (rnd() - .5) * 3, dash: rnd() < .3, b: .12 + rnd() * .5 }));
  const STREAKS = many(46, () => ({ at: 5.3 + rnd() * 2.1, a: -1.1 + rnd() * .75 + (rnd() < .3 ? 2 : 0), off: (rnd() - .5) * 1.6, l: .25 + rnd() * .75, w: .002 + rnd() * .006, s: 1.5 + rnd() * 2.5 }));
  const DUST = many(22, () => ({ x: rnd() - .5, y: rnd(), r: .004 + rnd() * .014, b: .12 + rnd() * .55, s: .02 + rnd() * .05 }));
  const NET = many(74, () => { const a = rnd() * TAU, r = Math.sqrt(rnd()); return { x: Math.cos(a) * r * .62, y: Math.sin(a) * r * .72, r, w: rnd() * TAU }; });

  const COOL = "190,232,255", WARM = "255,186,150", CYAN = "120,220,255";
  const pen = (rgb, a, w) => { c.strokeStyle = c.fillStyle = `rgba(${rgb},${a})`; if (w) c.lineWidth = w; };
  const arc = (r, a, b) => { c.beginPath(); c.arc(0, 0, r, a, b); c.stroke(); };
  const line = (x, y, x2, y2) => { c.beginPath(); c.moveTo(x, y); c.lineTo(x2, y2); c.stroke(); };
  const ticks = (r, len, n, from, to, turn, every = 0) => { c.beginPath(); for (let i = 0; i < n; i++) { const a = turn + from + (to - from) * i / n, l = every && i % every === 0 ? len * 1.9 : len, x = Math.cos(a), y = Math.sin(a); c.moveTo(x * r, y * r); c.lineTo(x * (r + l), y * (r + l)); } c.stroke(); };

  function lashes(t, zoom) {
    const o = ease(span(t, .45, 1.15)), fade = 1 - span(t, 4.9, 5.2); if (!fade) return;
    c.save(); c.scale(zoom, zoom); c.lineCap = "round";
    LASHES.forEach(l => {
      if (l.side > 0 && o < .15) return;                       // while closed, both rows lie together
      const n = l.y < 0 ? -l.y / .84 : l.y / .74, half = .335 * o * Math.cos(Math.min(1, n) * 1.5708) ** .85, mid = mix(-.2 + .07 * l.y * l.y, 0, o), x = mid + l.side * half, k = l.long * (.7 + .3 * Math.cos(n * 1.4));
      pen("3,10,18", .8 * fade, l.thick); c.beginPath(); c.moveTo(x, l.y); c.quadraticCurveTo(x + l.side * k * .6, l.y + l.y * .03 + l.bend * .3, x + l.side * k, l.y + l.y * .1 + l.bend); c.stroke();
    });
    c.restore();
  }

  function dial(t, zoom) {
    const show = 1 - span(t, 5, 5.35), on = (a, d = .35) => ease(span(t, a, a + d)); if (t < .75 || !show) return;
    const flicker = (k, a) => (t < a + .3 ? (Math.sin(t * 90 + k * 7) > -.2 ? 1 : .25) : 1);
    c.save(); c.scale(zoom, zoom); c.globalAlpha = show; c.lineCap = "butt"; const px = 1 / U;
    // the outer rings
    const grow = on(.8, .5), spin = t * .22;
    c.save(); c.rotate(-1.9 + spin * .35); c.shadowColor = "#39b8ff"; c.shadowBlur = 14 * D;
    pen(CYAN, .9, .0045); arc(.362, 0, TAU * grow * .82); pen(CYAN, .65, .0028); arc(.345, .5, .5 + TAU * grow * .9); c.shadowBlur = 0;
    pen(COOL, .85 * on(1.2), .012); arc(.355, 5.3, 5.62); arc(.355, 2.6, 2.75); c.restore();
    c.save(); c.rotate(-spin); pen(COOL, .55 * on(1), .0022); ticks(.437, .013, 90, 0, 2.5, 0, 10); ticks(.437, .013, 56, 3.6, 5.2, 0, 8); pen("160,190,205", .3 * on(1.15), .024); arc(.452, -.9, .15); arc(.452, 2.75, 3.3); pen(COOL, .35 * on(1.3), .0016); arc(.468, .3, 2.2); arc(.468, 3.2, 5.7); c.restore();
    // ticks and blocks between the rings
    c.save(); c.rotate(spin * 1.5); pen(COOL, .7 * on(1.25), .0022); ticks(.318, .014, 120, 0, TAU, 0, 10); pen("185,225,250", .28 * on(1.5), .055); arc(.292, 1.05, 1.75); arc(.292, 1.9, 2.15); pen("205,235,255", .5 * on(1.7), .03); arc(.297, 1.3, 1.5); c.restore();
    c.save(); c.rotate(-spin * 2.2 - .4); pen("228,240,250", .8 * on(1.3), .026); arc(.252, 2.5, 2.5 + 2.6 * on(1.3, .7)); pen(COOL, .85 * on(1.2), .004); arc(.236, 0, TAU * on(1.2, .6)); pen(COOL, .5 * on(1.4), .002); arc(.268, 0, TAU); c.restore();
    c.save(); c.rotate(spin * 3); pen("240,248,255", .75 * on(1.6), .042); arc(.262, 3.02, 3.2); pen(COOL, .6 * on(1.6), .003); [0, 1, 2, 3, 4, 5, 6].forEach(i => { c.beginPath(); c.arc(Math.cos(4 + i * .07) * .283, Math.sin(4 + i * .07) * .283, .006, 0, TAU); c.stroke(); }); c.restore();
    // broken marks round the pupil
    const p = on(1.15, .9); PUPIL.forEach((m, i) => { if (i / PUPIL.length > p) return; const a = m.a + spin * (m.r > .16 ? 1.4 : -1.9); pen(i % 9 ? COOL : WARM, m.b * .75, .0026); if (m.across) arc(m.r, a, a + m.l * 5); else line(Math.cos(a) * m.r, Math.sin(a) * m.r, Math.cos(a) * (m.r + m.l), Math.sin(a) * (m.r + m.l)); });
    // nodes and the lines between them
    JOINS.forEach(([a, b]) => { const A = NODES[a], B = NODES[b], k = on(Math.max(A[4], B[4]), .4); if (k) { pen(COOL, .45, 1.1 * px); line(A[0], A[1], mix(A[0], B[0], k), mix(A[1], B[1], k)); } });
    pen(COOL, .4 * on(1), 1.1 * px); line(-.03, -.64, -.05, -.36); line(-.03, -.64, .0, -.37); line(-.49, -.385, -.22, -.385); line(-.21, .3, -.21, .64); line(.31, .65, .31, .2); line(-.06, .3, -.06, .78);
    NODES.forEach(([x, y, r, warm, a], i) => { const k = on(a, .25) * flicker(i, a); if (!k) return; const tone = warm ? WARM : COOL; pen(tone, .95 * k, r * .24); c.beginPath(); c.arc(x, y, r, i + t, i + t + 5.1); c.stroke(); pen("240,250,255", .9 * k, 0); c.beginPath(); c.arc(x, y, r * .32, 0, TAU); c.fill(); if (r > .03) { pen(tone, .5 * k, r * .1); c.beginPath(); c.arc(x, y, r * 1.45, 1 - t, 5 - t); c.stroke(); } });
    // circuits, columns of numbers, the twisted net below
    CIRCUIT.forEach((m, i) => { const k = on(m.at, .15) * flicker(i, m.at); if (!k) return; pen(m.warm ? WARM : CYAN, .75 * k, 1.5 * px); c.beginPath(); c.moveTo(m.x, m.y); c.lineTo(m.x, m.y + m.h); if (m.w) c.lineTo(m.x + m.w, m.y + m.h); c.stroke(); if (i % 5 === 0) { c.beginPath(); c.arc(m.x, m.y, .005, 0, TAU); c.stroke(); } });
    c.textBaseline = "middle";
    COLUMNS.forEach((m, i) => { const k = on(m.at, .4) * flicker(i, m.at); if (!k) return; const shift = Math.floor(t * 9 + i) % 12, part = m.text.slice(shift, shift + Math.ceil(m.long / .0105)); c.save(); c.translate(m.x, m.y); c.rotate(m.up ? -Math.PI / 2 : Math.PI / 2); pen(m.warm ? "255,130,140" : COOL, (m.warm ? .5 : .62) * k); c.scale(.001, .001); c.font = "500 14px ui-monospace, Consolas, monospace"; c.fillText(part, 0, 0); c.restore(); });
    NUMBERS.forEach((m, i) => { const k = on(m.at, .2) * flicker(i, m.at); if (!k) return; const n = String(Math.floor(Math.abs(Math.sin(Math.floor(t * (t < 3 ? 14 : 4)) * 12.9 + i * 78.2)) * 10 ** m.n)).padStart(m.n, "0"); c.save(); c.translate(m.x, m.y); c.rotate(Math.PI / 2); pen("225,242,255", .9 * k); c.scale(.001, .001); c.font = `500 ${m.s * 1000}px ${"Inter Tight"}, Arial, sans-serif`; c.fillText(n, 0, 0); c.restore(); });
    const net = on(1.7, .8); if (net) { pen("190,215,255", .42, 1 * px); for (let i = 0; i < 26 * net; i++) { const y = .37 + i * .0145, a = Math.sin(i * .33 + t * 1.6) * .05, b = Math.sin(i * .33 + t * 1.6 + 2.1) * .05; line(-.005 + a, y, -.005 + b, y + .024); line(-.005 + b, y, -.005 + a, y + .024); } }
    c.restore();
  }

  function flight(t) {
    const k = ease(span(t, 5.2, 5.6)) * (1 - ease(span(t, 7.3, 7.75))); if (!k) return; const go = t - 5.2, far = Math.hypot(W, H) / U / 2;
    c.save(); c.globalAlpha = k; c.translate(.12 * Math.sin(t * 1.7), -.1 * Math.cos(t * 1.3)); c.globalCompositeOperation = "lighter";
    RINGS.forEach(m => { const z = (m.z + go * .42) % 1, r = .05 + far * 1.5 * z ** 2.1, a = m.a + m.s * go; pen(z > .5 ? "150,200,255" : "90,170,255", m.b * Math.sin(Math.PI * Math.min(1, z * 1.1)) * .75, m.w * (.2 + z * 1.8)); if (m.dash) c.setLineDash([.03 * (1 + z * 2), .02 * (1 + z * 2)]); arc(r, a, a + m.l); c.setLineDash([]); });
    c.restore(); c.save(); c.globalAlpha = k; c.lineCap = "round"; c.shadowColor = "#9fdcff"; c.shadowBlur = 16 * D;
    STREAKS.forEach(m => { const f = (t - m.at) * m.s; if (f < 0 || f > 1.6) return; const x = Math.cos(m.a), y = Math.sin(m.a), from = -far + f * far * 1.5; pen("240,250,255", .9 * Math.sin(Math.PI * f / 1.6), m.w); line(x * from - y * m.off, y * from + x * m.off, x * (from + m.l) - y * m.off, y * (from + m.l) + x * m.off); });
    c.shadowBlur = 0;
    for (let g = 0; g < 2; g++) for (let i = 0; i < 6; i++) { const vis = Math.sin(Math.PI * span(t, g ? 6.5 : 5.3, g ? 7.6 : 6.6)); if (!vis) continue; pen("205,235,255", .5 * vis, .0028); c.beginPath(); for (let s = 0; s <= 24; s++) { const y = -1 + s / 12, x = (g ? .12 : -.35) + i * .022 * (1 + s * .05) + Math.sin(s * .32 + t * 2.4 + g * 2) * .1 * (1 + i * .06); s ? c.lineTo(x, y * .9) : c.moveTo(x, y * .9); } c.stroke(); }
    [[6.35, -.34, -.62, -.25], [6.85, .3, .42, .2], [7.2, .12, -.55, .1]].forEach(([a, x, y, turn]) => { const vis = Math.sin(Math.PI * span(t, a, a + .6)); if (!vis) return; c.save(); c.translate(x, y); c.rotate(turn); pen("225,242,255", .7 * vis, .004); for (let i = 0; i < 6; i++) { line(i * .045, 0, i * .045, .2); if (i < 5) line(0, i * .05, .225, i * .05); } c.restore(); });
    c.restore();
  }

  // the falling line: where its tip is (share of the height) and when each word's point comes, and where
  const TIP = [[7.65, .17], [8, .1], [8.2, .15], [8.5, .29], [8.85, .27], [9.1, .27], [9.5, .42], [9.8, .39], [10, .44], [10.5, .54], [10.85, .49], [11, .57], [11.4, .66]], POINTS = [[7.65, .2], [8.85, .27], [9.8, .39], [10.85, .49]];
  const along = (keys, t) => { const i = keys.findIndex(k => k[0] > t); if (i < 0) return keys.at(-1)[1]; if (!i) return keys[0][1]; const [a, x] = keys[i - 1], [b, y] = keys[i]; return mix(x, y, ease((t - a) / (b - a))); };
  function fall(t) {
    const k = ease(span(t, 7.5, 7.8)) * (1 - span(t, 11.45, 11.65)); if (!k) return; const tall = H / U, y = v => (v - .5) * tall;
    c.save(); c.globalAlpha = k;
    DUST.forEach(m => { const yy = y((((m.y - (t - 7) * m.s * 2.2) % 1) + 1) % 1), xx = m.x * W / U, g = c.createRadialGradient(xx, yy, 0, xx, yy, m.r); g.addColorStop(0, `rgba(225,232,245,${m.b})`); g.addColorStop(.45, `rgba(215,225,240,${m.b * .6})`); g.addColorStop(1, "rgba(215,225,240,0)"); c.fillStyle = g; c.beginPath(); c.arc(xx, yy, m.r, 0, TAU); c.fill(); });
    const up = v => (t - v) * .28, from = Math.max(-.1, POINTS[0][1] - up(POINTS[0][0])), tip = along(TIP, t);
    if (tip > from) { c.lineCap = "round"; c.shadowColor = "#2fa8ff"; c.shadowBlur = 26 * D; pen("70,170,255", .85, .0125); line(0, y(from), 0, y(tip)); c.shadowBlur = 0; pen("190,232,255", .95, .0045); line(0, y(from), 0, y(tip)); }
    POINTS.forEach(([a, v], i) => {
      const s = ease(span(t, a, a + .16)); if (!s) return; const yy = y(v - up(a)); if (yy < -tall / 2 - .2) return;
      const g = c.createRadialGradient(0, yy, 0, 0, yy, .13 * s); g.addColorStop(0, "rgba(255,255,255,1)"); g.addColorStop(.13, "rgba(205,238,255,.95)"); g.addColorStop(.3, "rgba(60,160,255,.55)"); g.addColorStop(1, "rgba(30,110,255,0)"); c.fillStyle = g; c.beginPath(); c.arc(0, yy, .13 * s, 0, TAU); c.fill();
      c.save(); c.translate(.085, yy); c.scale(.001, .001); pen("255,255,255", s); c.textBaseline = "middle"; c.font = `500 ${Math.max(66, 21000 / U)}px "Inter Tight", Arial, sans-serif`; c.fillText(WORDS[i], 0, 0); c.restore();
    });
    c.restore();
  }
  function net(t) {
    const k = span(t, 11.25, 11.4) * (1 - span(t, 11.6, 11.75)); if (!k) return; const big = mix(.6, 1.25, ease(span(t, 11.25, 11.7)));
    const pts = NET.map(m => [(m.x + Math.cos(m.w + t * 3) * .015) * big, (m.y + Math.sin(m.w + t * 3) * .015) * big]);
    c.save(); c.globalAlpha = k; for (let i = 0; i < pts.length; i++) for (let j = i + 1; j < pts.length; j++) { const d = Math.hypot(pts[i][0] - pts[j][0], pts[i][1] - pts[j][1]); if (d < .27 * big) { pen("150,215,255", (1 - d / (.27 * big)) * .85, 1.4 / U); line(...pts[i], ...pts[j]); } }
    pen("225,245,255", .95); pts.forEach(([x, y]) => { c.beginPath(); c.arc(x, y, .005, 0, TAU); c.fill(); }); c.restore();
  }

  /* ---------- One picture of the film ---------- */
  function draw(t) {
    gl.viewport(0, 0, glCanvas.width, glCanvas.height); gl.uniform2f(at.size, glCanvas.width, glCanvas.height); gl.uniform1f(at.U, U * share); gl.uniform1f(at.t, t); gl.drawArrays(gl.TRIANGLES, 0, 3);
    c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, canvas.width, canvas.height); c.setTransform(U * D, 0, 0, U * D, W * D / 2, H * D / 2);
    const zoom = (1 + .025 * t) * Math.exp(ease(span(t, 4.85, 5.5)) ** 2 * 2.6);
    lashes(t, zoom); dial(t, zoom); flight(t); fall(t); net(t);
    film.style.opacity = 1 - ease(span(t, 12.8, 13.9));
    window.heroGaze?.form(span(t, ...FORM), Math.max(0, t - FORM[0]) % 6);
  }

  /* ---------- Playing and skipping ---------- */
  let playing = 0;
  function finish(quick) {
    if (!playing) return; playing = 0; clearTimeout(window.heroFallback); root.classList.remove("building"); sessionStorage.setItem("hero-seen", "1");
    film.style.transition = quick ? "opacity .5s" : ""; film.style.opacity = 0; dispatchEvent(new Event("hero-ready"));
  }
  async function play() {
    const mine = playing = performance.now() + Math.random(); clearTimeout(window.heroFallback); root.classList.add("building");
    try {
      if (!gl) light(); measure(); film.style.transition = ""; draw(0);
      await Promise.all([window.curtainLifted, Promise.race([document.fonts.load('500 40px "Inter Tight"'), new Promise(r => setTimeout(r, 1500))])]);
    } catch (e) { console.error(e); finish(); return; }
    let t = 0, last = 0, slow = 0;
    const step = now => {
      if (mine !== playing) return;
      const dt = last ? now - last : 0; last = now; t += Math.min(100, dt) / 1000;      // a hidden tab pauses the film
      slow = dt > 30 ? slow + 1 : Math.max(0, slow - 1); if (slow > 12 && PIXELS > 2e5) { PIXELS *= .55; slow = 0; measure(); }
      if (t >= END) { finish(); return; }
      draw(t); requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }
  // The scroll that skips the film ends at the name; only a new one goes on to the next page. These listeners run before js/steps.js (capture)
  const skip = () => finish(true), early = { capture: true, passive: false };
  let tail = 0, finger = false;                                // tail: until when the rest of that turn of the wheel is ignored; finger: the touch that skipped is still down
  addEventListener("wheel", e => {
    if (e.ctrlKey || (!playing && performance.now() > tail)) return;
    e.preventDefault(); tail = performance.now() + 180; skip();
  }, early);
  addEventListener("keydown", e => {
    if (!playing) return; skip();
    if (["ArrowDown", "ArrowUp", "PageDown", "PageUp", " ", "End"].includes(e.key) && !e.target.closest?.("a, button")) e.preventDefault();
  }, early);
  addEventListener("pointerdown", e => { finger = !!playing && e.pointerType === "touch"; skip(); }, early);
  addEventListener("touchmove", e => { if (finger && e.cancelable) e.preventDefault(); }, early);
  addEventListener("touchend", e => { if (finger) { finger = false; e.stopImmediatePropagation(); } }, early);
  addEventListener("scroll", () => { if (scrollY > 40) skip(); }, { passive: true });
  addEventListener("resize", () => { if (playing) measure(); });
  glCanvas.addEventListener("webglcontextlost", () => { gl = null; finish(); });
  if (root.classList.contains("building")) play();
  window.heroFilm = { at(t) { playing = 0; if (!gl) light(); root.classList.add("building"); film.style.transition = ""; measure(); draw(t); } };      // for checking: heroFilm.at(3) shows second 3
})();
