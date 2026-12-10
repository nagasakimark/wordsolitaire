/* Word Solitaire — all sounds are synthesised with WebAudio (no audio files). */
/* Background music: the four tracks play in a loop, at a lowered volume. */
window.MUSIC = (function () {
  const tracks = ['audio/music1.mp3', 'audio/music2.mp3', 'audio/music3.mp3', 'audio/music4.mp3'];
  const VOL = 0.32;
  let el = null, i = Math.floor(Math.random() * tracks.length), enabled = true, started = false;
  function ensure() {
    if (el) return;
    el = new Audio();
    el.preload = 'auto';
    el.volume = VOL;
    el.addEventListener('ended', () => { i = (i + 1) % tracks.length; el.src = tracks[i]; play(); });
    el.src = tracks[i];
  }
  function play() { if (!enabled || !el) return; const p = el.play(); if (p && p.catch) p.catch(() => {}); }
  function start() { ensure(); started = true; if (el.paused) play(); }
  function setEnabled(on) { enabled = on; if (!el) return; if (on) { if (started) play(); } else el.pause(); }
  document.addEventListener('visibilitychange', () => {
    if (!el || !started) return;
    if (document.hidden) el.pause(); else play();
  });
  return { start, setEnabled, get enabled() { return enabled; } };
})();

