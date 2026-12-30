/* Page change: black rises from the bottom, the next page opens underneath, and the black
   carries on up and away. Black is on screen for under a second in total. */
(() => {
  const curtain = document.querySelector(".curtain"), root = document.documentElement;
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  const TIME = 340;

  // arriving
  if (root.classList.contains("covered")) {
    sessionStorage.removeItem("curtain");
    // heavier work on the page (the portrait animation) waits for this, so the lift stays smooth
    window.curtainLifted = new Promise(done => requestAnimationFrame(() => {
      curtain.animate([{ transform: "none", visibility: "visible" }, { transform: "translateY(-101%)", visibility: "visible" }], { duration: TIME, easing: "cubic-bezier(.6, 0, .2, 1)" }).finished.then(done, done);
      root.classList.remove("covered");
    }));
  }

  // leaving
  document.addEventListener("click", e => {
    const link = e.target.closest("a[data-curtain]");
    if (!link || e.ctrlKey || e.metaKey || e.shiftKey || e.button || still.matches) return;
    e.preventDefault();
    sessionStorage.setItem("curtain", "1");
    curtain.animate([{ transform: "translateY(101%)", visibility: "visible" }, { transform: "none", visibility: "visible" }], { duration: TIME, easing: "cubic-bezier(.6, 0, .2, 1)", fill: "forwards" });
    const same = link.origin === location.origin && link.pathname === location.pathname && link.hash && document.querySelector(link.hash);
    setTimeout(() => {
      if (!same) { location.href = link.href; return; }
      // a place on this very page: go there behind the curtain, then lift it
      sessionStorage.removeItem("curtain"); same.scrollIntoView({ behavior: "instant" });
      setTimeout(() => { curtain.getAnimations().forEach(a => a.cancel()); curtain.animate([{ transform: "none", visibility: "visible" }, { transform: "translateY(-101%)", visibility: "visible" }], { duration: TIME, easing: "cubic-bezier(.6, 0, .2, 1)" }); }, 120);
    }, TIME);
  });

  // the browser's Back button can restore this page with the curtain still down
  addEventListener("pageshow", e => {
    if (!e.persisted) return;
    sessionStorage.removeItem("curtain");
    root.classList.remove("covered");
    curtain.getAnimations().forEach(a => a.cancel());
  });
})();
