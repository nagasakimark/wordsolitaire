// Builds js/levels.js: 60 levels, each checked winnable by the solver AND by a simple
// "sensible child" bot (no look-ahead). The bot's move count sets par and the move budget.
// Usage: node tools/build-levels.js path/to/worksheet/js/data.js
const fs = require('fs');
const path = require('path');
const E = require('../js/engine.js');
const CATS = require('./categories.js');

const dataPath = process.argv[2] || path.join(__dirname, '../../nagasakimark/worksheet/js/data.js');
global.window = {};
eval(fs.readFileSync(dataPath, 'utf8'));
const DATA = window.PS_DATA;
const UNITS = {};
for (const b of DATA.books) for (const u of b.units) UNITS[u.id] = u;

// Words that also fit another category in a way data.js doesn't record.
const EXTRA = {
  bell: ['instruments'], 'candy cane': ['dessert'], 'black cat': ['animals', 'colors'], stocking: ['clothes'],
  skeleton: ['body'], 'Christmas tree': ['nature'], snowman: ['weather'], spider: ['halloween'],
  mask: ['clothes'], cap: ['things'], glue: ['things'], calendar: ['things'], box: ['things'],
  'swimming pool': ['town'], music: ['instruments'], drawing: ['verbs'], reading: ['verbs'], fly: ['bugs'],
  fall: ['verbs'], spring: ['nature'], star: ['nature', 'christmas'], heart: ['body'], water: ['nature', 'verbs'],
  tea: ['drinks'], 'sea otter': ['animals'], penguin: ['animals'], frog: ['sea'], 'sea turtle': ['animals'],
  ate: ['verbs'], swimming: ['verbs', 'activities'], skating: ['activities'], skiing: ['activities'],
  dance: ['activities'], gold: ['things'], orange: ['fruits', 'colors'], America: ['continents'], 'North America': ['countries'],
};

// ---------- validate categories against data.js ----------
const catMap = {};
let bad = 0;
for (const c of CATS) {
  const gloss = {};
  const srcWords = new Map();
  for (const sid of c.src) {
    const u = UNITS[sid];
    if (!u) { console.error('missing unit', sid); bad++; continue; }
    for (const w of u.words) if (!srcWords.has(w.en)) srcWords.set(w.en, w.ja);
  }
  for (const w of c.words) {
    if (!srcWords.has(w)) { console.error(`word "${w}" not found in ${c.src} (${c.id})`); bad++; }
    else gloss[w] = srcWords.get(w);
  }
  const picSeen = new Set();
  for (const [w, p] of Object.entries(c.pic)) {
    if (!c.words.includes(w)) { console.error('pic for unknown word', w); bad++; }
    if (picSeen.has(p)) { console.error('duplicate pic', w, p); bad++; }
    picSeen.add(p);
  }
  catMap[c.id] = { ...c, gloss, srcSet: new Set(srcWords.keys()) };
}
if (bad) { console.error(bad + ' problems'); process.exit(1); }

function fitsOther(word, cid, chosen) {
  for (const o of chosen) {
    if (o === cid) continue;
    if (catMap[o].srcSet.has(word) || catMap[o].words.includes(word)) return true;
    if ((EXTRA[word] || []).includes(o)) return true;
  }
  return false;
}