window.SFX = (function () {
  let ctx = null, master = null, comp = null, noiseBuf = null, enabled = true;
  function init() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -14; comp.ratio.value = 4;
      master = ctx.createGain(); master.gain.value = enabled ? 0.55 : 0;
      master.connect(comp); comp.connect(ctx.destination);
      const len = ctx.sampleRate * 1;
      noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
      const d = noiseBuf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    } catch (e) { ctx = null; }
  }
  function setEnabled(on) { enabled = on; if (master) master.gain.setTargetAtTime(on ? 0.55 : 0, ctx.currentTime, 0.02); }
  const now = () => ctx.currentTime;

  function tone(freq, t0, dur, opt) {
    opt = opt || {};
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = opt.type || 'sine';
    o.frequency.setValueAtTime(freq, t0);
    if (opt.to) o.frequency.exponentialRampToValueAtTime(opt.to, t0 + (opt.slide || dur));
    const v = opt.vol == null ? 0.3 : opt.vol;
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(v, t0 + (opt.att || 0.005));
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    let node = o;
    if (opt.lp) { const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = opt.lp; o.connect(f); node = f; }
    node.connect(g); g.connect(opt.dest || master);
    o.start(t0); o.stop(t0 + dur + 0.05);
  }
  function noise(t0, dur, opt) {
    opt = opt || {};
    const s = ctx.createBufferSource(); s.buffer = noiseBuf;
    const f = ctx.createBiquadFilter(); f.type = opt.type || 'bandpass';
    f.frequency.setValueAtTime(opt.f || 2000, t0);
    if (opt.f2) f.frequency.exponentialRampToValueAtTime(opt.f2, t0 + dur);
    f.Q.value = opt.q || 1;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(opt.vol || 0.2, t0 + (opt.att || 0.004));
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    s.connect(f); f.connect(g); g.connect(master);
    s.start(t0, Math.random() * 0.5); s.stop(t0 + dur + 0.05);
  }
  // pentatonic scale for rising combo notes
  const PENTA = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24, 26, 28];
  const hz = semi => 523.25 * Math.pow(2, semi / 12);

  const S = {
    pick() { const t = now(); noise(t, 0.05, { f: 3200, q: 2, vol: 0.12 }); tone(880, t, 0.06, { type: 'triangle', vol: 0.06, to: 1200 }); },
    drop() { const t = now(); tone(190, t, 0.12, { to: 110, vol: 0.32, lp: 900 }); noise(t, 0.06, { f: 1200, q: 0.8, vol: 0.14, type: 'lowpass' }); },
    stack() { const t = now(); tone(240, t, 0.1, { to: 150, vol: 0.26, lp: 1100 }); noise(t, 0.05, { f: 1800, q: 1, vol: 0.12 }); tone(660, t + 0.02, 0.08, { type: 'triangle', vol: 0.05 }); },
    flip() { const t = now(); noise(t, 0.09, { f: 1500, f2: 5000, q: 1.2, vol: 0.13 }); },
    draw() { const t = now(); noise(t, 0.14, { f: 900, f2: 3800, q: 0.9, vol: 0.14 }); tone(520, t + 0.05, 0.07, { type: 'triangle', vol: 0.05 }); },
    recycle() { const t = now(); for (let i = 0; i < 5; i++) noise(t + i * 0.045, 0.06, { f: 2500 - i * 250, q: 1.5, vol: 0.09 }); },
    deal(i) { const t = now(); noise(t, 0.045, { f: 2600 + (i % 4) * 200, q: 1.6, vol: 0.07 }); },
    place(combo) {
      const t = now(); const n = PENTA[Math.min(combo, PENTA.length - 1)];
      tone(hz(n), t, 0.35, { type: 'triangle', vol: 0.18 });
      tone(hz(n) * 2, t, 0.25, { type: 'sine', vol: 0.06 });
      tone(170, t, 0.1, { to: 110, vol: 0.18, lp: 800 });
    },
    open() { const t = now(); tone(392, t, 0.2, { type: 'triangle', vol: 0.15 }); tone(587.3, t + 0.07, 0.3, { type: 'triangle', vol: 0.15 }); tone(150, t, 0.14, { to: 90, vol: 0.22, lp: 700 }); },
    complete() {
      const t = now(); [0, 4, 7, 12, 16].forEach((s, i) => { tone(hz(s), t + i * 0.07, 0.5, { type: 'triangle', vol: 0.16 }); tone(hz(s) * 2, t + i * 0.07, 0.3, { vol: 0.05 }); });
      for (let i = 0; i < 8; i++) tone(hz(24 + PENTA[i % 6]), t + 0.38 + i * 0.045, 0.18, { vol: 0.04 });
      noise(t, 0.5, { f: 6000, q: 0.6, vol: 0.05, type: 'highpass' });
    },
    bad() { const t = now(); tone(220, t, 0.18, { type: 'triangle', to: 150, vol: 0.13, lp: 700 }); },
    click() { const t = now(); tone(700, t, 0.06, { type: 'triangle', vol: 0.1, to: 900 }); },
    undo() { const t = now(); noise(t, 0.12, { f: 4000, f2: 1000, q: 1, vol: 0.1 }); tone(600, t, 0.1, { type: 'triangle', to: 380, vol: 0.06 }); },
    hint() { const t = now(); [12, 16, 19].forEach((s, i) => tone(hz(s), t + i * 0.06, 0.25, { vol: 0.07 })); },
    win() {
      const t = now(); const seq = [0, 4, 7, 12, 7, 12, 16, 19, 24];
      seq.forEach((s, i) => { tone(hz(s), t + i * 0.09, 0.4, { type: 'triangle', vol: 0.16 }); tone(hz(s) / 2, t + i * 0.09, 0.3, { type: 'sine', vol: 0.06 }); });
      [0, 4, 7, 12].forEach(s => tone(hz(s + 12), t + 0.9, 1.1, { type: 'triangle', vol: 0.08 }));
    },
    star(i) { const t = now(); tone(hz(12 + i * 4), t, 0.4, { type: 'triangle', vol: 0.15 }); tone(hz(24 + i * 4), t, 0.3, { vol: 0.05 }); },
    lose() { const t = now(); [7, 4, 0].forEach((s, i) => tone(hz(s - 12), t + i * 0.16, 0.35, { type: 'triangle', vol: 0.12 })); },
  };
  const api = { init, setEnabled, get enabled() { return enabled; } };
  Object.keys(S).forEach(k => { api[k] = function () { if (!ctx || !enabled) return; try { S[k].apply(null, arguments); } catch (e) {} }; });
  return api;
})();
