/* The movement on the About page.
   1. On opening, the expertise section below the headline is uncovered softly from top to bottom.
   2. When the visitor scrolls down to the photo, it blooms in its place on the right: a tiny pixel appears at the top
      and its window grows down and outwards to the full photo, while the picture inside stays full size and eases back
      from a slight zoom (the effect on jackelder.design). The text on the left is uncovered at the same time.
   3. Scrolling back up plays 2 in reverse: the photo shrinks to the pixel and vanishes, the text is covered from bottom
      to top. Scrolling down opens them again, and changing direction halfway simply turns the movement round.
   The HTML already holds the finished page, so without this script it simply shows. */
/* The text beside the photo fills the space from the photo's top edge to its middle: the largest letters that fit, and what is left over
   goes evenly between the lines. Without this script css/about.css gives a close size. */
(() => {
  const lead = document.querySelector(".lead"), photo = document.querySelector(".about-photo"), [text, last] = lead.querySelectorAll("p");
  const GAP = 1.4, LINE = 1.6;                                 // the space before the last line, and the usual line height, in letters
  function fit() {
    [text, last].forEach(p => { p.style.fontSize = p.style.lineHeight = ""; });
    if (innerWidth <= 820) return;
    const space = photo.offsetHeight / 2, set = (size, line) => [text, last].forEach(p => { p.style.fontSize = size + "px"; p.style.lineHeight = line; });
    const full = size => text.offsetHeight + last.offsetHeight + (GAP - .9) * size;      // .9: the space above the first and below the last line, which does not count
    let size = 15; for (let s = 15; s <= 32; s += .25) { set(s, LINE); if (full(s) <= space) size = s; }
    set(size, LINE); const lines = Math.round((text.offsetHeight + last.offsetHeight) / (size * LINE)); set(size, Math.min(1.8, LINE + (space - full(size)) / (lines * size)));
  }
  fit(); document.fonts.ready.then(fit); addEventListener("resize", fit);
})();

(async () => {
  const picture = document.querySelector(".about-photo"), img = picture.querySelector("img");
  const text = document.querySelector(".lead"), skills = document.querySelector(".expertise");
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  const PIXEL = 9, HOLD = 160, BLOOM = 760, ZOOM = 1.11;      // size of the first pixel, how long it waits, the growth, the zoom
  const OPEN = .75;                                            // opens once its top is this far down the screen (share of its height)
  const CLOSE = () => (innerWidth > 820 ? .48 : .6);           // on the way up, closes once its top has sunk back to here
  const TURN = 16;                                             // pixels of scrolling the other way before it counts
  const ease = t => (t < .5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2);

  /* The two movements, made ready but not started. Sizes are in per cent, so they survive a resize. */
  function bloom() {
    const w0 = PIXEL / picture.clientWidth, h0 = PIXEL / picture.clientHeight;
    // the window is w wide and h high (shares of the photo), hangs from the top edge, and always shows the middle of the picture
    const at = (w, h, zoom) => ({ transform: `translateY(${(h - 1) * 50}%) scale(${zoom})`, clipPath: `inset(${(1 - h / zoom) * 50}% ${(1 - w / zoom) * 50}%)` });
    const frames = Array.from({ length: 41 }, (_, k) => { const t = ease(k / 40); return at(w0 + (1 - w0) * t, h0 + (1 - h0) * t, ZOOM + (1 - ZOOM) * t); });
    return img.animate(frames, { duration: BLOOM, delay: HOLD, fill: "both" });
  }
  /* A soft-edged mask, over twice the height of the block, slides down across it. */
  const uncover = (block, delay, duration = BLOOM + 120) => block.animate([{ maskPosition: "0 100%", webkitMaskPosition: "0 100%" }, { maskPosition: "0 0", webkitMaskPosition: "0 0" }],
    { duration, delay, easing: "cubic-bezier(.45, 0, .3, 1)", fill: "both" });

  /* Something that can open and close by playing its movement forwards or backwards. */
  function door(movement, show, hide, rest) {
    let open = false;
    movement.pause();
    movement.onfinish = () => (open ? rest() : hide());
    return want => {
      if (want === open) return;
      open = want;
      show();
      movement.playbackRate = open ? 1 : -1.2;                 // closing is a touch quicker
      movement.play();
    };
  }

  text.style.opacity = skills.style.opacity = 0;
  picture.classList.add("waiting");
  try {
    await Promise.all([window.curtainLifted, img.decode()]);

    skills.classList.add("revealing");
    const first = uncover(skills, 150, 1400);
    skills.style.opacity = "";
    first.finished.then(() => { skills.classList.remove("revealing"); first.cancel(); }, () => {});

    const wide = () => innerWidth > 820;
    const photo = door(bloom(), () => picture.classList.remove("waiting"), () => picture.classList.add("waiting"), () => {});
    const words = door(uncover(text, wide() ? HOLD : 0),
      () => { text.classList.add("revealing"); text.style.opacity = ""; }, () => { text.style.opacity = 0; }, () => text.classList.remove("revealing"));

    let turned = scrollY, down = true;
    function check() {
      // which way the visitor is really going, ignoring tiny wobbles
      if (down ? scrollY > turned : scrollY < turned) turned = scrollY;
      else if (Math.abs(scrollY - turned) > TURN) { down = !down; turned = scrollY; }
      const move = (el, set) => {
        const top = el.getBoundingClientRect().top / innerHeight;
        if (down && top < OPEN) set(true);
        else if (!down && top > CLOSE()) set(false);
      };
      move(picture, photo);
      move(wide() ? picture : text, words);                    // on a phone the text sits above the photo and takes its own turn
    }
    addEventListener("scroll", check, { passive: true });
    addEventListener("resize", check);
    check();
  } catch (error) {
    console.warn("About movement skipped:", error);
    [text, skills].forEach(block => { block.style.opacity = ""; block.classList.remove("revealing"); });
    picture.classList.remove("waiting");
  }
})();
