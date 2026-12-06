#!/usr/bin/env node
// H1: does the open-debt stack predict the next story block beyond the last block?
//
//   node tools/myth_h1.js [labels.txt] [--splits 100] [--seed 1]
//
// Labels: one tale per line, `atu_id | BLOCK BLOCK A+B ...` (blocks.js names).
// Every model predicts each next block and the END of the tale. Held-out
// log-loss in nats per step, averaged over random 2-fold splits by tale; the
// interpolation weights are fitted on the training half only.
//
// Models:  unigram; bigram (last block); stack (last block + top open debt);
// trigram (last two blocks, the "just more context" control); and the stack
// under each of the 23 wrong pairings of closers to debts (the permutation
// control: is it the settling that carries information, or only which debts
// a tale opened?). Pre-registered pass: stack beats bigram by >= 0.1 nats/step
// and beats every wrong pairing. No model, no network.

const fs = require("fs");
const path = require("path");
const B = require("../blocks.js");

function parseArgs(argv) {
  const args = { file: path.join(__dirname, "..", "experiments", "myth", "labels_pilot.txt"), splits: 100, seed: 1 };
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === "--splits") args.splits = Number(argv[++i]);
    else if (argv[i] === "--seed") args.seed = Number(argv[++i]);
    else args.file = argv[i];
  }
  return args;
}

function readTales(file) {
  const tales = [];
  for (const line of fs.readFileSync(file, "utf8").split("\n")) {
    if (!line.trim() || line.startsWith("#")) continue;
    const [id, body] = line.split("|");
    tales.push({ id: id.trim(), blocks: B.parseBlocks(body) });
  }
  return tales;
}

