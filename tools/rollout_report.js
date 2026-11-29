#!/usr/bin/env node
// A readable report of one rollout run: counters, pull, every rejoin with the
// events around it, and each telling as placed. For reading a run by eye.
//
//   node tools/rollout_report.js runs/<runId> > report.md

"use strict";

const fs = require("fs");
const path = require("path");

function main() {
  const dir = process.argv[2];
  if (!dir) throw new Error("usage: rollout_report.js runs/<runId>");
  const manifest = JSON.parse(fs.readFileSync(path.join(dir, "growth_manifest.json"), "utf8"));
  const trace = JSON.parse(fs.readFileSync(path.join(dir, "trace.json"), "utf8"));
  const graph = JSON.parse(fs.readFileSync(path.join(dir, "grown_graph.json"), "utf8"));
  const label = (id) => (graph.nodes.find((n) => n.id === id) || {}).label || id;
  const out = [];
  const s = manifest.result;
  out.push(`# ${manifest.runId}`, "");
  out.push(`from \`${manifest.traversal.from}\` · depth ${manifest.traversal.depth} · width ${manifest.traversal.width} · beam ${manifest.traversal.beam} · rollouts ${manifest.traversal.rollouts} · cap ${manifest.traversal.maxNodes} · ${manifest.model.modelFile}`, "");
  out.push("| nodes | tellings | ended | rejoins | skips | fused | back on told | restated | vetoed | truncated | max depth | s |", "|---|---|---|---|---|---|---|---|---|---|---|---|");
  out.push(`| ${s.created} | ${s.tellings} | ${s.endings} | ${s.rejoins} | ${s.skips} | ${s.fused} | ${s.eventsAfterBranch ? Math.round(100 * s.toldFused / s.eventsAfterBranch) : 0}% | ${s.restated} | ${s.vetoed ?? 0} | ${s.truncated} | ${s.maxDepth} | ${Math.round(s.elapsedMs / 1000)} |`, "");
  if (manifest.pull) {
    out.push("## Pull (share of first-round tellings through the node)", "");
    manifest.pull.slice(0, 20).forEach((p) => out.push(`- ${p.share.toFixed(2)} ${p.told ? "[told] " : ""}${p.label}`));
    out.push("");
  }
  const rollouts = trace.filter((r) => r.kind === "rollout" && r.steps);
  out.push("## Rejoins", "");
  let n = 0;
  rollouts.forEach((r) => {
    r.steps.forEach((step, i) => {
      if (!step.rejoin) return;
      n += 1;
      const before = i > 0 ? r.steps[i - 1].event : `(after ${label(r.from)}) ${r.alternative}`;
      const run = [];
      for (let j = i; j < r.steps.length && r.steps[j].kind === "fuse"; j += 1) run.push(`${r.steps[j].event} ~ ${label(r.steps[j].into)} (${r.steps[j].score})`);
      out.push(`${n}. after "${before}"`, ...run.map((x) => `   - ${x}`), "");
    });
  });
  out.push("## Tellings", "");
  rollouts.forEach((r, k) => {
    out.push(`### ${k + 1}. from ${label(r.from)}: ${r.alternative}`);
    r.steps.forEach((step) => out.push(`- ${step.kind === "new" ? "NEW " : step.rejoin ? "JOIN" : "FUSE"} ${step.event}${step.into ? ` ~ ${label(step.into)} (${step.score})` : ""}`));
    out.push("");
  });
  process.stdout.write(out.join("\n"));
}

main();
