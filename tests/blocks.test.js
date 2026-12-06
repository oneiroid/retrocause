const test = require("node:test");
const assert = require("node:assert");
const B = require("../blocks.js");
const H = require("../tools/myth_h1.js");

test("parseBlocks expands A+B in written order and refuses unknown names", () => {
  assert.deepStrictEqual(B.parseBlocks("HARM MEND+SOLVE"), ["HARM", "MEND", "SOLVE"]);
  assert.throws(() => B.parseBlocks("HARM VILLAINY"), /unknown block VILLAINY/);
});

test("debtTrace pops the most recent matching debt, not the top", () => {
  const tr = B.debtTrace(["HARM", "TASK", "MEND", "SOLVE"]);
  assert.deepStrictEqual(tr.before, [[], ["harm"], ["harm", "task"], ["task"]]);
  assert.deepStrictEqual(tr.after, []);
  assert.deepStrictEqual(tr.settled, [["harm", "MEND"], ["task", "SOLVE"]]);
});

test("a closer with nothing to settle is unmatched and pops nothing", () => {
  const tr = B.debtTrace(["LACK", "FULFIL", "SOLVE"]);
  assert.strictEqual(tr.unmatched, 2);
  assert.deepStrictEqual(tr.after, ["lack"]);
});

test("the identity permutation is the true pairing", () => {
  const p = H.pairing([0, 1, 2, 3]);
  for (const [name, debts] of Object.entries(B.CLOSERS)) assert.deepStrictEqual(p[name], debts);
});

test("events give one prediction per block plus END, with the debt before it", () => {
  const ev = H.events({ id: "x", blocks: ["HARM", "MEND"] }, B.CLOSERS);
  assert.deepStrictEqual(
    ev.map((e) => [e.last, e.top, e.target]),
    [["BOS", "none", "HARM"], ["HARM", "harm", "MEND"], ["MEND", "none", "END"]]
  );
});
