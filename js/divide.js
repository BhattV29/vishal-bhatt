/* About page: where black turns to light, after jackelder.design. The text of the black part moves up first; then the
   light part rises behind it in five columns of uneven height, and small square pixels drift on the black
   and vanish behind the light part. At the end of the page the
   black part rises over the light one in the same way, mirrored and without squares. Everything follows the scroll
   position, both ways. The looks are in css/about.css. */
(() => {
  const $ = s => document.querySelector(s);
  const light = $(".light"), end = $(".together");
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;

  // how much further than the part itself each column has risen by the end, as a share of the screen's height
  const RISE = [.05, .16, .34, .22, .09];
  // pixels: [place across in %, place from the edge in px once it has passed, size, how far it drifts up on the way, dim]
  const PIXELS = [
    [0, 70, 16, 120], [11, 24, 32, 260], [21.5, -120, 8, 330], [33, 48, 16, 210], [44, -210, 32, 420], [55.5, 74, 16, 170],
    [66, -90, 16, 380], [76.5, 40, 8, 250], [83, 22, 32, 300], [98.7, 66, 16, 180], [6, -260, 8, 470, 1], [28, -320, 16, 520], [71, -290, 24, 500], [93, -180, 8, 440, 1],
    [15, -430, 16, 260], [38, -500, 8, 220, 1], [60, -400, 32, 300], [82, -470, 16, 240],
  ];

  // a part of the page that rises in columns over the one before it
  const rising = (part, rise) => {
    const steps = document.createElement("div");
    steps.className = "steps";
    steps.setAttribute("aria-hidden", "true");
    const columns = rise.map(() => steps.appendChild(document.createElement("i")));
    part.prepend(steps);
    return far => columns.forEach((c, i) => (c.style.transform = `scaleY(${(rise[i] / Math.max(...rise) * far).toFixed(4)})`));
  };
  const raiseLight = rising(light, RISE), raiseEnd = rising(end, [...RISE].reverse());

  const swarm = document.createElement("div");
  swarm.className = "pixels";
  swarm.setAttribute("aria-hidden", "true");
  const pixels = PIXELS.map(([x, , size, , dim]) => {
    const p = swarm.appendChild(document.createElement("i"));
    p.style.cssText = `left:min(${x}%, 100% - ${size}px);width:${size}px;height:${size}px`;
    if (dim) p.className = "dim";
    return p;
  });
  light.after(swarm);

  let view = 0, width = 0;
  function measure() {
    if (innerWidth === width && innerWidth <= 820) return;            // a phone's address bar sliding away is not a new size
    width = innerWidth; view = innerHeight;
  }
  let waiting = false;
  function draw() {
    waiting = false;
    const risen = part => (still ? .5 : Math.max(0, Math.min(1, (view - part.offsetTop + scrollY) / view)));   // 0: the part is just below the screen, 1: covers it
    const far = risen(light);
    raiseLight(far);
    raiseEnd(risen(end));
    pixels.forEach((p, i) => (p.style.transform = `translateY(${(light.offsetTop + PIXELS[i][1] + PIXELS[i][3] * (1 - far)).toFixed(1)}px)`));
  }
  const ask = () => { if (!waiting) { waiting = true; requestAnimationFrame(draw); } };
  measure();
  draw();
  addEventListener("scroll", ask, { passive: true });
  addEventListener("resize", () => { measure(); ask(); });
  document.fonts.ready.then(() => { width = 0; measure(); ask(); });
})();
