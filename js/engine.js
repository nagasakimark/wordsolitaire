/* Word Solitaire — rules engine, solver and "simple player" bot.
   Shared by the game (browser) and tools/build-levels.js (node). */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.WSEngine = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  // ---------- state ----------
  // level: { cards:[{t:'c'|'w', cat, en}], cols:[[{id,up}]], deck:[ids], slots:n, total:{cat:n} }
  function newState(level) {
    return {
      cols: level.cols.map(c => c.map(x => ({ id: x.id, up: !!x.up }))),
      deck: level.deck.slice(),   // last element = top of deck
      waste: [],                  // last element = top of waste
      found: new Array(level.slots).fill(null), // {cat, n, ids:[]}
      done: [],
      moves: 0,
      recycles: 0,
    };
  }

  function clone(s) {
    return {
      cols: s.cols.map(c => c.map(x => ({ id: x.id, up: x.up }))),
      deck: s.deck.slice(),
      waste: s.waste.slice(),
      found: s.found.map(f => f ? { cat: f.cat, n: f.n, ids: f.ids.slice() } : null),
      done: s.done.slice(),
      moves: s.moves,
      recycles: s.recycles || 0,
    };
  }

  function key(s) {
    let k = '';
    for (const c of s.cols) { for (const x of c) k += (x.up ? '' : '~') + x.id + ','; k += '|'; }
    k += 'D' + s.deck.join(',') + 'W' + s.waste.join(',') + 'F';
    for (const f of s.found) k += (f ? f.cat + ':' + f.n : '-') + ';';
    return k + 'R' + (s.recycles || 0);
  }

  // Run of face-up words of one category at the top of a column: returns start index (or -1).
  function runStart(lv, col) {
    const n = col.length;
    if (!n) return -1;
    const top = col[n - 1];
    if (!top.up) return -1;
    const tc = lv.cards[top.id];
    if (tc.t === 'c') return n - 1;
    let i = n - 1;
    while (i - 1 >= 0 && col[i - 1].up) {
      const c = lv.cards[col[i - 1].id];
      if (c.t !== 'w' || c.cat !== tc.cat) break;
      i--;
    }
    return i;
  }

  // Which cards are movable as a unit from a source
  function unitAt(lv, s, src) {
    if (src.k === 'waste') return s.waste.length ? [s.waste[s.waste.length - 1]] : null;
    if (src.k === 'col') {
      const col = s.cols[src.i];
      const rs = runStart(lv, col);
      if (rs < 0 || src.idx < rs || src.idx >= col.length) return null;
      return col.slice(src.idx).map(x => x.id);
    }
    return null;
  }

  function canPlace(lv, s, ids, dst) {
    const first = lv.cards[ids[0]];
    if (dst.k === 'found') {
      const f = s.found[dst.i];
      if (!f) return first.t === 'c' && ids.length === 1;
      return first.t === 'w' && first.cat === f.cat;
    }
    if (dst.k === 'col') {
      const col = s.cols[dst.i];
      if (!col.length) return true;
      const top = col[col.length - 1];
      if (!top.up) return false;
      const tc = lv.cards[top.id];
      return tc.t === 'w' && first.t === 'w' && tc.cat === first.cat;
    }
    return false;
  }

  function sameSrc(src, dst) { return src.k === 'col' && dst.k === 'col' && src.i === dst.i; }

  // Apply a move. Returns { s, events } or null if illegal.
  function apply(lv, s0, mv) {
    const s = clone(s0);
    const ev = [];
    if (mv.t === 'draw') {
      if (s.deck.length) {
        const id = s.deck.pop();
        s.waste.push(id);
        ev.push({ e: 'draw', id });
      } else if (s.waste.length) {
        if (!canRecycle(lv, s)) return null;
        s.recycles = (s.recycles || 0) + 1;
        s.deck = s.waste.reverse();
        s.waste = [];
        ev.push({ e: 'recycle' });
      } else return null;
      s.moves++;
      return { s, events: ev };
    }
    const ids = unitAt(lv, s, mv.from);
    if (!ids || sameSrc(mv.from, mv.to) || !canPlace(lv, s, ids, mv.to)) return null;
    // remove
    if (mv.from.k === 'waste') s.waste.pop();
    else {
      const col = s.cols[mv.from.i];
      col.splice(mv.from.idx);
      if (col.length && !col[col.length - 1].up) { col[col.length - 1].up = true; ev.push({ e: 'flip', id: col[col.length - 1].id }); }
    }
    // place
    if (mv.to.k === 'found') {
      const f = s.found[mv.to.i];
      if (!f) { s.found[mv.to.i] = { cat: lv.cards[ids[0]].cat, n: 0, ids: [ids[0]] }; ev.push({ e: 'open', cat: lv.cards[ids[0]].cat, slot: mv.to.i }); }
      else {
        for (const id of ids) { f.ids.push(id); f.n++; }
        ev.push({ e: 'found', cat: f.cat, n: ids.length, slot: mv.to.i });
        if (f.n >= lv.total[f.cat]) {
          ev.push({ e: 'complete', cat: f.cat, slot: mv.to.i, ids: f.ids.slice() });
          s.done.push(f.cat);
          s.found[mv.to.i] = null;
        }
      }
    } else {
      for (const id of ids) s.cols[mv.to.i].push({ id, up: true });
      ev.push({ e: 'stack', n: ids.length });
    }
    s.moves++;
    if (isWon(lv, s)) ev.push({ e: 'win' });
    return { s, events: ev };
  }

  // how many more times the waste can be turned back into the deck (Infinity = no limit)
  function recyclesLeft(lv, s) { return lv.maxRecycle == null ? Infinity : lv.maxRecycle - (s.recycles || 0); }
  function canRecycle(lv, s) { return recyclesLeft(lv, s) > 0; }

  function isWon(lv, s) { return s.done.length === lv.cats.length; }

  // All legal moves (with light pruning of pointless ones), in a sensible priority order.
  function legalMoves(lv, s, opts) {
    opts = opts || {};
    const out = [];
    const srcs = [];
    s.cols.forEach((col, i) => {
      const rs = runStart(lv, col);
      if (rs < 0) return;
      srcs.push({ k: 'col', i, idx: rs, whole: rs === 0, reveals: rs > 0 && !col[rs - 1].up });
      if (opts.partial) for (let j = rs + 1; j < col.length; j++) srcs.push({ k: 'col', i, idx: j, partial: true });
    });
    if (s.waste.length) srcs.push({ k: 'waste' });
    const emptyCols = [];
    s.cols.forEach((c, i) => { if (!c.length) emptyCols.push(i); });
    for (const src of srcs) {
      const ids = unitAt(lv, s, src);
      const first = lv.cards[ids[0]];
      // to foundation
      for (let i = 0; i < s.found.length; i++) {
        const f = s.found[i];
        if (f && first.t === 'w' && f.cat === first.cat) out.push({ t: 'mv', from: src, to: { k: 'found', i }, pr: 0 });
      }
      if (first.t === 'c') {
        const fi = s.found.indexOf(null);
        if (fi >= 0) out.push({ t: 'mv', from: src, to: { k: 'found', i: fi }, pr: 1 });
      }
      if (src.partial) continue;
      // to column with same category word on top
      if (first.t === 'w') {
        s.cols.forEach((col, i) => {
          if (!col.length || (src.k === 'col' && src.i === i)) return;
          const top = col[col.length - 1];
          if (!top.up) return;
          const tc = lv.cards[top.id];
          if (tc.t === 'w' && tc.cat === first.cat) out.push({ t: 'mv', from: src, to: { k: 'col', i }, pr: src.reveals || src.whole ? 2 : 4 });
        });
      }
      // to an empty column (only one empty target needed; skip moving a whole column)
      if (emptyCols.length && !(src.k === 'col' && src.whole)) {
        out.push({ t: 'mv', from: src, to: { k: 'col', i: emptyCols[0] }, pr: src.reveals ? 3 : 5 });
      }
    }
    if (s.deck.length || (s.waste.length && canRecycle(lv, s))) out.push({ t: 'draw', pr: 6 });
    out.sort((a, b) => a.pr - b.pr);
    return out;
  }

  // ---------- full-information solver (DFS + memo) ----------
  // Returns array of moves to win, or null. maxNodes bounds the work.
  function solve(lv, s0, maxNodes, deadline) {
    maxNodes = maxNodes || 200000;
    const seen = new Set();
    let nodes = 0;
    const path = [];
    let aborted = false;
    function dfs(s, depth) {
      if (isWon(lv, s)) return true;
      if (++nodes > maxNodes || depth > 400) { aborted = aborted || nodes > maxNodes; return false; }
      if (deadline && (nodes & 255) === 0 && Date.now() > deadline) { aborted = true; nodes = maxNodes + 1; return false; }
      const k = key(s);
      if (seen.has(k)) return false;
      seen.add(k);
      const moves = legalMoves(lv, s);
      for (const mv of moves) {
        const r = apply(lv, s, mv);
        if (!r) continue;
        path.push(mv);
        if (dfs(r.s, depth + 1)) return true;
        path.pop();
        if (nodes > maxNodes) return false;
      }
      return false;
    }
    const ok = dfs(clone(s0), 0);
    return ok ? { path: path.slice(), nodes } : { path: null, nodes, aborted };
  }

  // ---------- simple player bot ----------
  // Plays like a sensible child: obvious moves first, no look-ahead, never repeats a position.
  function bot(lv, s0, limit) {
    limit = limit || 500;
    let s = clone(s0);
    const seen = new Set([key(s)]);
    const log = [];
    while (!isWon(lv, s) && log.length < limit) {
      const moves = legalMoves(lv, s).filter(m => m.pr <= 3 || m.t === 'draw');
      let moved = false;
      for (const mv of moves) {
        const r = apply(lv, s, mv);
        if (!r) continue;
        const k = key(r.s);
        if (seen.has(k)) continue;
        seen.add(k);
        s = r.s; log.push(mv); moved = true;
        break;
      }
      if (!moved) return { won: false, moves: log.length, log };
    }
    return { won: isWon(lv, s), moves: log.length, log };
  }

  // Expand compact level data (from levels.js) into the engine form.
  function expand(L, cats) {
    const cards = [];
    const total = {};
    const byKey = {};
    L.cats.forEach(cid => {
      const c = cats[cid];
      byKey['#' + cid] = cards.length;
      cards.push({ t: 'c', cat: cid, en: c.en, ja: c.ja });
      total[cid] = 0;
    });
    L.words.forEach(([cid, en, pic]) => {
      byKey[cid + '/' + en] = cards.length;
      const c = cats[cid];
      cards.push({ t: 'w', cat: cid, en, ja: c.gloss[en] || '', pic: pic ? c.pic[en] : '' });
      total[cid]++;
    });
    const ref = r => byKey[r];
    return {
      id: L.id, cats: L.cats.slice(), cards, total, slots: L.slots, par: L.par, budget: L.budget,
      maxRecycle: L.recycles == null ? null : L.recycles,
      cols: L.cols.map(col => col.map((r, i) => ({ id: ref(r), up: i === col.length - 1 }))),
      deck: L.deck.map(ref),
    };
  }

  return { newState, clone, key, apply, legalMoves, unitAt, canPlace, runStart, solve, bot, isWon, expand, recyclesLeft, canRecycle };
});
