/* Openings that play in whole steps. Between the given places one scroll (wheel, trackpad, swipe or key) moves on by one whole
   step: the page glides there by itself and the opening follows it. Everywhere else scrolling is normal, and visitors who prefer
   less motion always scroll freely. Used by js/projects.js and js/skills.js.
   section: the part of the page; stops(): the places, in pixels from its top, from first to last; times: milliseconds for each step.
   A step longer than LONG runs at an even pace, and scrolling the other way during it turns back, so nobody has to sit through it.
   settle: a scroll that is still running when it reaches the first place ends there, and only a new one starts the first step.
   pause(k): on arriving at place k, how many milliseconds without scrolling make a new scroll; until then the old one is ignored.
   All steps of the page share one state, so the end of one scroll never starts the next step */
window.stepState = { gliding: false, trip: null, hush: 0, hushEnd: 0, wait: 160, event: null, lastWheel: 0, lastPush: 0, fresh: true };
window.stepScroll = ({ section, stops, times, settle = false, pause = () => 160 }) => {
  const still = matchMedia("(prefers-reduced-motion: reduce)"), clamp = v => Math.max(0, Math.min(1, v)), near = 6, LONG = 2000;
  const even = t => { const r = .16; return t < r ? t * t / (2 * r * (1 - r)) : t > 1 - r ? 1 - (1 - t) ** 2 / (2 * r * (1 - r)) : (t - r / 2) / (1 - r); };
  const state = window.stepState; let lastFree = 0;
  const place = () => scrollY - section.offsetTop;
  function next(down) {                                // the stop to go to, or null where scrolling is normal
    if (still.matches || document.querySelector("dialog[open], .orb-wrap.open")) return null;
    const y = place(), s = stops(); if (!s.length) return null;
    if (y < s[0] - near || y > s.at(-1) + near) return null;
    const k = down ? s.findIndex(v => v > y + near) : s.findLastIndex(v => v < y - near);
    return k < 0 ? null : k;
  }
  function glideTo(k, down) {
    const s = stops(), leg = down ? Math.max(0, k - 1) : k, long = times[leg] > LONG, from = scrollY, to = section.offsetTop + s[k], ms = times[leg] * clamp(Math.max(long ? .15 : .35, Math.abs(to - from) / (long ? s[leg + 1] - s[leg] : innerHeight))), begin = performance.now();
    const mine = state.trip = { down, long, begin, back: () => glideTo(down ? leg : leg + 1, !down) }; state.gliding = true;
    const step = now => {
      if (mine !== state.trip) return;
      if (document.querySelector("dialog[open]")) { state.gliding = false; return; }
      const t = clamp((now - begin) / ms); scrollTo({ top: from + (to - from) * (long ? even(t) : t < .5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2), behavior: "instant" });
      if (t < 1) requestAnimationFrame(step); else { state.gliding = false; state.wait = pause(k); state.hush = now + state.wait; state.hushEnd = now + Math.max(1100, state.wait * 6); }
    };
    requestAnimationFrame(step);
  }
  // the other way during a long step: back to where it began
  const turnBack = down => { const t = state.trip; if (t.long && t.down !== down && performance.now() - t.begin > 250) t.back(); };
  addEventListener("wheel", e => {
    if (e.defaultPrevented || e.ctrlKey || !e.deltaY || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
    const now = performance.now();
    if (state.event !== e) { const push = Math.abs(e.deltaY); state.event = e; state.fresh = now - state.lastWheel > 160 || push > state.lastPush * 1.6 + 8; state.lastWheel = now; state.lastPush = push; }      // once for each turn of the wheel, whichever step looks first
    if (state.gliding) { e.preventDefault(); turnBack(e.deltaY > 0); return; }
    if (now < state.hushEnd && now < state.hush && !(state.fresh && now > state.hush - 60)) { e.preventDefault(); state.hush = now + state.wait; return; }      // the tail of the last swipe is not a new scroll
    const k = next(e.deltaY > 0); if (k === null) { lastFree = now; return; }
    e.preventDefault();
    if (settle && e.deltaY > 0 && !state.fresh && now - lastFree < 170 && place() < stops()[0] + innerHeight * .3) { lastFree = now; return; }
    glideTo(k, e.deltaY > 0);
  }, { passive: false });
  addEventListener("keydown", e => {
    const down = ["ArrowDown", "PageDown"].includes(e.key) || (e.key === " " && !e.shiftKey), up = ["ArrowUp", "PageUp"].includes(e.key) || (e.key === " " && e.shiftKey);
    if (e.defaultPrevented || (!down && !up) || e.ctrlKey || e.altKey || e.metaKey || e.target.closest?.("button, a, input, textarea, select, dialog")) return;
    if (state.gliding) { e.preventDefault(); turnBack(down); return; }
    if (e.repeat && performance.now() < state.hushEnd) { e.preventDefault(); return; }      // a key still held down is not a new scroll
    const k = next(down); if (k === null) return;
    e.preventDefault(); glideTo(k, down);
  });
  let touchY = null, touchAt = 0;
  addEventListener("touchstart", e => { touchY = e.touches[0].clientY; touchAt = place(); }, { passive: true });
  addEventListener("touchmove", e => { if (state.gliding && e.cancelable) e.preventDefault(); }, { passive: false });
  addEventListener("touchend", e => {
    const moved = touchY === null ? 0 : touchY - e.changedTouches[0].clientY; touchY = null;
    if (Math.abs(moved) < 24) return;
    if (state.gliding) { turnBack(moved > 0); return; }
    const k = next(moved > 0); if (k === null) return;
    if (moved < 0 && touchAt > stops().at(-1) + innerHeight * .5) return;      // still on the way back from further down
    glideTo(k, moved > 0);
  }, { passive: true });
};
