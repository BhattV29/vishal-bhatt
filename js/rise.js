/* Home page: the black contact page rises over the blue of "My skills" in five uneven columns, like the ending of the About page
   (js/divide.js, same heights). Follows the scroll position, both ways. The looks are in css/contact.css. */
(() => {
  const part = document.querySelector("#contact"), still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const RISE = [.09, .22, .34, .16, .05];      // how much further than the page itself each column has risen by the end
  const steps = document.createElement("div");
  steps.className = "steps"; steps.setAttribute("aria-hidden", "true");
  const columns = RISE.map(() => steps.appendChild(document.createElement("i")));
  part.prepend(steps);
  let waiting = false;
  function draw() {
    waiting = false;
    const far = still ? .5 : Math.max(0, Math.min(1, 1 - part.getBoundingClientRect().top / innerHeight));      // 0: just below the screen, 1: covers it
    columns.forEach((c, i) => (c.style.transform = `scaleY(${(RISE[i] / Math.max(...RISE) * far).toFixed(4)})`));
  }
  const ask = () => { if (!waiting) { waiting = true; requestAnimationFrame(draw); } };
  addEventListener("scroll", ask, { passive: true });
  addEventListener("resize", ask);
  draw();
})();
