/* splitWords(el): wraps each word of el (including inside <u>) in <span class="w">.
   Keeps <br> and inline elements. Returns the created spans in reading order.
   Shared helper: also used by achievements.js. */
window.splitWords = function splitWords(el) {
  const out = [];
  const walk = (node) => {
    [...node.childNodes].forEach((child) => {
      if (child.nodeType === Node.TEXT_NODE) {
        const parts = child.textContent.split(/(\s+)/);
        const frag = document.createDocumentFragment();
        parts.forEach((p) => {
          if (!p) return;
          if (/^\s+$/.test(p)) { frag.appendChild(document.createTextNode(' ')); return; }
          const s = document.createElement('span');
          s.className = 'w';
          s.textContent = p;
          frag.appendChild(s);
          out.push(s);
        });
        child.replaceWith(frag);
      } else if (child.nodeType === Node.ELEMENT_NODE && child.tagName !== 'BR') {
        walk(child);
      }
    });
  };
  walk(el);
  return out;
};

PF.ready(() => {
  const statement = document.querySelector('.statement');
  const words = splitWords(statement);

  // Portrait flip: hover is CSS (about.css); a tap toggles it on touch screens.
  const photo = document.querySelector('.about-photo');
  photo.addEventListener('click', () => { if (matchMedia('(hover: none)').matches) { photo.classList.toggle('is-flipped'); PF.sfx('flip'); } });
  photo.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') PF.sfx('flip'); });
  photo.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') PF.sfx('flip'); });

  if (!PF.reduced) {
    // On arrival the words come in one by one by themselves. The page waits on this screen until the
    // last one lands (scrolling meanwhile only hurries them), then ink wipes to the next part.
    const PACE = 0.28, HURRY = 0.14; // seconds between words: normal / while the visitor is scrolling
    const INK = 1.05, HOLD = 1.6;    // screens of scroll: the ink, and the whole pinned stretch
    const wrap = document.querySelector('.statement-wrap');
    let shown = 0, started = false, holding = false, pushed = 0, pin;

    function showWord(i, instant) {
      const w = words[i], u = w.closest('u');
      gsap.to(w, { opacity: 1, y: 0, duration: instant ? 0 : 0.8, ease: 'power3.out' });
      if (u && u.querySelector('.w:last-child') === w) {
        gsap.to(u, { '--line': 1, duration: instant ? 0 : 1.1, delay: instant ? 0 : 0.35, ease: 'power2.out' });
      }
    }
    // A finger flick can glide on a little after the stop: bring it back (unseen, as the screen is pinned).
    function settle() {
      if (holding && Math.abs(scrollY - pin.start) > 2) PF.lenis.scrollTo(pin.start + 1, { immediate: true, force: true });
    }
    function release() {
      if (!holding) return;
      settle();
      holding = false;
      // an open menu or map keeps the page still itself, and lets go when it closes
      if (!document.querySelector('.menu-overlay.is-open, .metro.is-open')) PF.lenis.start();
    }
    function finish() { while (shown < words.length) showWord(shown++, true); release(); }
    function step() {
      settle();
      if (shown >= words.length) { gsap.delayedCall(0.35, release); return; }
      const box = wrap.getBoundingClientRect();
      if (box.bottom < innerHeight * 0.3) { finish(); return; } // jumped past
      showWord(shown++);
      PF.sfx('word');
      gsap.delayedCall(performance.now() - pushed < 400 ? HURRY : PACE, step);
    }
    const begin = () => { if (!started) { started = true; step(); } };
    if (PF.lenis) PF.lenis.on('virtual-scroll', () => { pushed = performance.now(); });

    pin = ScrollTrigger.create({
      trigger: wrap, start: 'top top', end: () => '+=' + innerHeight * HOLD, pin: true,
      onEnter: (self) => {
        begin();
        if (shown >= words.length || PF.jumping || !PF.lenis || self.progress > 0.3) return;
        holding = true;
        PF.lenis.scrollTo(self.start + 1, { immediate: true, force: true });
        PF.lenis.stop();
      },
    });
    ScrollTrigger.create({ trigger: wrap, start: 'top 45%', onEnter: begin });

    const limePath = wrap.querySelector('.si-lime'), darkPath = wrap.querySelector('.si-dark');
    const lime = PF.inkFrames[0].slice(), dark = lime.slice();
    const swoosh = PF.inkSound();
    const ink = gsap.timeline({
      scrollTrigger: {
        trigger: wrap, start: 'top top', end: () => '+=' + innerHeight * INK, scrub: 0.6,
        onUpdate: (self) => { if (!holding && self.progress > 0.12 && shown < words.length) finish(); }, // got past the wait (scrollbar, keyboard)
      },
      defaults: { ease: 'none', duration: 1 },
      onUpdate: () => {
        if (holding) return; // no ink until the last word is in
        limePath.setAttribute('d', PF.inkPath(lime));
        darkPath.setAttribute('d', PF.inkPath(dark));
        // fully covered: hide it, or a hair of lime shows along the bottom edge at some browser zooms
        limePath.style.visibility = ink.progress() > 0.995 ? 'hidden' : '';
        swoosh(ink.progress());
      },
    });
    PF.inkFrames.slice(1).forEach((f, i) => {
      ink.to(lime, { endArray: f }, i);
      ink.to(dark, { endArray: [...f].reverse() }, i + 0.7); // mirrored, so the two waves cross
    });

    // Photo wipes up (info_page reveal), text slides in.
    gsap.fromTo('.about-photo', { clipPath: 'inset(100% 0 0 0)' }, {
      clipPath: 'inset(0% 0 0 0)', duration: 1.4, ease: 'power3.inOut', clearProps: 'clipPath',
      scrollTrigger: { trigger: '.about-grid', start: 'top 75%' },
    });
    gsap.from('.about-photo img', { scale: 1.18, duration: 1.8, ease: 'power3.out', scrollTrigger: { trigger: '.about-grid', start: 'top 75%' } });
    gsap.from('.about-photo-tag', { opacity: 0, duration: 0.8, delay: 0.9, scrollTrigger: { trigger: '.about-grid', start: 'top 75%' } });
    gsap.from('.about-text > *', {
      y: 40, opacity: 0, duration: 1, stagger: 0.1, ease: 'power3.out',
      scrollTrigger: { trigger: '.about-grid', start: 'top 70%' },
    });
  }
});
