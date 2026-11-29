#!/usr/bin/env node
// Which further folds merge mode "words" would make in a finished run, under
// other facts prefilters. No model: it reads runs/<runId>/grown_graph.json,
// takes every pair of expanded nodes (at least MIN_FUTURES next events each,
// neither on the other's route, not consecutive steps, no both-sided
// location/alive difference) and applies the words verdict.
//
// The folds the run made are already in the graph, so what it lists are the
// folds a looser prefilter would add. Each variant counts the pairs it admits
// and the ones that fold; --list <variant> prints those folds for reading.
//
// --changes also counts two events as one when their own changes are alike, and
// lists the folds that adds under the current prefilter.
//
//   node tools/words_offline.js runs/run_a runs/run_b [--list situation] [--changes]

"use strict";

const fs = require("fs");
const path = require("path");

const REPO = path.join(__dirname, "..");
const Facts = require(path.join(REPO, "facts.js"));
const Predicate = require(path.join(REPO, "merge_predicate.js"));
const Ids = require(path.join(REPO, "ids.js"));
const { wordsVerdict, VETO_KEY, ADJACENT_SIMILARITY, NEAR_FACTS, MIN_FUTURES } = require(path.join(REPO, "grower.js"));

// Keys that say where someone is, whether they live, who knows or has what:
// the facts the next events depend on. The rest (tempted, delayed, suspicious)
// drift from route to route.
const SITUATION_KEY = /\.(location|alive|knows[a-z_]*|has[a-z_]*|owner|door|disguised)$/;

const VARIANTS = {
  current: (diff) => diff.length <= NEAR_FACTS,
  four: (diff) => diff.length <= 4,
  situation: (diff) => diff.filter((d) => SITUATION_KEY.test(d.key)).length <= NEAR_FACTS,
  none: () => true,
};

function analyse(graph, { byChanges = false } = {}) {
  const worlds = Facts.worldsOf(graph);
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
  const kidsOf = (id) => {
    const seen = new Set();
    return (out.get(id) || []).map((k) => byId.get(k))
      .filter((n) => n && !seen.has(Ids.normalizedContent(n.label)) && seen.add(Ids.normalizedContent(n.label)));
  };
  const step = (label) => Predicate.stemmedWordsOf(label);
  const near = (words, labels) => labels.some((l) => Predicate.similarity(words, step(l)) >= ADJACENT_SIMILARITY);
  const parentLabel = (id) => (into.get(id) || []).map((p) => byId.get(p)).filter(Boolean).map((n) => n.label)[0] || "";

  const expanded = graph.nodes.filter((n) => kidsOf(n.id).length >= MIN_FUTURES);
  const related = new Map(expanded.map((n) => [n.id, new Set([...reach(n.id, out), ...reach(n.id, into)])]));
  const pairs = [];
  for (let i = 0; i < expanded.length; i += 1) {
    for (let j = i + 1; j < expanded.length; j += 1) {
      const x = expanded[i];
      const y = expanded[j];
      if (related.get(x.id).has(y.id)) continue;
      const xKids = kidsOf(x.id).map((n) => n.label);
      const yKids = kidsOf(y.id).map((n) => n.label);
      if (near(step(y.label), xKids) || near(step(x.label), yKids)) continue;
      const diff = Facts.worldDiff(worlds.get(x.id) || new Map(), worlds.get(y.id) || new Map());
      if (diff.some((d) => VETO_KEY.test(d.key) && d.a !== undefined && d.b !== undefined)) continue;
      const verdict = wordsVerdict({ label: x.label, next: xKids, changes: x.effects }, { label: y.label, next: yKids, changes: y.effects }, { byChanges });
      const plain = byChanges ? wordsVerdict({ label: x.label, next: xKids }, { label: y.label, next: yKids }) : verdict;
      pairs.push({
        diff, verdict, plain,
        a: { id: x.id, label: x.label, effects: x.effects || "", after: parentLabel(x.id), next: xKids },
        b: { id: y.id, label: y.label, effects: y.effects || "", after: parentLabel(y.id), next: yKids },
      });
    }
  }
  return pairs;
}

function main(argv) {
  const listAt = argv.indexOf("--list");
  const list = listAt >= 0 ? argv[listAt + 1] : null;
  const byChanges = argv.includes("--changes");
  const dirs = argv.filter((a, i) => !a.startsWith("--") && !(listAt >= 0 && i === listAt + 1));
  for (const dir of dirs) {
    const graph = JSON.parse(fs.readFileSync(path.join(dir, "grown_graph.json"), "utf8"));
    const pairs = analyse(graph, { byChanges });
    if (byChanges) {
      const added = pairs.filter((p) => VARIANTS.current(p.diff) && p.verdict.same && !p.plain.same);
      console.log(`${path.basename(dir)}: ${added.length} more folds by alike changes under the current prefilter`);
      added.forEach((p, k) => {
        console.log(`  ${k + 1}. words ${p.verdict.words.toFixed(2)}, changes ${p.verdict.changes.toFixed(2)}, overlap ${p.verdict.overlap.score.toFixed(2)}`);
        console.log(`     A: ${p.a.label} | ${p.a.effects}  (after: ${p.a.after})  → ${p.a.next.join("; ")}`);
        console.log(`     B: ${p.b.label} | ${p.b.effects}  (after: ${p.b.after})  → ${p.b.next.join("; ")}`);
      });
      continue;
    }
    const counts = Object.entries(VARIANTS).map(([name, admit]) => {
      const admitted = pairs.filter((p) => admit(p.diff));
      return `${name} ${admitted.length}/${admitted.filter((p) => p.verdict.same).length}`;
    });
    console.log(`${path.basename(dir)}: pairs admitted/folding — ${counts.join(", ")}`);
    if (!list) continue;
    const admit = VARIANTS[list];
    if (!admit) throw new Error(`unknown variant ${list}; one of ${Object.keys(VARIANTS).join(", ")}`);
    pairs.filter((p) => admit(p.diff) && p.verdict.same && !VARIANTS.current(p.diff))
      .sort((p, q) => q.verdict.pYes - p.verdict.pYes)
      .forEach((p, k) => {
        const facts = p.diff.map((d) => `${d.key}: ${d.a ?? "-"} / ${d.b ?? "-"}`).join("; ");
        console.log(`  ${k + 1}. event ${p.verdict.event.toFixed(2)}, overlap ${p.verdict.overlap.score.toFixed(2)}, ${p.diff.length} facts differ`);
        console.log(`     A: ${p.a.label}  (after: ${p.a.after})  → ${p.a.next.join("; ")}`);
        console.log(`     B: ${p.b.label}  (after: ${p.b.after})  → ${p.b.next.join("; ")}`);
        console.log(`     facts: ${facts}`);
      });
  }
}

if (require.main === module) main(process.argv.slice(2));
module.exports = { analyse, VARIANTS, SITUATION_KEY };