// ---------- seeded RNG ----------
function rng(seed) {
  return function () {
    seed |= 0; seed = seed + 0x6D2B79F5 | 0;
    let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
const shuffle = (a, r) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const pick = (a, r) => a[Math.floor(r() * a.length)];
const randInt = (lo, hi, r) => lo + Math.floor(r() * (hi - lo + 1));

// ---------- difficulty curve: 6 worlds x 10 levels ----------
const WORLDS = [
// slack = spare moves on top of the bot's count; recycles = times the deck can be turned over (null = any);
// pairs = how many look-alike category pairs must be on the table together
  { cats: [2, 2, 3, 3, 3, 3, 3, 3, 3, 3], w: [3, 3], cols: [3, 3, 3, 3, 4, 4, 4, 4, 4, 4], slots: 3, deck: 0.30, tier: 1, pic: 0.55, slack: 0.35, minSlack: 8, recycles: null, pairs: 0 },
  { cats: [3, 3, 3, 4, 4, 4, 4, 4, 4, 4], w: [3, 4], cols: [4, 4, 4, 4, 4, 4, 4, 4, 4, 4], slots: 3, deck: 0.33, tier: 1, pic: 0.45, slack: 0.32, minSlack: 7, recycles: null, pairs: 0 },
  { cats: [4, 4, 4, 4, 4, 4, 5, 5, 5, 5], w: [3, 4], cols: [4, 4, 4, 5, 5, 5, 5, 5, 5, 5], slots: 3, deck: 0.40, tier: 2, pic: 0.4, slack: 0.25, minSlack: 6, recycles: 3, pairs: 1 },
  { cats: [4, 4, 5, 5, 5, 5, 5, 5, 5, 5], w: [4, 5], cols: [5, 5, 5, 5, 5, 5, 5, 5, 5, 5], slots: 3, deck: 0.42, tier: 2, pic: 0.35, slack: 0.2, minSlack: 5, recycles: 2, pairs: 1 },
  { cats: [5, 5, 5, 5, 5, 6, 6, 6, 6, 6], w: [4, 5], cols: [5, 5, 5, 5, 5, 5, 5, 5, 5, 5], slots: 4, deck: 0.44, tier: 3, pic: 0.25, slack: 0.16, minSlack: 5, recycles: 2, pairs: 2 },
  { cats: [6, 6, 6, 6, 6, 6, 7, 7, 7, 7], w: [4, 5], cols: [5, 5, 5, 6, 6, 6, 6, 6, 6, 6], slots: 4, deck: 0.45, tier: 3, pic: 0.2, slack: 0.13, minSlack: 4, recycles: 2, pairs: 2 },
];

// Hand-made level 1 (scripted tutorial depends on this exact deal).
function tutorialLevel() {
  return {
    id: 1, cats: ['fruits', 'animals'], slots: 3,
    words: [['fruits', 'apple', 1], ['fruits', 'banana', 0], ['fruits', 'grapes', 1], ['animals', 'dog', 0], ['animals', 'cat', 0], ['animals', 'rabbit', 1]],
    cols: [['animals/rabbit', 'fruits/apple'], ['fruits/grapes', 'animals/dog', '#fruits'], ['fruits/banana', 'animals/cat']],
    deck: ['#animals'],
  };
}

// Look-alike categories: putting these on the table together makes students read carefully.
const SIMILAR = [
  ['fruits', 'vegetables'], ['animals', 'sea'], ['animals', 'bugs'], ['sea', 'bugs'], ['food', 'dessert'], ['dessert', 'drinks'],
  ['food', 'drinks'], ['sports', 'activities'], ['verbs', 'activities'], ['school', 'town'], ['subjects', 'school'], ['jobs', 'family'],
  ['clothes', 'things'], ['stationery', 'things'], ['weather', 'seasons'], ['days', 'months'], ['months', 'seasons'],
  ['feelings', 'personality'], ['tastes', 'feelings'], ['countries', 'continents'], ['nature', 'weather'], ['instruments', 'things'],
  ['town', 'nature'], ['vehicles', 'things'], ['past', 'verbs'], ['events', 'school'], ['christmas', 'halloween'], ['body', 'clothes'],
];
const pairCount = chosen => SIMILAR.filter(([a, b]) => chosen.includes(a) && chosen.includes(b)).length;

const recent = [];
function chooseCats(n, tier, r, wNeed, pairs) {
  for (let tries = 0; tries < 500; tries++) {
    // mostly use the newest tier's categories, mixed with easier ones
    const pool = CATS.filter(c => c.tier <= tier && !recent.slice(-2).flat().includes(c.id)).map(c => c.id);
    const chosen = shuffle(pool.slice(), r).slice(0, n);
    if (chosen.length < n) continue;
    if (tier >= 2 && !chosen.some(id => catMap[id].tier >= 2)) continue;
    if (pairs && pairCount(chosen) < pairs) {
      // seed with a look-alike pair, then fill the rest
      const usable = SIMILAR.filter(([a, b]) => pool.includes(a) && pool.includes(b));
      if (!usable.length) continue;
      const seedPairs = shuffle(usable.slice(), r).slice(0, pairs).flat();
      const rest = shuffle(pool.filter(id => !seedPairs.includes(id)), r);
      const c2 = [...new Set(seedPairs)].concat(rest).slice(0, n);
      if (pairCount(c2) < pairs) continue;
      chosen.splice(0, chosen.length, ...c2);
    }
    const ok = chosen.every(cid => catMap[cid].words.filter(w => !fitsOther(w, cid, chosen)).length >= wNeed);
    if (ok) return chosen;
  }
  throw new Error('could not choose categories');
}

function makeLevel(idx) {
  const W = WORLDS[Math.floor(idx / 10)], j = idx % 10;
  const r = rng(1000 + idx * 7919);
  const nCats = W.cats[j];
  const cats = chooseCats(nCats, W.tier, r, W.w[1], W.pairs);
  recent.push(cats);
  const candidates = [];
  for (let attempt = 0; attempt < 400 && candidates.length < 24; attempt++) {
    const words = [];
    for (const cid of cats) {
      const n = randInt(W.w[0], W.w[1], r);
      const avail = shuffle(catMap[cid].words.filter(w => !fitsOther(w, cid, cats)), r).slice(0, n);
      for (const w of avail) words.push([cid, w, catMap[cid].pic[w] && r() < W.pic ? 1 : 0]);
    }
    const refs = shuffle(cats.map(c => '#' + c).concat(words.map(w => w[0] + '/' + w[1])), r);
    const N = refs.length, nCols = W.cols[j];
    const inCols = Math.min(N - 2, Math.round(N * (1 - W.deck)));
    const sizes = new Array(nCols).fill(Math.floor(inCols / nCols));
    for (let k = 0; k < inCols % nCols; k++) sizes[k]++;
    shuffle(sizes, r);
    const cols = []; let p = 0;
    for (const sz of sizes) { cols.push(refs.slice(p, p + sz)); p += sz; }
    const deck = refs.slice(p);
    const L = { id: idx + 1, cats, slots: W.slots, words, cols, deck, recycles: W.recycles };
    const lv = E.expand(L, catMap);
    const s0 = E.newState(lv);
    // opening must offer at least one real move (not just "draw")
    if (!E.legalMoves(lv, s0).some(m => m.t !== 'draw')) continue;
    const b = E.bot(lv, s0, 600);
    if (!b.won) continue;
    const sol = E.solve(lv, s0, 300000);
    if (!sol.path) continue;
    candidates.push({ L, bot: b.moves, sol: sol.path.length, N });
  }
  if (!candidates.length) throw new Error('no winnable deal for level ' + (idx + 1));
  // pick a middle-difficulty candidate (bot moves relative to card count)
  candidates.sort((a, b) => a.bot / a.N - b.bot / b.N);
  return candidates[Math.floor(candidates.length * 0.45)];
}

function finish(c, W) {
  const par = c.bot;
  c.L.par = par;
  c.L.budget = par + Math.max(W.minSlack, Math.ceil(par * W.slack));
  if (c.L.recycles == null) delete c.L.recycles;
  return c.L;
}

const levels = [];
{
  const L = tutorialLevel();
  const lv = E.expand(L, catMap);
  const b = E.bot(lv, E.newState(lv));
  if (!b.won) throw new Error('tutorial level not winnable by bot');
  levels.push(finish({ L, bot: Math.max(b.moves, 10) }, WORLDS[0]));
  recent.push(L.cats);
}
for (let i = 1; i < 60; i++) {
  const c = makeLevel(i);
  levels.push(finish(c, WORLDS[Math.floor(i / 10)]));
  process.stdout.write(`L${i + 1}: ${c.L.cats.join(',')} pairs=${pairCount(c.L.cats)} cards=${c.N} bot=${c.bot} budget=${c.L.budget} recycles=${c.L.recycles}\n`);
}

// final independent verification of every level
for (const L of levels) {
  const lv = E.expand(L, catMap);
  const s0 = E.newState(lv);
  const b = E.bot(lv, s0, 600);
  const sol = E.solve(lv, s0, 400000);
  if (!b.won || !sol.path || b.moves > L.budget) throw new Error('verification failed for level ' + L.id);
}

const usedCats = {};
for (const L of levels) for (const cid of L.cats) {
  const c = catMap[cid];
  usedCats[cid] = usedCats[cid] || { en: c.en, ja: c.ja, gloss: {}, pic: {} };
}
for (const L of levels) for (const [cid, w] of L.words) {
  usedCats[cid].gloss[w] = catMap[cid].gloss[w];
  if (catMap[cid].pic[w]) usedCats[cid].pic[w] = catMap[cid].pic[w];
}
const out = '// Generated by tools/build-levels.js — every level verified winnable (solver + simple-player bot).\n' +
  '// Vocab from nagasakimark/worksheet js/data.js (built ' + DATA.built + ').\n' +
  'window.WS_DATA = ' + JSON.stringify({ cats: usedCats, levels }) + ';\n';
fs.writeFileSync(path.join(__dirname, '../js/levels.js'), out);
console.log('wrote', levels.length, 'levels,', (out.length / 1024).toFixed(1) + 'KB');
