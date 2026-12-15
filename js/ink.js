/* Ink transition: a bone-coloured liquid rises from the bottom and floods the screen,
   turning the page from black to light before Contact. Shapes are built from y-values
   at 7 evenly spaced x positions so every keyframe has the same point count. */
PF.ready(() => {
  const path = document.querySelector('.ink-path');
  const W = 1440, H = 900, N = 7;
  const xs = Array.from({ length: N }, (_, i) => (W / (N - 1)) * i);

  function build(ys) {
    let d = `M0,${H} L0,${ys[0]}`;
    for (let i = 1; i < N; i++) {
      const dx = (xs[i] - xs[i - 1]) / 2;
      d += ` C${xs[i - 1] + dx},${ys[i - 1]} ${xs[i] - dx},${ys[i]} ${xs[i]},${ys[i]}`;
    }
    return d + ` L${W},${H} Z`;
  }

  const frames = [
    [H, H, H, H, H, H, H],
    [860, 780, 880, 720, 870, 790, 850],
    [560, 380, 640, 300, 600, 420, 520],
    [180, 60, 260, 20, 200, 90, 150],
    [-40, -40, -40, -40, -40, -40, -40],
  ];
  const ys = frames[0].slice();
  path.setAttribute('d', build(ys));

  if (PF.reduced) { path.setAttribute('d', build(frames[4])); return; }

  const tl = gsap.timeline({
    scrollTrigger: { trigger: '#ink', start: 'top top', end: '+=120%', pin: true, scrub: 0.6 },
    defaults: { ease: 'none', duration: 1 },
    onUpdate: () => path.setAttribute('d', build(ys)),
  });
  frames.slice(1).forEach((f) => tl.to(ys, { endArray: f }));
  tl.to('.ink-word', { scale: 1.15, opacity: 0, duration: 2 }, 0);
});
