'use strict';
/* ====================== NEXORA 2.0 guide: tour, Simple / Pro mode, How do I… ======================
   Tour — eight steps with a highlight ring over the real interface (media, viewer, timeline, inspector, pages,
     commands, AI, export). It starts by itself the first time you open the Edit page (never in automated runs) and
     from Home › Take the tour or Help. Esc ends it; it is not shown again unless you ask.
   Simple / Pro — the switch in the top bar. Simple hides the advanced pages (VFX, Vector, 3D, Capture, Assets), the
     graph editor and the Lab commands; nothing is removed and Pro brings it all back. Saved per computer.
   How do I… — F1 or the Help button: common tasks, each one button that does it or shows where it is. */
const Guide = (() => {
  const get = k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, set = (k, v) => { try { localStorage.setItem(k, v); } catch (e) { } };
  /* ---------- Simple / Pro ---------- */
  const mode = () => get('nx.mode') === 'simple' ? 'simple' : 'pro';
  function setMode(m) { set('nx.mode', m); document.body.classList.toggle('simple', m === 'simple'); const sw = document.getElementById('modeSw'); if (sw) sw.querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.m === m)); }
  const _menu = menuItems; menuItems = function (n) { const it = _menu(n); return mode() === 'simple' && Array.isArray(it) ? it.filter(x => !(Array.isArray(x) && /^Lab:/.test(x[0]))) : it; };

  /* ---------- tour ---------- */
  const STEPS = [
    ['#left', 'Your media', 'Import video, music and pictures here (or drag files anywhere). The tabs along the top hold titles, effects, transitions, music and more.'],
    ['#center', 'The viewer', 'What your edit looks like right now. Space plays and pauses; drag things in the picture to move them.'],
    ['#tl', 'The timeline', 'Your edit, left to right. Drag clips to move them, drag their ends to trim, press S to split at the playhead. Right-click a clip for speed, ramps, velocity, captions and more.'],
    ['#right', 'The inspector', 'Settings for whatever you selected: position, size, effects, text, sound.'],
    ['#rail', 'Pages', 'Each page is a workspace: Color for grading, Audio for the mix, Design for thumbnails, Blocks for game textures. Your project stays the same.'],
    ['#btnPalette', 'Commands', 'Ctrl+K finds any command by name, so you never have to hunt through menus.'],
    ['#btnAI', 'AI Editor', 'Ask in plain words ("cut the silences", "add captions") with your own key.'],
    ['#btnExport', 'Export', 'When you are done: MP4 for YouTube, 9:16 for Shorts, or pro formats. That is the whole loop.']
  ];
  let T = null;
  function tour(force) {
    if (!force && (get('nx.tour.done') || window.__nxAutomated)) return false; end(); if (typeof Shell !== 'undefined' && Shell.active !== 'edit') Shell.go('edit');
    T = { i: 0, ring: el('div', { class: 'tour-ring' }), tip: el('div', { class: 'tour-tip' }) }; document.body.append(T.ring, T.tip); document.addEventListener('keydown', key, true); show(); return true;
  }
  function key(e) { if (!T) return; if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); end(true); } else if (e.key === 'ArrowRight' || e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); step(1); } else if (e.key === 'ArrowLeft') { e.preventDefault(); e.stopPropagation(); step(-1); } }
  function step(d) { if (!T) return; T.i += d; if (T.i >= STEPS.length) return end(true); T.i = Math.max(0, T.i); show(); }
  function show() {
    const [sel, title, text] = STEPS[T.i], target = document.querySelector(sel); if (!target || !target.getBoundingClientRect().width) return step(1);
    const r = target.getBoundingClientRect(), pad = 6; Object.assign(T.ring.style, { left: r.left - pad + 'px', top: r.top - pad + 'px', width: r.width + pad * 2 + 'px', height: r.height + pad * 2 + 'px' });
    T.tip.innerHTML = ''; T.tip.append(el('h4', {}, title), el('p', {}, text), el('div', { class: 'tour-nav' }, el('span', { class: 'tour-dots' }, `${T.i + 1} / ${STEPS.length}`),
      T.i === 0 && mode() === 'pro' ? el('button', { onclick: () => setMode('simple'), title: 'Hide the advanced pages and tools for now (switch back any time, top bar)' }, 'Use Simple mode') : null,
      el('div', { class: 'spacer' }), el('button', { onclick: () => end(true) }, 'Skip'), T.i ? el('button', { onclick: () => step(-1) }, 'Back') : null, el('button', { class: 'primary', onclick: () => step(1) }, T.i === STEPS.length - 1 ? 'Done' : 'Next')));
    const W = 320, H = T.tip.offsetHeight || 170, sp = 14; let x = r.right + sp, y = r.top;
    if (x + W > innerWidth - 8) x = r.left - W - sp; if (x < 8) { x = Math.min(innerWidth - W - 8, Math.max(8, r.left + r.width / 2 - W / 2)); y = r.bottom + sp; if (y + H > innerHeight - 8) y = r.top - H - sp; }
    T.tip.style.left = Math.max(8, x) + 'px'; T.tip.style.top = clamp(y, 8, innerHeight - H - 8) + 'px';
  }
  function end(done) { if (!T) return; T.ring.remove(); T.tip.remove(); document.removeEventListener('keydown', key, true); T = null; if (done) set('nx.tour.done', '1'); }
  addEventListener('resize', () => T && show());

  /* ---------- How do I… ---------- */
  const sel = () => P.layers.find(l => l.id === selId);
  const needClip = (types, fn) => () => { const L = sel(); if (!L || (types && !types.includes(L.type))) return toast('Select a ' + (types ? types.join(' or ') : '') + ' clip on the timeline first, then try again.'); closeModal(); fn(L); };
  const TASKS = [
    ['Import my clips', 'Video, photos and music from your computer', () => { closeModal(); $('fileIn').click(); }],
    ['Cut a clip in two', 'Put the playhead where you want the cut, then S', () => { closeModal(); toast('Move the playhead to the cut, select the clip and press S.'); }],
    ['Add music', 'Free original tracks, made on your computer', () => { closeModal(); Shell.go('audio'); }],
    ['Add sound effects', 'Whooshes, hits, risers, glitches', () => { closeModal(); if (typeof SFX !== 'undefined') SFX.open(); }],
    ['Add a title', 'Animated title presets', () => { closeModal(); if (typeof Titles !== 'undefined') Titles.open(); }],
    ['Add captions', 'Speech to text on your computer', needClip(['video', 'audio'], L => captionDialog(L))],
    ['Edit to the beat of a song', 'Right-click the music clip › Auto-edit to music', needClip(['audio', 'video'], L => AutoEdit.build(L).catch(e => toast(e.message)))],
    ['Remove "um"s and pauses', 'Edit by text', needClip(['video', 'audio'], L => TextEdit.open(L))],
    ['Make a vertical (9:16) version', 'Copies the edit, the original stays', () => { closeModal(); Reframe.version('9:16'); }],
    ['Make it look better', 'Colour grade on the Color page', () => { closeModal(); Shell.go('color'); }],
    ['Clean up my voice', 'Removes hiss and hum', needClip(['video', 'audio'], L => Cleanup.dialog(L))],
    ['Export the video', 'MP4 and more', () => { closeModal(); exportDialog(); }]
  ];
  function help() {
    const q = el('input', { class: 'help2-q', placeholder: 'What do you want to do?', oninput: () => draw(), onkeydown: e => e.stopPropagation() }), grid = el('div', { class: 'help2' });
    const draw = () => { grid.querySelectorAll('button').forEach(b => b.remove()); const f = q.value.toLowerCase(); for (const [t, s, fn] of TASKS) if (!f || (t + ' ' + s).toLowerCase().includes(f)) grid.append(el('button', { onclick: fn }, el('b', {}, t), el('small', {}, s))); };
    grid.append(q); draw();
    showModal('How do I…', grid, [['Take the tour', () => { closeModal(); tour(true); }], ['Close', closeModal, true]]); setTimeout(() => q.focus(), 0);
  }
  function musicHint() { toast('Import your clips and a song, put them on the timeline, then right-click the song › Auto-edit to music.'); }

  /* ---------- wiring ---------- */
  function mount() {
    setMode(mode()); const top = document.getElementById('top'), ref = document.getElementById('btnPalette'); if (!top || !ref || document.getElementById('modeSw')) return;
    ref.before(el('div', { id: 'modeSw', class: 'mode-sw', title: 'Simple hides advanced tools; Pro shows everything' }, ...['simple', 'pro'].map(m => el('button', { 'data-m': m, class: mode() === m ? 'on' : '', onclick: () => setMode(m) }, m === 'simple' ? 'Simple' : 'Pro'))),
      el('button', { id: 'btnHelp', class: 'ibtn', title: 'How do I… (F1)', onclick: help }, Icon('star', 15), 'Help'));
    const g = document.getElementById('tGraph'); if (g) g.classList.add('pro-only'); const o = document.getElementById('optbar'); if (o) o.classList.add('pro-only');
  }
  setTimeout(mount, 0);
  addEventListener('keydown', e => { if (e.key === 'F1') { e.preventDefault(); help(); } });
  // first visit to the Edit page: the tour, once
  let tried = false; setInterval(() => { if (tried || typeof Shell === 'undefined' || Shell.active !== 'edit') return; tried = true; setTimeout(() => tour(false), 1200); }, 1000);
  return { mode, setMode, tour, end, step, STEPS, TASKS, help, musicHint, get active() { return !!T; }, get index() { return T ? T.i : -1; } };
})();
