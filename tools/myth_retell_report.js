#!/usr/bin/env node
// Reads what tools/myth_retell.js wrote and tests the three predictions fixed
// in experiments/NOTES.md (2026-12-07) before the data. No model.
//
//   node tools/myth_retell_report.js experiments/myth_retell [chains_<model>.jsonl] [--json out.json]
//
// P1 stability: drift per generation, 1 − Jaccard of content words of gen k−1
//    and gen k, mean over gens 2..G, by group.
// P2 repair: for Ts and Rs, gen-1 sentences aligned to the unshuffled original
//    (best content-word Jaccard ≥ 0.15), Kendall tau of the aligned order,
//    against the shuffled input's tau.
// P3 convergence: mean Jaccard between chains at gen 0 and at gen G, within
//    and across groups; and a tale-vs-record classifier on surface features,
//    trained on the pool's originals, scoring every generation.

"use strict";

const fs = require("fs");
const path = require("path");
const { sentences } = require("./myth_retell.js");

const STOP = new Set(("a an the and or but if then so of to in on at by for with from into onto upon over under about as is was were be been being am are " +
  "it its he him his she her they them their we us our you your i me my mine this that these those there here who whom which what when where why how " +
  "not no nor do did does done have has had having will would shall should can could may might must said say says went go goes come came one all any " +
  "some very just also than too out up down off again more most such own same other only now once after before while until because himself herself " +
  "themselves itself myself upon unto thee thou thy ye hath doth did dost shalt wilt").split(/\s+/));

function stem(w) {
  return w.replace(/(ings?|edly|ed|es|s|ly)$/, "").slice(0, 7);
}
function content(text) {
  return new Set((text.toLowerCase().match(/[a-z]+/g) || []).filter((w) => w.length > 2 && !STOP.has(w)).map(stem));
}
function jaccard(a, b) {
  let i = 0;
  for (const x of a) if (b.has(x)) i++;
  const u = a.size + b.size - i;
  return u ? i / u : 0;
}
const mean = (xs) => (xs.length ? xs.reduce((s, x) => s + x, 0) / xs.length : NaN);
const sd = (xs) => { const m = mean(xs); return Math.sqrt(mean(xs.map((x) => (x - m) ** 2))); };
const f2 = (x) => (Number.isFinite(x) ? x.toFixed(3) : "  —  ");

function kendall(order) {
  let c = 0, d = 0;
  for (let i = 0; i < order.length; i++) for (let j = i + 1; j < order.length; j++) {
    if (order[i] < order[j]) c++; else if (order[i] > order[j]) d++;
  }
  return c + d ? (c - d) / (c + d) : NaN;
}

