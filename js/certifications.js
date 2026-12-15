/* Credentials grid: cursor spotlight + staggered entrance. */
PF.ready(() => {
  const cards = document.querySelectorAll('.cert');
  cards.forEach((c) => {
    c.addEventListener('pointermove', (e) => {
      const r = c.getBoundingClientRect();
      c.style.setProperty('--mx', `${e.clientX - r.left}px`);
      c.style.setProperty('--my', `${e.clientY - r.top}px`);
    });
  });

  if (PF.reduced) return;
  gsap.from(cards, {
    y: 24, opacity: 0, duration: 0.6, stagger: 0.05, ease: 'power3.out', clearProps: 'transform,opacity',
    scrollTrigger: { trigger: '.cert-grid', start: 'top 85%' },
  });
});
