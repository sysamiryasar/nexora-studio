'use strict';
/* ====================== NEXORA 2.0 sound effects + titles ======================
   SFX — 13 kinds × 6 variations of original sound effects, synthesised on this computer from noise, oscillators and
   filters (nothing is downloaded or sampled, so they are free to use anywhere). Click to hear, double-click or Add
   to put one on the timeline at the playhead as a WAV clip.
   Titles — 20 animated title presets built from ordinary text layers (per-letter / per-word animation, outlines,
   shadows, boxes); live previews in the gallery; Add puts one at the playhead, fully editable. */
const SFX = (() => {
  const KINDS = {
    whoosh: ['Whoosh', 'Transitions, fast moves'], impact: ['Impact', 'Hits on the beat, title slams'], riser: ['Riser', 'Build-ups before a drop'], downer: ['Downlifter', 'After a drop, endings'],
    glitch: ['Glitch', 'Digital stutters'], click: ['Click', 'UI, text pops'], pop: ['Pop', 'Bubbles, stickers'], bass: ['Bass drop', 'Sub hits for edits'], shutter: ['Shutter', 'Photo, freeze frames'],
    ding: ['Ding', 'Notifications, reveals'], swish: ['Swish', 'Short, light moves'], heart: ['Heartbeat', 'Tension'], reverse: ['Reverse swell', 'Into a cut']
  };
  const VARS = 6, SR = 44100;
  const rng = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const LEN = { whoosh: 1.1, impact: 1.6, riser: 3, downer: 2.2, glitch: .8, click: .12, pop: .25, bass: 1.8, shutter: .35, ding: 1.4, swish: .45, heart: 1.6, reverse: 2 };
  function noise(ctx, r, sec) { const b = ctx.createBuffer(2, Math.ceil(sec * ctx.sampleRate), ctx.sampleRate); for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < d.length; i++) d[i] = r() * 2 - 1; } return b; }
  /** render sound `kind`, variation v (0…5) → AudioBuffer */
  async function render(kind, v = 0) {
    const r = rng(1000 + v * 97 + Object.keys(KINDS).indexOf(kind) * 7919), len = LEN[kind] * (1 + (r() - .5) * .3), ctx = new OfflineAudioContext(2, Math.ceil(len * SR), SR), out = ctx.createGain(); out.gain.value = .9; out.connect(ctx.destination);
    const env = (p, pts) => { p.setValueAtTime(pts[0][1], 0); for (const [t, val, lin] of pts.slice(1)) lin ? p.linearRampToValueAtTime(val, t) : p.exponentialRampToValueAtTime(Math.max(1e-4, val), t); };
    const src = sec => { const s = ctx.createBufferSource(); s.buffer = noise(ctx, r, sec); return s; }, osc = (type, f) => { const o = ctx.createOscillator(); o.type = type; o.frequency.value = f; return o; }, gain = v0 => { const g = ctx.createGain(); g.gain.value = v0; return g; }, flt = (type, f, q) => { const b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q || .7; return b; };
    const pan = p => { const s = ctx.createStereoPanner(); s.pan.value = p; return s; };
    switch (kind) {
      case 'whoosh': case 'swish': { const n = src(len), f = flt('bandpass', 300, 1.2 + r() * 2), g = gain(0), p = pan(0), peak = len * (.45 + r() * .2); env(f.frequency, [[0, 200 + r() * 200], [peak, 1800 + r() * 2500], [len, 300]]); env(g.gain, [[0, .0001], [peak, kind === 'swish' ? .7 : .9], [len, .0001]]); env(p.pan, [[0, -.7, 1], [len, .7, 1]]); n.connect(f); f.connect(g); g.connect(p); p.connect(out); n.start(); break; }
      case 'impact': { const o = osc('sine', 120 + r() * 60), g = gain(0); env(o.frequency, [[0, 160 + r() * 80], [len * .6, 38]]); env(g.gain, [[0, 1], [len, .0001]]); o.connect(g); g.connect(out); o.start();
        const n = src(.4), f = flt('lowpass', 2500 + r() * 3000), gn = gain(0); env(gn.gain, [[0, .8], [.35, .0001]]); n.connect(f); f.connect(gn); gn.connect(out); n.start();
        const tail = src(len), tf = flt('lowpass', 600), tg = gain(0); env(tg.gain, [[0, .25], [len, .0001]]); tail.connect(tf); tf.connect(tg); tg.connect(out); tail.start(); break; }
      case 'riser': case 'reverse': { const n = src(len), f = flt(kind === 'riser' ? 'highpass' : 'bandpass', 200, 1), g = gain(0); env(f.frequency, [[0, 200], [len * .98, kind === 'riser' ? 6000 + r() * 4000 : 4000]]); env(g.gain, [[0, .0001], [len * .97, .9], [len, .0001, 1]]); n.connect(f); f.connect(g); g.connect(out); n.start();
        if (kind === 'riser') { const o = osc('sawtooth', 110), og = gain(0), of = flt('lowpass', 1200); env(o.frequency, [[0, 110 + r() * 60], [len, 880 + r() * 300]]); env(og.gain, [[0, .0001], [len * .97, .18], [len, .0001, 1]]); o.connect(of); of.connect(og); og.connect(out); o.start(); } break; }
      case 'downer': { const n = src(len), f = flt('lowpass', 8000), g = gain(0); env(f.frequency, [[0, 7000], [len, 150]]); env(g.gain, [[0, .9], [len, .0001]]); n.connect(f); f.connect(g); g.connect(out); n.start(); const o = osc('sine', 300), og = gain(0); env(o.frequency, [[0, 400 + r() * 200], [len, 40]]); env(og.gain, [[0, .5], [len, .0001]]); o.connect(og); og.connect(out); o.start(); break; }
      case 'glitch': { const steps = 8 + Math.floor(r() * 10); for (let k = 0; k < steps; k++) { const t0 = k / steps * len, d = len / steps * (.3 + r() * .6), o = osc(r() > .5 ? 'square' : 'sawtooth', 80 + r() * 1800), g = gain(0); g.gain.setValueAtTime(r() > .25 ? .25 : 0, t0); g.gain.setValueAtTime(0, t0 + d); o.connect(g); g.connect(out); o.start(t0); o.stop(t0 + d + .01); } break; }
      case 'click': { const n = src(.05), f = flt('highpass', 2000 + r() * 4000), g = gain(0); env(g.gain, [[0, 1], [.03 + r() * .03, .0001]]); n.connect(f); f.connect(g); g.connect(out); n.start(); break; }
      case 'pop': { const o = osc('sine', 400), g = gain(0); env(o.frequency, [[0, 300 + r() * 300], [.08, 900 + r() * 500]]); env(g.gain, [[0, .9], [.18, .0001]]); o.connect(g); g.connect(out); o.start(); break; }
      case 'bass': { const o = osc('sine', 90), g = gain(0); env(o.frequency, [[0, 110 + r() * 40], [len * .8, 32 + r() * 10]]); env(g.gain, [[0, .0001], [.02, 1], [len, .0001]]); const ws = ctx.createWaveShaper(), cu = new Float32Array(1024); for (let i = 0; i < 1024; i++) { const x = i / 512 - 1; cu[i] = Math.tanh(x * (1.5 + r() * 2)); } ws.curve = cu; o.connect(ws); ws.connect(g); g.connect(out); o.start(); break; }
      case 'shutter': { for (const t0 of [0, .09 + r() * .05]) { const n = src(.06), f = flt('bandpass', 2500 + r() * 2000, 2), g = gain(0); g.gain.setValueAtTime(0, 0); g.gain.setValueAtTime(.9, t0); g.gain.exponentialRampToValueAtTime(.0001, t0 + .05); n.connect(f); f.connect(g); g.connect(out); n.start(t0); } break; }
      case 'ding': { const f0 = [880, 988, 1047, 1175, 1319, 784][v % 6]; for (const [m, a] of [[1, .5], [2.01, .2], [3.02, .08]]) { const o = osc('sine', f0 * m), g = gain(0); env(g.gain, [[0, .0001], [.005, a], [len, .0001]]); o.connect(g); g.connect(out); o.start(); } break; }
      case 'heart': { for (const t0 of [0, .28, .8, 1.08]) { if (t0 > len - .2) break; const o = osc('sine', 60 + r() * 10), g = gain(0); g.gain.setValueAtTime(0, 0); g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(.9, t0 + .02); g.gain.exponentialRampToValueAtTime(.0001, t0 + .22); o.connect(g); g.connect(out); o.start(t0); o.stop(t0 + .3); } break; }
    }
    let buf = await ctx.startRendering();
    if (kind === 'reverse') { for (let c = 0; c < buf.numberOfChannels; c++) buf.getChannelData(c).reverse(); }
    // normalise to −1 dBFS peak
    let pk = 0; for (let c = 0; c < buf.numberOfChannels; c++) { const d = buf.getChannelData(c); for (let i = 0; i < d.length; i++) pk = Math.max(pk, Math.abs(d[i])); } if (pk > 0) { const k = .89 / pk; for (let c = 0; c < buf.numberOfChannels; c++) { const d = buf.getChannelData(c); for (let i = 0; i < d.length; i++) d[i] *= k; } }
    return buf;
  }
  const cache = new Map();
  async function get(kind, v) { const k = kind + v; if (!cache.has(k)) cache.set(k, await render(kind, v)); return cache.get(k); }
  let ac = null, playing = null;
  async function preview(kind, v) { const b = await get(kind, v); ac = ac || new AudioContext(); if (playing) try { playing.stop(); } catch (e) { } const s = ac.createBufferSource(); s.buffer = b; s.connect(ac.destination); s.start(); playing = s; return b; }
  async function add(kind, v, at = T) {
    const b = await get(kind, v), name = `${KINDS[kind][0]} ${v + 1}`, m = await importFile(new File([Music.wav16(b)], name + ' (NEXORA SFX).wav', { type: 'audio/wav' })); if (!m) throw new Error('Could not add the sound.');
    const L = mkLayer('audio', { name, media: m.id, start: +at.toFixed(3), dur: +(b.length / b.sampleRate).toFixed(3) }); P.layers.push(L); if (L.start + L.dur > P.dur) P.dur = Math.ceil(L.start + L.dur); selId = L.id; commit(); structChanged(); if (typeof uiMedia === 'function') uiMedia(); toast(name + ' added at the playhead'); return L;
  }
  function wave(cv, b) { const x = cv.getContext('2d'), d = b.getChannelData(0), W = cv.width, H = cv.height; x.clearRect(0, 0, W, H); x.fillStyle = '#6cc4ff'; for (let i = 0; i < W; i++) { let m = 0; const a = Math.floor(i / W * d.length), e = Math.floor((i + 1) / W * d.length); for (let j = a; j < e; j++) m = Math.max(m, Math.abs(d[j])); const h = Math.max(1, m * H * .9); x.fillRect(i, (H - h) / 2, 1, h); } }
  function open() {
    let cat = 'whoosh'; const cats = el('div', { class: 'lib2-cats' }), grid = el('div', { class: 'lib2' });
    const draw = () => { cats.innerHTML = ''; for (const [k, [n]] of Object.entries(KINDS)) cats.append(el('button', { class: k === cat ? 'on' : '', onclick: () => { cat = k; draw(); } }, n)); grid.innerHTML = '';
      for (let v = 0; v < VARS; v++) { const cv = el('canvas', { width: 120, height: 42 }), it = el('div', { class: 'it', title: 'Click to hear · double-click to add at the playhead', onclick: () => preview(cat, v), ondblclick: () => add(cat, v).catch(e => toast(e.message)) }, cv, el('b', {}, `${KINDS[cat][0]} ${v + 1}`), el('small', {}, KINDS[cat][1]),
        el('button', { class: 'ibtn', onclick: e => { e.stopPropagation(); add(cat, v).catch(er => toast(er.message)); } }, 'Add')); grid.append(it); const kk = cat; get(kk, v).then(b => { if (cat === kk) wave(cv, b); }); } };
    draw(); showModal('Sound effects', el('div', { style: 'width:min(760px,80vw)' }, el('p', { class: 'dim' }, 'Original sounds made on your computer: free to use in anything you publish. Click to hear, Add puts it at the playhead.'), cats, grid), [['Close', closeModal, true]]);
  }
  return { KINDS, VARS, render, get, preview, add, open };
})();