// Surface features, per 100 words unless said. Chosen to be about telling, not topic.
const MONTHS = /\b(january|february|march|april|may|june|july|august|september|october|november|december|monday|tuesday|wednesday|thursday|friday|saturday|sunday|o'clock)\b/gi;
const NUMS = /\b(\d+|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|twenty|hundred|thousand|pounds?|shillings?|pence|s\.|d\.)\b/gi;
function features(text) {
  const toks = text.match(/[A-Za-z']+/g) || [];
  const n = Math.max(1, toks.length);
  const per = (k) => (100 * k) / n;
  const ss = sentences(text);
  let names = 0;
  for (const s of ss) {
    const w = s.match(/[A-Za-z']+/g) || [];
    for (let i = 1; i < w.length; i++) if (/^[A-Z][a-z]/.test(w[i]) && !/^(I|God|Lord|Sir|Mr|Mrs|King|Queen|Prince|Princess)$/.test(w[i])) names++;
  }
  const low = toks.map((t) => t.toLowerCase());
  const count = (set) => low.filter((t) => set.has(t)).length;
  const quoted = (text.match(/["“”][^"“”]{2,}["“”]|'[^']{8,}'/g) || []).join(" ").split(/\s+/).length;
  return {
    numbers: per((text.match(NUMS) || []).length + (text.match(MONTHS) || []).length),
    names: per(names),
    first: per(count(new Set(["i", "me", "my", "we", "us", "our", "mine"]))),
    third: per(count(new Set(["he", "she", "him", "her", "his", "they", "them", "their"]))),
    speech: Math.min(1, quoted / n),
    sentLen: n / Math.max(1, ss.length),
    then: per(count(new Set(["then", "when", "so", "after", "soon"]))),
    three: per(count(new Set(["three", "third", "twice", "thrice", "again"]))),
    affect: per(count(new Set(["fear", "afraid", "joy", "glad", "sad", "wept", "cried", "angry", "terrible", "wonderful", "beautiful", "evil", "kind", "cruel", "happy", "happily", "love", "loved", "death", "dead", "died", "kill", "killed", "magic"]))),
  };
}
const FEATS = Object.keys(features("A b."));


// Shape measures, fixed 2026-12-08 before the instruct run (NOTES).
const OPENER = /^(?:["'“‘]?\s*)(?:(?:once|long ago|long, long ago|in (?:the )?(?:old|olden) (?:days|times))\b|there (?:once )?(?:was|were|lived|is)\b|an? [a-z]+)/i;
function shape(text) {
  const ss = sentences(text);
  const toks = (s) => (s.toLowerCase().match(/[a-z']+/g) || []);
  const s1 = ss.length && (OPENER.test(ss[0]) || /\b(?:there (?:once )?(?:was|were|lived)|once upon)\b/i.test(ss[0])) ? 1 : 0;
  const heads = new Map();
  for (const s of ss) { const t = toks(s).slice(0, 2).join(" "); if (t.includes(" ")) heads.set(t, (heads.get(t) || 0) + 1); }
  const s2 = Math.max(0, ...heads.values()) >= 3 ? 1 : 0;
  let s3 = NaN;
  if (ss.length >= 4) {
    const c = ss.map(content);
    const mid = c.slice(1, -1).map((m) => jaccard(c[c.length - 1], m));
    s3 = jaccard(c[c.length - 1], c[0]) - mean(mid);
  }
  const f = features(text);
  return { S1: s1, S2: s2, S3: s3, S4: f.third / Math.max(1e-9, f.first + f.third), S5: f.numbers + f.names };
}
const SHAPES = ["S1", "S2", "S3", "S4", "S5"];
const meanOk = (xs) => mean(xs.filter(Number.isFinite));

// Logistic regression, z-scored features, L2, plain gradient descent.
function fitLogit(X, y, l2 = 0.01, steps = 3000, lr = 0.1) {
  const d = X[0].length;
  const mu = Array.from({ length: d }, (_, j) => mean(X.map((x) => x[j])));
  const sg = Array.from({ length: d }, (_, j) => sd(X.map((x) => x[j])) || 1);
  const Z = X.map((x) => x.map((v, j) => (v - mu[j]) / sg[j]));
  const w = new Array(d).fill(0); let b = 0;
  for (let s = 0; s < steps; s++) {
    const gw = new Array(d).fill(0); let gb = 0;
    Z.forEach((z, i) => {
      const p = 1 / (1 + Math.exp(-(b + z.reduce((a, v, j) => a + v * w[j], 0))));
      const e = p - y[i];
      gb += e; z.forEach((v, j) => { gw[j] += e * v; });
    });
    b -= (lr * gb) / Z.length;
    for (let j = 0; j < d; j++) w[j] -= lr * (gw[j] / Z.length + l2 * w[j]);
  }
  const score = (x) => 1 / (1 + Math.exp(-(b + x.reduce((a, v, j) => a + ((v - mu[j]) / sg[j]) * w[j], 0))));
  return { w, b, score };
}

function main() {
  const argv = process.argv.slice(2);
  const dir = argv[0] || "experiments/myth_retell";
  const jsonOut = argv.includes("--json") ? argv[argv.indexOf("--json") + 1] : null;
  const chainFile = argv[1] && !argv[1].startsWith("--") ? argv[1] : fs.readdirSync(dir).find((f) => /^chains_.*\.jsonl$/.test(f));
  const read = (f) => fs.readFileSync(path.join(dir, f), "utf8").trim().split("\n").filter(Boolean).map((l) => JSON.parse(l));
  const starts = read("starts.jsonl");
  const pool = read("pool.jsonl");
  const rows = read(chainFile);
  const G = Math.max(...rows.map((r) => r.gen));
  const groups = ["T", "R", "D", "Ts", "Rs"];
  const byChain = new Map(starts.map((s) => [s.chain, [s.text]]));
  for (const r of rows) byChain.get(r.chain)[r.gen] = r.text;
  const complete = [...byChain].filter(([, t]) => t.length === G + 1 && t.every(Boolean));
  const groupOf = new Map(starts.map((s) => [s.chain, s.group]));
  const out = { chainFile, G, chains: complete.length };
  console.log(`# Myth retell report: ${chainFile}, ${complete.length} complete chains, ${G} generations\n`);

  // Lengths, to see that nothing just shrank.
  console.log("## Lengths (words): start → last gen, mean by group\n");
  for (const g of groups) {
    const cs = complete.filter(([c]) => groupOf.get(c) === g);
    const w = (t) => t.split(/\s+/).length;
    console.log(`- ${g}: ${mean(cs.map(([, t]) => w(t[0]))).toFixed(0)} → ${mean(cs.map(([, t]) => w(t[G]))).toFixed(0)}`);
  }

  // P1
  console.log("\n## P1 stability: drift per generation (1 − Jaccard of gen k−1, k)\n");
  console.log("| group | gen 0→1 | mean gens 2.." + G + " | sd over chains | retained at gen " + G + " (Jaccard with gen 0) |");
  console.log("|---|---|---|---|---|");
  out.P1 = {};
  for (const g of groups) {
    const cs = complete.filter(([c]) => groupOf.get(c) === g).map(([, t]) => t.map(content));
    const first = cs.map((t) => 1 - jaccard(t[0], t[1]));
    const later = cs.map((t) => mean(t.slice(2).map((s, i) => 1 - jaccard(t[i + 1], s))));
    const kept = cs.map((t) => jaccard(t[0], t[G]));
    out.P1[g] = { first: mean(first), later: mean(later), sd: sd(later), kept: mean(kept), perChain: later };
    console.log(`| ${g} | ${f2(mean(first))} | ${f2(mean(later))} | ${f2(sd(later))} | ${f2(mean(kept))} |`);
  }

  // P2
  console.log("\n## P2 repair: Kendall tau of sentence order against the original\n");
  const original = new Map(starts.filter((s) => s.group === "T" || s.group === "R").map((s) => [s.id, s.text]));
  out.P2 = {};
  for (const g of ["Ts", "Rs"]) {
    const res = [];
    for (const s of starts.filter((x) => x.group === g)) {
      const t = byChain.get(s.chain);
      if (!t[1]) continue;
      const orig = sentences(original.get(s.id)).map(content);
      const align = (text) => sentences(text).map(content).map((c) => {
        let best = -1, bj = 0.15;
        orig.forEach((o, i) => { const j = jaccard(c, o); if (j > bj) { bj = j; best = i; } });
        return best;
      }).filter((i) => i >= 0);
      const inTau = kendall(align(t[0]));
      const g1 = align(t[1]);
      res.push({ id: s.id, input: inTau, gen1: kendall(g1), aligned: g1.length, of: orig.length });
    }
    const gain = res.map((r) => r.gen1 - r.input).filter(Number.isFinite);
    out.P2[g] = { input: meanOk(res.map((r) => r.input)), gen1: meanOk(res.map((r) => r.gen1)), gain: mean(gain), sd: sd(gain), aligned: mean(res.map((r) => r.aligned / r.of)), res };
    console.log(`- ${g}: input tau ${f2(out.P2[g].input)}, gen-1 tau ${f2(out.P2[g].gen1)}, gain ${f2(out.P2[g].gain)} (sd ${f2(out.P2[g].sd)}), sentences aligned ${(100 * out.P2[g].aligned).toFixed(0)}%`);
  }

  // P3 between-chain similarity
  console.log("\n## P3 convergence: mean Jaccard between chains, gen 0 → gen " + G + "\n");
  out.P3 = {};
  const pair = (A, B, gen) => {
    const v = [];
    A.forEach(([ca, ta], i) => B.forEach(([cb, tb], j) => { if (ca !== cb && (A !== B || j > i)) v.push(jaccard(content(ta[gen]), content(tb[gen]))); }));
    return mean(v);
  };
  const core = ["T", "R", "D"];
  for (let i = 0; i < core.length; i++) for (let j = i; j < core.length; j++) {
    const A = complete.filter(([c]) => groupOf.get(c) === core[i]);
    const B = complete.filter(([c]) => groupOf.get(c) === core[j]);
    const k = `${core[i]}-${core[j]}`;
    out.P3[k] = { gen0: pair(A, B, 0), genG: pair(A, B, G) };
    console.log(`- ${k}: ${f2(out.P3[k].gen0)} → ${f2(out.P3[k].genG)}`);
  }

  // Classifier: tale vs record on surface features, trained on pool originals not used as starts.
  console.log("\n## Tale-likeness: P(tale) from surface features, by generation\n");
  const used = new Set(starts.map((s) => s.id));
  const train = pool.filter((p) => !used.has(p.id));
  const X = train.map((p) => FEATS.map((k) => features(p.text)[k]));
  const y = train.map((p) => (p.group === "T" ? 1 : 0));
  const m = fitLogit(X, y);
  // In-sample accuracy is optimistic; the held-out starts give the honest figure.
  const acc = mean(starts.filter((s) => ["T", "R", "D"].includes(s.group)).map((s) => (m.score(FEATS.map((k) => features(s.text)[k])) > 0.5) === (s.group === "T") ? 1 : 0));
  console.log(`trained on ${train.length} originals (${y.filter(Boolean).length} tales); held-out accuracy on the 24 unshuffled starts ${(100 * acc).toFixed(0)}%`);
  console.log("weights (z-scored): " + FEATS.map((k, j) => `${k} ${m.w[j] >= 0 ? "+" : ""}${m.w[j].toFixed(2)}`).join(", ") + "\n");
  console.log("| group | " + Array.from({ length: G + 1 }, (_, g) => `gen ${g}`).join(" | ") + " |");
  console.log("|---|" + "---|".repeat(G + 1));
  out.tale = { acc, weights: Object.fromEntries(FEATS.map((k, j) => [k, m.w[j]])) };
  for (const g of groups) {
    const cs = complete.filter(([c]) => groupOf.get(c) === g);
    const row = Array.from({ length: G + 1 }, (_, gen) => mean(cs.map(([, t]) => m.score(FEATS.map((k) => features(t[gen])[k])))));
    out.tale[g] = row;
    console.log(`| ${g} | ${row.map(f2).join(" | ")} |`);
  }
  console.log("\n## Feature means by generation (per 100 words)\n");
  console.log("| group | feature | gen 0 | gen 1 | gen " + G + " |\n|---|---|---|---|---|");
  out.features = {};
  for (const g of ["T", "R", "D"]) {
    const cs = complete.filter(([c]) => groupOf.get(c) === g);
    for (const k of FEATS) {
      const v = [0, 1, G].map((gen) => mean(cs.map(([, t]) => features(t[gen])[k])));
      out.features[`${g}.${k}`] = v;
      console.log(`| ${g} | ${k} | ${v.map(f2).join(" | ")} |`);
    }
  }

  // Shapes and P4.
  console.log("\n## Shapes (P4): pool gap, then by generation\n");
  out.shapes = {};
  const poolBy = (g) => pool.filter((p) => p.group === g).map((p) => shape(p.text));
  const pT = poolBy("T"), pRec = [...poolBy("R"), ...poolBy("D")];
  const kept = [];
  for (const k of SHAPES) {
    const a = pT.map((x) => x[k]).filter(Number.isFinite), b = pRec.map((x) => x[k]).filter(Number.isFinite);
    const gap = mean(a) - mean(b), psd = sd([...a, ...b]);
    const ok = Math.abs(gap) >= psd / 2;
    if (ok) kept.push(k);
    out.shapes[k] = { poolT: mean(a), poolRec: mean(b), sd: psd, kept: ok };
    console.log(`- ${k}: pool tales ${f2(mean(a))}, records ${f2(mean(b))}, sd ${f2(psd)} → ${ok ? "kept" : "dropped (gap < sd/2)"}`);
  }
  console.log("\n| group | " + SHAPES.map((k) => `${k} gen 0 → ${G}`).join(" | ") + " |\n|---|" + "---|".repeat(SHAPES.length));
  const shapeRow = {};
  for (const g of ["T", "R", "D"]) {
    const cs = complete.filter(([c]) => groupOf.get(c) === g);
    shapeRow[g] = Object.fromEntries(SHAPES.map((k) => [k, Array.from({ length: G + 1 }, (_, gen) => meanOk(cs.map(([, t]) => shape(t[gen])[k])))]));
    console.log(`| ${g} | ` + SHAPES.map((k) => `${f2(shapeRow[g][k][0])} → ${f2(shapeRow[g][k][G])}`).join(" | ") + " |");
  }
  out.shapes.rows = shapeRow;
  // The gap is the pool's (T mean − that record group's mean), not the 8 chain
  // starts': on S3 the starts' gap is ~0.001 and the share explodes (fixed
  // 2026-12-08 after the base run, before the instruct run).
  console.log("\nP4, share of the pool gap to T closed from gen 0 to gen " + G + " (kept measures only):\n");
  const verdict = {};
  for (const g of ["R", "D"]) {
    const pg = poolBy(g);
    const gapOf = (k) => out.shapes[k].poolT - meanOk(pg.map((x) => x[k]));
    const fr = kept.map((k) => { const v = shapeRow[g][k]; return [k, (v[G] - v[0]) / gapOf(k)]; });
    const tMove = mean(kept.map((k) => Math.abs(shapeRow.T[k][G] - shapeRow.T[k][0]) / Math.abs(gapOf(k))));
    const n = fr.filter(([, x]) => x >= 0.5).length;
    verdict[g] = { closed: Object.fromEntries(fr), tMove, pass: n >= 3 && tMove < mean(fr.map(([, x]) => Math.abs(x))) };
    console.log(`- ${g}: ` + fr.map(([k, x]) => `${k} ${f2(x)}`).join(", ") + ` | T moved ${f2(tMove)} of the gap | ${n} of ${kept.length} ≥ 0.5 → ${verdict[g].pass ? "PASS" : "FAIL"}`);
  }
  out.P4 = verdict;

  // P5 direction (fixed 2026-12-08 after the base run, before the instruct run):
  // in sd units of the pool, the cosine of each group's drift (gen 0 → G) over the
  // kept shapes with the pool's direction from records to tales.
  console.log("\nP5, cosine of drift with the pool's records → tales direction (kept shapes, pool sd units):\n");
  const dirv = kept.map((k) => (out.shapes[k].poolT - out.shapes[k].poolRec) / out.shapes[k].sd);
  const cos = (a, b) => a.reduce((s, x, i) => s + x * b[i], 0) / Math.sqrt(a.reduce((s, x) => s + x * x, 0) * b.reduce((s, x) => s + x * x, 0));
  out.P5 = {};
  for (const g of ["T", "R", "D"]) {
    const dv = kept.map((k) => (shapeRow[g][k][G] - shapeRow[g][k][0]) / out.shapes[k].sd);
    out.P5[g] = { cos: cos(dv, dirv), length: Math.sqrt(dv.reduce((s, x) => s + x * x, 0)) };
    console.log(`- ${g}: cosine ${f2(out.P5[g].cos)}, drift length ${f2(out.P5[g].length)} sd`);
  }
  if (jsonOut) fs.writeFileSync(jsonOut, JSON.stringify(out, null, 1));
}

if (require.main === module) main();
module.exports = { content, jaccard, kendall, features, shape };
