/* Achievements: title words rise, backdrop drifts, rows stagger in. */
PF.ready(() => {
  if (PF.reduced) return;
  const title = document.querySelector('#achievements .sec-title');
  const words = splitWords(title);
  gsap.from(words, {
    yPercent: 110, opacity: 0, duration: 0.9, stagger: 0.08, ease: 'power3.out',
    scrollTrigger: { trigger: title, start: 'top 85%' },
  });
  gsap.fromTo('.ach-backdrop', { xPercent: -42 }, {
    xPercent: -58, ease: 'none',
    scrollTrigger: { trigger: '#achievements', start: 'top bottom', end: 'bottom top', scrub: true },
  });
  gsap.from('.row', {
    y: 40, opacity: 0, duration: 0.8, stagger: 0.08, ease: 'power3.out',
    scrollTrigger: { trigger: '.ach-table', start: 'top 85%' },
  });
});
