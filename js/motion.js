/* Motion polish shared across sections:
   - section titles rise in word by word, their index label and lede follow;
   - lime buttons and pills lean toward the cursor (mouse only). */
PF.ready(() => {
  if (PF.reduced) return;

  /* ---------- Section heads ---------- */
  // About and Achievements already animate their own titles.
  const titles = [...document.querySelectorAll('main .sec-title')].filter((t) => !t.closest('.about-text, #achievements'));
  titles.forEach((title) => {
    const words = splitWords(title);
    const head = title.closest('.sec-head') || title.parentElement;
    const index = head.querySelector('.sec-index');
    const lede = head.querySelector('.sec-lede');
    const tl = gsap.timeline({ scrollTrigger: { trigger: title, start: 'top 88%', once: true } });
    tl.from(words, {
      yPercent: 90, rotation: 5, opacity: 0, transformOrigin: '0% 100%',
      duration: 1.1, stagger: 0.08, ease: 'expo.out', clearProps: 'transform,opacity',
    });
    if (index) tl.from(index, { y: 12, opacity: 0, duration: 0.7, ease: 'power3.out', clearProps: 'transform,opacity' }, 0);
    if (lede) tl.from(lede, { y: 24, opacity: 0, duration: 1, ease: 'power3.out', clearProps: 'transform,opacity' }, 0.3);
  });

  /* ---------- Magnetic buttons ---------- */
  if (!matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  document.querySelectorAll('.btn-lime, .pill').forEach((btn) => {
    btn.classList.add('is-magnetic');
    const xTo = gsap.quickTo(btn, 'x', { duration: 0.6, ease: 'power3.out' });
    const yTo = gsap.quickTo(btn, 'y', { duration: 0.6, ease: 'power3.out' });
    btn.addEventListener('pointermove', (e) => {
      const r = btn.getBoundingClientRect();
      xTo((e.clientX - (r.left + r.width / 2)) * 0.22);
      yTo((e.clientY - (r.top + r.height / 2)) * 0.32);
    });
    btn.addEventListener('pointerleave', () => { xTo(0); yTo(0); });
  });
});
