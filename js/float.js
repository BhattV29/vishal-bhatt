/* Contact page: a piece of text floats gently up and down while the cursor is over it, and settles when it leaves.
   The headline does so word by word. Only an inner span moves; the area that feels the cursor stays put. Mouse only. */
(() => {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const ROUND = 1300;                     // milliseconds for once up and down
  const SOFT = 170;                       // milliseconds it takes to get going and to settle
  const BIG = 7, SMALL = 4;               // how far it moves each way, in px: headline, other text

  function float(hit, size) {
    const skin = hit.firstElementChild;
    let over = false, strength = 0, turn = 0, last = 0, running = false;
    function frame(time) {
      const dt = Math.min(50, time - last);
      last = time;
      strength += ((over ? 1 : 0) - strength) * (1 - Math.exp(-dt / SOFT));
      turn += dt / ROUND * 2 * Math.PI;
      running = over || strength > .01;
      if (!running) strength = 0;
      skin.style.transform = running ? `translateY(${(-size * strength * Math.sin(turn)).toFixed(2)}px)` : "";
      if (running) requestAnimationFrame(frame);
    }
    hit.addEventListener("pointerenter", e => {
      if (e.pointerType !== "mouse") return;
      over = true;
      if (!running) { running = true; turn = 0; last = performance.now(); requestAnimationFrame(frame); }      // always starts upwards
    });
    hit.addEventListener("pointerleave", () => { over = false; });
  }
  /* Puts everything inside an element into one span that can move. */
  function wrap(el) {
    const skin = document.createElement("span");
    skin.className = "skin";
    skin.append(...el.childNodes);
    el.append(skin);
    return el;
  }

  const title = document.querySelector(".sheet > :is(h1, h2)");
  const words = title.textContent.trim().split(/\s+/).map(word => {
    const hit = document.createElement("span");
    hit.className = "word-hit";
    hit.textContent = word;
    return wrap(hit);
  });
  title.replaceChildren(...words.flatMap((word, i) => (i ? [" ", word] : [word])));
  words.forEach(word => float(word, BIG));

  document.querySelectorAll(".sheet label, .sheet address :is(h2, h3)").forEach(el => float(wrap(el), SMALL));
  document.querySelectorAll(".sheet address a").forEach(a => float(a, SMALL));      // these already hold a span
})();
