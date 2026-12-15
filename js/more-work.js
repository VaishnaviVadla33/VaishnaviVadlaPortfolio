/* More work: a departure board that flips through the extra projects, and a metro line map
   overlay. Train doors close over the page and slide apart onto the map; each stop opens a
   ticket with that project's details (read from .metro-data in the HTML). */
PF.ready(() => {
  const metro = document.getElementById('metro');
  const section = document.getElementById('more-work');
  if (!metro || !section) return;

  const $ = (sel, root = metro) => root.querySelector(sel);
  const inner = $('.metro-inner');
  const doors = [...metro.querySelectorAll('.metro-door')];
  const ticket = $('.ticket');
  const cta = section.querySelector('.board-cta');
  const articles = [...metro.querySelectorAll('.metro-data article')];
  const order = articles.map((a) => a.dataset.id); // stop order = order in the HTML
  const byId = Object.fromEntries(articles.map((a) => [a.dataset.id, a]));
  const LINE = { 1: 'L1 · AI & ML', 2: 'L2 · Data Science & Analytics', 3: 'L3 · Development & Cloud' };
  const pad = (n) => String(n).padStart(2, '0');
  const col = (n) => `var(--l${n})`;
  const narrow = () => matchMedia('(max-width: 899px)').matches;
  const titleOf = (id) => byId[id].querySelector('h3').textContent;

  /* ---------- Departure board ---------- */
  const rows = [...section.querySelectorAll('.board-row')];
  const pageEl = section.querySelector('.board-page');
  const board = section.querySelector('.board');
  let start = 0;

  function fillRow(row, id) {
    const a = byId[id];
    const n = a.dataset.line;
    row.dataset.go = id;
    const chip = row.querySelector('.board-chip');
    chip.textContent = 'L' + n;
    chip.style.setProperty('--c', col(n));
    row.querySelector('.board-dest').textContent = titleOf(id);
    row.querySelector('.board-plat').textContent = a.dataset.from.split(' · ')[0];
    row.setAttribute('aria-label', `${titleOf(id)}, line ${n}: open its ticket`);
  }
  const idAt = (i) => order[(start + i) % order.length];
  const pageLabel = () => `${pad(start + 1)} — ${pad(((start + rows.length - 1) % order.length) + 1)} of ${order.length}`; // the board loops
  rows.forEach((r, i) => fillRow(r, idAt(i)));
  pageEl.textContent = pageLabel();

  function flipNext() {
    start = (start + rows.length) % order.length;
    pageEl.textContent = pageLabel();
    rows.forEach((r, i) => {
      gsap.timeline({ delay: i * 0.08 })
        .to(r, { rotationX: -90, duration: 0.16, ease: 'power1.in', onComplete: () => fillRow(r, idAt(i)) })
        .to(r, { rotationX: 0, duration: 0.24, ease: 'power2.out' });
    });
  }

  if (!PF.reduced) {
    let inView = false, held = false;
    ScrollTrigger.create({ trigger: section, start: 'top bottom', end: 'bottom top', onToggle: (s) => { inView = s.isActive; } });
    board.addEventListener('pointerenter', () => { held = true; });
    board.addEventListener('pointerleave', () => { held = false; });
    board.addEventListener('focusin', () => { held = true; });
    board.addEventListener('focusout', () => { held = false; });
    setInterval(() => { if (inView && !held && !isOpen && !document.hidden) flipNext(); }, 4200);

    gsap.from(board, { y: 40, opacity: 0, duration: 0.9, ease: 'power3.out', clearProps: 'transform,opacity', scrollTrigger: { trigger: board, start: 'top 85%' } });
  }

  section.addEventListener('click', (e) => {
    const row = e.target.closest('.board-row');
    if (row) openMetro(row.dataset.go, row);
  });
  cta.addEventListener('click', () => openMetro(null, cta));

  /* ---------- Overlay ---------- */
  const outside = [document.querySelector('main'), document.querySelector('.nav')].filter(Boolean);
  const bars = [...metro.querySelectorAll('.line-bar')];
  const stops = [...metro.querySelectorAll('.st, .zone')];
  let isOpen = false, opener = null, tl = null;

  // Narrow screens: each line runs down the page; stretch its bar from the first dot to the last.
  function layoutBars() {
    metro.querySelectorAll('.line').forEach((line) => {
      const bar = line.querySelector('.line-bar');
      if (!narrow()) { bar.style.top = bar.style.bottom = ''; return; }
      const dots = [...line.querySelectorAll('.st-dot')].filter((d) => d.offsetParent);
      if (!dots.length) return;
      const box = line.getBoundingClientRect();
      const mid = (d) => { const r = d.getBoundingClientRect(); return r.top + r.height / 2 - box.top; };
      bar.style.top = mid(dots[0]) + 'px';
      bar.style.bottom = (box.height - mid(dots[dots.length - 1])) + 'px';
    });
  }

  function openMetro(id, from) {
    if (isOpen) return;
    isOpen = true;
    opener = from || cta;
    metro.classList.add('is-open');
    metro.setAttribute('aria-hidden', 'false');
    metro.inert = false;
    outside.forEach((el) => { el.inert = true; });
    PF.lenis && PF.lenis.stop();
    inner.scrollTop = 0;
    layoutBars();

    const arrive = () => {
      $('.metro-close').focus({ preventScroll: true });
      if (id) showTicket(id);
    };
    if (PF.reduced) { arrive(); return; }

    PF.sfx('doorsOpen');
    tl && tl.kill();
    const axis = narrow() ? 'scaleY' : 'scaleX';
    tl = gsap.timeline({ onComplete: arrive })
      .set(doors, { visibility: 'visible', autoAlpha: 1 })
      .set(inner, { autoAlpha: 0 })
      .fromTo(doors[0], { xPercent: -100 }, { xPercent: 0, duration: 0.42, ease: 'power3.in' })
      .fromTo(doors[1], { xPercent: 100 }, { xPercent: 0, duration: 0.42, ease: 'power3.in' }, '<')
      .set(inner, { autoAlpha: 1 }, '+=0.12')
      .to(doors[0], { xPercent: -100, duration: 0.8, ease: 'power3.inOut' })
      .to(doors[1], { xPercent: 100, duration: 0.8, ease: 'power3.inOut' }, '<')
      .fromTo(bars, { [axis]: 0 }, { [axis]: 1, duration: 0.8, stagger: 0.12, ease: 'power3.out', clearProps: 'transform' }, '<0.25')
      .fromTo(stops, { autoAlpha: 0, scale: 0.6 }, { autoAlpha: 1, scale: 1, duration: 0.45, stagger: 0.035, ease: 'back.out(2)', clearProps: 'opacity,visibility,transform' }, '<0.2')
      .set(doors, { visibility: 'hidden' });
  }

  function closeMetro() {
    if (!isOpen) return Promise.resolve();
    isOpen = false;
    hideTicket(false);
    return new Promise((done) => {
      const finish = () => {
        metro.classList.remove('is-open');
        metro.setAttribute('aria-hidden', 'true');
        metro.inert = true;
        outside.forEach((el) => { el.inert = false; });
        // (only animated props: stops and bars keep their inline grid positions)
        gsap.set([inner, ...doors], { clearProps: 'all' });
        gsap.set([...bars, ...stops], { clearProps: 'opacity,visibility,transform' });
        PF.lenis && PF.lenis.start();
        opener && opener.focus({ preventScroll: true });
        done();
      };
      if (PF.reduced) { finish(); return; }
      PF.sfx('doorsShut');
      tl && tl.kill();
      tl = gsap.timeline({ onComplete: finish })
        .set(doors, { visibility: 'visible', autoAlpha: 1 })
        .fromTo(doors[0], { xPercent: -100 }, { xPercent: 0, duration: 0.45, ease: 'power3.in' })
        .fromTo(doors[1], { xPercent: 100 }, { xPercent: 0, duration: 0.45, ease: 'power3.in' }, '<')
        .set(inner, { autoAlpha: 0 })
        .to(doors, { autoAlpha: 0, duration: 0.35, ease: 'power1.out' }, '+=0.08');
    });
  }

  $('.metro-close').addEventListener('click', closeMetro);

  /* ---------- Ticket ---------- */
  let current = null, lastStop = null;

  // A little train rides along the line to the stop whose ticket is open.
  const map = $('.metro-map');
  const train = $('.metro-train');
  let trainLine = null;
  function moveTrain(id, { instant = false, delay = 0 } = {}) {
    const dot = metro.querySelector(`.st-btn[data-id="${id}"] .st-dot`);
    if (!dot || !dot.offsetParent) return;
    const m = map.getBoundingClientRect(), d = dot.getBoundingClientRect();
    const x = d.left + d.width / 2 - m.left, y = d.top + d.height / 2 - m.top;
    const line = byId[id].dataset.line, rotation = narrow() ? 90 : 0;
    train.style.setProperty('--c', col(line));
    gsap.killTweensOf(train);
    if (PF.reduced || instant) gsap.set(train, { x, y, rotation, scale: 1, autoAlpha: 1 });
    else if (line === trainLine) gsap.to(train, { x, y, rotation, scale: 1, autoAlpha: 1, duration: 0.75, ease: 'power3.inOut', delay });
    else {
      gsap.timeline({ delay })
        .to(train, { autoAlpha: 0, scale: 0.5, duration: 0.15, ease: 'power1.in' })
        .set(train, { x, y, rotation })
        .to(train, { autoAlpha: 1, scale: 1, duration: 0.45, ease: 'back.out(2.2)' });
    }
    trainLine = line;
  }
  function hideTrain() {
    trainLine = null;
    gsap.killTweensOf(train);
    gsap.to(train, { autoAlpha: 0, scale: 0.5, duration: 0.2 });
  }
  // On wide screens the map narrows to make room for the ticket; re-seat the train once it settles.
  inner.addEventListener('transitionend', (e) => { if (e.propertyName === 'padding-right' && current) moveTrain(current, { instant: trainLine !== null }); });

  function showTicket(id, fromBtn) {
    const a = byId[id];
    if (!a) return;
    current = id;
    if (fromBtn) lastStop = fromBtn;
    const wasOpen = ticket.classList.contains('is-open');
    const n = a.dataset.line, zone = a.dataset.zone, team = a.dataset.team;
    ticket.style.setProperty('--c', col(n));
    $('.ticket-line').textContent = zone ? `L${n} · ${zone}` : LINE[n];
    $('.ticket-stop').textContent = `Stop ${pad(order.indexOf(id) + 1)} / ${pad(order.length)}`;
    $('.ticket-from').textContent = a.dataset.from + (team ? ' · ' + team : '');
    $('.ticket-title').textContent = titleOf(id);
    $('.ticket-sub').textContent = a.querySelector('.sub').textContent;
    $('.ticket-problem').textContent = a.querySelector('.problem').textContent;
    $('.ticket-what').textContent = a.querySelector('.what').textContent;

    const tags = $('.ticket-tags');
    tags.replaceChildren(...[...a.querySelectorAll('.stack li')].map((li) => {
      const s = document.createElement('span'); s.textContent = li.textContent; return s;
    }));

    // Repo / demo links when they exist; otherwise an invitation to ask about it.
    const links = $('.ticket-links');
    const made = [];
    const link = (href, label, icon, ghost) => {
      const el = document.createElement('a');
      el.href = href; el.target = '_blank'; el.rel = 'noopener';
      if (ghost) el.className = 'is-ghost';
      el.innerHTML = `<i class="ph ${icon}"></i>`; el.append(' ' + label);
      made.push(el);
    };
    if (a.dataset.demo) link(a.dataset.demo, 'Live demo', 'ph-play-circle');
    if (a.dataset.code) link(a.dataset.code, 'Code', 'ph-github-logo', !!a.dataset.demo);
    if (!made.length && a.dataset.here) {
      // This site itself: send them back up to take a look.
      const here = document.createElement('button');
      here.className = 'ticket-ask';
      here.innerHTML = 'You\u2019re on it: back to the top <i class="ph ph-arrow-up"></i>';
      here.addEventListener('click', () => closeMetro().then(() => PF.scrollTo('#home')));
      made.push(here);
    }
    if (!made.length) {
      const ask = document.createElement('button');
      ask.className = 'ticket-ask';
      ask.innerHTML = 'Ask me about it <i class="ph ph-arrow-right"></i>';
      ask.addEventListener('click', () => closeMetro().then(() => PF.scrollTo('#contact')));
      made.push(ask);
    }
    links.replaceChildren(...made);

    metro.querySelectorAll('.st-btn').forEach((b) => b.classList.toggle('is-current', b.dataset.id === id));
    ticket.classList.add('is-open');
    metro.classList.add('has-ticket');
    // If the map is about to narrow for the ticket, wait for it before the train sets off.
    const widening = !wasOpen && matchMedia('(min-width: 1280px)').matches;
    if (widening && !PF.reduced) { trainLine = null; gsap.set(train, { autoAlpha: 0 }); }
    else moveTrain(id);
    ticket.scrollTop = 0;
    ticket.focus({ preventScroll: true });
    if (!PF.reduced) {
      gsap.fromTo(ticket.querySelectorAll('.ticket-body > *, .ticket-links'), { y: 12, autoAlpha: 0 },
        { y: 0, autoAlpha: 1, duration: 0.4, stagger: 0.025, ease: 'power2.out', clearProps: 'all' });
    }
  }

  function hideTicket(returnFocus) {
    if (!ticket.classList.contains('is-open')) return;
    ticket.classList.remove('is-open');
    metro.classList.remove('has-ticket');
    metro.querySelectorAll('.st-btn.is-current').forEach((b) => b.classList.remove('is-current'));
    current = null;
    hideTrain();
    if (returnFocus && lastStop && lastStop.offsetParent) lastStop.focus({ preventScroll: true });
    else if (returnFocus) $('.metro-close').focus({ preventScroll: true });
  }

  const step = (d) => {
    if (!current) return;
    const id = order[(order.indexOf(current) + d + order.length) % order.length];
    lastStop = metro.querySelector(`.st-btn[data-id="${id}"]`) || lastStop;
    showTicket(id);
  };

  $('.metro-map').addEventListener('click', (e) => {
    const btn = e.target.closest('.st-btn');
    if (btn) showTicket(btn.dataset.id, btn);
  });
  $('.ticket-close').addEventListener('click', () => hideTicket(true));
  $('.ticket-prev').addEventListener('click', () => step(-1));
  $('.ticket-next').addEventListener('click', () => step(1));
  // Clicking the empty map closes the ticket.
  inner.addEventListener('click', (e) => { if (!e.target.closest('.st-btn, .metro-close')) hideTicket(false); });

  metro.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      e.stopPropagation();
      if (ticket.classList.contains('is-open')) hideTicket(true);
      else closeMetro();
    } else if (current && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) {
      e.preventDefault();
      step(e.key === 'ArrowRight' ? 1 : -1);
    } else if (e.key === 'Tab') {
      // keep focus inside the dialog
      const f = [...metro.querySelectorAll('button, a[href]')].filter((el) => el.offsetParent && !el.closest('[hidden]') && getComputedStyle(el).visibility !== 'hidden');
      if (!f.length) return;
      const first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });

  window.addEventListener('resize', () => {
    if (!isOpen) return;
    layoutBars();
    if (current) moveTrain(current, { instant: true });
  });
});
