// Growth by rollouts: branch at a node, tell each alternative to the end of the
// story in one model call, and place every telling in the graph by alignment
// (align.js). Merge mode "rollout" in the Lab. Node-only, like grower.js.
//
// One round, from each branch point:
//   1. one expansion call writes `width` alternative next events (grower.js),
//   2. `rollouts` calls per alternative tell the story from there to its end,
//   3. each telling is aligned: a run of at least two consecutive events that
//      matches existing nodes is fused into them (a `rejoins` edge when it starts
//      off the telling's own branch), the rest become new nodes. No judge.
// The next round branches from the earliest new events of this round's tellings,
// at most `beam` of them; `depth` is the number of rounds.
//
// Pull: of the first round's tellings from the selected node, the share that pass
// through each node. It is in the result and the run manifest.

"use strict";

const Engine = require("./story_builder_engine.js");
const Growth = require("./growth.js");
const Align = require("./align.js");
const Facts = require("./facts.js");
const { proposeAlternatives, storySoFar, exprOf, VETO_KEY } = require("./grower.js");

const DEFAULT_ROLLOUTS = 2;
const DEFAULT_MAX_EVENTS = 12;
// Generation budget per rollout line: an event with its changes runs to about 30-50 tokens.
const TOKENS_PER_EVENT = 60;
const TOKENS_PER_ALTERNATIVE = 80;
const PROGRESS_INTERVAL_MS = 200;
const PULL_ROWS = 40;
// A rollout's first line this close to the alternative it was given restates it.
const RESTATED = 0.6;

function rolloutRequest(graph, sourceId, alternative, template, maxEvents) {
  const story = storySoFar(graph, sourceId);
  return {
    system: String(template).replaceAll("{{maxEvents}}", String(maxEvents)).trim(),
    user: `${story}\n\nJust happened: ${alternative}\n\nTell the rest of the story, one event per line.`,
  };
}

function sentenceCase(text) {
  const s = String(text).trim();
  const body = s === s.toUpperCase() ? s.toLowerCase() : s;
  return body.replace(/^(.)/, (c) => c.toUpperCase());
}

