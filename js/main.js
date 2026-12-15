/* Scroll engine: Lenis smooth scroll + GSAP ScrollTrigger.
   Exposes window.PF = { lenis, reduced, mobile(), ready(fn), scrollTo(selector), sfx(name) }.
   Section scripts register their animations with PF.ready(fn); they run in page order
   on DOMContentLoaded so pinned sections are created top to bottom. */
(function () {
  const params = new URLSearchParams(location.search);
  const reduced = params.has('reduced') || matchMedia('(prefers-reduced-motion: reduce)').matches;
  document.documentElement.classList.toggle('is-reduced', reduced);

  gsap.registerPlugin(ScrollTrigger);

  let lenis = null;
  if (!reduced && window.Lenis) {
    lenis = new Lenis({ lerp: 0.1, wheelMultiplier: 1 });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add((t) => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
  }

  const queue = [];
  let jumpTimer;

  // A pinned section is wrapped in a .pin-spacer that sits in normal flow; measure that.
  function targetTop(el) {
    const box = el.parentElement && el.parentElement.classList.contains('pin-spacer') ? el.parentElement : el;
    return box.getBoundingClientRect().top + window.scrollY;
  }

  window.PF = {
    lenis,
    reduced,
    mobile: () => window.innerWidth < 768,
    ready(fn) { queue.push(fn); },
    sfx() {}, // sound effects: replaced by js/sound.js
    scrollTo(selector) {
      const el = document.querySelector(selector);
      if (!el) return;
      const y = targetTop(el);
      if (lenis) {
        PF.jumping = true; // on the way somewhere: sections passed on the way don't stop us
        clearTimeout(jumpTimer);
        jumpTimer = setTimeout(() => { PF.jumping = false; }, 1500);
        lenis.start();
        lenis.scrollTo(y, { duration: 1.4 });
      }
      else window.scrollTo(0, y);
    },
  };

  document.addEventListener('DOMContentLoaded', () => {
    queue.forEach((fn) => {
      try { fn(); } catch (e) { console.error(e); }
    });
    // In-page links anywhere (except the menu, which handles its own) use smooth scroll.
    document.querySelectorAll('a[href^="#"]:not(.menu-link a)').forEach((a) => {
      a.addEventListener('click', (e) => {
        const href = a.getAttribute('href');
        if (href.length < 2) return;
        e.preventDefault();
        PF.scrollTo(href);
      });
    });
    ScrollTrigger.refresh();
  });

  // Pin lengths depend on font metrics and image sizes: re-measure once they settle.
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => ScrollTrigger.refresh());
  window.addEventListener('load', () => ScrollTrigger.refresh());

  let t, lastWidth = innerWidth;
  window.addEventListener('resize', () => {
    // On touch screens a height-only change is the address bar or keyboard sliding: not a new layout.
    if (innerWidth === lastWidth && matchMedia('(hover: none)').matches) return;
    lastWidth = innerWidth;
    clearTimeout(t);
    t = setTimeout(() => ScrollTrigger.refresh(), 200);
  });
})();
