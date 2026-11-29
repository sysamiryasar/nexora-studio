'use strict';
/* ====================== NEXORA auto-edit, velocity presets, text-based editing ======================
   Auto-edit to music — right-click a music clip › Auto-edit to music. NEXORA finds the beat and how loud each part of
     the song is, then cuts the video clips on the timeline to it: a new shot every 2 beats (every beat where the
     song is loud), the loudest moments of each clip on the loudest parts of the song, the rest in order. The video
     clips are muted (the song is the sound). Undo puts the timeline back.
   Velocity presets — right-click a clip › Velocity: Velocity, Aura, Phonk, Smooth. Ordinary keyframes and effects
     timed to the beat grid (or markers, or every half second): zoom punches, flashes, shake, glow, colour split,
     and for Velocity a Montage speed ramp. Everything stays editable.
   Edit by text — right-click a clip with speech › Edit by text. Whisper transcribes it on this computer (words with
     timing); click words to strike them, Mark fillers / Mark pauses strike "um", "uh" … and long gaps, and Apply
     cuts those parts out of the clip and closes the gaps (later clips and markers move too). */
const AutoEdit = (() => {
  const isVid = l => l.type === 'video' && media[l.media];
  /** beats in timeline seconds for the music clip, with a loudness value (dB) for each */
  async function analyse(M) {
    const r = await Analysis.beats(M), env = await Analysis.envelope(M, .1), lv = t => { let m = -90; for (const p of env) if (p.t >= t - .05 && p.t < t + .35) m = Math.max(m, p.db); return m; };
    return { bpm: r.bpm, beats: r.beats.filter(t => t >= M.start - 1e-6 && t < M.start + M.dur - .05).map(t => ({ t, db: lv(t) })) };
  }
  /** pure planner: slots [{a, b, hot}] from beats; every 2 beats, every beat when the song is in its loudest third */
  function slots(beats, end, o = {}) {
    if (!beats.length) return []; const dbs = beats.map(b => b.db).sort((x, y) => x - y), hotAt = dbs[dbs.length - 1] - dbs[0] < 6 ? Infinity : dbs[Math.floor(dbs.length * .66)] - 3, every = o.every || 2, out = []; let i = 0;
    while (i < beats.length) { const hot = beats[i].db >= hotAt && o.fast !== false, n = hot ? 1 : every, a = beats[i].t, b = i + n < beats.length ? beats[i + n].t : end; if (b - a > .08) out.push({ a, b, hot }); i += n; }
    return out;
  }
  async function build(M, o = {}) {
    if (!M || !media[M.media]) throw new Error('Right-click the music clip.');
    const src = (o.clips || P.layers.filter(l => isVid(l) && l !== M)); if (!src.length) throw new Error('Put some video clips on the timeline first: they are the material.');
    const an = await analyse(M), sl = slots(an.beats, M.start + M.dur, o); if (!sl.length) throw new Error('No beat found in this music.');
    // the loudest moments of each clip (in source seconds) go to the hot slots; the rest plays in order
    const hi = new Map(); for (const L of src) { let h = []; try { h = (await Analysis.loudMoments(L, 6)).sort((p, q) => q.db - p.db).map(x => L.srcIn + (x.t - L.start) * L.speed); } catch (e) { } hi.set(L, h); }
    const pos = new Map(src.map(L => [L, L.srcIn])), parts = []; let k = 0;
    for (const s of sl) {
      const len = s.b - s.a; let L = null, at = 0;
      for (let tries = 0; tries < src.length && !L; tries++) { const C = src[(k + tries) % src.length], m = media[C.media], end = Math.min(m.dur, C.srcIn + C.dur * C.speed) - .05, need = len * C.speed;
        const h = s.hot ? hi.get(C).find(x => x - need * .3 >= C.srcIn && x - need * .3 + need <= end) : null;
        if (h != null) { at = h - need * .3; hi.set(C, hi.get(C).filter(x => x !== h)); L = C; }
        else { let p = pos.get(C); if (p + need > end) p = C.srcIn; if (p + need <= end + 1e-6) { at = p; pos.set(C, p + need); L = C; } } }
      k++; if (!L) continue;
      const X = cloneLayer(L); X.start = +s.a.toFixed(4); X.dur = +len.toFixed(4); X.srcIn = +at.toFixed(4); X.kf = {}; X.muted = true; X.tin = { type: 'none', dur: .6 }; X.tout = { type: 'none', dur: .6 }; X.autoEdit = true; parts.push(X);
    }
    const at0 = Math.min(...src.map(l => P.layers.indexOf(l))); P.layers = P.layers.filter(l => !src.includes(l)); P.layers.splice(Math.max(0, Math.min(at0, P.layers.length)), 0, ...parts);
    P.beatGrid = { layer: M.id, src: an.beats.map(b => +(M.srcIn + (b.t - M.start) * (M.speed || 1)).toFixed(4)), bpm: an.bpm, snap: true };
    if (M.start + M.dur > P.dur) P.dur = Math.ceil(M.start + M.dur); selId = parts[0] ? parts[0].id : M.id; commit(); structChanged();
    toast(`Auto-edit: ${parts.length} shots from ${src.length} clip(s) at ${an.bpm} BPM. Undo puts the timeline back.`); return { parts, bpm: an.bpm, slots: sl };
  }
  return { analyse, slots, build };
})();

