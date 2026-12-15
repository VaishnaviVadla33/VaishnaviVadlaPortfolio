/* Skills toolkit: hover (mouse) or tap / focus a skill to show its icon and where it was used
   in the shared display. Groups draw in on scroll. */
PF.ready(() => {
  const list = document.querySelector('.tk-list');
  if (!list) return;
  const skills = [...list.querySelectorAll('.tk')];
  const readout = document.querySelector('.tk-readout');
  const iconBox = readout.querySelector('.tk-icon');
  const kicker = readout.querySelector('.tk-kicker');
  const nameEl = readout.querySelector('.tk-name');
  const usedEl = readout.querySelector('.tk-used');
  const say = document.querySelector('.tk-say');
  const groupOf = (btn) => btn.closest('.tk-row').querySelector('.tk-cat').lastChild.textContent;
  let active = null;

  function pick(btn) {
    list.classList.add('is-pointing');
    if (btn === active) return;
    active = btn;
    PF.sfx('detent');
    skills.forEach((s) => { s.classList.toggle('is-active', s === btn); s.setAttribute('aria-pressed', String(s === btn)); });

    const icon = document.createElement('i');
    icon.className = btn.dataset.icon;
    iconBox.replaceChildren(icon);
    kicker.textContent = `${groupOf(btn)} · used in`;
    nameEl.textContent = btn.textContent;
    usedEl.textContent = btn.dataset.used;
    say.textContent = `${btn.textContent}: used in ${btn.dataset.used}`;
    if (PF.reduced) return;
    gsap.killTweensOf([icon, nameEl, usedEl]);
    gsap.fromTo(icon, { scale: 0.4, rotation: -20, opacity: 0 }, { scale: 1, rotation: 0, opacity: 1, duration: 0.5, ease: 'back.out(2.4)' });
    gsap.fromTo([nameEl, usedEl], { y: 10, opacity: 0 }, { y: 0, opacity: 1, duration: 0.4, stagger: 0.05, ease: 'power3.out' });
  }

  const mouse = matchMedia('(hover: hover) and (pointer: fine)');
  skills.forEach((s) => {
    s.setAttribute('aria-pressed', 'false');
    s.addEventListener('pointerenter', () => { if (mouse.matches) pick(s); });
    s.addEventListener('focus', () => pick(s));
    s.addEventListener('click', () => pick(s));
  });
  // Mouse leaves the list: everything lights back up; the display keeps the last skill.
  list.addEventListener('pointerleave', () => { if (mouse.matches) list.classList.remove('is-pointing'); });
  list.addEventListener('focusout', (e) => { if (!list.contains(e.relatedTarget)) list.classList.remove('is-pointing'); });

  if (PF.reduced) return;
  list.querySelectorAll('.tk-row').forEach((row) => {
    const words = row.querySelectorAll('.tk-words li');
    gsap.timeline({ scrollTrigger: { trigger: row, start: 'top 88%', once: true } })
      .fromTo(row, { '--rule': 0 }, { '--rule': 1, duration: 1, ease: 'power3.inOut' })
      .from(row.querySelector('.tk-cat'), { x: -12, opacity: 0, duration: 0.7, ease: 'power3.out', clearProps: 'transform,opacity' }, 0)
      .from(words, { yPercent: 70, opacity: 0, duration: 0.8, stagger: 0.05, ease: 'expo.out', clearProps: 'transform,opacity' }, 0.15);
  });
  gsap.from(readout, { y: 24, opacity: 0, duration: 0.8, ease: 'power3.out', clearProps: 'transform,opacity', scrollTrigger: { trigger: readout, start: 'top 90%', once: true } });
});