const Titles = (() => {
  const A = (preset, o) => Object.assign({ preset, by: 'char', stagger: .035, dur: .5, out: true, ease: 'out' }, o || {});
  // [name, text, text style, animation, extra]
  const PRESETS = [
    ['Slam', 'BIG NEWS', { size: 150, weight: '900' }, A('pop', { by: 'word', stagger: .12, dur: .35 })],
    ['Rise', 'Your title here', { size: 110, weight: '800' }, A('slide-up', { stagger: .03, ease: 'back' })],
    ['Typewriter', 'Once upon a time…', { size: 72, weight: '500', font: 'Consolas' }, A('typewriter', { stagger: .06, dur: .01, out: false })],
    ['Spaced out', 'C I N E M A', { size: 70, weight: '300', spacing: 24 }, A('tracking', { stagger: .02, dur: .9 })],
    ['Dream blur', 'remember this', { size: 100, weight: '700', shadow: true, shBlur: 30, shColor: '#6cc4ff', shX: 0, shY: 0 }, A('blur', { stagger: .05, dur: .8 })],
    ['Glow sign', 'OPEN LATE', { size: 120, weight: '800', color: '#e9f6ff', shadow: true, shBlur: 40, shColor: '#3b9bff', shX: 0, shY: 0 }, A('flicker', { stagger: .05, dur: .6 })],
    ['Wave', 'good vibes only', { size: 96, weight: '800' }, A('wave', { stagger: .02, dur: .4, out: false })],
    ['Spin in', 'LEVEL UP', { size: 130, weight: '900' }, A('rotate', { stagger: .05, dur: .5, ease: 'back' })],
    ['Outline', 'NO LIMITS', { size: 140, weight: '900', color: '#00000000', stroke: '#ffffff', strokeW: 4 }, A('fade', { stagger: .04 })],
    ['Hard outline', 'GAME OVER', { size: 130, weight: '900', stroke: '#000000', strokeW: 8 }, A('pop', { by: 'word', stagger: .15, dur: .3 })],
    ['Word by word', 'one word at a time', { size: 90, weight: '700' }, A('fade', { by: 'word', stagger: .25, dur: .4 })],
    ['Drop in', 'INCOMING', { size: 130, weight: '900' }, A('slide-down', { stagger: .04, ease: 'back' })],
    ['Lower third', 'Alex Morgan\nCreator', { size: 52, weight: '700', align: 'left', bgOn: true, bg: '#0b1a2b', bgPad: 18, lineH: 1.25 }, A('slide-up', { by: 'line', stagger: .15, dur: .45 }), { x: .26, y: .82 }],
    ['Subscribe', 'SUBSCRIBE', { size: 80, weight: '800', bgOn: true, bg: '#3b9bff', bgPad: 22, color: '#ffffff' }, A('pop', { by: 'line', dur: .4 }), { y: .82 }],
    ['Chapter', 'CHAPTER ONE', { size: 64, weight: '600', spacing: 14, color: '#cfe9ff' }, A('tracking', { stagger: .02, dur: 1 })],
    ['Quote', '"Make it simple,\nbut significant."', { size: 76, weight: '400', italic: true, lineH: 1.3 }, A('fade', { by: 'line', stagger: .5, dur: .9 })],
    ['Countdown', '3  2  1', { size: 200, weight: '900' }, A('pop', { by: 'word', stagger: .7, dur: .25, out: false })],
    ['Boxed', 'BREAKING', { size: 100, weight: '900', bgOn: true, bg: '#ffffff', color: '#03070b', bgPad: 18 }, A('slide-up', { by: 'line', dur: .35, ease: 'back' })],
    ['Soft fade', 'the end', { size: 110, weight: '300' }, A('fade', { stagger: .08, dur: 1.2 })],
    ['Glitch in', 'SYSTEM ERROR', { size: 120, weight: '900', shadow: true, shBlur: 0, shColor: '#3b9bff', shX: 6, shY: 0 }, A('flicker', { stagger: .03, dur: .35 })]
  ];
  function make(i, o = {}) {
    const [name, str, style, anim, extra] = PRESETS[i], L = mkLayer('text', { name: 'Title · ' + name, start: o.start ?? T, dur: o.dur || 4 });
    Object.assign(L.text, { str, font: 'Segoe UI', color: '#ffffff' }, style); L.text.anim = JSON.parse(JSON.stringify(anim)); const ex = extra || {}; L.tr.x = P.w * (ex.x ?? .5); L.tr.y = P.h * (ex.y ?? .5);
    const k = Math.min(P.w / 1920, P.h / 1080) || 1; L.text.size = Math.round(L.text.size * Math.max(.5, k)); return L;
  }
  function add(i) { const L = make(i); P.layers.push(L); if (L.start + L.dur > P.dur) P.dur = Math.ceil(L.start + L.dur); selId = L.id; commit(); structChanged(); requestRender(); toast(PRESETS[i][0] + ' title added: double-click the text in the viewer to change it'); return L; }
  function open() {
    const grid = el('div', { class: 'lib2', style: 'grid-template-columns:repeat(auto-fill,minmax(160px,1fr))' }), cards = [];
    PRESETS.forEach((p, i) => { const cv = el('canvas', { width: 320, height: 180 }); cards.push({ cv, L: (() => { const s = P; return make(i, { start: 0, dur: 3 }); })() }); grid.append(el('div', { class: 'it', title: 'Double-click or Add to put it at the playhead', ondblclick: () => { closeModal(); add(i); } }, cv, el('b', {}, p[0]), el('button', { class: 'ibtn', onclick: () => { closeModal(); add(i); } }, 'Add'))); });
    cards.forEach(c => c.cv.style.height = 'auto');
    const t0 = performance.now(); let raf = 0;
    const tick = () => { if (!grid.isConnected) return; const t = ((performance.now() - t0) / 1000) % 3.2; for (const { cv, L } of cards) { const x = cv.getContext('2d'); x.fillStyle = '#05080b'; x.fillRect(0, 0, cv.width, cv.height); try { const r = textCanvas(L, Math.min(t, 2.99)); if (r && r.src) { const k = Math.min(cv.width * .9 / r.w, cv.height * .8 / r.h, cv.width / P.w * 1.6); const px = L.tr.x / P.w * cv.width, py = L.tr.y / P.h * cv.height; x.drawImage(r.src, px - r.w * k / 2, py - r.h * k / 2, r.w * k, r.h * k); } } catch (e) { } } raf = requestAnimationFrame(tick); };
    showModal('Titles', el('div', { style: 'width:min(860px,84vw);max-height:66vh;overflow:auto' }, el('p', { class: 'dim' }, 'Animated titles made of normal text layers: change the words, font, colours and timing afterwards.'), grid), [['Close', () => { cancelAnimationFrame(raf); closeModal(); }, true]]); tick();
  }
  return { PRESETS, make, add, open };
})();
// timeline toolbar buttons
setTimeout(() => { const ref = document.getElementById('tSplit'); if (!ref || document.getElementById('tSfx')) return; ref.before(el('button', { id: 'tTitles', class: 'ibtn', title: 'Animated title presets', onclick: () => Titles.open() }, Icon('text', 14), 'Titles'), el('button', { id: 'tSfx', class: 'ibtn', title: 'Sound effects library', onclick: () => SFX.open() }, Icon('music', 14), 'SFX')); }, 0);