const Velocity = (() => {
  const PRESETS = { velocity: 'Velocity: speed ramp + zoom punch + flash', aura: 'Aura: glow, slow zoom, colour split + shake on the beat', phonk: 'Phonk: hard shake, flash and zoom on every beat', smooth: 'Smooth: slow push-in with motion blur' };
  /** beat times inside [a, b): beat grid, else markers, else every 0.5 s */
  function beatsIn(a, b) { let ts = typeof BeatGrid !== 'undefined' ? BeatGrid.times() : []; if (!ts.length) ts = (P.markers || []).slice(); if (!ts.length) { ts = []; for (let t = Math.ceil(a / .5) * .5; t < b; t += .5) ts.push(+t.toFixed(3)); } return ts.filter(t => t >= a - 1e-6 && t < b - .02).sort((x, y) => x - y); }
  const key = (L, k, t, v) => { (L.kf[k] = L.kf[k] || []).push({ t: +t.toFixed(4), v, e: 'linear' }); };
  const sortK = L => { for (const k in L.kf) L.kf[k].sort((a, b) => a.t - b.t); };
  function addFx(L, type, p) { const f = newFx(type); Object.assign(f.p, p || {}); L.fx.push(f); return f; }
  function pulse(L, k, beats, base, peak, len) { for (const b of beats) { const t = b - L.start; if (t < 0 || t > L.dur) continue; key(L, k, Math.max(0, t - .001), base); key(L, k, t, peak); key(L, k, Math.min(L.dur, t + len), base); } }
  function flash(beats, a, b, strength) { if (!beats.length) return null; const F = mkLayer('solid', { name: 'Flash', start: a, dur: b - a }); F.color = '#ffffff'; F.tr.op = 0; F.blend = 'screen';
    for (const t0 of beats) { const t = t0 - a; key(F, 'op', Math.max(0, t - .001), 0); key(F, 'op', t, strength); key(F, 'op', Math.min(b - a, t + .12), 0); } sortK(F); return F; }
  function apply(L, preset) {
    if (!L || !PRESETS[preset]) return null; let layers = [L]; const a = L.start, b = L.start + L.dur;
    if (preset === 'velocity' && (L.type === 'video' || L.type === 'audio') && typeof Ramp !== 'undefined') layers = Ramp.apply(L, 'montage') || [L];
    const s = layers[0].start, e = layers[layers.length - 1].start + layers[layers.length - 1].dur, beats = beatsIn(s, e), added = [];
    for (const X of layers) { const base = X.tr.s || 100;
      if (preset === 'velocity' || preset === 'phonk') { delete X.kf.s; pulse(X, 's', beats, base, base * (preset === 'phonk' ? 1.14 : 1.1), .16); }
      if (preset === 'phonk') { const f = addFx(X, 'shake', { amount: 0, speed: 24 }); pulse(X, 'fx.' + f.id + '.amount', beats, 0, 36, .2); }
      if (preset === 'aura') { addFx(X, 'glow', { radius: 26, amount: 60 }); const f = addFx(X, 'rgbsplit', { amount: 0 }); pulse(X, 'fx.' + f.id + '.amount', beats, 0, 14, .22); const sh = addFx(X, 'shake', { amount: 0, speed: 14 }); pulse(X, 'fx.' + sh.id + '.amount', beats.filter((_, i) => i % 2 === 0), 0, 12, .25); }
      if (preset === 'aura' || preset === 'smooth') { delete X.kf.s; key(X, 's', 0, base); key(X, 's', X.dur, base * (preset === 'smooth' ? 1.12 : 1.08)); }
      if (preset === 'smooth') addFx(X, 'motionblur', {});
      sortK(X); }
    if (preset === 'velocity' || preset === 'phonk') { const F = flash(preset === 'phonk' ? beats : beats.filter((_, i) => i % 2 === 0), s, e, preset === 'phonk' ? 70 : 55); if (F) { P.layers.splice(P.layers.indexOf(layers[layers.length - 1]) + 1, 0, F); added.push(F); } }
    commit(); structChanged(); requestRender(); toast(`${PRESETS[preset].split(':')[0]} on ${beats.length} beats` + (beats.length && !(typeof BeatGrid !== 'undefined' && BeatGrid.times().length) ? ' (tip: Beat grid on the music times it to the song)' : '')); return { layers, added, beats };
  }
  return { PRESETS, beatsIn, apply };
})();

