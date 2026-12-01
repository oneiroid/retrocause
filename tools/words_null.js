#!/usr/bin/env node
// Does merge mode "words" beat chance? No model. For each finished run it reads
// runs/<runId>/grown_graph.json and compares three groups of pairs of expanded
// nodes (at least MIN_FUTURES distinct next events each, neither on the other's
// route, not consecutive steps):
//
//   lookalikes   event words ≥ WORDS_SAME_EVENT: the pairs words actually weighs,
//                with their own next events.
//   shuffled     the same lookalikes, but B's next events swapped for those of a
//                random unrelated expanded node at about the same depth. If these
//                fold about as often, the next events add nothing beyond the
//                label and the model's one telling: the null.
//   different    lookalikes whose worlds state a situation fact (VETO_KEY)
//                differently on both sides, so known different by the model's
//                own facts (the grower vetoes these before asking words).
//
// Plus a check of exact fact equality: of all unrelated expanded pairs at the
// same depth, how many share every situation fact, and how many of those
// lookalike-fold.
//
//   node tools/words_null.js runs/run_a runs/run_b [--draws 20] [--seed 1] [--list]

"use strict";

const fs = require("fs");
const path = require("path");

const REPO = path.join(__dirname, "..");
const Facts = require(path.join(REPO, "facts.js"));
const Predicate = require(path.join(REPO, "merge_predicate.js"));
const Ids = require(path.join(REPO, "ids.js"));
const { wordsVerdict, VETO_KEY, ADJACENT_SIMILARITY, MIN_FUTURES } = require(path.join(REPO, "grower.js"));

const WORDS_SAME_EVENT = 0.5;

// Deterministic, so a rerun prints the same numbers.
function rng(seed) {
  let s = seed >>> 0 || 1;
  return () => {
    s ^= s << 13; s >>>= 0;
    s ^= s >> 17;
    s ^= s << 5; s >>>= 0;
    return s / 4294967296;
  };
}

function structure(graph) {
  const byId = new Map(graph.nodes.map((n) => [n.id, n]));
  const out = new Map();
  const into = new Map();
  graph.edges.forEach((e) => {
    if (!out.has(e.from)) out.set(e.from, []);
    out.get(e.from).push(e.to);
    if (!into.has(e.to)) into.set(e.to, []);
    into.get(e.to).push(e.from);
  });
  const reach = (start, next) => {
    const seen = new Set();
    const stack = [...(next.get(start) || [])];
    while (stack.length) {
      const id = stack.pop();
      if (seen.has(id)) continue;
      seen.add(id);
      stack.push(...(next.get(id) || []));
    }
    return seen;
  };
  // Shortest distance from any node with no parent.
  const depth = new Map();
  const queue = graph.nodes.filter((n) => !(into.get(n.id) || []).length).map((n) => n.id);
  queue.forEach((id) => depth.set(id, 0));
  for (let i = 0; i < queue.length; i += 1) {
    const id = queue[i];
    for (const k of out.get(id) || []) {
      if (depth.has(k)) continue;
      depth.set(k, depth.get(id) + 1);
      queue.push(k);
    }
  }
  const kidsOf = (id) => {
    const seen = new Set();
    return (out.get(id) || []).map((k) => byId.get(k))
      .filter((n) => n && !seen.has(Ids.normalizedContent(n.label)) && seen.add(Ids.normalizedContent(n.label)))
      .map((n) => n.label);
  };
  return { byId, out, into, reach, depth, kidsOf };
}

function situation(world) {
  return new Map([...(world || new Map()).entries()].filter(([k]) => VETO_KEY.test(k)));
}

