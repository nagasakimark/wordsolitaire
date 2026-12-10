/* Word Solitaire (ことばソリティア) — UI, drag & drop, effects, tutorial, progress. */
(function () {
  'use strict';
  const E = window.WSEngine, D = window.WS_DATA, SFX = window.SFX;
  const $ = s => document.querySelector(s);
  const LEVELS = D.levels;
  const TEACHER = /[?&]teacher\b/.test(location.search);
  if (TEACHER) document.body.classList.add('teacher');

  const WORLDS = [
    { name: 'みなとの カフェ', bg1: '#4f1f4b', bg2: '#1d0a24', bok: '255,120,170', back1: '#e2456b', back2: '#c42f57' },
    { name: 'ランタン どおり', bg1: '#5a1d1c', bg2: '#210a0b', bok: '255,150,80', back1: '#e8603a', back2: '#c2402a' },
    { name: 'ペーロンの うみ', bg1: '#0f4a57', bg2: '#06171f', bok: '90,220,230', back1: '#1fa3b5', back2: '#137b8f' },
    { name: 'ほしぞらの おか', bg1: '#24296a', bg2: '#0a0c26', bok: '150,160,255', back1: '#5468e0', back2: '#3a48b8' },
    { name: 'おはなばたけ', bg1: '#1c5236', bg2: '#081a10', bok: '150,240,150', back1: '#3fae63', back2: '#2a8a4a' },
    { name: 'ゆきの おしろ', bg1: '#2a4670', bg2: '#0c1628', bok: '190,225,255', back1: '#4c8fd6', back2: '#3470b5' },
  ];
  const HINTS_PER_LEVEL = 3, UNDOS_PER_LEVEL = 3;
  const PRAISE = ['すごい！', 'やったね！', 'ナイス！', 'かんぺき！', 'いいね！', 'さすが！'];

  // ---------- save ----------
  const SAVE_KEY = 'wordsolitaire.v1';
  let save = { unlocked: 1, stars: {}, sound: true, music: true, tips: {} };
  try { const s = JSON.parse(localStorage.getItem(SAVE_KEY)); if (s) save = Object.assign(save, s); } catch (e) {}
  const persist = () => { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) {} };
  const unlocked = () => TEACHER ? LEVELS.length : Math.min(save.unlocked, LEVELS.length);
  SFX.setEnabled(save.sound);
  MUSIC.setEnabled(save.music !== false);

  // ---------- svg bits ----------
  const CROWN = '<svg class="crown" viewBox="0 0 24 20"><path d="M3 17 1.5 5.5l6 4.5L12 2l4.5 8 6-4.5L21 17z" fill="#b8650a"/><rect x="3" y="17" width="18" height="3" rx="1.5" fill="#b8650a"/></svg>';
  const CROWN_S = '<svg viewBox="0 0 24 20"><path d="M3 17 1.5 5.5l6 4.5L12 2l4.5 8 6-4.5L21 17z" fill="#b8650a"/></svg>';
  const SLOT_CROWN = '<svg viewBox="0 0 24 20"><path d="M3 17 1.5 5.5l6 4.5L12 2l4.5 8 6-4.5L21 17z" fill="#ffd27a"/><rect x="3" y="17" width="18" height="3" rx="1.5" fill="#ffd27a"/></svg>';
  const RECYCLE = '<svg viewBox="0 0 32 32"><path d="M25.5 16A9.5 9.5 0 1 1 22.7 9.3" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"/><path d="M24.5 3.5v7h-7" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const STAR = on => `<svg viewBox="0 0 64 64"><path d="M32 4l8.6 17.6 19.4 2.8-14 13.6 3.3 19.3L32 48.2l-17.3 9.1L18 38 4 24.4l19.4-2.8z" fill="${on ? '#ffd84a' : 'rgba(255,255,255,.15)'}" stroke="${on ? '#c77a00' : 'rgba(255,255,255,.2)'}" stroke-width="3.5" stroke-linejoin="round"/>${on ? '<path d="M24 22l5-9" stroke="#fff6c0" stroke-width="3.5" stroke-linecap="round" opacity=".8"/>' : ''}</svg>`;
  function mascotSVG() {
    return `<svg viewBox="0 0 120 124" style="width:100%;overflow:visible"><g class="bob">
      <path class="m-tail" d="M84 98c16-2 22-16 16-28l9-9" fill="none" stroke="#e8902f" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/>
      <ellipse cx="60" cy="98" rx="30" ry="22" fill="#f6a23e"/>
      <ellipse cx="60" cy="102" rx="17" ry="14" fill="#ffe8c6"/>
      <ellipse cx="46" cy="118" rx="9" ry="5.5" fill="#ffe8c6"/><ellipse cx="74" cy="118" rx="9" ry="5.5" fill="#ffe8c6"/>
      <path d="M28 44 25 13l26 17z" fill="#f8aa46"/><path d="M92 44l3-31-26 17z" fill="#f8aa46"/>
      <path d="M31 36l-1-15 13 9z" fill="#ff9cb5"/><path d="M89 36l1-15-13 9z" fill="#ff9cb5"/>
      <ellipse cx="60" cy="58" rx="37" ry="31" fill="#f8aa46"/>
      <path d="M53 30v7M60 28v8M67 30v7" stroke="#e08526" stroke-width="3.5" stroke-linecap="round"/>
      <ellipse cx="35" cy="70" rx="7" ry="4.5" fill="#ff8fa8" opacity=".55"/><ellipse cx="85" cy="70" rx="7" ry="4.5" fill="#ff8fa8" opacity=".55"/>
      <g class="m-eyes"><g class="m-lid"><ellipse cx="45" cy="59" rx="5.2" ry="6.8" fill="#33204a"/><ellipse cx="75" cy="59" rx="5.2" ry="6.8" fill="#33204a"/>
        <circle cx="47" cy="56" r="2" fill="#fff"/><circle cx="77" cy="56" r="2" fill="#fff"/></g></g>
      <g class="m-eyes-happy"><path d="M39 61q6-8 12 0M69 61q6-8 12 0" fill="none" stroke="#33204a" stroke-width="3.6" stroke-linecap="round"/></g>
      <path d="M57 66h6l-3 3.5z" fill="#e8577e"/>
      <path d="M53 72q3.5 3.5 7 0q3.5 3.5 7 0" fill="none" stroke="#33204a" stroke-width="2.4" stroke-linecap="round"/>
      <g transform="rotate(14 96 86)"><rect x="86" y="72" width="20" height="27" rx="3.5" fill="#ffc23d" stroke="#e8932a" stroke-width="1.5"/>
        <path d="M90 90l-1-8 4 3 3-5.5 3 5.5 4-3-1 8z" fill="#b8650a"/></g>
      <ellipse cx="88" cy="96" rx="7" ry="6" fill="#f8aa46"/>
    </g></svg>`;
  }

  // ---------- background ----------
  (function bokeh() {
    const bg = $('#bg');
    for (let i = 0; i < 14; i++) {
      const b = document.createElement('div');
      b.className = 'bokeh';
      const sz = 60 + Math.random() * 180;
      Object.assign(b.style, { width: sz + 'px', height: sz + 'px', left: Math.random() * 100 + '%', top: Math.random() * 100 + '%', animationDelay: (-Math.random() * 14) + 's', animationDuration: (10 + Math.random() * 10) + 's' });
      bg.appendChild(b);
    }
  })();
  function setWorldTheme(w) {
    const W = WORLDS[w], r = document.documentElement.style;
    r.setProperty('--bg1', W.bg1); r.setProperty('--bg2', W.bg2); r.setProperty('--bok', W.bok);
    r.setProperty('--back1', W.back1); r.setProperty('--back2', W.back2);
  }

  // ---------- screens ----------
  function show(id) {
    document.querySelectorAll('.screen').forEach(s => s.classList.toggle('on', s.id === id));
    if (id !== 'game') { hideCoach(); stopGuide(); }
  }
  document.addEventListener('pointerdown', () => { SFX.init(); MUSIC.start(); }, { capture: true });
  document.addEventListener('keydown', () => { SFX.init(); MUSIC.start(); }, { capture: true });

  function goTitle() {
    const cur = Math.min(unlocked(), LEVELS.length) - 1;
    const w = Math.floor(cur / 10);
    setWorldTheme(w);
    $('#tWorldNum').textContent = 'ワールド ' + (w + 1);
    $('#tWorldName').textContent = WORLDS[w].name;
    let done = 0; for (let i = w * 10; i < w * 10 + 10; i++) if (save.stars[i + 1]) done++;
    $('#tWorldBar').style.width = (done * 10) + '%';
    $('#playLv').textContent = 'レベル ' + (cur + 1);
    $('#titleMasc').innerHTML = mascotSVG();
    show('title');
  }
  $('#playBtn').onclick = () => { SFX.click(); startLevel(Math.min(unlocked(), LEVELS.length) - 1); };
  $('#mapBtn').onclick = () => { SFX.click(); goMap(); };
  $('#setBtn').onclick = () => { SFX.click(); settingsModal(); };
  $('#fsBtn').onclick = () => { SFX.click(); toggleFS(); };
  $('#mapBack').onclick = () => { SFX.click(); goTitle(); };
  function toggleFS() {
    try {
      if (document.fullscreenElement) document.exitFullscreen();
      else document.documentElement.requestFullscreen();
    } catch (e) {}
  }

  function goMap() {
    const box = $('#worlds'); box.innerHTML = '';
    let total = 0;
    WORLDS.forEach((W, w) => {
      const el = document.createElement('div');
      el.className = 'world' + (w * 10 + 1 > unlocked() ? ' locked' : '');
      el.style.setProperty('--w1', W.bg1); el.style.setProperty('--w2', W.bg2);
      let ws = 0;
      let nodes = '';
      for (let i = w * 10; i < w * 10 + 10; i++) {
        const n = i + 1, st = save.stars[n] || 0; ws += st;
        const lock = n > unlocked();
        const cur = n === unlocked() && !save.stars[n];
        nodes += `<button class="node${lock ? ' lock' : ''}${cur ? ' cur' : ''}" data-l="${i}">${lock ? '🔒' : n}` +
          (lock ? '' : `<span class="st">${[1, 2, 3].map(k => `<i class="${st >= k ? 'on' : ''}">★</i>`).join('')}</span>`) + '</button>';
      }
      total += ws;
      el.innerHTML = `<h3><span class="num">WORLD ${w + 1}</span>${W.name}</h3><div class="ws">★ ${ws}/30</div><div class="nodes">${nodes}</div>`;
      box.appendChild(el);
    });
    $('#starsTotal').textContent = '★ ' + total + ' / ' + LEVELS.length * 3;
    box.querySelectorAll('.node:not(.lock)').forEach(b => b.onclick = () => { SFX.click(); startLevel(+b.dataset.l); });
    show('map');
    const cur = box.querySelector('.node.cur');
    if (cur) cur.scrollIntoView({ block: 'center' });
  }

  // ---------- game state ----------
  let G = null;
  const board = $('#board');
  const els = [];      // card elements by id
  let slotEls = [], colEls = [], wasteEl, deckEl, deckCountEl, recycleEl;
  let L = null;        // layout metrics
  const pos = {};      // last rendered position by id {x,y,z}

  function startLevel(idx) {
    stopGuide(); hideCoach(); closeModal();
    const Ld = LEVELS[idx];
    const lv = E.expand(Ld, D.cats);
    G = { idx, lv, s: E.newState(lv), undo: [], combo: 0, extra: 0, continued: false, won: false, tut: null, dealing: true, lastWhere: {}, hintUsed: 0,
      hints: idx === 0 ? Infinity : HINTS_PER_LEVEL, undos: idx === 0 ? Infinity : UNDOS_PER_LEVEL };
    setWorldTheme(Math.floor(idx / 10));
    buildBoard();
    show('game');
    layout();
    $('#lvName').textContent = 'レベル ' + (idx + 1);
    $('#lvWorld').textContent = WORLDS[Math.floor(idx / 10)].name;
    $('#mascot').innerHTML = mascotSVG();
    updateHud();
    deal();
  }

  // ---------- card DOM ----------
  function fsFor(t) {
    const n = t.length, multi = t.includes(' ');
    if (n <= 4) return .21; if (n <= 6) return .19; if (n <= 8) return .165; if (n <= 10) return .145;
    if (multi) return n <= 14 ? .15 : .135;
    return n <= 12 ? .128 : .115;
  }
  const fs2For = t => t.length <= 7 ? .14 : t.length <= 11 ? .12 : t.length <= 15 ? .1 : .088;
  function cardHTML(c) {
    if (c.t === 'c') {
      return `<div class="tilt"><div class="inner"><div class="face front cat"><div class="main">${CROWN}<div class="lbl">${c.en}</div></div>` +
        `<div class="strip">${CROWN_S}<span>${c.en}</span></div><div class="cnt">0/${G.lv.total[c.cat]}</div></div><div class="face back"></div></div></div>`;
    }
    const pic = c.pic ? `<div class="pic">${c.pic}</div>` : '';
    return `<div class="tilt"><div class="inner"><div class="face front word${c.pic ? ' picw' : ''}"><div class="main">${pic}<div class="lbl">${c.en}</div></div>` +
      `<div class="strip">${c.pic ? `<span class="sp">${c.pic}</span>` : ''}<span>${c.en}</span></div></div><div class="face back"></div></div></div>`;
  }
  function buildBoard() {
    board.innerHTML = '';
    els.length = 0;
    for (const k in pos) delete pos[k];
    slotEls = []; colEls = [];
    for (let i = 0; i < G.lv.slots; i++) {
      const s = document.createElement('div'); s.className = 'slot'; s.innerHTML = SLOT_CROWN; board.appendChild(s); slotEls.push(s);
    }
    G.lv.cols.forEach(() => { const c = document.createElement('div'); c.className = 'colbase'; board.appendChild(c); colEls.push(c); });
    wasteEl = document.createElement('div'); wasteEl.className = 'wastebase'; board.appendChild(wasteEl);
    deckEl = document.createElement('div'); deckEl.className = 'deckbase'; deckEl.innerHTML = RECYCLE; board.appendChild(deckEl);
    deckCountEl = document.createElement('div'); deckCountEl.className = 'deckcount'; board.appendChild(deckCountEl);
    recycleEl = document.createElement('div'); recycleEl.className = 'recyclecount'; board.appendChild(recycleEl);
    deckEl.addEventListener('pointerup', e => { if (!drag) onDeckTap(); });
    G.lv.cards.forEach((c, id) => {
      const el = document.createElement('div');
      el.className = 'card down';
      el.dataset.id = id;
      el.innerHTML = cardHTML(c);
      const lbl = el.querySelector('.main .lbl');
      lbl.style.setProperty('--fs', fsFor(c.en));
      el.querySelector('.strip').style.setProperty('--fs2', fs2For(c.en));
      el.addEventListener('pointerdown', onCardDown);
      board.appendChild(el);
      els[id] = el;
    });
  }

  // ---------- layout ----------
  function layout() {
    if (!G) return;
    const W = innerWidth, H = innerHeight;
    const leftW = W < 900 ? 120 : 160, rightW = 104;
    const bw = W - leftW - rightW - 16;
    const S = G.lv.slots, nc = G.lv.cols.length;
    const gapF = 0.16;
    const topUnits = S + 2 + 0.45;
    const cwW = bw / (Math.max(topUnits, nc) * (1 + gapF));
    const maxInit = Math.max(...G.lv.cols.map(c => c.length));
    // height: top margin + top row + gap + a column of (maxInit-1) face-down + ~3 face-up + card + bottom
    const chH = (H - 14 - 44) / (1 + 0.2 + 1 + (maxInit - 1) * 0.11 + 2.6 * 0.235);
    let ch = Math.min(cwW * 1.38, chH, 200);
    ch = Math.max(ch, 88);
    const cw = ch / 1.38;
    const gap = cw * gapF;
    const r = document.documentElement.style;
    r.setProperty('--cw', cw.toFixed(1) + 'px'); r.setProperty('--ch', ch.toFixed(1) + 'px');
    const cx = leftW + bw / 2 + 8;
    const topW = (S + 2) * cw + (S + 1) * gap + cw * 0.45;
    const tx = cx - topW / 2;
    const top = Math.max(10, Math.min(24, H * 0.025));
    L = { cw, ch, gap, top, H, W, leftW, rightW,
      slotX: i => tx + i * (cw + gap),
      wasteX: tx + S * (cw + gap) + cw * 0.45,
      deckX: tx + (S + 1) * (cw + gap) + cw * 0.45,
      colX: i => cx - (nc * cw + (nc - 1) * gap) / 2 + i * (cw + gap),
      colY: top + ch + ch * 0.2,
      dDown: ch * 0.11, dUp: ch * 0.235, bottom: H - 40 };
    slotEls.forEach((s, i) => s.style.transform = `translate3d(${L.slotX(i)}px,${top}px,0)`);
    colEls.forEach((c, i) => c.style.transform = `translate3d(${L.colX(i)}px,${L.colY}px,0)`);
    wasteEl.style.transform = `translate3d(${L.wasteX}px,${top}px,0)`;
    deckEl.style.transform = `translate3d(${L.deckX}px,${top}px,0)`;
    deckCountEl.style.left = (L.deckX + cw / 2) + 'px';
    deckCountEl.style.top = (top + ch - 12) + 'px';
    deckCountEl.style.transform = 'translateX(-50%)';
    deckCountEl.style.bottom = 'auto';
    recycleEl.style.left = (L.deckX + cw / 2) + 'px';
    recycleEl.style.top = (top + ch + 16) + 'px';
  }
  let resizeT;
  addEventListener('resize', () => {
    if (!G || !$('#game').classList.contains('on')) return;
    board.classList.add('no-anim');
    layout(); render({ instant: true });
    clearTimeout(resizeT); resizeT = setTimeout(() => board.classList.remove('no-anim'), 60);
  });

  // ---------- render ----------
  function colPositions(col) {
    // per-column offsets, compressed if the column would run off the bottom
    const offs = [];
    let total = 0;
    for (let j = 0; j < col.length - 1; j++) { const o = col[j].up ? L.dUp : L.dDown; offs.push(o); total += o; }
    const room = L.bottom - L.colY - L.ch;
    const f = total > room ? Math.max(0.35, room / total) : 1;
    const ys = []; let y = L.colY;
    for (let j = 0; j < col.length; j++) { ys.push(y); if (j < offs.length) y += offs[j] * f; }
    return { ys, tight: f < 1 };
  }
  function targets(s) {
    const T = {};
    s.cols.forEach((col, i) => {
      const { ys } = colPositions(col);
      const rs = E.runStart(G.lv, col);
      col.forEach((x, j) => {
        T[x.id] = { x: L.colX(i), y: ys[j], z: 100 + j, up: x.up, covered: x.up && j < col.length - 1, mv: rs >= 0 && j >= rs, where: 'c' + i, deep: !x.up && j > 0 };
      });
    });
    const wn = s.waste.length;
    s.waste.forEach((id, j) => {
      const k = wn - 1 - j; // 0 = top
      const off = Math.min(k, 2);
      T[id] = { x: L.wasteX - off * L.cw * 0.09, y: L.top, z: 300 + j, up: true, covered: false, mv: k === 0, where: 'w', hidden: k > 2 };
    });
    s.deck.forEach((id, j) => {
      const fromTop = s.deck.length - 1 - j;
      const off = Math.min(fromTop, 3);
      T[id] = { x: L.deckX - off * 1.5, y: L.top - off * 1.5, z: 200 + j, up: false, covered: false, mv: false, where: 'd', deep: fromTop > 0 };
    });
    s.found.forEach((f, i) => {
      if (!f) return;
      f.ids.forEach((id, j) => {
        T[id] = { x: L.slotX(i), y: L.top, z: j === 0 ? 420 : 410, up: true, covered: false, mv: false, where: 'f' + i, tucked: j > 0, isCat: j === 0 };
      });
    });
    return T;
  }
  let flyTok = 0;
  function render(opt) {
    opt = opt || {};
    const s = G.s, T = targets(s);
    const tok = ++flyTok;
    G.lv.cards.forEach((c, id) => {
      const el = els[id], t = T[id];
      if (!t) { // completed
        if (!el.classList.contains('gone') && !el.dataset.bursting) el.classList.add('gone');
        return;
      }
      el.classList.remove('gone');
      const p = pos[id];
      const moved = !p || Math.abs(p.x - t.x) > 1 || Math.abs(p.y - t.y) > 1;
      const whereChanged = G.lastWhere[id] !== t.where;
      el.style.transform = `translate3d(${t.x}px,${t.y}px,0)`;
      el.classList.toggle('down', !t.up);
      el.classList.toggle('covered', !!t.covered);
      el.classList.toggle('mv', !!t.mv);
      el.classList.toggle('deep', !!t.deep);
      el.style.visibility = t.hidden ? 'hidden' : '';
      if (t.tucked) {
        if (whereChanged && !opt.instant) {
          el.classList.add('tucking'); el.classList.remove('tucked');
          el.style.zIndex = 1500;
          setTimeout(() => { if (flyTok >= tok) { el.style.zIndex = t.z; } el.classList.remove('tucking'); el.classList.add('tucked'); }, 420);
        } else if (!el.classList.contains('tucking')) { el.classList.add('tucked'); el.style.zIndex = t.z; }
      } else {
        el.classList.remove('tucked', 'tucking');
        if (moved && !opt.instant && whereChanged) {
          el.style.zIndex = 1500 + t.z; el.classList.add('fly');
          const myTok = tok;
          setTimeout(() => { if (G && G.lastWhere[id] === t.where && flyTok === myTok) el.style.zIndex = t.z; el.classList.remove('fly'); }, 440);
        } else el.style.zIndex = t.z;
      }
      if (t.isCat) {
        const f = s.found[+t.where.slice(1)];
        const cnt = el.querySelector('.cnt');
        const txt = f.n + '/' + G.lv.total[c.cat];
        if (cnt.textContent !== txt) { cnt.textContent = txt; if (!opt.instant) { cnt.classList.remove('bump'); void cnt.offsetWidth; cnt.classList.add('bump'); } }
      } else if (c.t === 'c') {
        el.querySelector('.cnt').textContent = '0/' + G.lv.total[c.cat];
      }
      pos[id] = { x: t.x, y: t.y, z: t.z };
      G.lastWhere[id] = t.where;
    });
    const rl = E.recyclesLeft(G.lv, s);
    deckEl.classList.toggle('recycle', !s.deck.length && s.waste.length > 0 && rl > 0);
    deckEl.classList.toggle('spent', !s.deck.length && s.waste.length > 0 && rl <= 0);
    recycleEl.textContent = rl === Infinity ? '' : '🔄 ' + rl;
    recycleEl.style.display = rl === Infinity ? 'none' : '';
    deckCountEl.textContent = s.deck.length;
    deckCountEl.style.display = s.deck.length ? '' : 'none';
    updateHud();
  }

  function updateHud() {
    if (!G) return;
    const lv = G.lv, s = G.s;
    $('#progBar').style.width = (s.done.length / lv.cats.length * 100) + '%';
    $('#progTxt').textContent = s.done.length + '/' + lv.cats.length;
    const left = budget() - s.moves;
    const v = $('#movesV');
    const txt = G.idx === 0 ? '∞' : String(Math.max(0, left));
    if (v.textContent !== txt) { v.textContent = txt; const p = $('#movesPill'); p.classList.remove('bump'); void p.offsetWidth; p.classList.add('bump'); }
    $('#movesPill').classList.toggle('low', G.idx > 0 && left <= 5 && !G.won);
    const badge = (btn, n) => { const b = $(btn + ' .badge'); b.textContent = n === Infinity ? '' : n; b.style.display = n === Infinity ? 'none' : ''; b.classList.toggle('zero', n === 0); };
    badge('#hintBtn', G.hints); badge('#undoBtn', G.undos);
    $('#undoBtn').classList.toggle('dim', !G.undo.length || G.undos <= 0);
    $('#hintBtn').classList.toggle('dim', G.hints <= 0);
  }
  const budget = () => G.idx === 0 ? 9999 : G.lv.budget + G.extra;

  // ---------- deal animation ----------
  function deal() {
    board.classList.add('no-anim');
    const T = targets(G.s);
    // start every card on the deck, face down
    G.lv.cards.forEach((c, id) => {
      const el = els[id];
      el.style.transform = `translate3d(${L.deckX}px,${L.top}px,0)`;
      el.classList.add('down'); el.classList.remove('covered', 'tucked', 'gone');
      el.style.zIndex = 200;
      pos[id] = { x: L.deckX, y: L.top };
    });
    void board.offsetWidth;
    board.classList.remove('no-anim');
    const banner = document.createElement('div');
    banner.className = 'lvbanner';
    banner.innerHTML = `<div class="big">レベル ${G.idx + 1}</div><div class="sub">${WORLDS[Math.floor(G.idx / 10)].name}</div>`;
    $('#fx').appendChild(banner);
    setTimeout(() => banner.remove(), 2200);
    // order: column by column, bottom to top
    const order = [];
    const maxLen = Math.max(...G.s.cols.map(c => c.length));
    for (let j = 0; j < maxLen; j++) G.s.cols.forEach(col => { if (col[j]) order.push(col[j].id); });
    const step = Math.max(28, Math.min(60, 1300 / order.length));
    order.forEach((id, k) => {
      setTimeout(() => {
        const t = T[id], el = els[id];
        el.style.zIndex = 1000 + k;
        el.classList.add('fly');
        el.style.transform = `translate3d(${t.x}px,${t.y}px,0)`;
        SFX.deal(k);
      }, 500 + k * step);
    });
    const end = 500 + order.length * step + 380;
    setTimeout(() => {
      G.lv.cards.forEach((c, id) => els[id].classList.remove('fly'));
      render({ instant: true });
      // flip the top cards
      G.s.cols.forEach(col => { if (col.length) { const el = els[col[col.length - 1].id]; el.classList.add('down'); void el.offsetWidth; el.classList.remove('down'); } });
      SFX.flip();
      G.dealing = false;
      if (G.idx === 0) startTutorial();
      else levelTips();
    }, end);
  }

  // ---------- input: drag & tap ----------
  let drag = null;
  function srcOf(id) {
    const s = G.s;
    for (let i = 0; i < s.cols.length; i++) {
      const j = s.cols[i].findIndex(x => x.id === id);
      if (j >= 0) return { k: 'col', i, idx: j };
    }
    if (s.waste.length && s.waste[s.waste.length - 1] === id) return { k: 'waste' };
    if (s.deck.includes(id)) return { k: 'deck' };
    return null;
  }
  function onCardDown(e) {
    if (!G || G.dealing || G.won || modalOpen() || drag) return;
    if (e.button && e.button !== 0) return;
    const id = +e.currentTarget.dataset.id;
    const src = srcOf(id);
    if (!src) return;
    e.preventDefault();
    if (src.k === 'deck') { drag = { deckTap: true }; window.addEventListener('pointerup', endDeckTap, { once: true }); return; }
    const ids = E.unitAt(G.lv, G.s, src);
    if (!ids) { const el = els[id]; if (!el.classList.contains('down')) { shake([id]); SFX.bad(); } return; }
    stopGuide(true);
    const el0 = els[ids[0]];
    const p0 = pos[ids[0]];
    const bx = board.getBoundingClientRect();
    drag = {
      ids, src, sx: e.clientX, sy: e.clientY, started: false, pointerId: e.pointerId,
      grabX: e.clientX - bx.left - p0.x, grabY: e.clientY - bx.top - p0.y,
      cur: ids.map(id => ({ x: pos[id].x, y: pos[id].y })), px: e.clientX, py: e.clientY, vx: 0, tilt: 0, t: performance.now(), bx,
    };
    try { el0.setPointerCapture(e.pointerId); } catch (err) {}
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
  }
  function endDeckTap() { drag = null; onDeckTap(); }

  function startDrag() {
    drag.started = true;
    SFX.pick();
    drag.ids.forEach((id, k) => { const el = els[id]; el.classList.add('drag', 'lifted'); el.classList.remove('fly'); el.style.zIndex = 2000 + k; });
    // every pile is a possible drop spot — we don't show which ones are right (students must read the word)
    drag.cands = [];
    for (let i = 0; i < G.s.found.length; i++) drag.cands.push({ k: 'found', i });
    G.s.cols.forEach((col, i) => { if (!(drag.src.k === 'col' && drag.src.i === i)) drag.cands.push({ k: 'col', i }); });
    drag.raf = requestAnimationFrame(dragLoop);
  }
  function targetEl(d) {
    if (d.k === 'found') { const f = G.s.found[d.i]; return f ? els[f.ids[0]] : slotEls[d.i]; }
    const col = G.s.cols[d.i];
    return col.length ? els[col[col.length - 1].id] : colEls[d.i];
  }
  function targetRect(d) {
    if (d.k === 'found') return { x: L.slotX(d.i), y: L.top, w: L.cw, h: L.ch };
    const col = G.s.cols[d.i];
    if (!col.length) return { x: L.colX(d.i), y: L.colY, w: L.cw, h: L.ch };
    const p = pos[col[col.length - 1].id];
    return { x: p.x, y: p.y, w: L.cw, h: L.ch + L.dUp };
  }
  function onMove(e) {
    if (!drag || drag.deckTap) return;
    drag.px = e.clientX; drag.py = e.clientY;
    if (!drag.started && Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) > 6) startDrag();
  }
  function dragLoop(now) {
    if (!drag || !drag.started) return;
    const dt = Math.min(50, now - drag.t) / 16.67; drag.t = now;
    const tx = drag.px - drag.bx.left - drag.grabX, ty = drag.py - drag.bx.top - drag.grabY;
    const prevX = drag.cur[0].x;
    drag.ids.forEach((id, k) => {
      const c = drag.cur[k];
      const gx = k === 0 ? tx : drag.cur[k - 1].x;
      const gy = k === 0 ? ty : drag.cur[k - 1].y + L.dUp;
      const a = 1 - Math.pow(1 - (k === 0 ? 0.55 : 0.38), dt);
      c.x += (gx - c.x) * a; c.y += (gy - c.y) * a;
      els[id].style.transform = `translate3d(${c.x}px,${c.y}px,0)`;
    });
    const vx = (drag.cur[0].x - prevX) / Math.max(dt, 0.2);
    drag.vx += (vx - drag.vx) * 0.25;
    const tilt = Math.max(-12, Math.min(12, drag.vx * 0.7));
    drag.ids.forEach((id, k) => els[id].style.setProperty('--tilt', (tilt * (1 - k * 0.12)).toFixed(2) + 'deg'));
    // hover target
    const r = { x: drag.cur[0].x, y: drag.cur[0].y, w: L.cw, h: L.ch };
    let best = null, bestA = 0;
    for (const d of drag.cands) {
      const t = targetRect(d);
      const ix = Math.max(0, Math.min(r.x + r.w, t.x + t.w) - Math.max(r.x, t.x));
      const iy = Math.max(0, Math.min(r.y + r.h, t.y + t.h) - Math.max(r.y, t.y));
      const a = ix * iy;
      if (a > bestA) { bestA = a; best = d; }
    }
    if (bestA < L.cw * L.ch * 0.1) best = null;
    if (best !== drag.hover) {
      if (drag.hover) targetEl(drag.hover).classList.remove('aim');
      drag.hover = best;
      if (best) targetEl(best).classList.add('aim');
    }
    drag.raf = requestAnimationFrame(dragLoop);
  }
  function clearDragMarks() {
    board.querySelectorAll('.aim').forEach(x => x.classList.remove('aim'));
  }
  function onUp(e) {
    window.removeEventListener('pointermove', onMove);
    window.removeEventListener('pointerup', onUp);
    window.removeEventListener('pointercancel', onUp);
    if (!drag) return;
    const d = drag; drag = null;
    cancelAnimationFrame(d.raf);
    if (!d.started) { // a tap does nothing — cards are moved by dragging
      d.ids.forEach(id => pop(els[id]));
      if (!G.tut) coachOnce('dragonly', 'カードは <b>ドラッグ</b> して うごかそう！', 4000);
      else maybeRemindTutorial();
      return;
    }
    clearDragMarks();
    d.ids.forEach(id => { const el = els[id]; el.classList.remove('drag', 'lifted'); el.style.setProperty('--tilt', '0deg'); });
    d.ids.forEach(id => { pos[id] = { x: d.cur[d.ids.indexOf(id)].x, y: d.cur[d.ids.indexOf(id)].y }; });
    void board.offsetWidth;
    const okDrop = d.hover && E.canPlace(G.lv, G.s, d.ids, d.hover) && (!G.tut || tutAllows(d.ids[0], d.hover));
    if (okDrop) {
      commit({ t: 'mv', from: d.src, to: d.hover }, d.ids);
    } else if (d.hover) {
      wrongDrop(d.ids, d.hover);
    } else {
      // return home with a springy settle
      const moved = Math.hypot(d.px - d.sx, d.py - d.sy);
      if (moved > 40 && e.type !== 'pointercancel') SFX.bad();
      d.ids.forEach((id, k) => { els[id].style.zIndex = 1500 + k; });
      render();
      setTimeout(() => render({ instant: true }), 450);
      maybeRemindTutorial();
    }
  }

  // Dropped on the wrong pile: cards bounce home and it costs 1 move (not in the tutorial)
  function wrongDrop(ids, dst) {
    SFX.bad();
    const tEl = targetEl(dst);
    tEl.classList.remove('wrong'); void tEl.offsetWidth; tEl.classList.add('wrong');
    setTimeout(() => tEl.classList.remove('wrong'), 600);
    ids.forEach((id, k) => { els[id].style.zIndex = 1500 + k; });
    render();
    setTimeout(() => { render({ instant: true }); shake(ids); }, 380);
    if (G.tut) { maybeRemindTutorial(); return; }
    if (G.idx === 0) return;
    G.s = E.clone(G.s); G.s.moves++;
    G.combo = 0;
    const p = pos[ids[0]];
    floatText(p.x + L.cw / 2, p.y + L.ch * 0.3, '-1', false, 'bad');
    updateHud();
    coachOnce('wrong', 'ちがう ところに おくと、<b>てかずが 1 へる</b>よ。ことばを よく よもう！', 5500);
    if (G.s.moves >= budget()) setTimeout(() => { if (!G.won) outOfMoves(); }, 900);
  }

  function shake(ids) {
    ids.forEach(id => { const el = els[id]; el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake'); setTimeout(() => el.classList.remove('shake'), 420); });
  }
  function onDeckTap() {
    if (!G || G.dealing || G.won || modalOpen()) return;
    if (!G.s.deck.length && !G.s.waste.length) return;
    if (!G.s.deck.length && !E.canRecycle(G.lv, G.s)) { SFX.bad(); shake([]); coach('やまふだは もう めくりなおせないよ！', 3500); return; }
    if (G.tut && G.tut.step && !G.tut.step.draw) { maybeRemindTutorial(); SFX.bad(); return; }
    if (G.s.moves >= budget()) { outOfMoves(); return; }
    stopGuide(true);
    commit({ t: 'draw' }, []);
  }

  // ---------- commit a move ----------
  function commit(mv, ids) {
    if (G.s.moves >= budget()) { outOfMoves(); return; }
    if (!G.tut) stopGuide(true);
    const r = E.apply(G.lv, G.s, mv);
    if (!r) { shake(ids); SFX.bad(); render(); return; }
    G.undo.push(G.s);
    G.s = r.s;
    let completed = null, win = false, sounded = false;
    for (const ev of r.events) {
      if (ev.e === 'draw') { SFX.draw(); G.combo = 0; sounded = true; }
      else if (ev.e === 'recycle') { SFX.recycle(); G.combo = 0; sounded = true; }
      else if (ev.e === 'flip') setTimeout(() => SFX.flip(), 200);
      else if (ev.e === 'open') { SFX.open(); sounded = true; const el = els[ids[0]]; setTimeout(() => { pop(el); sparks(L.slotX(ev.slot) + L.cw / 2, L.top + L.ch / 2, 10, '#ffe27a'); }, 300); }
      else if (ev.e === 'found') {
        G.combo++; SFX.place(G.combo - 1); sounded = true;
        const sx = L.slotX(ev.slot) + L.cw / 2, sy = L.top + L.ch / 2;
        setTimeout(() => { sparks(sx, sy, 8, '#7dffd2'); floatText(sx, sy - L.ch * 0.25, '+' + ev.n); }, 320);
        if (G.combo >= 2) showCombo();
      }
      else if (ev.e === 'stack') { SFX.stack(); sounded = true; }
      else if (ev.e === 'complete') completed = ev;
      else if (ev.e === 'win') win = true;
    }
    if (!sounded) SFX.drop();
    if (completed) {
      // keep the finished set on screen for the celebration
      G.busyUntil = performance.now() + 1900;
      const sx = L.slotX(completed.slot);
      completed.ids.forEach((id, k) => {
        const el = els[id];
        el.dataset.bursting = '1';
        if (k === 0) { el.style.zIndex = 2500; el.querySelector('.cnt').textContent = G.lv.total[completed.cat] + '/' + G.lv.total[completed.cat]; }
        else if (ids.includes(id)) {
          el.classList.add('fly', 'tucking'); el.classList.remove('down', 'covered', 'tucked');
          el.style.zIndex = 2400 + k;
          el.style.transform = `translate3d(${sx}px,${L.top}px,0)`;
          pos[id] = { x: sx, y: L.top };
        }
        G.lastWhere[id] = 'done';
      });
    }
    render();
    if (completed) setTimeout(() => celebrate(completed, win), 380);
    tutorialAfterMove(mv, ids);
    if (win) { G.won = true; setTimeout(winLevel, 2300); return; }
    if (G.s.moves >= budget()) setTimeout(() => { if (!G.won) outOfMoves(); }, 900);
    else if (!E.legalMoves(G.lv, G.s).length) setTimeout(() => { if (!G.won) stuck(); }, 900);
    contextTips();
  }

  function showCombo() {
    const c = $('#combo');
    c.textContent = 'コンボ ×' + G.combo;
    c.classList.remove('on'); void c.offsetWidth; c.classList.add('on');
    clearTimeout(showCombo.t); showCombo.t = setTimeout(() => c.classList.remove('on'), 1800);
  }

  // ---------- undo / restart ----------
  $('#undoBtn').onclick = () => {
    if (!G || G.dealing || G.won || !G.undo.length || drag) return;
    if (G.busyUntil && performance.now() < G.busyUntil) return;
    stopGuide(true);
    if (G.tut && G.tut.step) { SFX.bad(); return; }
    if (G.undos <= 0) { SFX.bad(); coach('この レベルの <b>もどす</b> は もう つかいきったよ！', 3500); return; }
    G.undos--;
    const used = G.s.moves;
    const prev = G.undo.pop();
    // bring back cards of a category that was completed by the undone move
    G.s = prev; G.s.moves = used; // undo restores the board but not the moves used
    G.lv.cards.forEach((c, id) => { const el = els[id]; delete el.dataset.bursting; el.style.opacity = ''; });
    G.combo = 0;
    SFX.undo();
    render();
  };
  $('#restartBtn').onclick = () => {
    if (!G || G.dealing) return;
    SFX.click();
    if (G.tut) { startLevel(G.idx); return; }
    confirmModal('さいしょから やりなおす？', () => startLevel(G.idx));
  };
  $('#hintBtn').onclick = () => { if (G && !G.dealing && !G.won) hint(); };
  $('#menuBtn').onclick = () => { SFX.click(); menuModal(); };
  $('#mascot').onclick = () => { const m = $('#mascot'); m.classList.remove('jump'); void m.offsetWidth; m.classList.add('jump'); SFX.click(); };

  addEventListener('keydown', e => {
    if (!G || !$('#game').classList.contains('on')) return;
    if (modalOpen()) { if (e.key === 'Escape') closeModal(); return; }
    if (e.key === ' ') { e.preventDefault(); onDeckTap(); }
    else if (e.key === 'z' || e.key === 'Z') $('#undoBtn').click();
    else if (e.key === 'h' || e.key === 'H') $('#hintBtn').click();
    else if (e.key === 'Escape') menuModal();
  });

  // ---------- hint ----------
  function hint() {
    if (G.tut && G.tut.step) { SFX.hint(); showTutorialGuide(); return; }
    if (G.s.moves >= budget()) { outOfMoves(); return; }
    if (G.hints <= 0) { SFX.bad(); coach('この レベルの <b>ヒント</b> は もう つかいきったよ！', 3500); return; }
    if (guideState) return; // a hint is already showing
    SFX.hint();
    G.hints--; G.hintUsed++;
    updateHud();
    const res = E.solve(G.lv, G.s, 60000, Date.now() + 1200);
    let mv = res.path && res.path[0];
    if (!mv) {
      if (!res.aborted) {
        G.hints++; updateHud(); // no hint was given, so don't use one up
        if (G.undo.length && G.undos > 0) {
          coach('このままでは クリアできないかも… <b>もどす</b> で すこし もどってみよう！', 5000);
          const u = $('#undoBtn'); u.classList.add('pulse'); setTimeout(() => u.classList.remove('pulse'), 3000);
        } else coach('このままでは クリアできないかも… <b>やりなおし</b> で もういちど ちょうせんしよう！', 5000);
        return;
      }
      mv = E.legalMoves(G.lv, G.s)[0];
      if (!mv) return;
    }
    guide(mv, false);
  }

  // Visual guide for a move: glow source & target, ghost card + hand gliding between them.
  let guideState = null;
  function stopGuide(keepTut) {
    if (guideState) { cancelAnimationFrame(guideState.raf); guideState.ghost && guideState.ghost.remove(); guideState = null; }
    $('#hand').classList.remove('on');
    board.querySelectorAll('.hint').forEach(x => x.classList.remove('hint'));
    if (!keepTut) board.querySelectorAll('.tut,.tutok').forEach(x => x.classList.remove('tut', 'tutok'));
  }
  function guide(mv, loop) {
    stopGuide(true);
    const bx = board.getBoundingClientRect();
    const hand = $('#hand');
    if (mv.t === 'draw') {
      deckEl.classList.add('hint');
      const top = G.s.deck.length ? els[G.s.deck[G.s.deck.length - 1]] : null;
      if (top) top.classList.add('hint');
      const x = bx.left + L.deckX + L.cw * 0.55, y = bx.top + L.top + L.ch * 0.5;
      guideState = { t0: performance.now() };
      hand.classList.add('on');
      const tick = now => {
        const k = ((now - guideState.t0) % 1100) / 1100;
        const press = k < 0.25 ? k / 0.25 : k < 0.45 ? 1 - (k - 0.25) / 0.2 : 0;
        hand.style.transform = `translate(${x - 18}px,${y - 4 + press * 8}px) scale(${1 - press * 0.1})`;
        if (loop || now - guideState.t0 < 3300) guideState.raf = requestAnimationFrame(tick); else stopGuide(true);
      };
      guideState.raf = requestAnimationFrame(tick);
      return;
    }
    const ids = E.unitAt(G.lv, G.s, mv.from);
    if (!ids) return;
    ids.forEach(id => els[id].classList.add('hint'));
    const tEl = targetEl(mv.to); tEl.classList.add('hint');
    const p0 = pos[ids[0]], tr = targetRect(mv.to);
    const ghost = document.createElement('div');
    ghost.className = 'ghost';
    ghost.style.width = L.cw + 'px'; ghost.style.height = L.ch + 'px';
    ghost.innerHTML = els[ids[0]].querySelector('.front').outerHTML;
    ghost.firstChild.style.position = 'absolute';
    document.body.appendChild(ghost);
    guideState = { ghost, t0: performance.now() };
    hand.classList.add('on');
    const ax = bx.left + p0.x, ay = bx.top + p0.y, cx = bx.left + tr.x, cy = bx.top + tr.y + (mv.to.k === 'col' && G.s.cols[mv.to.i].length ? L.dUp : 0);
    const ease = k => k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
    const tick = now => {
      const k = ((now - guideState.t0) % 1800) / 1800;
      const m = k < 0.15 ? 0 : k > 0.8 ? 1 : ease((k - 0.15) / 0.65);
      const x = ax + (cx - ax) * m, y = ay + (cy - ay) * m - Math.sin(m * Math.PI) * 30;
      ghost.style.transform = `translate(${x}px,${y}px) scale(${1 + Math.sin(m * Math.PI) * 0.05})`;
      ghost.style.opacity = k > 0.85 ? (1 - (k - 0.85) / 0.15) * 0.75 : k < 0.08 ? k / 0.08 * 0.75 : 0.75;
      hand.style.transform = `translate(${x + L.cw * 0.45}px,${y + L.ch * 0.4}px)`;
      if (loop || now - guideState.t0 < 3600) guideState.raf = requestAnimationFrame(tick); else stopGuide(true);
    };
    guideState.raf = requestAnimationFrame(tick);
  }

  // ---------- celebration ----------
  function celebrate(ev, isWin) {
    const sx = L.slotX(ev.slot) + L.cw / 2, sy = L.top + L.ch / 2;
    const bx = board.getBoundingClientRect();
    const gx = bx.left + sx, gy = bx.top + sy;
    SFX.complete();
    const fx = $('#fx');
    const ray = document.createElement('div'); ray.className = 'ray'; ray.style.left = gx + 'px'; ray.style.top = gy + 'px'; fx.appendChild(ray);
    const ring = document.createElement('div'); ring.className = 'ring'; ring.style.left = gx + 'px'; ring.style.top = gy + 'px'; fx.appendChild(ring);
    setTimeout(() => { ray.remove(); ring.remove(); }, 1700);
    sparks(sx, sy, 18, '#ffe27a');
    confetti(gx, gy, 70, false);
    // fan the words out of the category card, then lift away
    const catId = ev.ids[0];
    const words = ev.ids.slice(1);
    const n = words.length;
    words.forEach((id, k) => {
      const el = els[id];
      el.dataset.bursting = '1';
      el.classList.remove('gone', 'tucked', 'tucking', 'down', 'covered');
      el.style.zIndex = 2600 + k;
      const ang = (k - (n - 1) / 2) * Math.min(16, 60 / n);
      const dx = (k - (n - 1) / 2) * L.cw * 0.42;
      const a = el.animate([
        { transform: `translate3d(${sx - L.cw / 2}px,${sy - L.ch / 2}px,0) rotate(0deg) scale(.9)`, opacity: 0 },
        { transform: `translate3d(${sx - L.cw / 2 + dx}px,${sy - L.ch / 2 + L.ch * 0.55 + Math.abs(dx) * 0.15}px,0) rotate(${ang}deg) scale(1)`, opacity: 1, offset: 0.35 },
        { transform: `translate3d(${sx - L.cw / 2 + dx}px,${sy - L.ch / 2 + L.ch * 0.55 + Math.abs(dx) * 0.15}px,0) rotate(${ang}deg) scale(1)`, opacity: 1, offset: 0.7 },
        { transform: `translate3d(${sx - L.cw / 2 + dx * 1.3}px,${sy - L.ch * 1.2}px,0) rotate(${ang * 1.6}deg) scale(.7)`, opacity: 0 },
      ], { duration: 1400, easing: 'cubic-bezier(.3,1.1,.4,1)', delay: k * 40, fill: 'forwards' });
      a.onfinish = () => { a.cancel(); el.classList.add('gone'); delete el.dataset.bursting; };
    });
    const cel = els[catId];
    cel.dataset.bursting = '1';
    cel.classList.add('catglow');
    cel.style.zIndex = 2700;
    const ca = cel.animate([
      { transform: `translate3d(${sx - L.cw / 2}px,${sy - L.ch / 2}px,0) scale(1)`, opacity: 1 },
      { transform: `translate3d(${sx - L.cw / 2}px,${sy - L.ch / 2}px,0) scale(1.15)`, opacity: 1, offset: 0.25 },
      { transform: `translate3d(${sx - L.cw / 2}px,${sy - L.ch / 2}px,0) scale(1.1)`, opacity: 1, offset: 0.7 },
      { transform: `translate3d(${sx - L.cw / 2}px,${sy - L.ch / 2 - 30}px,0) scale(.6)`, opacity: 0 },
    ], { duration: 1500, easing: 'ease-in-out', fill: 'forwards' });
    ca.onfinish = () => { ca.cancel(); cel.classList.add('gone'); cel.classList.remove('catglow'); delete cel.dataset.bursting; };
    // banner
    const c = D.cats[ev.cat];
    const b = document.createElement('div'); b.className = 'banner';
    b.innerHTML = `<div class="big">${isWin ? 'ぜんぶ かんせい！' : PRAISE[Math.floor(Math.random() * PRAISE.length)]}</div><div class="chip">${CROWN_S.replace('<svg', '<svg style="width:18px"')} ${c.en}</div>`;
    fx.appendChild(b); setTimeout(() => b.remove(), 1800);
    const m = $('#mascot'); m.classList.add('happy'); m.classList.remove('jump'); void m.offsetWidth; m.classList.add('jump');
    setTimeout(() => m.classList.remove('happy'), 2200);
  }

  function pop(el) { el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop'); setTimeout(() => el.classList.remove('pop'), 400); }
  function sparks(x, y, n, color) {
    const bx = board.getBoundingClientRect();
    for (let i = 0; i < n; i++) {
      const s = document.createElement('div'); s.className = 'spark';
      const a = Math.random() * Math.PI * 2, d = 40 + Math.random() * 60;
      s.style.left = (bx.left + x) + 'px'; s.style.top = (bx.top + y) + 'px';
      s.style.setProperty('--dx', Math.cos(a) * d + 'px'); s.style.setProperty('--dy', Math.sin(a) * d + 'px'); s.style.setProperty('--c', color);
      $('#fx').appendChild(s); setTimeout(() => s.remove(), 650);
    }
  }
  function floatText(x, y, txt, jp, cls) {
    const bx = board.getBoundingClientRect();
    const f = document.createElement('div'); f.className = 'ftxt' + (jp ? ' jp' : '') + (cls ? ' ' + cls : '');
    f.textContent = txt; f.style.left = (bx.left + x) + 'px'; f.style.top = (bx.top + y) + 'px';
    $('#fx').appendChild(f); setTimeout(() => f.remove(), 1150);
  }

  // confetti
  const cv = $('#confetti'), cx2 = cv.getContext('2d');
  let parts = [], confRaf = 0;
  const CONF_COLORS = ['#ffd84a', '#ff6b9a', '#4fe3b5', '#6bb8ff', '#ffffff', '#ff9a3c', '#c58cff'];
  function confetti(x, y, n, rain) {
    cv.width = innerWidth * devicePixelRatio; cv.height = innerHeight * devicePixelRatio;
    for (let i = 0; i < n; i++) {
      const a = rain ? Math.PI / 2 : -Math.PI / 2 + (Math.random() - 0.5) * 2.4;
      const sp = rain ? 1 + Math.random() * 3 : 5 + Math.random() * 9;
      parts.push({ x: rain ? Math.random() * innerWidth : x, y: rain ? -20 - Math.random() * innerHeight * 0.6 : y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
        w: 6 + Math.random() * 6, h: 4 + Math.random() * 4, r: Math.random() * 6, vr: (Math.random() - 0.5) * 0.4, c: CONF_COLORS[i % CONF_COLORS.length], life: rain ? 400 : 140 });
    }
    if (!confRaf) confRaf = requestAnimationFrame(confTick);
  }
  function confTick() {
    const dpr = devicePixelRatio;
    cx2.setTransform(dpr, 0, 0, dpr, 0, 0);
    cx2.clearRect(0, 0, innerWidth, innerHeight);
    parts = parts.filter(p => p.life > 0 && p.y < innerHeight + 30);
    for (const p of parts) {
      p.vy += 0.25; p.vx *= 0.985; p.vy *= 0.985; p.x += p.vx; p.y += p.vy; p.r += p.vr; p.life--;
      cx2.save(); cx2.translate(p.x, p.y); cx2.rotate(p.r); cx2.scale(1, Math.cos(p.r * 2));
      cx2.fillStyle = p.c; cx2.globalAlpha = Math.min(1, p.life / 30); cx2.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); cx2.restore();
    }
    if (parts.length) confRaf = requestAnimationFrame(confTick);
    else { confRaf = 0; cx2.clearRect(0, 0, innerWidth, innerHeight); }
  }

  // ---------- win / lose ----------
  function starsFor() {
    if (G.idx === 0) return 3;
    if (G.continued) return 1;
    const used = G.s.moves, par = G.lv.par, slack = G.lv.budget - par;
    if (used <= par + 2) return 3;
    if (used <= par + Math.ceil(slack * 0.6)) return 2;
    return 1;
  }
  function winLevel() {
    if (!G) return;
    stopGuide(); hideCoach();
    const st = starsFor();
    const n = G.idx + 1;
    save.stars[n] = Math.max(save.stars[n] || 0, st);
    if (save.unlocked < n + 1) save.unlocked = Math.min(n + 1, LEVELS.length);
    persist();
    SFX.win();
    confetti(0, 0, 160, true);
    const cats = G.lv.cats.map(cid => {
      const c = D.cats[cid];
      const words = G.lv.cards.filter(x => x.t === 'w' && x.cat === cid).map(x => `<span class="w"><span>${x.en}</span></span>`).join('');
      return `<div class="wc"><b>${c.en}</b>${words}</div>`;
    }).join('');
    const last = G.idx === LEVELS.length - 1;
    openModal(`<div class="mbox wide"><div class="masc happy">${mascotSVG()}</div>
      <h2>レベル ${n} クリア！</h2>
      <div class="stars">${[1, 2, 3].map(k => `<span class="s${k}" id="st${k}">${STAR(false)}</span>`).join('')}</div>
      ${G.idx === 0 ? '' : `<div class="statline">${G.s.moves} <span>てかず で クリア</span></div>`}
      <div class="wordlist">${cats}</div>
      <div class="btns">
        ${last ? '<button class="mbtn gold" id="wMap">ぜんぶ クリア！ マップへ</button>' : '<button class="mbtn go" id="wNext">つぎの レベルへ ▶</button>'}
        <div class="btnrow" style="display:flex;gap:10px"><button class="mbtn" style="flex:1" id="wAgain">もういちど</button><button class="mbtn" style="flex:1" id="wMap2">マップ</button></div>
      </div></div>`);
    for (let k = 1; k <= st; k++) setTimeout(() => { const e = document.getElementById('st' + k); if (e) { e.innerHTML = STAR(true); e.firstChild.classList.add('on'); SFX.star(k - 1); } }, 350 + k * 320);
    const nx = $('#wNext'); if (nx) nx.onclick = () => { SFX.click(); startLevel(G.idx + 1); };
    const wm = $('#wMap'); if (wm) wm.onclick = () => { SFX.click(); closeModal(); goMap(); };
    $('#wMap2').onclick = () => { SFX.click(); closeModal(); goMap(); };
    $('#wAgain').onclick = () => { SFX.click(); startLevel(G.idx); };
  }
  function outOfMoves() {
    if (modalOpen() || G.won) return;
    SFX.lose();
    const canMore = !G.continued;
    openModal(`<div class="mbox"><div class="masc">${mascotSVG()}</div><h2>てかずが なくなっちゃった！</h2>
      <p>${canMore ? 'あと すこし！ もう すこし つづけてみよう。' : 'ざんねん！ もういちど ちょうせんしよう！'}</p>
      <div class="btns">${canMore ? '<button class="mbtn go" id="oMore">+10 てかずで つづける（1かいだけ）</button>' : ''}<button class="mbtn${canMore ? '' : ' go'}" id="oRe">さいしょから</button></div></div>`);
    if (canMore) $('#oMore').onclick = () => { SFX.click(); G.extra += 10; G.continued = true; closeModal(); updateHud(); };
    $('#oRe').onclick = () => { SFX.click(); startLevel(G.idx); };
  }

  function stuck() {
    if (modalOpen() || G.won) return;
    SFX.lose();
    openModal(`<div class="mbox"><div class="masc">${mascotSVG()}</div><h2>うごかせる カードが ない！</h2>
      <p><b>もどす</b> で もどるか、さいしょから やりなおそう。</p>
      <div class="btns">${G.undos > 0 && G.undo.length ? `<button class="mbtn go" id="sUndo">もどす（のこり ${G.undos}）</button>` : ''}<button class="mbtn${G.undos > 0 ? '' : ' go'}" id="sRe">さいしょから</button></div></div>`);
    if ($('#sUndo')) $('#sUndo').onclick = () => { SFX.click(); closeModal(); $('#undoBtn').click(); };
    $('#sRe').onclick = () => { SFX.click(); startLevel(G.idx); };
  }

  // ---------- modals ----------
  function openModal(html) { const m = $('#modal'); m.innerHTML = html; m.classList.add('on'); }
  function closeModal() { const m = $('#modal'); m.classList.remove('on'); m.innerHTML = ''; }
  const modalOpen = () => $('#modal').classList.contains('on');
  function confirmModal(q, yes) {
    openModal(`<div class="mbox"><h2 style="font-size:24px">${q}</h2><div class="btns"><button class="mbtn go" id="cY">はい</button><button class="mbtn" id="cN">いいえ</button></div></div>`);
    $('#cY').onclick = () => { SFX.click(); closeModal(); yes(); };
    $('#cN').onclick = () => { SFX.click(); closeModal(); };
  }
  function toggles() {
    return `<div class="toggle" id="tSound">こうかおん<span class="sw${save.sound ? ' on' : ''}"></span></div>
      <div class="toggle" id="tMusic">おんがく<span class="sw${save.music !== false ? ' on' : ''}"></span></div>
      <button class="mbtn" id="tFs">ぜんがめん</button>`;
  }
  function bindToggles() {
    $('#tSound').onclick = () => { save.sound = !save.sound; SFX.setEnabled(save.sound); persist(); $('#tSound .sw').classList.toggle('on', save.sound); SFX.click(); };
    $('#tMusic').onclick = () => { save.music = save.music === false; MUSIC.setEnabled(save.music); persist(); $('#tMusic .sw').classList.toggle('on', save.music); SFX.click(); };
    $('#tFs').onclick = () => { SFX.click(); toggleFS(); };
  }
  function settingsModal() {
    openModal(`<div class="mbox"><h2>せってい</h2><div class="btns">${toggles()}<button class="mbtn go" id="sOk">OK</button></div></div>`);
    bindToggles(); $('#sOk').onclick = () => { SFX.click(); closeModal(); };
  }
  function menuModal() {
    if (!G) return;
    openModal(`<div class="mbox"><h2>メニュー</h2><div class="btns">
      <button class="mbtn go" id="mGo">つづける</button>${toggles()}
      <button class="mbtn" id="mRe">さいしょから やりなおす</button>
      <button class="mbtn" id="mMap">マップへ</button><button class="mbtn" id="mTitle">タイトルへ</button></div></div>`);
    bindToggles();
    $('#mGo').onclick = () => { SFX.click(); closeModal(); };
    $('#mRe').onclick = () => { SFX.click(); startLevel(G.idx); };
    $('#mMap').onclick = () => { SFX.click(); closeModal(); goMap(); };
    $('#mTitle').onclick = () => { SFX.click(); closeModal(); goTitle(); };
  }

  // ---------- coach bubble ----------
  let coachT = 0;
  function coach(html, ms) {
    const c = $('#coach');
    c.innerHTML = html;
    c.classList.remove('on'); void c.offsetWidth; c.classList.add('on');
    clearTimeout(coachT);
    if (ms) coachT = setTimeout(hideCoach, ms);
  }
  function hideCoach() { $('#coach').classList.remove('on'); clearTimeout(coachT); }
  function coachOnce(key, html, ms) {
    if (save.tips[key]) return false;
    save.tips[key] = 1; persist();
    coach(html, ms || 6000);
    return true;
  }
  function levelTips() {
    if (G.idx === 1) setTimeout(() => coach('こまったら <b>💡ヒント</b>。まちがえたら <b>↩もどす</b> で もどれるよ！ どちらも <b>1レベルに 3かい</b> まで。', 7000), 300);
    else if (G.idx === 2) setTimeout(() => {
      coach('「<b>のこり てかず</b>」が 0に なる まえに ぜんぶ かんせいさせよう！ カードを うごかすと 1 へるよ。', 7000);
      const p = $('#movesPill'); p.classList.add('low'); setTimeout(() => updateHud(), 2500);
    }, 300);
    else if (G.lv.maxRecycle != null && coachOnce('recycleLimit' + G.lv.maxRecycle, `この ワールドから、やまふだを めくりなおせるのは <b>${G.lv.maxRecycle}かい</b> まで！`, 6500)) {}
    else if (G.lv.slots === 4 && coachOnce('slots4', 'この ワールドから きんいろカードの ばしょが <b>4つ</b> に なるよ！')) {}
  }
  function contextTips() {
    if (G.tut) return;
    if (G.s.cols.some(c => !c.length)) coachOnce('empty', 'からっぽの れつには、<b>どの カードでも</b> おけるよ！');
    if (!G.s.deck.length && G.s.waste.length && E.canRecycle(G.lv, G.s)) coachOnce('recycle', 'やまふだが なくなったら、タップで <b>もういちど</b> めくれるよ。');
  }

  // ---------- tutorial (level 1) ----------
  const TUT = [
    { from: '#fruits', to: 'slot', say: 'きんいろの <b>Fruits</b> カードを、うえの あいている ばしょへ ドラッグしよう！' },
    { from: 'fruits/apple', to: 'found', say: '<b>apple</b> は くだもの（Fruits）だね。<b>Fruits</b> の カードへ うごかそう！' },
    { from: 'animals/cat', to: { col: 'animals/dog' }, say: '<b>cat</b> と <b>dog</b> は おなじ なかま！ cat を dog の うえに かさねよう。' },
    { draw: true, say: 'うごかせる カードが ない ときは、<b>やまふだ</b> を タップ！' },
    { from: '#animals', to: 'slot', say: 'きんいろカードが でた！ <b>Animals</b> を あいている ばしょへ！' },
    { from: 'animals/dog', to: 'found', say: 'かさねた カードは <b>まとめて</b> うごかせるよ！ dog と cat を Animals へ！' },
    { from: 'animals/rabbit', to: 'found', say: 'さいごに <b>rabbit</b>！ これで Animals が かんせいするよ！' },
    { free: true, say: 'やったね！ のこりの カードも ドラッグして かたづけよう！' },
  ];
  function refId(ref) {
    if (ref[0] === '#') return G.lv.cards.findIndex(c => c.t === 'c' && c.cat === ref.slice(1));
    const [cat, en] = ref.split('/');
    return G.lv.cards.findIndex(c => c.t === 'w' && c.cat === cat && c.en === en);
  }
  function startTutorial() {
    G.tut = { i: -1, step: null };
    openModal(`<div class="mbox"><div class="masc">${mascotSVG()}</div><h2>ようこそ！</h2>
      <p>ぼくは <b style="color:#ffd27a">マガリ</b>。ながさきの しっぽが まがった ねこだよ！<br>ことばを <b style="color:#ffd27a">なかまの きんいろカード</b> に あつめよう！</p>
      <div class="btns"><button class="mbtn go" id="tGo">やってみよう！</button></div></div>`);
    $('#tGo').onclick = () => { SFX.click(); closeModal(); nextTutStep(); };
  }
  function nextTutStep() {
    const t = G.tut; t.i++;
    const st = TUT[t.i];
    board.querySelectorAll('.tut,.tutok').forEach(x => x.classList.remove('tut', 'tutok'));
    stopGuide();
    if (!st || st.free) {
      t.step = null;
      board.classList.remove('tutlock');
      if (st) coach(st.say, 6000);
      G.tut = null;
      return;
    }
    t.step = st;
    board.classList.add('tutlock');
    setTimeout(() => { if (G.tut && G.tut.step === st) { coach(st.say); showTutorialGuide(); } }, t.i === 0 ? 200 : 650);
  }
  function tutDest(st) {
    if (st.to === 'slot') return G.s.found.indexOf(null) >= 0 ? { k: 'found', i: G.s.found.indexOf(null) } : null;
    if (st.to === 'found') { const cat = G.lv.cards[refId(st.from)].cat; const i = G.s.found.findIndex(f => f && f.cat === cat); return i >= 0 ? { k: 'found', i } : null; }
    const id = refId(st.to.col);
    const i = G.s.cols.findIndex(c => c.some(x => x.id === id));
    return { k: 'col', i };
  }
  function tutAllows(leadId, d) {
    const st = G.tut && G.tut.step;
    if (!st) return true;
    if (st.draw) return false;
    if (leadId !== refId(st.from)) return false;
    const want = tutDest(st);
    if (st.to === 'slot') return d.k === 'found' && !G.s.found[d.i];
    return want && want.k === d.k && want.i === d.i;
  }
  function showTutorialGuide() {
    const st = G.tut && G.tut.step;
    if (!st) return;
    board.querySelectorAll('.tut,.tutok').forEach(x => x.classList.remove('tut', 'tutok'));
    if (st.draw) {
      const top = G.s.deck[G.s.deck.length - 1];
      els[top].classList.add('tut');
      guide({ t: 'draw' }, true);
      return;
    }
    const id = refId(st.from), src = srcOf(id);
    const d = tutDest(st);
    const ids = E.unitAt(G.lv, G.s, src);
    ids.forEach(x => els[x].classList.add('tut'));
    const tEl = targetEl(d);
    if (tEl.classList.contains('card')) tEl.classList.add('tutok'); else tEl.classList.add('tut');
    if (G.s.found[d.i] && d.k === 'found') els[G.s.found[d.i].ids[0]].classList.add('tutok');
    if (d.k === 'col') { const col = G.s.cols[d.i]; col.forEach(x => { if (x.up) els[x.id].classList.add('tutok'); }); }
    guide({ t: 'mv', from: src, to: d }, true);
  }
  function tutorialAfterMove(mv, ids) {
    if (!G.tut || !G.tut.step) return;
    const st = G.tut.step;
    const ok = st.draw ? mv.t === 'draw' : (ids[0] === refId(st.from));
    if (ok) { hideCoach(); setTimeout(nextTutStep, 0); }
  }
  function maybeRemindTutorial() {
    if (G && G.tut && G.tut.step) { coach(G.tut.step.say); showTutorialGuide(); }
  }

  // ---------- go ----------
  goTitle();
  // reveal only after both fonts are ready (all text appears together)
  const reveal = () => document.documentElement.classList.remove('loading');
  try {
    Promise.all([
      document.fonts.load('800 20px "M PLUS Rounded 1c"', 'あア'),
      document.fonts.load('600 20px Fredoka', 'Aa'),
      document.fonts.load('700 20px Fredoka', 'Aa'),
    ]).then(() => document.fonts.ready).then(() => requestAnimationFrame(reveal), reveal);
    setTimeout(reveal, 3000); // never wait forever on a slow network
  } catch (e) { reveal(); }
  window.__ws = { get G() { return G; }, startLevel, E, commit: mv => commit(mv, mv.t === 'draw' ? [] : (E.unitAt(G.lv, G.s, mv.from) || [])) };
})();
