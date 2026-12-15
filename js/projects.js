/* Projects: CSS 3D cube that turns one face per scroll step. Wide screens pin the whole
   section (square cube); phones pin just the cube, which is a tall phone-shaped box.
   The index list on the left highlights the current project and jumps to it on click. */
PF.ready(() => {
  const faces = document.querySelectorAll('.cube-face');
  faces.forEach((f, i) => f.dataset.n = i + 1);
  if (PF.reduced) return;

  const current = document.querySelector('.cube-current');
  const items = document.querySelectorAll('.project-index li');
  const steps = faces.length - 1;
  const mm = gsap.matchMedia();

  mm.add('(min-width: 900px)', () => {
    // Seam from Experience: the cube swings in as the section arrives.
    const seam = { trigger: '#projects', start: 'top 90%', end: 'top top', scrub: 0.6 };
    gsap.fromTo('.cube-stage', { scale: 0.75, opacity: 0.3 }, { scale: 1, opacity: 1, ease: 'none', scrollTrigger: seam });
    gsap.fromTo('.cube', { rotationY: -24 }, { rotationY: 0, ease: 'none', scrollTrigger: { ...seam } });

    let active = -1;
    const setActive = (n) => {
      if (n === active) return;
      if (active !== -1) PF.sfx('cube');
      active = n;
      current.textContent = String(n + 1).padStart(2, '0');
      items.forEach((li, i) => li.classList.toggle('is-active', i === n));
    };

    const tween = gsap.to('.cube', {
      rotationX: 90 * steps,
      ease: 'none',
      scrollTrigger: {
        trigger: '#projects',
        start: 'top top',
        end: () => '+=' + window.innerHeight * steps,
        pin: true,
        scrub: 0.8,
        snap: { snapTo: 1 / steps, duration: 0.5, ease: 'power2.inOut' },
        invalidateOnRefresh: true,
        onUpdate: (self) => setActive(Math.min(steps, Math.round(self.progress * steps))),
      },
    });

    const onClick = (e) => {
      const btn = e.target.closest('button[data-i]');
      if (!btn) return;
      const st = tween.scrollTrigger;
      const y = st.start + (st.end - st.start) * (Number(btn.dataset.i) / steps);
      PF.lenis ? PF.lenis.scrollTo(y, { duration: 1.2 }) : window.scrollTo(0, y);
    };
    document.querySelector('.project-index').addEventListener('click', onClick);
    return () => document.querySelector('.project-index').removeEventListener('click', onClick);
  });

  mm.add('(max-width: 899px)', () => {
    gsap.fromTo('.cube', { rotationY: -18, scale: 0.9 }, {
      rotationY: 0, scale: 1, ease: 'none',
      scrollTrigger: { trigger: '.cube-stage', start: 'top bottom', end: 'center 54%', scrub: 0.6 },
    });
    let face = 0;
    gsap.to('.cube', {
      rotationX: 90 * steps,
      ease: 'none',
      scrollTrigger: {
        onUpdate: (self) => {
          const n = Math.round(self.progress * steps);
          if (n !== face) { face = n; PF.sfx('cube'); }
        },
        trigger: '.cube-stage',
        pin: '.cube-stage',
        start: 'center 54%',
        end: () => '+=' + window.innerHeight * 0.8 * steps,
        scrub: 0.6,
        snap: { snapTo: 1 / steps, duration: 0.45, ease: 'power2.inOut' },
        invalidateOnRefresh: true,
      },
    });
  });
});
