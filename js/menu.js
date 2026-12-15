/* Lime menu overlay (timeline ported from the original script.js) + About-me popup + nav states. */
PF.ready(() => {
  const overlay = document.querySelector('.menu-overlay');
  const openBtn = document.querySelector('.menu-open-btn');
  const closeBtn = document.querySelector('.menu-close-btn');
  const popup = document.querySelector('.popup');
  const nav = document.querySelector('.nav');

  const tl = gsap.timeline({ paused: true });
  tl.to(overlay, { duration: 1, clipPath: 'polygon(0 0, 100% 0, 100% 100%, 0 100%)', ease: 'power2.out' })
    .from('.menu-link, .about-btn', { opacity: 0, y: 60, stagger: 0.05, duration: 0.75, ease: 'power1.inOut' }, '<')
    .from('.peek', { opacity: 0, y: 40, duration: 0.9, ease: 'power2.out' }, '<0.2')
    .to('.menu-divider', { width: '100%', duration: 2, ease: 'power4.out' }, '<');

  // Preview card: pointing at (or tabbing to) a link shows that section's highlight.
  const peek = ['.peek-kicker', '.peek-big', '.peek-text'].map((s) => overlay.querySelector(s));
  const highlight = peek.map((el) => el.textContent);
  let peeking = highlight[1];
  function showPeek(a) {
    const text = a && a.dataset.peek ? [a.textContent, a.dataset.peek, a.dataset.peekText] : highlight;
    if (text[1] === peeking) return;
    peeking = text[1];
    peek.forEach((el, i) => { el.textContent = text[i]; });
    if (!PF.reduced) gsap.fromTo(peek.slice(1), { y: 24, opacity: 0 }, { y: 0, opacity: 1, duration: 0.45, stagger: 0.06, ease: 'power3.out', overwrite: true });
  }
  overlay.querySelectorAll('.menu-link a').forEach((a) => {
    a.addEventListener('pointerenter', () => showPeek(a));
    a.addEventListener('focus', () => showPeek(a));
  });
  overlay.querySelector('.menu-links').addEventListener('pointerleave', () => showPeek(null));

  let isOpen = false;
  function openMenu() {
    isOpen = true;
    PF.sfx('slide');
    overlay.classList.add('is-open');
    overlay.setAttribute('aria-hidden', 'false');
    overlay.inert = false;
    openBtn.setAttribute('aria-expanded', 'true');
    PF.lenis && PF.lenis.stop();
    tl.timeScale(1).play();
  }
  function closeMenu() {
    isOpen = false;
    PF.sfx('slide');
    overlay.classList.remove('is-open');
    overlay.setAttribute('aria-hidden', 'true');
    overlay.inert = true;
    openBtn.focus({ preventScroll: true });
    openBtn.setAttribute('aria-expanded', 'false');
    PF.lenis && PF.lenis.start();
    tl.timeScale(1.6).reverse();
    return new Promise((res) => tl.eventCallback('onReverseComplete', () => { tl.eventCallback('onReverseComplete', null); res(); }));
  }

  openBtn.addEventListener('click', openMenu);
  closeBtn.addEventListener('click', closeMenu);

  // Section links: close the wipe, then glide to the section.
  document.querySelectorAll('.menu-link a').forEach((a) => {
    a.addEventListener('click', (e) => {
      e.preventDefault();
      const href = a.getAttribute('href');
      closeMenu().then(() => PF.scrollTo(href));
    });
  });

  // About-me popup
  const showPopup = (v) => {
    const img = popup.querySelector('img[data-src]'); // load the photo on first open, not with the page
    if (v && img) { img.src = img.dataset.src; img.removeAttribute('data-src'); }
    popup.classList.toggle('is-open', v);
    popup.setAttribute('aria-hidden', String(!v));
    // move focus with the dialog, and hand it back afterwards
    setTimeout(() => (v ? popup.querySelector('.popup-close') : document.querySelector('.about-btn')).focus({ preventScroll: true }), v ? 400 : 60); // wait for the dialog to be visible
  };
  document.querySelector('.about-btn').addEventListener('click', () => showPopup(true));
  document.querySelector('.popup-close').addEventListener('click', () => showPopup(false));
  popup.addEventListener('click', (e) => { if (e.target === popup) showPopup(false); });

  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    if (popup.classList.contains('is-open')) showPopup(false);
    else if (isOpen) closeMenu();
  });

  // Scroll progress line + current section name in the nav.
  const progress = document.querySelector('.scroll-progress');
  const label = nav.querySelector('.nav-section');
  ScrollTrigger.create({ start: 0, end: 'max', refreshPriority: -2, onUpdate: (self) => { progress.style.transform = `scaleX(${self.progress})`; } });
  const sections = [...document.querySelectorAll('main > section[data-label], main > .pin-spacer > section[data-label]')];
  function updateLabel() {
    const mid = window.innerHeight * 0.4;
    let current = sections[0];
    sections.forEach((s) => {
      const box = s.parentElement.classList.contains('pin-spacer') ? s.parentElement : s;
      if (box.getBoundingClientRect().top <= mid) current = s;
    });
    const show = current.id !== 'home';
    if (show) label.textContent = current.dataset.label;
    label.classList.toggle('is-shown', show);
  }
  window.addEventListener('scroll', updateLabel, { passive: true });
  updateLabel();

  // Nav: frosted once past the hero, light over the contact section.
  // (enter / leave-back only: an end of 'max' would switch them off at the very bottom)
  const navState = (cls, trigger, start) => ScrollTrigger.create({
    trigger, start, refreshPriority: -1,
    onEnter: () => nav.classList.add(cls),
    onLeaveBack: () => nav.classList.remove(cls),
  });
  navState('nav--solid', '#about', 'top 80px');
  // Contact is shorter than the screen, so switch as soon as it starts entering: by then the
  // ink has flooded the whole screen bone-coloured.
  navState('nav--light', '#contact', 'top bottom');
});
