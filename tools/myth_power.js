#!/usr/bin/env node
// Power check for tools/myth_h1.js: would H1 see a stack effect if there were one?
//
//   node tools/myth_power.js [tales=60] [out=/tmp/syn.txt]   then   node tools/myth_h1.js /tmp/syn.txt
//
// Generates tales from the pilot's own (last block, top open debt) -> next counts,
// so in this synthetic corpus the stack matters by construction. The counts are
// in-sample, which overstates the effect: a pass here is an upper bound on power.

const fs = require("fs");
const path = require("path");
const B = require("../blocks.js");
const H = require("./myth_h1.js");

const tales = H.readTales(path.join(__dirname, "..", "experiments", "myth", "labels_pilot.txt"));
const n = Number(process.argv[2] || 60);
const outFile = process.argv[3] || "/tmp/syn.txt";
const table = new Map();
const bigram = new Map();
const push = (m, k, v) => (m.get(k) || m.set(k, []).get(k)).push(v);
for (const t of tales)
  for (const e of H.events(t, B.CLOSERS)) {
    push(table, `${e.last}|${e.top}`, e.target);
    push(bigram, e.last, e.target);
  }
let seed = 7;
const rand = () => ((seed = (seed * 1103515245 + 12345) % 2147483648), seed / 2147483648);
const lines = [];
for (let i = 0; i < n; i++) {
  const seq = [];
  let last = "BOS";
  for (let j = 0; j < 25; j++) {
    const pool = table.get(`${last}|${B.top(B.debtTrace(seq).after)}`) || bigram.get(last);
    const next = pool[Math.floor(rand() * pool.length)];
    if (next === "END") break;
    seq.push(next);
    last = next;
  }
  lines.push(`syn${i} | ${seq.join(" ") || "OTHER"}`);
}
fs.writeFileSync(outFile, lines.join("\n") + "\n");
console.log(`${n} synthetic tales -> ${outFile}`);