const TextEdit = (() => {
  const FILLERS = /^(um+|uh+|uhm+|erm+|er|ah+|hmm+|mm+|eh)[.,!?]*$/i;
  /** words of clip L: [{ text, t0, t1 }] in SOURCE seconds (cached on the clip) */
  async function transcribe(L, pm) {
    const m = media[L.media]; if (!m || !m.blob) throw new Error('This clip has no sound.');
    if (L.transcript && L.transcript.media === L.media) return L.transcript.words;
    pm && pm.set('Decoding audio…', 4); const ab = await new OfflineAudioContext(1, 1, 16000).decodeAudioData(await m.blob.arrayBuffer()), all = ab.getChannelData(0);
    const a = Math.max(0, L.srcIn), audio = all.slice(Math.floor(a * 16000), Math.min(all.length, Math.floor((L.srcIn + L.dur * L.speed) * 16000)));
    pm && pm.set('Loading speech model…', 8); const tf = await loadTF(), asr = await tf.pipeline('automatic-speech-recognition', 'Xenova/whisper-tiny.en', { progress_callback: pm ? progressCb(pm, 'Edit by text') : undefined });
    pm && pm.set('Transcribing…', 50); const base = { chunk_length_s: 30, stride_length_s: 5 }; let words = null;
    try { const w = await asr(audio, Object.assign({}, base, { return_timestamps: 'word' })); words = (w.chunks || []).filter(c => c.text && c.text.trim() && c.timestamp).map(c => ({ text: c.text.trim(), t0: a + (c.timestamp[0] || 0), t1: a + (c.timestamp[1] == null ? (c.timestamp[0] || 0) + .3 : c.timestamp[1]) })); } catch (e) { words = null; }
    if (!words || !words.length) { const out = await asr(audio, Object.assign({}, base, { return_timestamps: true })); words = Social.fromChunks((out.chunks || []).filter(c => c.text && c.text.trim())).map(w => ({ text: w.text, t0: a + w.t0, t1: a + w.t1 })); }
    L.transcript = { media: L.media, words }; return words;
  }
  /** tokens: words plus pauses longer than minPause between them */
  function tokens(words, minPause = .6) { const out = []; words.forEach((w, i) => { if (i && w.t0 - words[i - 1].t1 >= minPause) out.push({ pause: true, t0: words[i - 1].t1, t1: w.t0, text: `[${(w.t0 - words[i - 1].t1).toFixed(1)} s]` }); out.push(Object.assign({}, w)); }); return out; }
  const markFillers = toks => { let n = 0; for (const t of toks) if (!t.pause && FILLERS.test(t.text)) { t.cut = true; n++; } return n; };
  const markPauses = toks => { let n = 0; for (const t of toks) if (t.pause) { t.cut = true; n++; } return n; };
  /** source spans to remove → merged, kept inside the clip; a pause keeps 0.15 s on each side so speech is not clipped */
  function spans(toks) { const out = []; for (const t of toks) if (t.cut) { const pad = t.pause ? .15 : 0; let a = t.t0 + pad, b = t.t1 - pad; if (b - a > .03) out.push([a, b]); } out.sort((x, y) => x[0] - y[0]); const m = []; for (const s of out) { const l = m[m.length - 1]; if (l && s[0] <= l[1] + .05) l[1] = Math.max(l[1], s[1]); else m.push(s.slice()); } return m; }
  /** cut source spans out of L and ripple everything after it */
  function cut(L, srcSpans) {
    const sp = L.speed || 1, tl = srcSpans.map(([a, b]) => [L.start + (a - L.srcIn) / sp, L.start + (b - L.srcIn) / sp]).map(([a, b]) => [Math.max(L.start, a), Math.min(L.start + L.dur, b)]).filter(([a, b]) => b - a > .02);
    if (!tl.length) return { removed: 0, parts: [L] };
    const end0 = L.start + L.dur, keep = []; let cur = L.start; for (const [a, b] of tl) { if (a > cur + .03) keep.push([cur, a]); cur = Math.max(cur, b); } if (end0 > cur + .03) keep.push([cur, end0]);
    const i = P.layers.indexOf(L), parts = []; let at = L.start;
    for (const [a, b] of keep) { const C = cloneLayer(L); C.srcIn = L.srcIn + (a - L.start) * sp; C.start = +at.toFixed(4); C.dur = +(b - a).toFixed(4); for (const k in C.kf) C.kf[k] = C.kf[k].map(f => Object.assign({}, f, { t: f.t - (a - L.start) })); if (parts.length) C.tin = { type: 'none', dur: .6 }; if (parts.length < keep.length - 1) C.tout = { type: 'none', dur: .6 }; parts.push(C); at += b - a; }
    const removed = +(L.dur - (at - L.start)).toFixed(4); P.layers.splice(i, 1, ...parts);
    // timeline time → time after the cuts
    const shift = t => { let d = 0; for (const [a, b] of tl) { if (t >= b) d += b - a; else if (t > a) d += t - a; } return t - d; };
    for (const X of P.layers) if (!parts.includes(X) && X.start >= end0 - 1e-4) X.start = +(X.start - removed).toFixed(4);
    Markers.mapTimes(m => m >= end0 - 1e-4 ? m - removed : m > L.start ? shift(m) : m);
    selId = parts[0] ? parts[0].id : null; commit(); structChanged(); return { removed, parts };
  }
  async function open(L) {
    if (!L || (L.type !== 'video' && L.type !== 'audio')) return toast('Right-click a clip with speech.');
    let words; const pm = progressModal('Edit by text'); try { words = await transcribe(L, pm); } catch (e) { toast('Transcription failed: ' + (e.message || e)); return; } finally { closeModal(); }
    if (!words.length) return toast('No speech found in this clip.');
    const toks = tokens(words), box = el('div', { class: 'te-text' }), info = el('div', { class: 'dim te-info' }); let last = null;
    const draw = () => { box.innerHTML = ''; toks.forEach((t, i) => box.append(el('span', { class: 'te-w' + (t.pause ? ' pause' : '') + (t.cut ? ' cut' : ''), title: tcFull(L.start + (t.t0 - L.srcIn) / L.speed), onclick: e => { if (e.shiftKey && last != null) { const [x, y] = [Math.min(last, i), Math.max(last, i)], v = !toks[i].cut; for (let k = x; k <= y; k++) toks[k].cut = v; } else { t.cut = !t.cut; seek(L.start + (t.t0 - L.srcIn) / L.speed); } last = i; draw(); } }, t.text), ' '));
      const s = spans(toks), sec = s.reduce((a, [x, y]) => a + (y - x), 0) / (L.speed || 1); info.textContent = `${words.length} words · ${toks.filter(t => t.cut).length} struck · removes ${sec.toFixed(1)} s. Click a word to strike it (Shift+click strikes a range); click again to keep it.`; };
    draw();
    showModal('Edit by text · ' + L.name, el('div', { class: 'te' }, info, box), [
      ['Mark fillers', () => { toast(markFillers(toks) + ' filler words struck'); draw(); }], ['Mark pauses', () => { toast(markPauses(toks) + ' pauses struck'); draw(); }], ['Clear', () => { toks.forEach(t => t.cut = false); draw(); }],
      ['Copy transcript', () => navigator.clipboard.writeText(words.map(w => w.text).join(' ')).then(() => toast('Transcript copied'))],
      ['Apply cuts', () => { const s = spans(toks); if (!s.length) return toast('Strike some words or pauses first.'); closeModal(); const r = cut(L, s); toast(`Removed ${r.removed.toFixed(1)} s in ${s.length} cut(s). Undo puts it back.`); }, true]]);
  }
  return { FILLERS, transcribe, tokens, markFillers, markPauses, spans, cut, open };
})();
