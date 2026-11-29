// Rollout alignment: build the graph from whole tellings instead of judging
// pairs of nodes.
//
// A rollout is one model call that tells a branch to the end of the story, one
// event per line. `alignTelling` places such a telling into the graph after the
// node it branched from, event by event:
//
//   - a run of at least `minRun` consecutive telling events that matches a run of
//     existing nodes, each a child (or a grandchild, `maxSkip`) of the one before,
//     is FUSED into those nodes. If the run starts anywhere but under the current
//     position, the telling has rejoined another route: a `rejoins` edge.
//   - anything else becomes a new node under the current position.
//
// Why a run and not a single match: a single matched sentence is the case the
// 4B judge kept getting wrong ("Red knocks on the door" on two branches where the
// world differs). Two moments are one state when what FOLLOWS them matches
// (INTUITIONS §5, identity by futures). A matched run is exactly that test, with
// the futures sampled by the rollout rather than asked about. The one exception
// is the telling's last event when it is an ending: nothing follows an ending,
// so a matching ending node is enough.
//
// The match score is model-free: shared stemmed words (Jaccard), zero when one
// event is negated or refused and the other is not ("answers" vs "ignores").
// It is deliberately swappable (`opts.similarity`), so a likelihood score can
// replace it without touching the alignment. `opts.compatible(index, nodeId)`
// can veto a match on what the words do not show (the rollout grower compares
// folded facts: where someone is, who is alive, who knows or has what).
//
// `alignTelling` only plans; `applyAlignment` writes the plan into the graph.
// Visits per node are returned, not stored: "how many tellings from X pass
// through Y" is the pull of Y, and it belongs to a run, not to the node.

