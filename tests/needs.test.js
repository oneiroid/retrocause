// Needs-and-changes (grower option `needs`): parsing the needs field, the
// closed-world rule for knowledge, and refusing events whose needs the world
// contradicts.

"use strict";

const { test } = require("node:test");
const assert = require("node:assert");
const { growGraph, parseAlternatives, unmetNeeds } = require("../grower.js");

test("parseAlternatives reads event | needs | changes | mark, and lines that left needs out", () => {
  const { alternatives, malformed } = parseAlternatives([
    "The wolf runs to the house. | wolf.knows_destination=yes | wolf.location=grandmother_house | goes on",
    "Red runs home. | none | red.location=home | over",
    "The woodcutter arrives. | woodcutter.location=woods | goes on",
  ].join("\n"), { needs: true });
  assert.strictEqual(malformed, 0);
  assert.deepStrictEqual(alternatives.map((a) => [a.label, a.needs, a.effects, a.ending]), [
    ["The wolf runs to the house.", [["wolf.knows_destination", "yes"]], "wolf.location=grandmother_house", false],
    ["Red runs home.", [], "red.location=home", true],
    ["The woodcutter arrives.", [], "woodcutter.location=woods", false],
  ]);
});

test("without needs the three-field format reads as before", () => {
  const { alternatives } = parseAlternatives("Red runs home. | red.location=home | goes on");
  assert.strictEqual(alternatives[0].effects, "red.location=home");
  assert.strictEqual(alternatives[0].needs, undefined);
});

test("unmetNeeds: stated facts must match, unstated knowledge is no, other unstated facts pass", () => {
  const world = new Map([["wolf.location", "woods"], ["red.location", "woods"]]);
  assert.deepStrictEqual(unmetNeeds(world, [["wolf.location", "woods"]]), []);
  assert.deepStrictEqual(unmetNeeds(world, [["wolf.location", "grandmother_house"]]),
    [{ key: "wolf.location", need: "grandmother_house", world: "woods" }]);
  assert.deepStrictEqual(unmetNeeds(world, [["wolf.knows_destination", "yes"]]),
    [{ key: "wolf.knows_destination", need: "yes", world: "unstated" }]);
  assert.deepStrictEqual(unmetNeeds(world, [["wolf.knows_destination", "no"]]), []);
  assert.deepStrictEqual(unmetNeeds(world, [["red.has_basket", "yes"]]), []);
});

test("a grow with needs refuses the wolf's rush when nobody told it where to go", async () => {
  const graph = {
    title: "T", entities: ["Red", "the wolf"], root: "r",
    nodes: [{ id: "r", label: "Red meets the wolf", expr: "meet", kind: "root", effects: "red.location=woods, wolf.location=woods" }],
    edges: [],
  };
  const content = [
    "The wolf rushes to the grandmother's house. | wolf.knows_destination=yes | wolf.location=grandmother_house | goes on",
    "Red tells the wolf where her grandmother lives. | red.location=woods, wolf.location=woods | wolf.knows_destination=yes | goes on",
  ].join("\n");
  const seen = [];
  const client = {
    async chat({ system }) {
      seen.push(system);
      return { content, tokens: 1, finishReason: "stop", promptTokens: 1, cachedTokens: 0 };
    },
    async yesProbability() { return 0; },
  };
  const refused = [];
  const { graph: grown, stats } = await growGraph({
    graph, from: "r", client, templates: { branch: "old", branchNeeds: "needs {{width}}" },
    depth: 1, width: 2, merge: "off", needs: true, concurrency: 1,
    onEvent: (e) => { if (e.type === "refused") refused.push(e); },
  });
  assert.strictEqual(seen[0], "needs 2");
  assert.strictEqual(stats.needsRefused, 1);
  assert.strictEqual(stats.needsStated, 2);
  assert.deepStrictEqual(refused.map((e) => e.label), ["The wolf rushes to the grandmother's house."]);
  assert.deepStrictEqual(grown.nodes.map((n) => n.label).slice(1), ["Red tells the wolf where her grandmother lives."]);
});
