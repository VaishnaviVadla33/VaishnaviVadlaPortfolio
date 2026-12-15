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
  photo.addEventListener('click', () => { if (matchMedia('(hover: none)').matches) photo.classList.toggle('is-flipped'); });

  if (!PF.reduced) {
    // The statement holds still (pinned) while words light up one by one, so each word gets
    // its own bit of scroll. Reveal starts as the block arrives and ends when the pin releases.
    const HOLD = 1.6; // screens of scroll the statement stays pinned
    ScrollTrigger.create({ trigger: '.statement-wrap', start: 'top top', end: () => '+=' + innerHeight * HOLD, pin: true });
    const tl = gsap.timeline({
      scrollTrigger: {
        trigger: '.statement-wrap', start: 'top 55%',
        end: () => '+=' + innerHeight * (0.55 + HOLD * 0.9), // last word lands just before the pin lets go
        scrub: 0.6,
      },
    });
    words.forEach((w, i) => {
      tl.to(w, { opacity: 1, y: 0, duration: 0.6, ease: 'power2.out' }, i);
      const u = w.closest('u');
      if (u && u.querySelector('.w:last-child') === w) {
        tl.fromTo(u, { '--line': 0 }, { '--line': 1, duration: 1.4, ease: 'power2.out' }, i + 0.4);
      }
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