function analyse(graph, { draws = 20, seed = 1 } = {}) {
  const random = rng(seed);
  const { reach, out, into, depth, kidsOf, byId } = structure(graph);
  const worlds = Facts.worldsOf(graph);
  const step = (label) => Predicate.stemmedWordsOf(label);
  const near = (words, labels) => labels.some((l) => Predicate.similarity(words, step(l)) >= ADJACENT_SIMILARITY);

  const expanded = graph.nodes.filter((n) => kidsOf(n.id).length >= MIN_FUTURES).map((n) => ({
    id: n.id, label: n.label, next: kidsOf(n.id), depth: depth.get(n.id) ?? -1,
    related: new Set([...reach(n.id, out), ...reach(n.id, into)]),
    world: situation(worlds.get(n.id)),
  }));
  const unrelated = (x, y) => !x.related.has(y.id) && !y.related.has(x.id)
    && !near(step(y.label), x.next) && !near(step(x.label), y.next);

  const groups = { lookalikes: [], shuffled: [], different: [] };
  const exact = { sameDepthPairs: 0, equalWorld: 0, equalWorldFold: 0, equalWorldLookalike: 0 };
  const examples = [];

  for (let i = 0; i < expanded.length; i += 1) {
    for (let j = i + 1; j < expanded.length; j += 1) {
      const x = expanded[i];
      const y = expanded[j];
      if (!unrelated(x, y)) continue;
      const event = Predicate.similarity(step(x.label), step(y.label));
      const diff = Facts.worldDiff(x.world, y.world);
      const conflict = diff.some((d) => d.a !== undefined && d.b !== undefined);

      if (x.depth === y.depth && x.world.size && y.world.size) {
        exact.sameDepthPairs += 1;
        if (!diff.length) {
          exact.equalWorld += 1;
          if (event >= WORDS_SAME_EVENT) exact.equalWorldLookalike += 1;
          if (wordsVerdict(x, y).same) exact.equalWorldFold += 1;
        }
      }
      if (event < WORDS_SAME_EVENT) continue;

      const real = wordsVerdict(x, y);
      groups.lookalikes.push(real);
      if (conflict) groups.different.push(real);
      if (real.same && examples.length < 40) {
        examples.push({ conflict, a: x, b: y, verdict: real, diff: diff.filter((d) => d.a !== undefined && d.b !== undefined) });
      }

      // Null: B keeps its label, its next events come from a random unrelated
      // expanded node within one step of B's depth.
      const pool = expanded.filter((z) => z.id !== x.id && z.id !== y.id
        && Math.abs(z.depth - y.depth) <= 1 && unrelated(x, z));
      for (let d = 0; d < draws && pool.length; d += 1) {
        const z = pool[Math.floor(random() * pool.length)];
        groups.shuffled.push(wordsVerdict(x, { label: y.label, next: z.next }));
      }
    }
  }
  const summary = Object.fromEntries(Object.entries(groups).map(([name, vs]) => [name, {
    pairs: vs.length,
    folds: vs.filter((v) => v.same).length,
    rate: vs.length ? vs.filter((v) => v.same).length / vs.length : 0,
    meanOverlap: vs.length ? vs.reduce((s, v) => s + v.overlap.score, 0) / vs.length : 0,
  }]));
  return { nodes: graph.nodes.length, expanded: expanded.length, summary, exact, examples, byId };
}

const pct = (x) => `${(100 * x).toFixed(1)} %`;

function main(argv) {
  const opt = (name, dflt) => {
    const at = argv.indexOf(name);
    return at >= 0 ? Number(argv[at + 1]) : dflt;
  };
  const draws = opt("--draws", 20);
  const seed = opt("--seed", 1);
  const list = argv.includes("--list");
  const dirs = argv.filter((a, i) => !a.startsWith("--") && !["--draws", "--seed"].includes(argv[i - 1]));
  const total = { lookalikes: [0, 0, 0], shuffled: [0, 0, 0], different: [0, 0, 0] };
  for (const dir of dirs) {
    const file = path.join(dir, "grown_graph.json");
    if (!fs.existsSync(file)) { console.log(`${path.basename(dir)}: no grown_graph.json, skipped`); continue; }
    const graph = JSON.parse(fs.readFileSync(file, "utf8"));
    const r = analyse(graph, { draws, seed });
    const s = r.summary;
    console.log(`${path.basename(dir)}: ${r.nodes} nodes, ${r.expanded} expanded`
      + ` | lookalikes ${s.lookalikes.folds}/${s.lookalikes.pairs} (${pct(s.lookalikes.rate)}, overlap ${s.lookalikes.meanOverlap.toFixed(2)})`
      + ` | shuffled ${s.shuffled.folds}/${s.shuffled.pairs} (${pct(s.shuffled.rate)}, overlap ${s.shuffled.meanOverlap.toFixed(2)})`
      + ` | different ${s.different.folds}/${s.different.pairs} (${pct(s.different.rate)})`
      + ` | same-depth equal worlds ${r.exact.equalWorld}/${r.exact.sameDepthPairs}, of them lookalikes ${r.exact.equalWorldLookalike}, fold ${r.exact.equalWorldFold}`);
    for (const k of Object.keys(total)) {
      total[k][0] += s[k].folds; total[k][1] += s[k].pairs; total[k][2] += s[k].meanOverlap * s[k].pairs;
    }
    if (list) {
      r.examples.forEach((e, k) => {
        console.log(`  ${k + 1}. ${e.conflict ? "DIFFERENT " : ""}event ${e.verdict.event.toFixed(2)}, overlap ${e.verdict.overlap.score.toFixed(2)}`);
        console.log(`     A: ${e.a.label} → ${e.a.next.join("; ")}`);
        console.log(`     B: ${e.b.label} → ${e.b.next.join("; ")}`);
        if (e.diff.length) console.log(`     facts: ${e.diff.map((d) => `${d.key}: ${d.a} / ${d.b}`).join("; ")}`);
      });
    }
  }
  if (dirs.length > 1) {
    const line = Object.entries(total).map(([k, [f, n, o]]) => `${k} ${f}/${n} (${pct(n ? f / n : 0)}, overlap ${(n ? o / n : 0).toFixed(2)})`);
    console.log(`ALL: ${line.join(" | ")}`);
  }
}

if (require.main === module) main(process.argv.slice(2));
module.exports = { analyse, structure };
