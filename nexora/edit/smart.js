'use strict';
/* ====================== NEXORA smart tools ======================
   Follow subject — right-click a video clip › Follow subject: for a clip wider than the frame (a 16:9 shot in a 9:16
     edit), NEXORA finds the person in a frame every half second (the on-device MODNet matte; where there is no
     person, the part of the picture that moves) and writes smoothed X keyframes so they stay in frame. The frame is
     always covered: the clip never slides past its edge.
   Pin text — right-click a video clip › Pin text to a moving point: a new title, then click the thing it should
     follow; the motion tracker moves the title with it.
   Replace sky — right-click a clip › Replace sky: the Sky Key effect cuts out bright, blue or white sky that touches
     the top of the frame (per column, so a roof or a tree stops it) and a new sky layer goes underneath. Works best
     with clear or evenly overcast skies; adjust Tolerance and Softness in the Inspector.
   Duck under speech — right-click a music clip › Duck under speech: the voice clip is transcribed (Edit by text) and
     the music goes down only while words are spoken, as ordinary volume keyframes.
   Match all shots — right-click a clip › Match all shots to this one: every other picture clip gets a primary grade
     that matches this shot's brightness range and colour (Color page › Match still, for the whole timeline). */
const Smart = (() => {
  /* ---------- follow subject ---------- */
  /** centre of the subject in a canvas: matte centroid, or motion centroid against prev; null if nothing found */
  async function subjectX(cv, prev) {
    let best = null;
    try { const m = await matteFor(cv), d = m.getContext('2d').getImageData(0, 0, m.width, m.height).data; let s = 0, sx = 0; for (let y = 0; y < m.height; y++) for (let x = 0; x < m.width; x++) { const a = d[(y * m.width + x) * 4 + 3] / 255, w = a * a; s += w; sx += w * x; }
      if (s > m.width * m.height * .02) best = { x: sx / s / m.width, how: 'person' }; } catch (e) { }
    if (!best && prev) { const a = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data, b = prev.getContext('2d').getImageData(0, 0, cv.width, cv.height).data; let s = 0, sx = 0;
      for (let i = 0, p = 0; i < a.length; i += 4, p++) { const v = Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]); if (v > 40) { s += v; sx += v * (p % cv.width); } } if (s > 0) best = { x: sx / s / cv.width, how: 'motion' }; }
    return best;
  }
  /** pure: subject positions (0…1 across the source) → X keyframes for clip L in a frame W wide */
  function followKeys(L, pts, W, o = {}) {
    const m = media[L.media], dw = (m ? m.w : W) * (L.tr.s / 100) * (L.tr.sx / 100), slack = Math.max(0, (dw - W) / 2), sm = o.smooth == null ? 2 : o.smooth;
    const xs = pts.map(p => p.x == null ? null : W / 2 - (p.x - .5) * dw); for (let i = 0; i < xs.length; i++) if (xs[i] == null) xs[i] = i ? xs[i - 1] : W / 2;
    const avg = xs.map((_, i) => { let s = 0, n = 0; for (let k = Math.max(0, i - sm); k <= Math.min(xs.length - 1, i + sm); k++) { s += xs[k]; n++; } return s / n; });
    return pts.map((p, i) => ({ t: +p.t.toFixed(3), v: +clamp(avg[i], W / 2 - slack, W / 2 + slack).toFixed(2), e: 'linear' }));
  }
  async function follow(L, o = {}) {
    if (!L || L.type !== 'video' || !media[L.media]) throw new Error('Right-click a video clip.'); const m = media[L.media], e = getEl(L); if (!e) throw new Error('The video is not ready yet.');
    const dw = m.w * L.tr.s / 100 * L.tr.sx / 100; if (dw <= P.w + 2) throw new Error('This clip is not wider than the frame, so there is nothing to follow. (Make a 9:16 version first.)');
    const step = o.step || .5, w = 256, h = Math.max(2, Math.round(256 * m.h / m.w)), pts = []; let prev = null, how = { person: 0, motion: 0 }; const pm = o.quiet ? null : progressModal('Follow subject'); offlineBusy = true;
    try { for (let t = 0; t <= L.dur + 1e-6; t += step) { pm && pm.set(`Finding the subject… ${Math.round(t / L.dur * 100)} %`, t / L.dur * 100); await seekEl(e, L.srcIn + t * L.speed); const c = mkCanvas(w, h); c.getContext('2d').drawImage(e, 0, 0, w, h); const s = await subjectX(c, prev); if (s) how[s.how]++; pts.push({ t: Math.min(t, L.dur), x: s ? s.x : null }); prev = c; } }
    finally { offlineBusy = false; if (pm) closeModal(); }
    L.kf.x = followKeys(L, pts, P.w, o); L.open = true; commit(); structChanged(); requestRender();
    toast(`Following the subject: ${L.kf.x.length} keyframes (${how.person} person, ${how.motion} motion)`); return L.kf.x;
  }
  /* ---------- pin text ---------- */
  function pinText(L) {
    if (!L || L.type !== 'video') return toast('Right-click a video clip.');
    const X = mkLayer('text', { name: 'Pinned text', start: L.start, dur: L.dur }); X.text.str = 'Text'; X.text.size = 64; X.text.weight = '800'; P.layers.splice(P.layers.indexOf(L) + 1, 0, X); commit(); structChanged();
    trackArm = { L, mode: 'attach', target: X.id, r: 16 }; seek(Math.max(L.start, Math.min(T, L.start + L.dur - .05))); toast('Now click the thing the text should follow in the viewer.'); return X;
  }
  /* ---------- sky key ---------- */
  if (typeof FX !== 'undefined') FX.skykey = { name: 'Sky Key', cat: 'Keying', params: [{ k: 'tol', label: 'Tolerance', type: 'num', min: 0, max: 100, def: 45, step: 1, unit: '%' }, { k: 'soft', label: 'Softness', type: 'num', min: 0, max: 100, def: 30, step: 1, unit: '%' }, { k: 'reach', label: 'Reach down', type: 'num', min: 10, max: 100, def: 70, step: 1, unit: '%' }],
    px(ctx, cv, p) { pix(ctx, cv, (d, W, H) => skyMask(d, W, H, p)); } };
  /** in place on RGBA data: sky pixels (bright, blue or white, connected to the top of their column) become transparent */
  function skyMask(d, W, H, p) {
    const tol = (p.tol ?? 45) / 100, soft = Math.max(1, Math.round(H * (p.soft ?? 30) / 100 * .08)), reach = Math.round(H * (p.reach ?? 70) / 100);
    const sky = i => { const r = d[i], g = d[i + 1], b = d[i + 2], mx = Math.max(r, g, b), mn = Math.min(r, g, b), lum = (r * .299 + g * .587 + b * .114) / 255, blue = (b - r) / 255;
      return lum > .75 - tol * .35 && (blue > .08 - tol * .1 || (mx - mn) < 30 + tol * 30); };
    for (let x = 0; x < W; x++) { let y = 0, miss = 0, edge = 0;
      for (; y < reach; y++) { if (sky((y * W + x) * 4)) { miss = 0; edge = y; } else if (++miss > 2) break; }
      for (let k = 0; k <= edge + soft && k < H; k++) { const i = (k * W + x) * 4, a = k <= edge - soft ? 0 : clamp((k - (edge - soft)) / (2 * soft), 0, 1); d[i + 3] = Math.round(d[i + 3] * a); } }
  }
  function replaceSky(L, o = {}) {
    if (!L || !L.fx) return null; const f = newFx('skykey'); L.fx.push(f);
    const S = mkLayer('solid', { name: 'New sky', start: L.start, dur: L.dur }); S.color = o.color || '#4a9bd6'; const G = newFx('vignette'); G.p.amount = 35; S.fx.push(G);
    P.layers.splice(P.layers.indexOf(L), 0, S); selId = L.id; commit(); structChanged(); requestRender();
    toast('Sky Key added; a blue sky layer is underneath. Swap it for any image or video (drag one under the clip), and tune Tolerance in the Inspector.'); return { fx: f, sky: S };
  }
  /* ---------- duck under speech ---------- */
  /** pure: word timings (timeline seconds) → spans of speech, joining gaps shorter than `join` */
  function speechSpans(words, join = .4) { const out = []; for (const w of words) { const l = out[out.length - 1]; if (l && w.t0 - l[1] <= join) l[1] = Math.max(l[1], w.t1); else out.push([w.t0, w.t1]); } return out; }
  async function duckUnderSpeech(M, V, o = {}) {
    if (!M) throw new Error('Right-click the music clip.'); V = V || P.layers.find(l => l !== M && (l.type === 'video' || l.type === 'audio') && !l.muted && media[l.media] && l.start < M.start + M.dur && l.start + l.dur > M.start);
    if (!V) throw new Error('There is no voice clip under this music.');
    const words = (await TextEdit.transcribe(V)).map(w => ({ t0: V.start + (w.t0 - V.srcIn) / V.speed, t1: V.start + (w.t1 - V.srcIn) / V.speed }));
    const sp = speechSpans(words, o.join), base = M.vol ?? 100, low = +(base * Math.pow(10, -(o.db ?? 14) / 20)).toFixed(1), f = o.fade ?? .2, keys = [];
    const push = (t, v) => { const lt = +(t - M.start).toFixed(4); if (lt >= 0 && lt <= M.dur) keys.push({ t: lt, v, e: 'linear' }); };
    push(M.start, base); for (const [a, b] of sp) { push(a - f, base); push(a, low); push(b, low); push(b + f, base); }
    keys.sort((a, b) => a.t - b.t); M.kf.vol = keys; commit(); structChanged(); toast(`Music ducks under ${sp.length} stretch(es) of speech`); return { spans: sp, keys };
  }
  /* ---------- match all shots ---------- */
  async function settle() { await Promise.all(collectMedia(P.layers, T, []).filter(a => a.L.type === 'video').map(a => { const e = getEl(a.L); return e ? seekEl(e, a.L.srcIn + (a.t - a.L.start) * a.L.speed) : null; })); }
  async function matchAll(ref, o = {}) {
    const pic = l => ['video', 'image'].includes(l.type) || (o.any && ['solid', 'comp'].includes(l.type)); if (!ref || !pic(ref)) throw new Error('Right-click the shot the others should match.');
    const t0 = T, list = P.layers.filter(l => l !== ref && pic(l) && l.visible !== false); seek(ref.start + ref.dur / 2); await settle(); ColorPage.grabStill(); const still = ColorPage.S.stills[0]; let n = 0;
    for (const L of list) { seek(L.start + L.dur / 2); await settle(); const prevSel = selId; selId = L.id; try { if (await ColorPage.matchStill(L, still)) n++; } finally { selId = prevSel; } }
    seek(t0); commit(); structChanged(); requestRender(); toast(`${n} shot(s) matched to ${ref.name}`); return n;
  }
  return { subjectX, followKeys, follow, pinText, skyMask, replaceSky, speechSpans, duckUnderSpeech, matchAll };
})();
