const test = require("node:test");
const assert = require("node:assert");
const { analyse, VARIANTS } = require("../tools/words_offline.js");

const n = (id, label, effects = "") => ({ id, label, expr: id, effects, createdBy: "grown" });
const e = (from, to) => ({ from, to, type: "leads_to" });

test("words_offline: two routes into one situation fold under a looser prefilter only", () => {
  const graph = {
    nodes: [
      n("r", "Red enters the woods"),
      n("a", "Red picks flowers by the path", "red.location=woods, red.tempted=yes, red.delayed=yes, wolf.location=woods"),
      n("b", "Red picks flowers off the path", "red.location=woods, red.on_path=no, red.suspicious=no"),
      n("a1", "The wolf finds Red"), n("a2", "A woodcutter sees Red"),
      n("b1", "The wolf finds Red"), n("b2", "The woodcutter sees Red"),
    ],
    edges: [e("r", "a"), e("r", "b"), e("a", "a1"), e("a", "a2"), e("b", "b1"), e("b", "b2")],
  };
  const pairs = analyse(graph);
  assert.strictEqual(pairs.length, 1);
  const [p] = pairs;
  assert.ok(p.verdict.same);
  assert.ok(p.diff.length > 2);
  assert.ok(!VARIANTS.current(p.diff));
  assert.ok(VARIANTS.situation(p.diff));
});

test("words_offline: a location both sides state differently is never admitted", () => {
  const graph = {
    nodes: [
      n("r", "Start"),
      n("a", "Red knocks on the door", "wolf.location=grandmother_house"),
      n("b", "Red knocks on the door", "wolf.location=woods"),
      n("a1", "Grandmother opens"), n("a2", "Nobody answers"),
      n("b1", "Grandmother opens"), n("b2", "Nobody answers"),
    ],
    edges: [e("r", "a"), e("r", "b"), e("a", "a1"), e("a", "a2"), e("b", "b1"), e("b", "b2")],
  };
  assert.strictEqual(analyse(graph).length, 0);
});

test("words_offline: alike changes make two differently worded events one", () => {
  const graph = {
    nodes: [
      n("r", "Red enters the woods"),
      n("a", "Red stops to pick a flower", "red.on_path=no"),
      n("b", "Red deviates from the path", "red.on_path=no"),
      n("a1", "The wolf finds Red"), n("a2", "A woodcutter sees Red"),
      n("b1", "The wolf finds Red"), n("b2", "Red meets the woodcutter"),
    ],
    edges: [e("r", "a"), e("r", "b"), e("a", "a1"), e("a", "a2"), e("b", "b1"), e("b", "b2")],
  };
  const [plain] = analyse(graph);
  assert.ok(!plain.verdict.same);
  const [p] = analyse(graph, { byChanges: true });
  assert.strictEqual(p.verdict.changes, 1);
  assert.ok(p.verdict.same);
});