// The events of a rollout completion. A completion cut at the token limit loses
// its last line, which is likely a fragment.
// A line of facts alone ("Flock.alive=no, wolf.location=flock") belongs to the
// event before it: run 5 wrote some events' changes on a line of their own.
const FACT_LINE = /^[\w']+\.[\w]+\s*=/;

function parseRollout(content, { truncated = false, maxEvents = DEFAULT_MAX_EVENTS } = {}) {
  const lines = [];
  Align.parseTelling(content).forEach((e) => {
    if (!FACT_LINE.test(e.label)) return lines.push(e);
    const previous = lines.at(-1);
    if (previous) {
      previous.state = [previous.state, e.label, e.state].filter(Boolean).join(", ");
      previous.end = previous.end || e.end;
    }
    return null;
  });
  let events = lines
    .map((e) => {
      const effects = Facts.formatEffects(Facts.parseEffects(e.state).pairs);
      return { ...e, label: sentenceCase(e.label), state: effects, effects };
    })
    .filter((e) => /[a-z]/i.test(e.label));
  if (truncated && events.length) events = events.slice(0, -1);
  const endAt = events.findIndex((e) => e.end);
  if (endAt >= 0) events = events.slice(0, endAt + 1);
  return events.slice(0, maxEvents);
}

function plannedCalls({ depth, width, beam, rollouts }) {
  let total = 0;
  for (let round = 0; round < depth; round += 1) total += Math.min(beam, round === 0 ? 1 : beam) * (1 + width * rollouts);
  return total;
}

async function growByRollouts({
  graph: inputGraph,
  client,
  templates,
  from,
  depth = 2,
  width = 3,
  beam = 4,
  maxNodes = 150,
  temperature = 0.8,
  rollouts = DEFAULT_ROLLOUTS,
  maxEvents = DEFAULT_MAX_EVENTS,
  minRun = Align.DEFAULTS.minRun,
  minSimilarity = Align.DEFAULTS.minSimilarity,
  concurrency = 1,
  runId = null,
  signal = null,
  onEvent = () => {},
} = {}) {
  const graph = Engine.normalizeGraph(inputGraph);
  if (!graph.nodes.some((n) => n.id === from)) throw new Error(`from node not in graph: ${from}`);
  if (!templates.rollout) throw new Error("rollout template missing");

  const stats = {
    created: 0, merged: 0, rejoins: 0, skips: 0, fused: 0, toldFused: 0, eventsAfterBranch: 0,
    expansions: 0, branchCalls: 0, rolloutCalls: 0, tellings: 0, endings: 0, openTellings: 0,
    nullTransitions: 0, restated: 0, vetoed: 0, malformed: 0, truncated: 0, dropped: 0, tokens: 0, maxDepth: 0, rounds: 0,
    elapsedMs: 0, stopped: false,
  };
  const trace = [];
  const started = Date.now();
  const planned = plannedCalls({ depth, width, beam, rollouts });
  const alignOpts = { minRun, minSimilarity };
  const told = new Set(graph.nodes.filter((n) => n.createdBy !== "grown").map((n) => n.id));
  const baseDepth = Engine.ancestorPath(graph, from).length;

  const internal = new AbortController();
  const onUserStop = () => internal.abort();
  if (signal) {
    if (signal.aborted) internal.abort();
    else signal.addEventListener("abort", onUserStop, { once: true });
  }
  let error = null;

  // ── one model call at a time per server slot ─────────────────────────────
  let running = 0;
  const waiting = [];
  async function limited(task) {
    while (running >= Math.max(1, concurrency)) await new Promise((resolve) => waiting.push(resolve));
    running += 1;
    try {
      return await task();
    } finally {
      running -= 1;
      const next = waiting.shift();
      if (next) next();
    }
  }

  // ── progress ──────────────────────────────────────────────────────────────
  const live = new Map();
  let liveKey = 0;
  let lastProgress = 0;
  function progress(force = false) {
    const now = Date.now();
    if (!force && now - lastProgress < PROGRESS_INTERVAL_MS) return;
    lastProgress = now;
    const elapsedMs = now - started;
    onEvent({
      type: "progress", planned, queued: waiting.length, elapsedMs,
      tokensPerSecond: elapsedMs ? stats.tokens / (elapsedMs / 1000) : 0,
      stats: { ...stats, elapsedMs }, active: [...live.values()],
    });
  }
  function streaming(label) {
    const key = liveKey += 1;
    const entry = { from: key, label, text: "", tokens: 0 };
    live.set(key, entry);
    return {
      onToken: (piece, text) => { entry.text = text; entry.tokens += 1; stats.tokens += 1; progress(); },
      done: () => live.delete(key),
    };
  }

  // ── placing one telling ───────────────────────────────────────────────────
  const visits = new Map();
  let firstRoundTellings = 0;
  const labelOf = (id) => (graph.nodes.find((n) => n.id === id) || {}).label || id;

  // Synchronous from alignment to the last event emitted, so two tellings that
  // finish together cannot interleave their inserts.
  function place(start, telling, { round, order, record, fromAlternative }) {
    if (stats.created >= maxNodes) {
      stats.dropped += 1;
      return null;
    }
    const nodesBefore = graph.nodes.length;
    const edgesBefore = graph.edges.length;
    // What the words do not show: facts the telling itself stated on the way
    // (`event | changes`), against a candidate node's folded world. Where someone
    // is, who is alive, who has or knows what (VETO_KEY, grower.js), stated
    // differently, vetoes the match. Both events' own changes are applied to both
    // sides, so only what was true before the event counts. Facts the telling
    // never stated are unknown, not different: its unstated changes would make
    // the branch point's world stale.
    const worlds = Facts.worldsOf(graph);
    const byId = new Map(graph.nodes.map((n) => [n.id, n]));
    const own = telling.map((event) => Facts.parseEffects(event.effects).pairs);
    const stated = [new Map()];
    own.forEach((pairs, i) => stated.push(Facts.fold(stated[i], pairs)));
    const compatible = (i, id) => {
      const mine = own[i];
      const a = Facts.fold(Facts.fold(stated[i], Facts.effectsOf(byId.get(id))), mine);
      const b = Facts.fold(worlds.get(id) || new Map(), mine);
      const vetoed = Facts.worldDiff(a, b)
        .some((d) => VETO_KEY.test(d.key) && d.a !== undefined && d.b !== undefined);
      if (vetoed) stats.vetoed += 1;
      return !vetoed;
    };
    const steps = Align.alignTelling(graph, start, telling, { ...alignOpts, compatible });
    const applied = Align.applyAlignment(graph, start, telling, steps, { runId });
    record.steps = steps.map((s) => ({ event: telling[s.index].label, kind: s.kind, ...(s.id ? { into: s.id, score: +s.score.toFixed(2), rejoin: s.rejoin } : {}) }));

    const newNodes = graph.nodes.slice(nodesBefore);
    const newEdges = graph.edges.slice(edgesBefore);
    newNodes.forEach((node) => {
      const edge = newEdges.find((e) => e.to === node.id);
      const depthHere = Engine.ancestorPath(graph, node.id).length - baseDepth;
      stats.maxDepth = Math.max(stats.maxDepth, depthHere);
      onEvent({ type: "node", from: edge ? edge.from : start, node, edge, depth: depthHere });
    });
    newEdges.filter((e) => !newNodes.some((n) => n.id === e.to)).forEach((edge) => {
      const step = steps.find((s) => s.kind === "fuse" && s.id === edge.to);
      onEvent({
        type: "merge", from: edge.from, into: edge.to, edge, how: edge.type,
        label: step ? telling[step.index].label : labelOf(edge.to), pYes: step ? step.score : null,
      });
    });

    stats.created += applied.created;
    stats.rejoins += applied.rejoins;
    stats.skips += applied.skips;
    stats.merged = stats.rejoins;
    const fused = steps.filter((s) => s.kind === "fuse");
    stats.fused += fused.length;
    // Told share: events after the alternative itself that fused into seed nodes.
    const afterBranch = steps.filter((s) => s.index >= (fromAlternative ? 1 : 0));
    stats.eventsAfterBranch += afterBranch.length;
    stats.toldFused += afterBranch.filter((s) => s.kind === "fuse" && told.has(s.id)).length;
    stats.tellings += 1;
    if (telling.length && telling.at(-1).end) stats.endings += 1;
    else stats.openTellings += 1;

    if (round === 0) {
      firstRoundTellings += 1;
      // A telling that continues from its alternative's node passes through it too.
      new Set([...(start === from ? [] : [start]), ...applied.path]).forEach((id) => visits.set(id, (visits.get(id) || 0) + 1));
    }
    // Branch points for the next round: this telling's new, non-ending events.
    return {
      path: applied.path,
      fresh: steps
        .map((s, k) => ({ s, id: applied.path[k] }))
        .filter(({ s, id }) => s.kind === "new" && !telling[s.index].end && id)
        .map(({ s, id }) => ({ id, position: s.index, order })),
    };
  }

  // ── one branch point ──────────────────────────────────────────────────────
  async function branchFrom(pointId, round, order) {
    const source = graph.nodes.find((n) => n.id === pointId);
    const stream = streaming(source.label);
    progress();
    const proposal = await limited(() => proposeAlternatives({
      graph, source, width, temperature, client, template: templates.branch, signal: internal.signal,
      onToken: stream.onToken,
    }));
    stream.done();
    stats.expansions += 1;
    stats.branchCalls += 1;
    stats.malformed += proposal.malformed;
    const branchRecord = { from: pointId, kind: "branch", system: proposal.system, user: proposal.user, completion: proposal.content, judgements: [] };
    trace.push(branchRecord);
    onEvent({ type: "expansion", record: branchRecord });
    progress(true);

    const fresh = [];
    await Promise.all(proposal.alternatives.map(async (alternative, a) => {
      const node = { label: alternative.label, expr: alternative.expr || exprOf(alternative.label), state: alternative.state || "" };
      if (Growth.isNullTransition(source, node)) {
        stats.nullTransitions += 1;
        return;
      }
      const first = { label: alternative.label, state: alternative.state || "", effects: alternative.effects || "", end: !!alternative.ending };
      let altNode = null;
      if (first.end) {
        const placed = place(pointId, [first], { round, order: a, record: { from: pointId, kind: "ending" }, fromAlternative: true });
        return placed;
      }
      await Promise.all(Array.from({ length: rollouts }, async (unused, r) => {
        const request = rolloutRequest(graph, pointId, alternative.label, templates.rollout, maxEvents);
        const s = streaming(alternative.label);
        const completion = await limited(() => client.chat({
          system: request.system, user: request.user, temperature,
          maxTokens: TOKENS_PER_EVENT * maxEvents, signal: internal.signal, onToken: s.onToken,
        }));
        s.done();
        stats.expansions += 1;
        stats.rolloutCalls += 1;
        const truncated = completion.finishReason === "length";
        if (truncated) stats.truncated += 1;
        const events = parseRollout(completion.content, { truncated, maxEvents });
        // A rollout often restates the event it was given; that is not a step.
        if (events.length && Align.eventSimilarity(events[0].label, alternative.label) >= RESTATED) {
          events.shift();
          stats.restated += 1;
        }
        const record = { from: pointId, kind: "rollout", alternative: alternative.label, system: request.system, user: request.user, completion: completion.content, judgements: [] };
        trace.push(record);
        // The first telling places the alternative; later ones continue from it.
        const telling = altNode ? events : [first, ...events];
        const start = altNode || pointId;
        const placed = place(start, telling, { round, order: a * rollouts + r, record, fromAlternative: !altNode });
        if (placed && !altNode) altNode = placed.path[0];
        if (placed) fresh.push(...placed.fresh);
        onEvent({ type: "expansion", record });
        progress(true);
      }));
    }));
    return fresh;
  }

  // ── rounds ────────────────────────────────────────────────────────────────
  try {
    let frontier = [from];
    for (let round = 0; round < depth && frontier.length; round += 1) {
      if (internal.signal.aborted || stats.created >= maxNodes) break;
      stats.rounds = round + 1;
      const results = await Promise.all(frontier.map((id, order) => branchFrom(id, round, order)));
      frontier = results.flat()
        .sort((x, y) => (x.position - y.position) || (x.order - y.order))
        .map((x) => x.id)
        .filter((id, i, all) => all.indexOf(id) === i)
        .slice(0, beam);
    }
  } catch (failure) {
    if (!internal.signal.aborted) error = failure;
    internal.abort();
  }

  if (signal) signal.removeEventListener("abort", onUserStop);
  stats.stopped = !!(signal && signal.aborted);
  stats.elapsedMs = Date.now() - started;
  progress(true);
  const pull = [...visits.entries()]
    .map(([id, count]) => ({ id, label: labelOf(id), told: told.has(id), share: firstRoundTellings ? +(count / firstRoundTellings).toFixed(2) : 0 }))
    .sort((x, y) => y.share - x.share)
    .slice(0, PULL_ROWS);
  return { graph, stats, pull, validation: Engine.validateGraph(graph), trace, error };
}

module.exports = { growByRollouts, rolloutRequest, parseRollout, plannedCalls, DEFAULT_ROLLOUTS, DEFAULT_MAX_EVENTS };
