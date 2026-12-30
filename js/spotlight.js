/* SITE RULE: the cursor highlight is the key element of this website and is on every part of every page. Its brightness may
   differ from part to part (css), but no part goes without it. Every page loads this script; it gives the highlight to each
   section and to the menu window by itself, unless the HTML already holds a .spotlight.
   The highlight is a round glow behind the content that follows the cursor.
   Only moving the cursor brings it up; scrolling puts it out. Its look is .spotlight in css/style.css. Mouse only; touch screens have no pointer to follow. */
document.querySelectorAll("body > section, .orb-menu").forEach(part => {
  if (part.querySelector(":scope > .spotlight")) return;
  const light = document.createElement("div");
  light.className = "spotlight";
  light.setAttribute("aria-hidden", "true");
  part.prepend(light);
});
document.querySelectorAll(".spotlight").forEach(light => {
  const page = light.parentElement;
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  const LAG = 90;                         // milliseconds it trails behind the cursor
  const REST = 150;                       // milliseconds after the last scroll before the cursor can light it again
  let mouse = null, x = 0, y = 0, last = 0, running = false, scrolled = -REST;

  function frame(time) {
    const b = page.getBoundingClientRect(), gx = mouse.x - b.left, gy = mouse.y - b.top;
    const k = still.matches ? 1 : 1 - Math.exp(-Math.min(50, time - last) / LAG);
    last = time;
    x += (gx - x) * k;
    y += (gy - y) * k;
    running = Math.abs(gx - x) + Math.abs(gy - y) > .3;
    if (running) requestAnimationFrame(frame); else { x = gx; y = gy; }
    light.style.setProperty("--x", x.toFixed(1) + "px");
    light.style.setProperty("--y", y.toFixed(1) + "px");
  }
  const run = () => { if (mouse && !running) { running = true; last = performance.now(); requestAnimationFrame(frame); } };

  addEventListener("pointermove", e => {
    if (e.pointerType !== "mouse" || performance.now() - scrolled < REST) return;
    if (mouse && mouse.x === e.clientX && mouse.y === e.clientY) return;      // the page moved, not the cursor
    const b = page.getBoundingClientRect();
    if (b.bottom < 0 || b.top > innerHeight || b.left >= innerWidth) { light.classList.remove("on"); return; }      // out of view
    if (!light.classList.contains("on")) {                    // light up where the cursor is, not where it last was
      x = e.clientX - b.left; y = e.clientY - b.top;
      light.classList.add("on");
    }
    mouse = { x: e.clientX, y: e.clientY };
    run();
  }, { passive: true });
  addEventListener("scroll", () => { scrolled = performance.now(); light.classList.remove("on"); }, { passive: true });
  document.documentElement.addEventListener("pointerleave", () => light.classList.remove("on"));
});
