const test = require("node:test");
const assert = require("node:assert/strict");
const Align = require("../align.js");
const Engine = require("../story_builder_engine.js");
const { seeds } = require("../seeds.js");
const fixtures = require("./fixtures/red_rollouts.js");

function redGraph() {
  return Engine.normalizeGraph(JSON.parse(JSON.stringify(seeds.red)));
}

function byName(name) {
  const f = fixtures.find((x) => x.name === name);
  return { ...f, events: Align.parseTelling(f.text) };
}

test("parseTelling reads one event per line, numbering and | end", () => {
  const events = Align.parseTelling("1. Red runs home. | Red is at home\n2) The wolf gives up. | end\n");
  assert.deepEqual(events, [
    { label: "Red runs home.", state: "Red is at home", end: false },
    { label: "The wolf gives up.", state: "", end: true },
  ]);
});

test("similarity is zero across negation and across who acts", () => {
  assert.equal(Align.eventSimilarity("Red tells the wolf where she is going", "Red refuses to tell the wolf where she is going"), 0);
  assert.equal(Align.eventSimilarity("Red reaches the house before the wolf", "The wolf reaches the house first"), 0);
  assert.equal(Align.eventSimilarity("A woodcutter hears the snoring and goes in", "The woodcutter hears the snoring and goes in"), 1);
});

test("with the story's characters known, the rest of the event must share more than half its words", () => {
  const entities = Align.entityWordsOf(seeds.red);
  assert.equal(Align.eventSimilarity("Wolf greets Red", "Wolf eats Red", entities), 0);
  assert.equal(Align.eventSimilarity("Woodcutter finds wolf", "Woodcutter finds the house", entities), 0);
  assert.equal(Align.eventSimilarity("Woodcutter finds wolf", "The woodcutter finds the wolf", entities), 1);
  assert.equal(Align.eventSimilarity("Wolf enters the grandmother house", "Wolf tricks Red into entering the house", entities), 0);
});

test("a retelling of the told story fuses into it and adds nothing", () => {
  const g = redGraph();
  const f = byName("retelling of the told story");
  const before = g.nodes.length;
  const r = Align.applyAlignment(g, f.from, f.events, Align.alignTelling(g, f.from, f.events));
  assert.equal(r.created, 0);
  assert.equal(g.nodes.length, before);
  assert.equal(r.path.at(-1), "red_kill");
});

test("a different route into the same situation rejoins it", () => {
  const g = redGraph();
  const f = byName("another route to the same door");
  const steps = Align.alignTelling(g, f.from, f.events);
  const r = Align.applyAlignment(g, f.from, f.events, steps);
  assert.equal(r.created, 1);
  assert.equal(r.rejoins, 1);
  const join = steps.find((s) => s.rejoin);
  assert.equal(join.id, "red_grandma");
  const edge = g.edges.find((e) => e.to === "red_grandma" && e.type === "rejoins");
  assert.ok(edge, "a rejoins edge into the told node");
  assert.equal(Engine.validateGraph(g).errors.length, 0);
});

test("look-alike events in a different world do not fuse: one matched event is not a shared future", () => {
  const g = redGraph();
  const f = byName("look-alike events in a different world");
  const steps = Align.alignTelling(g, f.from, f.events);
  assert.ok(steps.every((s) => s.kind === "new"), JSON.stringify(steps));
});

test("a refusal stays apart; its ending fuses with the same ending", () => {
  const g = redGraph();
  const f = byName("refusal");
  const steps = Align.alignTelling(g, f.from, f.events);
  assert.equal(steps[0].kind, "new");
  assert.ok(steps.slice(0, -1).every((s) => s.kind === "new"));
  assert.equal(steps.at(-1).kind, "fuse");
  assert.equal(steps.at(-1).id, "red_kill");
});

test("alignAll: later tellings see earlier ones; visits count the pull of each node", () => {
  const g = redGraph();
  const tellings = fixtures.map((f) => ({ from: f.from, events: Align.parseTelling(f.text) }));
  const { results, visits } = Align.alignAll(g, null, tellings);
  assert.equal(results.length, fixtures.length);
  assert.equal(Engine.validateGraph(g).errors.length, 0);
  // Of the three tellings from red_meet, one passes through the grandmother being
  // swallowed under those words; the paraphrase says "eats" and is not counted.
  const fromMeet = results.filter((r) => r.from === "red_meet");
  assert.equal(fromMeet.length, 3);
  assert.equal(fromMeet.filter((r) => r.path.includes("red_eat_grandmother")).length, 1);
  assert.equal(visits.get("red_eat_grandmother"), 2);
});

test("known limit: word overlap misses a paraphrased route, which then rejoins later", () => {
  const g = redGraph();
  const tellings = ["another route to the same door", "paraphrase of route 2"]
    .map((name) => ({ from: "red_meet", events: byName(name).events }));
  const { results } = Align.alignAll(g, null, tellings);
  // Ideal: 0 new nodes for the paraphrase. Word overlap sees "runs ahead" and
  // "reaches first", "eats" and "swallows", as different, so it adds 4 and
  // rejoins where the words agree again, at the wolf taking her place in the bed.
  assert.equal(results[1].created, 4);
  assert.equal(results[1].rejoins, 1);
  assert.equal(results[1].steps.find((s) => s.rejoin).id, "red_disguise");
});
