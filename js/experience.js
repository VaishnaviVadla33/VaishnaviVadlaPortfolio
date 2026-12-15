/* Experience timeline: rail fills with scroll, each row's dot lights when reached. */
PF.ready(() => {
  const rows = document.querySelectorAll('.xp-row');
  if (PF.reduced) { rows.forEach((r) => r.classList.add('is-active')); return; }

  gsap.to('.xp-rail-fill', {
    scaleY: 1, ease: 'none',
    scrollTrigger: { trigger: '.xp-timeline', start: 'top 70%', end: 'bottom 70%', scrub: 0.4 },
  });
  // Numeric metrics (10K, 3) count up once; word metrics (WMS, RBAC) are left alone.
  document.querySelectorAll('.xp-num').forEach((el) => {
    const m = el.textContent.trim().match(/^(\d+)(\D*)$/);
    if (!m) return;
    const o = { v: 0 };
    gsap.to(o, {
      v: Number(m[1]), duration: 1.4, ease: 'power2.out',
      onUpdate: () => {
        const text = Math.round(o.v) + m[2];
        if (text !== el.textContent) { el.textContent = text; PF.sfx('count'); }
      },
      onComplete: () => PF.sfx('counted'),
      scrollTrigger: { trigger: el, start: 'top 85%', once: true },
    });
  });
  rows.forEach((row) => {
    ScrollTrigger.create({
      trigger: row, start: 'top 70%',
      onEnter: () => row.classList.add('is-active'),
      onLeaveBack: () => row.classList.remove('is-active'),
    });
    gsap.from(row.querySelectorAll('.xp-when, .xp-main > *, .xp-metrics > div'), {
      y: 40, opacity: 0, duration: 0.9, stagger: 0.06, ease: 'power3.out',
      scrollTrigger: { trigger: row, start: 'top 80%' },
    });
  });
});
