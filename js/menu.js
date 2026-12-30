/* The hero menu, the round menu button it gathers into, and the bounce shared by the round buttons.
   In each case only the inner span moves; the clickable area stays put, so it never slips away. */
(() => {
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  const limit = v => Math.max(-1, Math.min(1, v));
  const clamp = v => Math.max(0, Math.min(1, v));

  /* ---------- Bounce: a real spring, so it overshoots and settles ----------
     follow: how far it leans towards the cursor (px). grow: its size while pointed at. */
  const SPRING = 230, FRICTION = 8;      // more friction = less bounce
  function bouncy(hit, { follow, grow }) {
    const skin = hit.firstElementChild;
    const now = { x: 0, y: 0, s: 1 }, speed = { x: 0, y: 0, s: 0 }, goal = { x: 0, y: 0, s: 1 };
    let running = false, last = 0;
    function step(time) {
      const dt = Math.min(.032, (time - last) / 1000) / 2;
      last = time;
      let busy = false;
      for (const k of ["x", "y", "s"]) {
        for (let i = 0; i < 2; i++) {
          speed[k] += ((goal[k] - now[k]) * SPRING - speed[k] * FRICTION) * dt;
          now[k] += speed[k] * dt;
        }
        const fine = k === "s" ? .001 : .05;
        if (Math.abs(goal[k] - now[k]) > fine || Math.abs(speed[k]) > fine * 10) busy = true;
      }
      running = busy;
      if (busy) requestAnimationFrame(step);
      else Object.assign(now, goal);
      skin.style.transform = `translate(${now.x.toFixed(2)}px,${now.y.toFixed(2)}px) scale(${now.s.toFixed(4)})`;
    }
    const run = () => { if (!running && !still.matches) { running = true; last = performance.now(); requestAnimationFrame(step); } };
    hit.addEventListener("pointerenter", e => { if (e.pointerType === "mouse") { goal.s = grow; speed.s += 2.4; run(); } });
    hit.addEventListener("pointermove", e => {
      if (e.pointerType !== "mouse") return;
      const b = hit.getBoundingClientRect();
      goal.x = limit((e.clientX - b.left - b.width / 2) / (b.width / 2)) * follow;
      goal.y = limit((e.clientY - b.top - b.height / 2) / (b.height / 2)) * follow;
      run();
    });
    hit.addEventListener("pointerleave", () => { goal.x = goal.y = 0; goal.s = 1; run(); });
    hit.addEventListener("pointerdown", () => { speed.s -= 3; run(); });      // a little squash on press, for touch too
  }

  const wrap = document.querySelector(".orb-wrap"), orb = wrap.querySelector(".orb");
  document.querySelectorAll(".btn").forEach(b => bouncy(b, { follow: 34, grow: 1.1 }));
  bouncy(orb, { follow: 14, grow: 1.14 });
  wrap.querySelectorAll(".orb-menu li a").forEach(a => bouncy(a, { follow: 14, grow: 1.05 }));
  document.querySelectorAll(".pill").forEach(a => bouncy(a, { follow: 8, grow: 1.04 }));
  wrap.querySelectorAll(".socials a").forEach(a => bouncy(a, { follow: 6, grow: 1.06 }));

  const hero = document.querySelector(".hero");
  if (hero) {
  /* ---------- Hero menu: words lean towards the cursor ---------- */
  const menu = document.querySelector(".nav nav"), links = [...menu.querySelectorAll("a")];
  const REACH = 90;               // how far away, in pixels, a word starts to feel the cursor
  const PULL_X = 12, PULL_Y = 9;  // the furthest a word moves
  menu.addEventListener("pointermove", e => {
    if (e.pointerType !== "mouse" || still.matches || gathered > 0) return;
    links.forEach(a => {
      const b = a.getBoundingClientRect();
      const dx = e.clientX - (b.left + b.width / 2), dy = e.clientY - (b.top + b.height / 2);
      const over = a.matches(":hover");
      // the word under the cursor follows fully; its neighbours only lean a little
      const strength = over ? 1 : Math.max(0, 1 - Math.abs(dx) / (b.width / 2 + REACH)) * .35;
      a.classList.add("pulled");
      a.firstElementChild.style.transform = `translate(${(limit(dx / (b.width / 2)) * PULL_X * strength).toFixed(1)}px,${(limit(dy / (b.height / 2)) * PULL_Y * strength).toFixed(1)}px)` + (over ? " scale(1.08)" : "");
    });
  });
  menu.addEventListener("pointerleave", () => links.forEach(a => {
    a.classList.remove("pulled");
    a.firstElementChild.style.transform = "";
  }));

  /* ---------- Scroll: the words fly into the round button ----------
     Follows the scroll position both ways. */
  let gathered = 0, ticking = false, last = 0;
  function gather(time) {
    ticking = false;
    const goal = clamp((scrollY - hero.offsetHeight * .03) / (hero.offsetHeight * .3));
    if (still.matches) gathered = goal > .5 ? 1 : 0;
    else gathered += (goal - gathered) * (1 - Math.exp(-Math.min(50, time - last) / 90));
    if (Math.abs(goal - gathered) < .001) gathered = goal;
    last = time;

    const w = wrap.getBoundingClientRect(), size = orb.offsetWidth;
    const cx = w.right - size / 2, cy = w.top + size / 2;
    const row = menu.getBoundingClientRect();
    hero.querySelector(".nav").classList.toggle("gathering", gathered > 0);
    links.forEach((a, i) => {
      const t = clamp((gathered - (links.length - 1 - i) * .1) / .6), e = t * t * (3 - 2 * t);   // nearest word goes first
      const x = row.left + a.offsetLeft - menu.offsetLeft + a.offsetWidth / 2, y = row.top + a.offsetHeight / 2;
      a.style.transform = t ? `translate(${(cx - x) * e}px,${(cy - y) * e}px) scale(${1 - .8 * e})` : "";
      a.style.opacity = 1 - clamp((t - .6) / .4);
      a.style.visibility = t === 1 ? "hidden" : "";
    });
    const grown = clamp((gathered - .3) / .7);
    wrap.classList.toggle("ready", grown > .02);
    orb.style.setProperty("--grown", grown === 1 ? 1 : 1 + 2.2 * (grown - 1) ** 3 + 1.2 * (grown - 1) ** 2);   // swells slightly past full size
    if (grown < .5) toggle(false);
    if (gathered !== goal) ask();
  }
  const ask = () => { if (!ticking) { ticking = true; requestAnimationFrame(gather); } };
  addEventListener("scroll", ask, { passive: true });
  addEventListener("resize", ask);

  ask();
  } else {                       // other pages have no hero menu, so the button is simply there
    wrap.classList.add("ready");
    orb.style.setProperty("--grown", 1);
  }

  /* ---------- Black on light parts of the page, white on dark ones ----------
     Light parts: the note and the white corridor (.lit) on the home page; on the About page the light part and its last column, which rises first.
     The black ending rises over the light part in the same way. */
  /* ---------- The section the visitor is in is left out of the menu ----------
     On the other pages the HTML itself leaves the page out. Skills lies unseen over the end of the projects, so it counts only once it is seen. */
  const places = [...wrap.querySelectorAll("[data-at]")].map(item => ({ item, part: document.querySelector(item.dataset.at) })).filter(p => p.part);
  function locate() {
    if (wrap.classList.contains("open")) return;               // the list does not change under the visitor's hand
    const inside = ({ part }) => { const r = part.getBoundingClientRect(); return r.top < innerHeight * (part.matches(".skills") ? .17 : .5) && r.bottom > innerHeight * .5; };
    const here = places.filter(inside).sort((a, b) => b.part.offsetTop - a.part.offsetTop)[0];      // where two overlap, the later one is in front
    places.forEach(p => { p.item.hidden = p === here; });
  }

  let looking = false;
  function shade() {
    looking = false; locate();
    const b = wrap.getBoundingClientRect(), y = b.top + orb.offsetWidth / 2;
    const behind = parts => [...document.querySelectorAll(parts)].some(e => { const r = e.getBoundingClientRect(); return r.top <= y && r.bottom > y; });
    wrap.classList.toggle("on-light", behind(".note, .lit, .light, .light .steps i:last-child") && !behind(".together .steps i:last-child"));
  }
  const look = () => { if (!looking) { looking = true; requestAnimationFrame(shade); } };
  addEventListener("scroll", look, { passive: true });
  addEventListener("resize", look);
  look();

  /* ---------- Is the visitor moving through the page with the Tab key? ---------- */
  addEventListener("keydown", e => { if (e.key === "Tab") document.documentElement.classList.add("tabbing"); });
  addEventListener("pointerdown", () => document.documentElement.classList.remove("tabbing"));

  /* ---------- Opening and closing ---------- */
  let openedAt = 0;
  const isOpen = () => wrap.classList.contains("open");
  function toggle(open) {
    if (open === isOpen()) return;
    wrap.classList.toggle("open", open);
    orb.setAttribute("aria-expanded", open);
    orb.setAttribute("aria-label", open ? "Close menu" : "Menu");
    openedAt = scrollY;
    if (!open) setTimeout(locate, 520);                        // once the window has slid away
  }
  orb.addEventListener("click", () => toggle(!isOpen()));
  wrap.querySelector(".orb-menu").addEventListener("click", e => { if (e.target.closest("a")) toggle(false); });
  // it also closes when the visitor clicks the visible half of the page, or scrolls on
  document.addEventListener("pointerdown", e => { if (!wrap.contains(e.target)) toggle(false); });
  addEventListener("scroll", () => { if (isOpen() && Math.abs(scrollY - openedAt) > 80) toggle(false); }, { passive: true });
  addEventListener("keydown", e => { if (e.key === "Escape" && isOpen()) { toggle(false); orb.focus(); } });
})();
