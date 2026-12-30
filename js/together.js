/* The ending of the About page. While it scrolls in, its content travels a little slower than the page, the blue button
   slides to the right and the arrow turns. All of it follows the scroll position, both ways.
   Its rising edge is in js/divide.js, the looks are in css/about.css. */
(() => {
  const end = document.querySelector(".together"), $ = s => end.querySelector(s);
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const LAG = 56, SLIDE = .14, TURN = 90;    // px the content lags, slide as a share of the width, degrees
  let waiting = false;
  function draw() {
    waiting = false;
    const b = end.getBoundingClientRect(), left = 1 - Math.max(0, Math.min(1, (innerHeight - b.top) / b.height));   // 1: just below the screen, 0: all in view
    $(".drift").style.transform = `translateY(${(-LAG * left).toFixed(1)}px)`;
    $(".slide").style.transform = `translateX(${(-SLIDE * b.width * left).toFixed(1)}px)`;
    $(".arrow").style.transform = `rotate(${(TURN * left).toFixed(1)}deg)`;
  }
  const ask = () => { if (!waiting) { waiting = true; requestAnimationFrame(draw); } };
  addEventListener("scroll", ask, { passive: true });
  addEventListener("resize", ask);
  draw();
})();