// Deterministic PRNG (mulberry32), so a run is repeatable from its seed.
function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffle(xs, rand) {
  const a = xs.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

const VOCAB = [...B.BLOCKS, "END"];

// Turn a tale into prediction events: {target, last, last2, top}.
function events(tale, closers) {
  const seq = [...tale.blocks, "END"];
  const trace = B.debtTrace(tale.blocks, closers);
  const tops = [...trace.before.map(B.top), B.top(trace.after)];
  return seq.map((target, i) => ({
    target,
    last: i > 0 ? seq[i - 1] : "BOS",
    last2: i > 1 ? seq[i - 2] : "BOS",
    top: tops[i],
  }));
}

const CONTEXTS = {
  unigram: null,
  bigram: (e) => e.last,
  stack: (e) => `${e.last}|${e.top}`,
  trigram: (e) => `${e.last2}|${e.last}`,
};

function counts(evs, key) {
  const table = new Map();
  for (const e of evs) {
    const k = key(e);
    if (!table.has(k)) table.set(k, new Map());
    const row = table.get(k);
    row.set(e.target, (row.get(e.target) || 0) + 1);
  }
  const totals = new Map([...table].map(([k, row]) => [k, [...row.values()].reduce((s, x) => s + x, 0)]));
  return { table, totals };
}

function ml(c, k, target) {
  const total = c.totals.get(k);
  if (!total) return null;
  return (c.table.get(k).get(target) || 0) / total;
}

// Interpolated model: weights for [context, bigram, unigram(add-0.5)].
function fit(evs, ctxKey) {
  const uni = new Map();
  for (const e of evs) uni.set(e.target, (uni.get(e.target) || 0) + 1);
  const n = evs.length;
  const puni = (t) => ((uni.get(t) || 0) + 0.5) / (n + 0.5 * VOCAB.length);
  const big = counts(evs, CONTEXTS.bigram);
  const ctx = ctxKey ? counts(evs, ctxKey) : null;
  return { puni, big, ctx, ctxKey };
}

function prob(model, w, e) {
  const parts = [];
  if (model.ctxKey) parts.push([w[0], ml(model.ctx, model.ctxKey(e), e.target)]);
  parts.push([w[1], ml(model.big, e.last, e.target)]);
  parts.push([w[2], model.puni(e.target)]);
  let mass = 0;
  let p = 0;
  for (const [weight, value] of parts) {
    if (value === null) continue; // unseen context: its weight goes to the rest
    mass += weight;
    p += weight * value;
  }
  return p / mass;
}

function logloss(model, w, evs) {
  let s = 0;
  for (const e of evs) s -= Math.log(prob(model, w, e));
  return s / evs.length;
}

const GRID = [];
for (let a = 0; a <= 0.9001; a += 0.1)
  for (let b = 0; a + b <= 0.9501; b += 0.1) GRID.push([a, b, 1 - a - b]);

// Pick weights by 5-fold cross-validation inside the training tales.
// `name` picks the context: unigram uses neither context nor bigram, bigram
// uses no extra context, the rest add theirs on top of the bigram.
function tuneAndFit(trainTales, toEvents, name, rand) {
  const ctxKey = name === "unigram" || name === "bigram" ? null : CONTEXTS[name];
  const folds = shuffle(trainTales, rand).map((t, i) => [i % 5, t]);
  const grid = GRID.filter(([a, b]) => (ctxKey || a === 0) && (name !== "unigram" || b === 0));
  let best = null;
  for (const w of grid) {
    let loss = 0;
    let steps = 0;
    for (let f = 0; f < 5; f++) {
      const tr = folds.filter(([g]) => g !== f).flatMap(([, t]) => toEvents(t));
      const te = folds.filter(([g]) => g === f).flatMap(([, t]) => toEvents(t));
      if (!te.length) continue;
      loss += logloss(fit(tr, ctxKey), w, te) * te.length;
      steps += te.length;
    }
    if (!best || loss / steps < best.loss) best = { w, loss: loss / steps };
  }
  return { model: fit(trainTales.flatMap(toEvents), ctxKey), w: best.w };
}

function permutations(xs) {
  if (xs.length <= 1) return [xs];
  return xs.flatMap((x, i) => permutations([...xs.slice(0, i), ...xs.slice(i + 1)]).map((p) => [x, ...p]));
}

// Closer classes and the debt groups they settle under the true pairing.
const CLASSES = [["TRANSGRESS"], ["SOLVE", "FAIL"], ["MEND"], ["FULFIL"]];
const GROUPS = [["forbid"], ["task"], ["harm", "lack"], ["foretell"]];
function pairing(perm) {
  const closers = {};
  CLASSES.forEach((names, i) => names.forEach((n) => (closers[n] = GROUPS[perm[i]])));
  return closers;
}

function describe(tales) {
  let empty = 0;
  let unmatched = 0;
  let closers = 0;
  const settled = new Map();
  const leftOpen = new Map();
  for (const t of tales) {
    const tr = B.debtTrace(t.blocks);
    if (!tr.after.length) empty++;
    unmatched += tr.unmatched;
    closers += t.blocks.filter((b) => B.CLOSERS[b]).length;
    for (const [d, c] of tr.settled) settled.set(`${d}->${c}`, (settled.get(`${d}->${c}`) || 0) + 1);
    for (const d of tr.after) leftOpen.set(d, (leftOpen.get(d) || 0) + 1);
  }
  return { tales: tales.length, steps: tales.reduce((s, t) => s + t.blocks.length + 1, 0), endEmpty: empty, closers, unmatched, settled: Object.fromEntries(settled), leftOpen: Object.fromEntries(leftOpen) };
}

function run(tales, { splits, seed }) {
  const rand = rng(seed);
  const perms = permutations([0, 1, 2, 3]);
  const identity = perms.findIndex((p) => p.join() === "0,1,2,3");
  const names = ["unigram", "bigram", "stack", "trigram"];
  const sums = Object.fromEntries(names.map((n) => [n, []]));
  const permGains = perms.map(() => []);
  for (let s = 0; s < splits; s++) {
    const order = shuffle(tales, rand);
    for (const [train, test] of [
      [order.slice(0, order.length >> 1), order.slice(order.length >> 1)],
      [order.slice(order.length >> 1), order.slice(0, order.length >> 1)],
    ]) {
      const ev = (closers) => (t) => events(t, closers);
      const testEv = test.flatMap(ev(B.CLOSERS));
      const losses = {};
      for (const name of names) {
        const { model, w } = tuneAndFit(train, ev(B.CLOSERS), name, rand);
        losses[name] = logloss(model, w, testEv);
        sums[name].push(losses[name]);
      }
      perms.forEach((p, i) => {
        if (i === identity) return permGains[i].push(losses.bigram - losses.stack);
        const closers = pairing(p);
        const { model, w } = tuneAndFit(train, ev(closers), "stack", rand);
        permGains[i].push(losses.bigram - logloss(model, w, test.flatMap(ev(closers))));
      });
    }
  }
  const mean = (xs) => xs.reduce((a, b) => a + b, 0) / xs.length;
  const sd = (xs) => Math.sqrt(mean(xs.map((x) => (x - mean(xs)) ** 2)));
  const loss = Object.fromEntries(names.map((n) => [n, { mean: mean(sums[n]), sd: sd(sums[n]) }]));
  const gains = perms.map((p, i) => ({ pairing: p.join(""), gain: mean(permGains[i]) }));
  const trueGain = gains[identity].gain;
  const wrong = gains.filter((_, i) => i !== identity).map((g) => g.gain);
  const stackMinusBigram = sums.bigram.map((b, i) => b - sums.stack[i]);
  return {
    loss,
    gain: { stack: trueGain, sdOverSplits: sd(stackMinusBigram), trigram: mean(sums.bigram) - mean(sums.trigram) },
    permutation: { wrongPairings: wrong.length, beatenBy: wrong.filter((g) => g >= trueGain).length, bestWrong: Math.max(...wrong), meanWrong: mean(wrong) },
    pass: trueGain >= 0.1 && wrong.every((g) => g < trueGain),
  };
}

if (require.main === module) {
  const args = parseArgs(process.argv.slice(2));
  const tales = readTales(args.file);
  const out = { file: path.relative(process.cwd(), args.file), splits: args.splits, seed: args.seed, describe: describe(tales), ...run(tales, args) };
  console.log(JSON.stringify(out, null, 2));
}

module.exports = { readTales, events, describe, run, pairing, CLASSES, GROUPS };
