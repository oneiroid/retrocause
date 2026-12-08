#!/usr/bin/env node
// Reads <dir>/reconstruct_<model>.jsonl (tools/myth_retell.js reconstruct) and
// tests R1 (experiments/NOTES.md, 2026-12-08): what a model can rebuild of a
// text from a month-later gist, beyond what the gist itself says, is larger for
// tales than for trials and diary entries. No model.
//
//   node tools/myth_reconstruct_report.js experiments/myth_retell [reconstruct_<model>.jsonl]
//
// Words are content words (myth_retell_report's content()) minus every word the
// original writes capitalised mid-sentence (names, places) and minus digits, so
// particulars a record has and a tale lacks do not decide it.
//   recall(x)  share of the original's words that x contains
//   gain       recall(expansion) − recall(gist): rebuilt from structure, not carried
//   precision  share of the expansion's words found in the original
// Null (added 2026-12-08 after R1 passed, as a control that can only remove it):
// the same recalls by gists and expansions of the *other* texts of the same
// group. Tales share generic words (farmer, king, field) that any tale's
// expansion would hit; a stranger's recall measures that. Specific gain =
// (own expansion − strangers' expansions) − (own gist − strangers' gists).

"use strict";

const fs = require("fs");
const path = require("path");
const { content } = require("./myth_retell_report.js");
const { sentences } = require("./myth_retell.js");

const mean = (xs) => xs.reduce((s, x) => s + x, 0) / xs.length;
const f3 = (x) => x.toFixed(3);

function namesOf(text) {
  const out = new Set();
  for (const s of sentences(text)) {
    const w = s.match(/[A-Za-z']+/g) || [];
    for (let i = 1; i < w.length; i++) if (/^[A-Z]/.test(w[i])) for (const c of content(w[i])) out.add(c);
  }
  return out;
}
function bag(text, drop) {
  const c = content(text);
  for (const d of drop) c.delete(d);
  return c;
}
const recall = (x, ref) => { let k = 0; for (const w of ref) if (x.has(w)) k++; return ref.size ? k / ref.size : 0; };

function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

// Two-sided permutation test of a difference in means.
function perm(a, b, n = 10000, seed = 1) {
  const r = rng(seed), all = a.concat(b), obs = mean(a) - mean(b);
  let hit = 0;
  for (let i = 0; i < n; i++) {
    const s = all.slice();
    for (let j = s.length - 1; j > 0; j--) { const k = Math.floor(r() * (j + 1)); [s[j], s[k]] = [s[k], s[j]]; }
    if (Math.abs(mean(s.slice(0, a.length)) - mean(s.slice(a.length))) >= Math.abs(obs) - 1e-12) hit++;
  }
  return (hit + 1) / (n + 1);
}

function main() {
  const dir = process.argv[2] || "experiments/myth_retell";
  const file = process.argv[3] || fs.readdirSync(dir).find((f) => /^reconstruct_.*\.jsonl$/.test(f));
  const read = (f) => fs.readFileSync(path.join(dir, f), "utf8").trim().split("\n").filter(Boolean).map((l) => JSON.parse(l));
  const pool = new Map(read("pool.jsonl").map((p) => [p.id, p]));
  const rows = read(file);
  const by = { T: [], R: [], D: [] };
  const prepared = rows.map((r) => { const drop = namesOf(pool.get(r.id).text); return { r, drop, ref: bag(pool.get(r.id).text, drop) }; });
  for (const { r, drop, ref: ref0 } of prepared) {
    const orig = pool.get(r.id).text;
    const drop = namesOf(orig);
    const ref = bag(orig, drop), gist = bag(r.gist, drop), exp = bag(r.expansion, drop);
    const rg = recall(gist, ref), re = recall(exp, ref);
    const prec = exp.size ? [...exp].filter((w) => ref.has(w)).length / exp.size : 0;
    const others = prepared.filter((q) => q.r.group === r.group && q.r.id !== r.id);
    const rgN = mean(others.map((q) => recall(bag(q.r.gist, drop), ref0)));
    const reN = mean(others.map((q) => recall(bag(q.r.expansion, drop), ref0)));
    by[r.group].push({ id: r.id, rg, re, gain: re - rg, prec, rgN, reN, specific: (re - reN) - (rg - rgN), words: r.words, expWords: r.expansion.split(/\s+/).length });
  }
  console.log(`# Reconstruction report: ${file}, ${rows.length} texts\n`);
  console.log("| group | n | words | expansion words | gist recall | expansion recall | gain | precision |\n|---|---|---|---|---|---|---|---|");
  for (const g of ["T", "R", "D"]) {
    const x = by[g];
    if (!x.length) continue;
    console.log(`| ${g} | ${x.length} | ${mean(x.map((v) => v.words)).toFixed(0)} | ${mean(x.map((v) => v.expWords)).toFixed(0)} | ${f3(mean(x.map((v) => v.rg)))} | ${f3(mean(x.map((v) => v.re)))} | ${f3(mean(x.map((v) => v.gain)))} | ${f3(mean(x.map((v) => v.prec)))} |`);
  }
  console.log("\nR1 (gain T > R and T > D, permutation p < 0.05 each):\n");
  let pass = true;
  for (const g of ["R", "D"]) {
    const a = by.T.map((v) => v.gain), b = by[g].map((v) => v.gain);
    const d = mean(a) - mean(b), p = perm(a, b);
    pass = pass && d > 0 && p < 0.05;
    console.log(`- T − ${g}: ${d >= 0 ? "+" : ""}${f3(d)}, p ${p.toFixed(4)}`);
  }
  console.log(`\nR1 ${pass ? "PASS" : "FAIL"}`);
  console.log("\n## Null: the same recalls by strangers (other texts of the same group)\n");
  console.log("| group | stranger gist recall | stranger expansion recall | stranger gain | specific gain |\n|---|---|---|---|---|");
  for (const g of ["T", "R", "D"]) {
    const x = by[g];
    console.log(`| ${g} | ${f3(mean(x.map((v) => v.rgN)))} | ${f3(mean(x.map((v) => v.reN)))} | ${f3(mean(x.map((v) => v.reN - v.rgN)))} | ${f3(mean(x.map((v) => v.specific)))} |`);
  }
  console.log("\nSpecific gain, T against each record group:\n");
  for (const g of ["R", "D"]) {
    const a = by.T.map((v) => v.specific), b = by[g].map((v) => v.specific);
    console.log(`- T − ${g}: ${mean(a) - mean(b) >= 0 ? "+" : ""}${f3(mean(a) - mean(b))}, p ${perm(a, b).toFixed(4)}`);
  }
}

if (require.main === module) main();
