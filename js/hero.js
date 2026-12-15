/* Hero: name standing on the desk, lamp light switch with a "techie" lights-off mode
   (flashlight + HUD + blueprint grid + terminal booting on the laptop), then the pinned
   zoom-into-the-laptop + rising-mist exit. */
PF.ready(() => {
  const hero = document.querySelector('#home');
  const zoom = hero.querySelector('.hero-zoom');
  const dark = hero.querySelector('.hero-dark');
  const img = hero.querySelector('.hero-img');
  const lamp = hero.querySelector('.lamp-hit');
  const toggle = hero.querySelector('.light-toggle');
  const term = hero.querySelector('.laptop-term');
  const termBody = hero.querySelector('.term-body');
  const hud = hero.querySelector('.hud');
  const content = hero.querySelector('.hero-content');
  const name = hero.querySelector('.hero-name');

  // ---- Name: one span per letter (screen readers use the h1's aria-label) + a baseline probe ----
  name.innerHTML = [...name.textContent].map((c) =>
    c === ' ' ? '<span class="sp" aria-hidden="true"> </span>' : `<span class="ch" aria-hidden="true">${c}</span>`).join('') +
    '<span class="baseline-probe" aria-hidden="true"></span>';
  const probe = name.querySelector('.baseline-probe');

  // ---- Photo geometry: spots in the 1920x1076 photo, mapped onto the cover-fitted image ----
  const SPOT = {
    lamp: { x: 1350, y: 360 },
    desk: 826,                                   // front edge of the desk the name stands on
    screen: { x1: 709, y1: 484, x2: 1188, y2: 716 }, // laptop display
  };
  function map() {
    const W = zoom.clientWidth, H = zoom.clientHeight;
    const iw = img.naturalWidth || 1920, ih = img.naturalHeight || 1076;
    const s = Math.max(W / iw, H / ih);
    return { s, ox: (W - iw * s) / 2, oy: (H - ih * s) / 2, H };
  }
  function layout() {
    const { s, ox, oy, H } = map();
    lamp.style.left = ox + SPOT.lamp.x * s + 'px';
    lamp.style.top = oy + SPOT.lamp.y * s + 'px';

    // Stand the name on the desk: its baseline sits on the desk line (desktop only;
    // on phones the photo is cropped hard, so the default bottom layout is kept).
    if (window.innerWidth >= 768) {
      const deskY = oy + SPOT.desk * s;
      const baseline = probe.getBoundingClientRect().top - content.getBoundingClientRect().top;
      const top = Math.min(deskY - baseline, H - content.offsetHeight - 24);
      content.style.top = top + 'px';
      content.style.bottom = 'auto';
    } else {
      content.style.top = '';
      content.style.bottom = '';
    }

    // Terminal: on wide screens a floating window placed in the first free spot that clears
    // the lamp switch (and its label), the name block, the corner buttons and the nav.
    // If nothing fits, it sits on the laptop display instead.
    const W = zoom.clientWidth;
    const lx = ox + SPOT.lamp.x * s, ly = oy + SPOT.lamp.y * s;
    let placed = null;
    if (window.innerWidth >= 900) {
      const g = content.offsetLeft, gap = 24;
      const heroBox = hero.getBoundingClientRect();
      // offset* ignores the entrance animation's transforms, so we measure resting positions
      const rel = (el) => ({ l: el.offsetLeft, t: el.offsetTop, r: el.offsetLeft + el.offsetWidth, b: el.offsetTop + el.offsetHeight });
      const blocks = [
        { l: lx - 95, t: ly - 95, r: lx + 95, b: ly + 135 },          // lamp hotspot + "Turn the lights on" label
        // the text itself (kicker, name, subtitle), not .hero-content, which spans the full width
        ...[...content.children].map(textBox),
        rel(hero.querySelector('.hero-corner')),
        { l: 0, t: 0, r: W, b: 90 },                                  // nav bar
      ];
      function textBox(el) {
        const range = document.createRange(); range.selectNodeContents(el);
        const t = range.getBoundingClientRect();
        const top = content.offsetTop + el.offsetTop;
        return { l: t.left - heroBox.left, t: top, r: t.right - heroBox.left, b: top + el.offsetHeight };
      }
      const hits = (c) => blocks.some((k) => c.l < k.r + gap && c.r > k.l - gap && c.t < k.b + gap && c.b > k.t - gap);
      // Try the full-size window first, then smaller ones, before giving up.
      for (let w = Math.min(440, W * 0.3); w >= 290 && !placed; w -= 30) {
        const h = Math.round(w * 0.5);
        const at = (l, t) => ({ l, t, r: l + w, b: t + h, w, h });
        const candidates = [
          at(W - w - g, ly + 135 + gap),                  // right wall, under the lamp
          at(lx - 95 - gap - w, Math.max(110, H * 0.16)), // left of the lamp, upper wall
          at(W - w - g, Math.max(110, H * 0.14)),         // right wall, top (if the lamp sits low)
          at(g, Math.max(110, H * 0.14)),                 // left wall, top
        ];
        placed = candidates.find((c) => c.l >= g && c.r <= W - g + 1 && c.b <= H - 16 && !hits(c)) || null;
      }
      if (placed) {
        const { w, h } = placed;
        Object.assign(term.style, { left: placed.l + 'px', top: placed.t + 'px', width: w + 'px', height: h + 'px', fontSize: w / 34 + 'px' }); // font scales with the window, so the lines never wrap
        term.classList.add('is-floating');
      }
    }
    if (!placed) {
      const r = SPOT.screen;
      Object.assign(term.style, {
        left: ox + r.x1 * s + 'px', top: oy + r.y1 * s + 'px',
        width: (r.x2 - r.x1) * s + 'px', height: (r.y2 - r.y1) * s + 'px',
        fontSize: Math.max(7, (r.x2 - r.x1) * s / 34) + 'px',
      });
      term.classList.remove('is-floating');
    }
  }
  layout();
  img.addEventListener('load', layout);
  window.addEventListener('resize', layout);
  document.fonts && document.fonts.ready.then(layout);

  // ---- Terminal that types on the laptop when the lights go off ----
  const LINES = [
    ['$ ', 'whoami'],
    ['', 'vadla vaishnavi — ai & full-stack engineer', 'dim'],
    ['$ ', 'cat stack.txt'],
    ['', 'python  react  node  typescript  aws  llm-apis', 'dim'],
    ['$ ', './status --now'],
    ['', '● open to roles · 2026', 'ok'],
    ['$ ', ''],
  ];
  let typing = null;
  function typeTerminal() {
    if (typing) typing.kill();
    termBody.innerHTML = '';
    const tl = gsap.timeline();
    LINES.forEach(([prompt, text, cls]) => {
      const line = document.createElement('div');
      if (cls === 'dim' || cls === 'ok') line.className = 'dim';
      const span = document.createElement('span');
      tl.call(() => { line.textContent = prompt; line.appendChild(span); termBody.appendChild(line); });
      const proxy = { n: 0 };
      tl.to(proxy, {
        n: text.length, duration: cls ? 0.25 : Math.max(0.2, text.length * 0.05), ease: 'none',
        onUpdate: () => {
          const typed = text.slice(0, Math.round(proxy.n));
          if (typed !== span.textContent && !cls) PF.sfx('key'); // commands are typed, replies just print
          span.textContent = typed;
        },
      });
      tl.to({}, { duration: cls ? 0.1 : 0.35 });
    });
    tl.call(() => { const c = document.createElement('span'); c.className = 'cursor'; termBody.lastChild.appendChild(c); });
    typing = tl;
  }

  // ---- Lights on/off ----
  function setLights(off) {
    hero.classList.toggle('lights-off', off);
    lamp.setAttribute('aria-pressed', String(off));
    toggle.setAttribute('aria-pressed', String(off));
    lamp.setAttribute('aria-label', off ? 'Switch the desk lamp on' : 'Switch the desk lamp off');
    lamp.querySelector('.lamp-tip').textContent = off ? 'Turn the lights on' : 'Turn off the lights';
    toggle.querySelector('span').textContent = off ? 'Lights on' : 'Lights off';
    toggle.querySelector('i').className = off ? 'ph-fill ph-lightbulb' : 'ph ph-lightbulb';
    gsap.to(dark, { '--r': off ? '260px' : '0px', duration: off ? 1.2 : 0.4, ease: 'power3.out' });
    if (off) typeTerminal(); else if (typing) typing.kill();
  }
  lamp.addEventListener('click', () => setLights(!hero.classList.contains('lights-off')));
  toggle.addEventListener('click', () => setLights(!hero.classList.contains('lights-off')));

  // ---- Flashlight + HUD follow the pointer ----
  gsap.set(dark, { '--fx': zoom.clientWidth * 0.7 + 'px', '--fy': zoom.clientHeight * 0.35 + 'px' });
  gsap.set(hud, { x: zoom.clientWidth * 0.7, y: zoom.clientHeight * 0.35 });
  const fx = gsap.quickTo(dark, '--fx', { duration: 0.35, ease: 'power3.out' });
  const fy = gsap.quickTo(dark, '--fy', { duration: 0.35, ease: 'power3.out' });
  const hx = gsap.quickTo(hud, 'x', { duration: 0.35, ease: 'power3.out' });
  const hy = gsap.quickTo(hud, 'y', { duration: 0.35, ease: 'power3.out' });
  const hudX = hud.querySelector('.hud-x'), hudY = hud.querySelector('.hud-y');
  hero.addEventListener('pointermove', (e) => {
    const r = zoom.getBoundingClientRect();
    const x = (e.clientX - r.left) * (zoom.clientWidth / r.width);
    const y = (e.clientY - r.top) * (zoom.clientHeight / r.height);
    fx(x); fy(y); hx(x); hy(y);
    hudX.textContent = 'X ' + String(Math.round(x)).padStart(4, '0');
    hudY.textContent = 'Y ' + String(Math.round(y)).padStart(4, '0');
  });

  // ---- Entrance ----
  gsap.from('.hero-kicker, .hero-sub, .hero-corner, .hero-scroll', { y: 30, opacity: 0, duration: 1, stagger: 0.1, ease: 'power3.out', delay: 0.5 });
  gsap.from('.hero-name .ch', {
    yPercent: 110, opacity: 0, rotate: 6, duration: 1, stagger: 0.035, ease: 'power4.out', delay: 0.15,
    clearProps: 'transform', onComplete: () => name.classList.add('is-ready'),
  });
  gsap.from('.hero-media', { scale: 1.12, duration: 2.2, ease: 'power2.out' });

  if (PF.reduced) return;
  gsap.set('.hero-mist', { y: 0, yPercent: 100 }); // replace the CSS translate so GSAP owns it

  let zoomed = false;
  gsap.timeline({
    scrollTrigger: {
      trigger: '#home', start: 'top top', end: '+=100%', pin: true, scrub: 0.6,
      onUpdate: ({ progress, direction }) => { // one whoosh going in, another coming back out
        if (!zoomed && direction > 0 && progress > 0.05) { zoomed = true; if (progress < 0.7) PF.sfx('zoomIn'); }
        else if (zoomed && direction < 0 && progress < 0.8) { zoomed = false; if (progress > 0.15) PF.sfx('zoomOut'); }
      },
    },
    defaults: { ease: 'none' },
  })
    .to(zoom, { scale: 2.6, ease: 'power1.in' }, 0)
    .to(zoom, { opacity: 0, duration: 0.12 }, 0.88) // no photo edge left peeking under the mist
    .to('.hero-mist', { yPercent: 20, ease: 'power1.in' }, 0.25) // 250%-tall fog: top ends at -1H, solid part covers the frame
    .to('.hero-content', { y: -140, opacity: 0 }, 0)
    // fromTo, not to: scrolling during the entrance would otherwise record "invisible" as the
    // starting point, and these would stay hidden after scrolling back up
    .fromTo('.hero-corner, .lamp-hit, .hero-scroll', { autoAlpha: 1 }, { autoAlpha: 0, duration: 0.2, immediateRender: false }, 0);
});
