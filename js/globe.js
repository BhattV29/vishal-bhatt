/* The globe on the About page's underline. It rides in on the line as it draws, then turns slowly.
   Drag it (or use the arrow keys) and it rolls along the line. */
(() => {
  const track = document.querySelector(".track"), line = track.querySelector(".line"), canvas = track.querySelector(".globe");
  const ctx = canvas.getContext("2d"), still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const REST = .84;            // where it stops, as a share of the line

  const dots = [], RAD = Math.PI / 180;
  for (let lat = -84; lat <= 84; lat += 4.2) {
    const step = 4.2 / Math.cos(lat * RAD);
    for (let lon = -180; lon < 180; lon += step)
      if (onLand(lon, lat)) dots.push([Math.cos(lat * RAD), Math.sin(lat * RAD), lon * RAD]);
  }

  let size = 0, x = 0, speed = 0, turn = 0, dragging = false, seen = true, lastTime = 0, grab = 0, lastX = 0;
  const room = () => track.clientWidth - size;

  function measure() {
    const share = size ? x / Math.max(1, room()) : 0;
    size = canvas.offsetWidth;
    const d = Math.min(2, devicePixelRatio || 1);
    canvas.width = canvas.height = size * d;
    ctx.setTransform(d, 0, 0, d, 0, 0);
    x = share * room();
  }

  function draw() {
    const r = size / 2 - 1, c = size / 2, tilt = 20 * RAD, ct = Math.cos(tilt), st = Math.sin(tilt);
    const face = -78 * RAD + turn;                 // starts with India facing out
    ctx.clearRect(0, 0, size, size);
    const sea = ctx.createRadialGradient(c - r * .38, c - r * .42, r * .1, c, c, r);
    sea.addColorStop(0, "#6f8cff"); sea.addColorStop(.5, "#1f3fff"); sea.addColorStop(1, "#0b1c8f");
    ctx.fillStyle = sea;
    ctx.beginPath(); ctx.arc(c, c, r, 0, 7); ctx.fill();
    ctx.fillStyle = "#fff";
    for (const [cl, sl, lon] of dots) {
      const a = lon + face, px = cl * Math.sin(a), pz = cl * Math.cos(a);
      const y = sl * ct - pz * st, z = sl * st + pz * ct;
      if (z < .04) continue;
      ctx.globalAlpha = .35 + .65 * z;
      ctx.beginPath(); ctx.arc(c + px * r * .97, c - y * r * .97, r * .027 * (.5 + .5 * z), 0, 7); ctx.fill();
    }
    ctx.globalAlpha = 1;
    canvas.style.transform = `translateX(${x}px)`;
  }

  /* Rolling: the surface turns by exactly the distance travelled. */
  function moveTo(next) {
    const to = Math.max(0, Math.min(room(), next));
    turn += (to - x) / (size / 2);
    if (to !== next) speed *= -.45;                // a soft bounce at the ends
    x = to;
  }

  function frame(time) {
    const dt = Math.min(.05, (time - lastTime) / 1000);
    lastTime = time;
    if (!dragging) {
      if (Math.abs(speed) > 4) { moveTo(x + speed * dt); speed *= Math.exp(-1.6 * dt); }
      else if (!still) turn += .35 * dt;           // idle: a slow spin on the spot
    }
    draw();
    if (seen && (!still || dragging || Math.abs(speed) > 4)) requestAnimationFrame(frame);
    else running = false;
  }
  let running = false;
  const run = () => { if (!running) { running = true; lastTime = performance.now(); requestAnimationFrame(frame); } };

  canvas.addEventListener("pointerdown", e => { dragging = true; speed = 0; grab = e.clientX - x; lastX = x; canvas.setPointerCapture(e.pointerId); run(); });
  canvas.addEventListener("pointermove", e => {
    if (!dragging) return;
    moveTo(e.clientX - grab);
    speed = speed * .7 + (x - lastX) * 60 * .3;
    lastX = x;
  });
  const drop = () => { dragging = false; };
  canvas.addEventListener("pointerup", drop);
  canvas.addEventListener("pointercancel", drop);
  canvas.addEventListener("keydown", e => {
    if (e.key === "ArrowLeft" || e.key === "ArrowRight") { e.preventDefault(); speed = e.key === "ArrowLeft" ? -320 : 320; run(); }
  });
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen) run(); }).observe(canvas);
  addEventListener("resize", () => { measure(); draw(); });

  measure();
  if (still) { x = REST * room(); draw(); return; }

  // Opening: the line draws itself and the globe rides its tip, then stops near the right.
  const DELAY = 700, TIME = 1500, ease = t => 1 - (1 - t) ** 3;
  line.animate([{ transform: "scaleX(0)" }, { transform: "none" }], { duration: TIME, delay: DELAY, easing: "cubic-bezier(.33, 1, .68, 1)", fill: "backwards" });
  const began = performance.now() + DELAY;
  dragging = true;                                 // hold the idle spin while it rolls in
  x = -size * 1.5;
  draw();
  (function roll(time) {
    const t = Math.max(0, Math.min(1, (time - began) / TIME)), to = -size * 1.5 + (REST * room() + size * 1.5) * ease(t);
    turn += (to - x) / (size / 2);
    x = to;
    draw();
    if (t < 1) requestAnimationFrame(roll);
    else { dragging = false; run(); }
  })(performance.now());
})();
