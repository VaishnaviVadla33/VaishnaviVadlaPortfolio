/* Sound effects: quiet, realistic ones (clicks, latches, moving air), no musical tones.
   Made live with the Web Audio API, except the two zoom recordings in assets/sounds/.
   - PF.sfx(name): plays a sound. Always safe to call; silent while sound is off.
   - Browsers only allow sound after the first click, tap or key press, so it starts then.
   - The nav button turns it off and on; the choice is remembered.
   - Overall loudness: VOLUME. Each sound's own loudness: the g values below. */
(function () {
  const VOLUME = 0.7;
  const KEY = 'pf-sound';
  let saved = null;
  try { saved = localStorage.getItem(KEY); } catch (e) { /* storage blocked: just don't remember */ }

  let wanted = saved ? saved === 'on' : !PF.reduced; // people who ask for less motion start silent
  let ctx = null, out = null, white = null, brown = null;
  let starting = false;

  function build() {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    ctx = new AC();
    out = ctx.createGain();
    out.gain.value = VOLUME;
    const limiter = ctx.createDynamicsCompressor(); // keeps overlapping sounds from adding up
    limiter.threshold.value = -20;
    limiter.ratio.value = 8;
    out.connect(limiter).connect(ctx.destination);
    // White noise is crisp (clicks); brown noise is deep and soft (air, liquid).
    const len = ctx.sampleRate * 3;
    white = ctx.createBuffer(1, len, ctx.sampleRate);
    brown = ctx.createBuffer(1, len, ctx.sampleRate);
    const w = white.getChannelData(0), b = brown.getChannelData(0);
    for (let i = 0, v = 0; i < len; i++) {
      w[i] = Math.random() * 2 - 1;
      v = (v + 0.02 * w[i]) / 1.02;
      b[i] = v * 3.5;
    }
    for (let i = 0, n = 4000; i < n; i++) b[len - n + i] = b[len - n + i] * (1 - i / n) + b[0] * (i / n); // seamless loop
    ctx.addEventListener('statechange', paint);
    return true;
  }

  /* ---------- Building blocks ---------- */
  // t: delay, d: length, a: fade-in, g: loudness, f to f2: pitch slide
  function envelope(t, a, d, g) {
    const at = ctx.currentTime + t, v = ctx.createGain();
    v.gain.setValueAtTime(0.0001, at);
    v.gain.exponentialRampToValueAtTime(g, at + a);
    v.gain.exponentialRampToValueAtTime(0.0001, at + d);
    v.connect(out);
    return [v, at];
  }
  function noise({ from = white, f, f2, q = 0.8, type = 'bandpass', t = 0, a = 0.001, d = 0.03, g = 0.1 }) {
    const [v, at] = envelope(t, a, d, g), n = ctx.createBufferSource(), b = ctx.createBiquadFilter();
    n.buffer = from; n.loop = true;
    b.type = type; b.Q.value = q;
    b.frequency.setValueAtTime(f, at);
    if (f2) b.frequency.exponentialRampToValueAtTime(f2, at + d);
    n.connect(b).connect(v); n.start(at, Math.random() * 2); n.stop(at + d + 0.02);
  }
  // A low knock: gives clicks some body. Too short and too low to be heard as a note.
  function knock({ f, f2, t = 0, d = 0.05, g = 0.1 }) {
    const [v, at] = envelope(t, 0.002, d, g), o = ctx.createOscillator();
    o.frequency.setValueAtTime(f, at);
    o.frequency.exponentialRampToValueAtTime(f2, at + d);
    o.connect(v); o.start(at); o.stop(at + d + 0.02);
  }
  const vary = (n, by = 0.12) => n * (1 + (Math.random() * 2 - 1) * by); // no two clicks alike

  // A small crisp detent: words arriving and projects being pointed at share it.
  const detent = (g = 1) => {
    noise({ f: vary(2100, 0.06), q: 2.2, d: 0.018, g: 0.26 * g });
    knock({ f: 240, f2: 130, d: 0.03, g: 0.05 * g });
  };

  // The two zoom recordings, fetched once sound is on.
  // from: skips the near-silent start, so the whoosh lines up with the scroll
  const CLIPS = {
    zoomIn: { src: 'assets/sounds/zoom-in.mp3', from: 0.85, g: 0.5 },
    zoomOut: { src: 'assets/sounds/zoom-out.mp3', from: 0.15, g: 0.3 },
  };
  let clipsAsked = false;
  function loadClips() {
    if (clipsAsked) return;
    clipsAsked = true;
    Object.values(CLIPS).forEach(async (c) => {
      try { c.buffer = await ctx.decodeAudioData(await (await fetch(c.src)).arrayBuffer()); } catch (e) { /* no clip, no sound */ }
    });
  }
  function clip(name) {
    const c = CLIPS[name];
    if (!c.buffer) return;
    const n = ctx.createBufferSource(), v = ctx.createGain(), now = ctx.currentTime;
    n.buffer = c.buffer;
    v.gain.setValueAtTime(0, now);
    v.gain.linearRampToValueAtTime(c.g, now + 0.06);
    n.connect(v).connect(out);
    n.start(now, c.from);
  }

  /* ---------- One-off sounds ---------- */
  const SOUNDS = {
    // scrolling into the laptop, and back out
    zoomIn: () => clip('zoomIn'),
    zoomOut: () => clip('zoomOut'),
    // a word of the statement arrives
    word: () => detent(vary(1.15, 0.1)),
    // numbers run up like a mechanical counter, then lock in place
    count: () => noise({ f: vary(2600, 0.05), q: 3.5, d: 0.016, g: 0.45 }),
    counted: () => { noise({ f: 1700, q: 2, d: 0.03, g: 0.32 }); knock({ f: 150, f2: 70, d: 0.09, g: 0.12 }); },
    // the cube swings round and seats itself
    cube() {
      noise({ from: brown, f: 380, f2: 1100, q: 0.7, a: 0.16, d: 0.36, g: 0.5 });
      noise({ f: 1500, q: 1.6, t: 0.29, d: 0.03, g: 0.22 });
      knock({ f: 130, f2: 52, t: 0.29, d: 0.16, g: 0.24 });
    },
    // pointing at a project: a small crisp detent
    project: () => detent(),
    // pointing at a credential or achievement: a soft brush of air
    card: () => noise({ f: 900, f2: 2600, q: 0.9, a: 0.05, d: 0.17, g: 0.1 }),
    // every button: press and release
    button() {
      noise({ f: 2300, q: 1.2, d: 0.014, g: 0.36 });
      knock({ f: 200, f2: 85, d: 0.055, g: 0.16 });
      noise({ f: 3100, q: 1.4, t: 0.075, d: 0.011, g: 0.16 });
    },
    // skills and menu links: a lighter, lower detent
    detent: () => noise({ f: vary(1350, 0.06), q: 2.4, d: 0.022, g: 0.24 }),
    // the portrait turning over: a card cutting the air
    flip: () => noise({ f: 500, f2: 1900, q: 0.8, a: 0.14, d: 0.42, g: 0.1 }),
    // the menu panel gliding across
    slide: () => noise({ from: brown, f: 300, f2: 950, q: 0.7, a: 0.2, d: 0.62, g: 0.4 }),
    // map doors: roll together, meet, roll apart
    doorsOpen() {
      noise({ from: brown, f: 260, f2: 620, q: 0.7, a: 0.3, d: 0.44, g: 0.5 });
      noise({ f: 1200, q: 1.5, t: 0.42, d: 0.03, g: 0.2 });
      knock({ f: 115, f2: 50, t: 0.42, d: 0.18, g: 0.24 });
      noise({ from: brown, f: 620, f2: 260, q: 0.7, t: 0.58, a: 0.2, d: 0.75, g: 0.42 });
    },
    doorsShut() {
      noise({ from: brown, f: 260, f2: 620, q: 0.7, a: 0.3, d: 0.46, g: 0.5 });
      noise({ f: 1200, q: 1.5, t: 0.44, d: 0.03, g: 0.2 });
      knock({ f: 115, f2: 50, t: 0.44, d: 0.18, g: 0.24 });
    },
    // the laptop's terminal typing after the lights go off
    key() {
      noise({ f: vary(3300), q: 1.1, d: 0.012, g: 0.16 });
      noise({ f: vary(900), q: 1.4, d: 0.03, g: 0.12 });
    },
    // an ink wave: a deep liquid swell that rises, rolls over and settles, in under a second
    ink() {
      noise({ from: brown, f: 130, f2: 620, q: 1.3, a: 0.2, d: 0.52, g: 0.75 });          // the wave lifting
      noise({ from: brown, f: 700, f2: 170, q: 1.6, t: 0.26, a: 0.12, d: 0.62, g: 0.6 }); // rolling over
      noise({ f: 900, f2: 2400, q: 0.9, t: 0.1, a: 0.2, d: 0.5, g: 0.035 });              // wet edge
      knock({ f: 85, f2: 42, t: 0.3, d: 0.4, g: 0.2 });                                   // weight
    },
    // something in the form needs fixing: two dull taps
    deny() { for (const t of [0, 0.13]) { knock({ f: 150, f2: 80, t, d: 0.07, g: 0.2 }); noise({ f: 700, q: 1.5, t, d: 0.03, g: 0.14 }); } },
    // message sent: a rush of air away, then a soft landing
    sent() {
      noise({ f: 500, f2: 4200, q: 0.9, a: 0.16, d: 0.5, g: 0.2 });
      noise({ f: 1900, q: 1.6, t: 0.5, d: 0.025, g: 0.24 });
      knock({ f: 170, f2: 75, t: 0.5, d: 0.14, g: 0.2 });
    },
  };
  // Shortest gap between two of the same sound, so quick scrolling never turns into a buzz.
  const GAP = { word: 90, count: 48, cube: 250, project: 60, card: 90, button: 60, detent: 60, key: 55, flip: 300, zoomIn: 1200, zoomOut: 1200, ink: 900 };
  // Tied to scrolling: skipped while a menu jump is flying past a section.
  const ON_SCROLL = new Set(['word', 'count', 'counted', 'cube', 'ink']);
  const flying = () => PF.lenis && Math.abs(PF.lenis.velocity) > 70;

  const last = {};

  const playing = () => wanted && !!ctx && ctx.state === 'running';
  PF.sfx = (name, arg) => {
    if (!SOUNDS[name] || !(playing() || (wanted && starting)) || document.hidden) return;
    if (ON_SCROLL.has(name) && flying()) return;
    const now = performance.now();
    if (now - (last[name] || -1e9) < (GAP[name] || 0)) return;
    last[name] = now;
    SOUNDS[name](arg);
  };
  PF.soundOut = () => out; // for checking levels

  /* ---------- On / off ---------- */
  let btn = null;
  function paint() {
    if (!btn) return;
    const on = playing(); // what is really happening: off until the browser lets sound start
    btn.classList.toggle('is-on', on);
    btn.setAttribute('aria-pressed', String(on));
  }
  function wake() { // must be called from a click, tap or key press
    if (!ctx && !build()) return;
    loadClips();
    if (ctx.state === 'running') return;
    starting = true;
    const done = () => { starting = false; paint(); };
    ctx.resume().then(done, done);
    setTimeout(done, 400);
  }
  const EVENTS = ['pointerdown', 'pointerup', 'click', 'keydown'];
  // Stays on: a browser can pause sound again later (a phone call, for example), and the next touch revives it.
  const anyTouch = (e) => {
    if (wanted && !playing() && !(btn && btn.contains(e.target))) wake();
  };
  EVENTS.forEach((n) => addEventListener(n, anyTouch, { capture: true, passive: true }));

  document.addEventListener('visibilitychange', () => {
    if (!ctx) return;
    if (document.hidden) ctx.suspend(); else if (wanted) ctx.resume();
  });

  PF.ready(() => {
    btn = document.querySelector('.sound-btn');
    if (btn) {
      btn.hidden = !(window.AudioContext || window.webkitAudioContext);
      btn.addEventListener('click', () => {
        if (wanted && !playing()) { wake(); return; } // still waiting for a first click: this is it
        wanted = !wanted;
        try { localStorage.setItem(KEY, wanted ? 'on' : 'off'); } catch (e) { /* not remembered */ }
        if (wanted) wake(); else if (ctx) ctx.suspend();
        paint();
      });
      paint();
    }
    // Some browsers let sound start by itself on sites the visitor uses often; elsewhere this waits for a click.
    if (wanted && build()) { loadClips(); ctx.resume().catch(() => {}); }

    // One click sound for every button and link.
    document.addEventListener('click', (e) => { if (e.target.closest('button, a[href]')) PF.sfx('button'); });

    // Hover sounds, only when the mouse itself moves (not when the page scrolls under it).
    let over = null;
    document.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse') return;
      const el = e.target.closest('.board-row, .st-btn, .menu-link a, .cert, .ach-table .row');
      if (el === over) return;
      over = el;
      if (el) PF.sfx(el.matches('.cert, .row') ? 'card' : el.matches('a') ? 'detent' : 'project');
    }, { passive: true });
  });
})();
