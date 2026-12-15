/* Ink transition: a bone-coloured liquid rises from the bottom and floods the screen,
   turning the page from black to light before Contact. Shapes are built from y-values
   at 7 evenly spaced x positions so every keyframe has the same point count. */
// Shared with about.js, which wipes its statement away with the same liquid.
PF.inkFrames = [
  [900, 900, 900, 900, 900, 900, 900],
  [860, 780, 880, 720, 870, 790, 850],
  [560, 380, 640, 300, 600, 420, 520],
  [180, 60, 260, 20, 200, 90, 150],
  [-40, -40, -40, -40, -40, -40, -40],
];
PF.inkPath = (ys) => {
  const W = 1440, H = 900, N = ys.length;
  const xs = ys.map((_, i) => (W / (N - 1)) * i);
  let d = `M0,${H} L0,${ys[0]}`;
  for (let i = 1; i < N; i++) {
    const dx = (xs[i] - xs[i - 1]) / 2;
    d += ` C${xs[i - 1] + dx},${ys[i - 1]} ${xs[i] - dx},${ys[i]} ${xs[i]},${ys[i]}`;
  }
  return d + ` L${W},${H} Z`;
};

// One swoosh as a wave sets off, forwards or back, however slowly it is scrolled.
PF.inkSound = () => {
  let was = 0;
  return (p) => {
    if ((was <= 0.03 && p > 0.03) || (was >= 0.97 && p < 0.97)) PF.sfx('ink');
    was = p;
  };
};

PF.ready(() => {
  const path = document.querySelector('.ink-path');
  const build = PF.inkPath, frames = PF.inkFrames;
  const ys = frames[0].slice();
  path.setAttribute('d', build(ys));

  if (PF.reduced) { path.setAttribute('d', build(frames[4])); return; }

  const swoosh = PF.inkSound();
  const tl = gsap.timeline({
    scrollTrigger: { trigger: '#ink', start: 'top top', end: '+=120%', pin: true, scrub: 0.6 },
    defaults: { ease: 'none', duration: 1 },
    onUpdate: () => {
      path.setAttribute('d', build(ys));
      swoosh(tl.progress());
    },
  });
  frames.slice(1).forEach((f) => tl.to(ys, { endArray: f }));
  tl.to('.ink-word', { scale: 1.15, opacity: 0, duration: 2 }, 0);
});