(function attachAlign(root) {
  const Engine = (typeof require !== "undefined")
    ? require("./story_builder_engine.js")
    : root.StoryDagEngine;
  const Ids = (typeof require !== "undefined")
    ? require("./ids.js")
    : root.StoryDagIds;
  const MergePredicate = (typeof require !== "undefined")
    ? require("./merge_predicate.js")
    : root.MergePredicate;

  const MIN_PREDICATE_SIMILARITY = 0.6;

  const DEFAULTS = {
    minSimilarity: 0.5,   // shared stemmed words, Jaccard
    minRun: 2,            // consecutive matched events needed to fuse
    maxSkip: 1,           // graph nodes a matched run may step over between two events
  };

  const NEGATIONS = new Set(("not no never refuse refuses refused ignore ignores ignored "
    + "without fail fails failed decline declines declined won't doesn't don't can't cannot "
    + "isn't aren't wasn't nobody nothing").split(" "));

  function stem(word) {
    if (word.length > 5 && word.endsWith("ing")) return word.slice(0, -3);
    if (word.length > 4 && word.endsWith("ed")) return word.slice(0, -2);
    if (word.length > 4 && word.endsWith("es")) return word.slice(0, -2);
    if (word.length > 3 && word.endsWith("s") && !word.endsWith("ss")) return word.slice(0, -1);
    return word;
  }

  function tokens(text) {
    return String(text || "").toLowerCase().split(/[^a-z0-9']+/).filter(Boolean);
  }

  function negated(text) {
    return tokens(text).some((w) => NEGATIONS.has(w));
  }

  function eventWords(text) {
    const out = new Set();
    MergePredicate.wordsOf(String(text || "").replace(/'s\b/gi, ""))
      .forEach((w) => { if (!NEGATIONS.has(w)) out.add(stem(w)); });
    return out;
  }

  // Who acts: the first word after an article. Bag-of-words loses roles, and the
  // first prototype run fused "Red reaches the house before the wolf" into "The
  // wolf reaches the house first" (0.50) on exactly that.
  const ARTICLES = new Set(["the", "a", "an", "her", "his", "their"]);
  function subjectOf(text) {
    const first = tokens(String(text || "").replace(/'s\b/gi, "")).find((w) => !ARTICLES.has(w));
    return first ? stem(first) : "";
  }

  // Words naming the story's characters, from its `entities` list.
  function entityWordsOf(graph) {
    const out = new Set();
    ((graph && graph.entities) || []).forEach((name) => eventWords(name).forEach((w) => out.add(w)));
    return out;
  }

  // Shared words, with two guards and one condition. Zero across negation and
  // across who acts. And the words that are not characters (the predicate:
  // verb, object, place) must share more than half: the first model runs fused
  // "Wolf greets Red" into "Wolf eats Red" (0.50) and "Woodcutter finds wolf"
  // into "Woodcutter finds the house", because in a three-word event the
  // characters alone carry half the words.
  // The first word after the subject that is neither an article nor a character.
  function verbOf(text, entities) {
    const words = tokens(String(text || "").replace(/'s\b/gi, "")).filter((w) => !ARTICLES.has(w));
    const rest = words.slice(1).filter((w) => !entities.has(stem(w)));
    return rest.length ? stem(rest[0]) : "";
  }

  function eventSimilarity(a, b, entities = null) {
    if (negated(a) !== negated(b)) return 0;
    if (subjectOf(a) !== subjectOf(b)) return 0;
    const wa = eventWords(a);
    const wb = eventWords(b);
    const full = MergePredicate.similarity(wa, wb);
    if (!entities || !entities.size) return full;
    // The verb is the event. Runs 4-5 fused "Wolf enters the house" into "Wolf
    // tricks Red into entering the house" seven times (0.5): same words, another act.
    if (verbOf(a, entities) !== verbOf(b, entities)) return 0;
    const pa = new Set([...wa].filter((w) => !entities.has(w)));
    const pb = new Set([...wb].filter((w) => !entities.has(w)));
    return MergePredicate.similarity(pa, pb) >= MIN_PREDICATE_SIMILARITY ? full : 0;
  }

  function childrenOf(graph, id) {
    return graph.edges.filter((e) => e.from === id).map((e) => e.to);
  }

  function ancestorsOf(graph, id) {
    const seen = new Set([id]);
    for (let frontier = [id]; frontier.length;) {
      const next = [];
      graph.edges.forEach((e) => {
        if (frontier.includes(e.to) && !seen.has(e.from)) { seen.add(e.from); next.push(e.from); }
      });
      frontier = next;
    }
    return seen;
  }

  function descendantsOf(graph, id) {
    const seen = new Set();
    for (let frontier = [id]; frontier.length;) {
      const next = [];
      frontier.forEach((f) => childrenOf(graph, f).forEach((c) => { if (!seen.has(c)) { seen.add(c); next.push(c); } }));
      frontier = next;
    }
    return seen;
  }

  // Nodes within 1..(maxSkip + 1) edges below `id`, nearest first.
  function near(graph, id, maxSkip) {
    const out = [];
    const seen = new Set([id]);
    let frontier = [id];
    for (let hop = 1; hop <= maxSkip + 1 && frontier.length; hop += 1) {
      const next = [];
      frontier.forEach((f) => childrenOf(graph, f).forEach((c) => {
        if (!seen.has(c)) { seen.add(c); next.push(c); out.push({ id: c, hop }); }
      }));
      frontier = next;
    }
    return out;
  }

  function isEnding(graph, node) {
    return (node.tags || []).includes("ending") || !graph.edges.some((e) => e.from === node.id);
  }

  // Extend a run that starts with telling[i] matched to `start`.
  function runFrom(graph, telling, i, start, first, o) {
    const run = [{ index: i, id: start, score: first, hop: 0 }];
    let at = start;
    for (let j = i + 1; j < telling.length; j += 1) {
      let best = null;
      near(graph, at, o.maxSkip).forEach(({ id, hop }) => {
        const node = graph.nodes.find((n) => n.id === id);
        const score = o.similarity(telling[j].label, node.label);
        if (score >= o.minSimilarity && o.compatible(j, id) && (!best || score > best.score || (score === best.score && hop < best.hop))) {
          best = { index: j, id, score, hop };
        }
      });
      if (!best) break;
      run.push(best);
      at = best.id;
    }
    return run;
  }

  // The plan for one telling after `fromId`: a list of steps, each
  // { index, kind: "new" | "fuse", id?, score?, hop?, rejoin? }.
  function alignTelling(graph, fromId, telling, opts = {}) {
    const entities = entityWordsOf(graph);
    const o = { ...DEFAULTS, similarity: (a, b) => eventSimilarity(a, b, entities), compatible: () => true, ...opts };
    const steps = [];
    let cur = fromId;
    let curIsNew = false;
    // Everything that will be upstream of the telling's position: the ancestors
    // of every existing node it has passed through. Fusing into any of them would
    // close a cycle; new nodes are only ever children of `cur`, so nothing else can.
    const banned = ancestorsOf(graph, fromId);
    let i = 0;
    while (i < telling.length) {
      const children = new Set(curIsNew ? [] : childrenOf(graph, cur));
      // A run that starts further down the telling's own branch skips ahead on it;
      // only one that starts elsewhere has joined another route.
      const below = curIsNew ? new Set() : descendantsOf(graph, cur);
      const last = i === telling.length - 1;
      let best = null;
      graph.nodes.forEach((node) => {
        if (banned.has(node.id)) return;
        const score = o.similarity(telling[i].label, node.label);
        if (score < o.minSimilarity || !o.compatible(i, node.id)) return;
        const run = runFrom(graph, telling, i, node.id, score, o);
        const endingMatch = last && telling[i].end && isEnding(graph, node);
        if (run.length < o.minRun && !endingMatch) return;
        const total = run.reduce((sum, r) => sum + r.score, 0) + (children.has(node.id) ? 0.01 : 0);
        if (!best || run.length > best.run.length || (run.length === best.run.length && total > best.total)) {
          best = { run, total };
        }
      });
      if (best) {
        best.run.forEach((r, k) => {
          const rejoin = k === 0 && !below.has(r.id);
          steps.push({ index: r.index, kind: "fuse", id: r.id, score: r.score, hop: r.hop, rejoin });
          ancestorsOf(graph, r.id).forEach((id) => banned.add(id));
        });
        cur = best.run[best.run.length - 1].id;
        curIsNew = false;
        i = best.run[best.run.length - 1].index + 1;
      } else {
        steps.push({ index: i, kind: "new" });
        cur = `new:${i}`;
        curIsNew = true;
        i += 1;
      }
    }
    return steps;
  }

  function slug(label) {
    return String(label).toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "").slice(0, 60);
  }

  // Write a plan into `graph`. Returns { path, created, rejoins, skips }: `path`
  // is the node ids the telling passes through, in order, after `fromId`.
  function applyAlignment(graph, fromId, telling, steps, { runId } = {}) {
    const path = [];
    let cur = fromId;
    let created = 0;
    let rejoins = 0;
    let skips = 0;
    steps.forEach((step) => {
      const event = telling[step.index];
      if (step.kind === "new") {
        const node = {
          label: event.label,
          expr: slug(event.label),
          state: event.state || "",
          ...(event.effects ? { effects: event.effects } : {}),
          kind: "branch",
          tags: event.end ? ["counterfactual", "ending"] : ["counterfactual"],
          createdBy: "grown",
          delta: "",
          invariants: "",
          ...(runId ? { runId } : {}),
        };
        node.id = Ids.nodeId({ parentId: cur, expr: node.expr, label: node.label }, graph);
        graph.nodes.push(node);
        Engine.addEdge(graph, { from: cur, to: node.id, type: cur === fromId ? "choice" : "leads_to" });
        created += 1;
        cur = node.id;
      } else {
        const exists = graph.edges.some((e) => e.from === cur && e.to === step.id);
        if (!exists) {
          const type = step.rejoin ? "rejoins" : "leads_to";
          const ok = Engine.addEdge(graph, { from: cur, to: step.id, type }).ok;
          if (ok && step.rejoin) rejoins += 1;
          if (ok && !step.rejoin) skips += 1;
        }
        cur = step.id;
      }
      path.push(cur);
    });
    return { path, created, rejoins, skips };
  }

  // Align several tellings from one node, in order; later tellings can fuse into
  // nodes earlier ones created. Returns per-telling results and the visit count
  // of every node the tellings passed through.
  function alignAll(graph, fromId, tellings, opts = {}) {
    const visits = new Map();
    const results = tellings.map((telling) => {
      const from = telling.from || fromId;
      const events = telling.events || telling;
      const steps = alignTelling(graph, from, events, opts);
      const applied = applyAlignment(graph, from, events, steps, opts);
      new Set(applied.path).forEach((id) => visits.set(id, (visits.get(id) || 0) + 1));
      return { from, steps, ...applied };
    });
    return { results, visits };
  }

  // One line per event: `event`, `event | state`, or either with `| end`.
  function parseTelling(text) {
    return String(text || "").split("\n")
      .map((line) => line.replace(/^\s*(\d+[.)]|[-*])\s*/, "").trim())
      .filter(Boolean)
      .map((line) => {
        const parts = line.split("|").map((p) => p.trim());
        const end = parts.length > 1 && /^end\.?$/i.test(parts[parts.length - 1]);
        if (end) parts.pop();
        return { label: parts[0], state: parts[1] || "", end };
      });
  }

  const api = { DEFAULTS, eventSimilarity, entityWordsOf, subjectOf, verbOf, alignTelling, applyAlignment, alignAll, parseTelling, stem };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.StoryDagAlign = api;
})(typeof window !== "undefined" ? window : globalThis);
