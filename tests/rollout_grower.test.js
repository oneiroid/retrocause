// rollout_grower.js over a scripted client: tellings placed by alignment, a
// rejoin into the told story, pull, rounds and the node cap.

"use strict";

const { test } = require("node:test");
const assert = require("node:assert");
const { growByRollouts, parseRollout, rolloutRequest } = require("../rollout_grower.js");
const { validateGraph } = require("../story_builder_engine.js");
const { seeds } = require("../seeds.js");

const TEMPLATES = { branch: "BRANCH {{width}}", rollout: "ROLLOUT {{maxEvents}}" };

// Branch calls get two alternatives; every rollout of the woodcutter route tells
// the told story again from the wolf reaching the house; the refusal never does.
function scripted() {
  const calls = { branch: 0, rollout: 0 };
  return {
    calls,
    async chat({ system, user, onToken }) {
      await new Promise((resolve) => setTimeout(resolve, 1));
      let content;
      if (system.startsWith("BRANCH")) {
        calls.branch += 1;
        content = [
          "A woodcutter tells the wolf where the grandmother lives. | wolf.knows_destination=yes",
          `Red refuses to answer the wolf, call ${calls.branch}. | red.talked=no`,
        ].join("\n");
      } else {
        calls.rollout += 1;
        content = /woodcutter tells/i.test(user)
          ? ["The wolf reaches the house first.", "The wolf pretends to be Red at the door.", "The wolf swallows the grandmother.", "The woodcutter kills the wolf. | end"].join("\n")
          : [`Red runs home, telling ${calls.rollout}.`, `Red's mother bolts the door, telling ${calls.rollout}.`, "Red stays home. | end"].join("\n");
      }
      if (onToken) onToken(content, content);
      return { content, tokens: 1, finishReason: "stop", promptTokens: 1, cachedTokens: 0 };
    },
  };
}

test("parseRollout stops at the first end and drops a cut last line", () => {
  assert.deepStrictEqual(parseRollout("a one\nb two | end\nc three").map((e) => e.label), ["A one", "B two"]);
  assert.deepStrictEqual(parseRollout("a one\nb tw", { truncated: true }).map((e) => e.label), ["A one"]);
});

test("parseRollout folds a line of facts alone into the event before it", () => {
  const events = parseRollout("The wolf attacks the flock.\nFlock.alive=no, wolf.location=flock\nThe boy runs home. | boy.location=village | end");
  assert.deepStrictEqual(events.map((e) => e.label), ["The wolf attacks the flock.", "The boy runs home."]);
  assert.strictEqual(events[0].effects, "flock.alive=no, wolf.location=flock");
  assert.strictEqual(events[1].end, true);
});

test("rolloutRequest names the event that just happened after the story so far", () => {
  const r = rolloutRequest(seeds.red, "red_meet", "Red runs away.", TEMPLATES.rollout, 9);
  assert.strictEqual(r.system, "ROLLOUT 9");
  assert.match(r.user, /The wolf stops her on the path\n[\s\S]*Just happened: Red runs away\./);
});

test("one round: tellings rejoin the told story, the refusal stays apart, pull is counted", async () => {
  const client = scripted();
  const events = [];
  const { graph, stats, pull, error } = await growByRollouts({
    graph: seeds.red, from: "red_meet", client, templates: TEMPLATES,
    depth: 1, width: 2, rollouts: 2, concurrency: 4, onEvent: (e) => events.push(e),
  });
  assert.strictEqual(error, null);
  assert.strictEqual(client.calls.branch, 1);
  assert.strictEqual(client.calls.rollout, 4);
  assert.strictEqual(stats.tellings, 4);
  assert.strictEqual(validateGraph(graph).errors.length, 0);
  // The woodcutter route: one new node, then a rejoins edge into red_grandma.
  const woodcutter = graph.nodes.find((n) => /woodcutter tells/i.test(n.label));
  assert.ok(woodcutter);
  assert.ok(graph.edges.some((e) => e.from === woodcutter.id && e.to === "red_grandma" && e.type === "rejoins"));
  // Its second telling continues from the same node and adds nothing.
  assert.strictEqual(graph.nodes.filter((n) => /woodcutter tells/i.test(n.label)).length, 1);
  assert.ok(stats.rejoins >= 1);
  assert.ok(events.some((e) => e.type === "merge" && e.into === "red_grandma"));
  // Pull: half of the four tellings pass through the swallowing.
  const swallow = pull.find((p) => p.id === "red_eat_grandmother");
  assert.strictEqual(swallow.share, 0.5);
  assert.ok(stats.toldFused > 0 && stats.eventsAfterBranch > stats.toldFused);
});

test("later rounds branch from new events, and the node cap holds", async () => {
  const client = scripted();
  const { stats, error } = await growByRollouts({
    graph: seeds.red, from: "red_meet", client, templates: TEMPLATES,
    depth: 2, width: 2, beam: 2, rollouts: 1, maxNodes: 12, concurrency: 3,
  });
  assert.strictEqual(error, null);
  assert.strictEqual(stats.rounds, 2);
  assert.strictEqual(client.calls.branch, 3);
  assert.ok(stats.created <= 12 + 3, `created ${stats.created}`);
});

test("a telling whose own facts contradict a node's world does not fuse into it", async () => {
  // The rollout states the grandmother was eaten before the told house scene;
  // the told node where the wolf reaches the house has her at home.
  const client = {
    async chat({ system }) {
      const content = system.startsWith("BRANCH")
        ? "The wolf eats the grandmother in the woods. | grandmother.location=inside_wolf"
        : ["The wolf reaches the house first. | wolf.location=grandmother_house", "The wolf pretends to be Red at the door. | grandmother.door=open", "Red runs home. | end"].join("\n");
      return { content, finishReason: "stop" };
    },
  };
  const { graph, stats } = await growByRollouts({
    graph: seeds.red, from: "red_meet", client, templates: TEMPLATES, depth: 1, width: 1, rollouts: 1, concurrency: 2,
  });
  assert.ok(stats.vetoed > 0);
  assert.ok(!graph.edges.some((e) => e.to === "red_grandma" && e.type === "rejoins"));
});
