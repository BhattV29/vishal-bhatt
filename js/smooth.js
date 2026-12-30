/* Smooth scrolling with a mouse wheel or trackpad on the About page: each turn of the wheel sets where to go, and the
   page glides there instead of jumping. Touch, the keyboard, the scrollbar and links keep the browser's own scrolling. */
(() => {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const GLIDE = 130;                      // milliseconds; higher is softer and slower to stop
  let at = scrollY, to = at, last = 0, running = false;
  const end = () => document.documentElement.scrollHeight - innerHeight;

  function frame(time) {
    at += (to - at) * (1 - Math.exp(-Math.min(50, time - last) / GLIDE));
    last = time;
    if (Math.abs(to - at) < .4) { at = to; running = false; }
    scrollTo({ top: at, behavior: "instant" });
    if (running) requestAnimationFrame(frame);
  }
  addEventListener("wheel", e => {
    if (e.defaultPrevented || e.ctrlKey || e.shiftKey || Math.abs(e.deltaX) > Math.abs(e.deltaY) || e.target.closest?.(".orb-menu")) return;
    e.preventDefault();
    if (!running) at = to = scrollY;
    to = Math.max(0, Math.min(end(), to + e.deltaY * (e.deltaMode === 1 ? 33 : e.deltaMode === 2 ? innerHeight : 1)));
    if (!running) { running = true; last = performance.now(); requestAnimationFrame(frame); }
  }, { passive: false });
  // anything else that scrolls takes over at once
  const stop = () => { running = false; };
  addEventListener("keydown", stop);
  addEventListener("pointerdown", stop);
  addEventListener("touchstart", stop, { passive: true });
})();
