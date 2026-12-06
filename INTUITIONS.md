# Intuitions

The philosophical core of Retrocause. Read `CONCEPT.md` first for the
thesis; this document is the disciplined long-form.

Each claim below carries a tag:

- **`operational`** — the app exercises this directly.
- **`partial`** — the app exercises a fragment, the rest is informal or contested.
- **`open`** — no correlate in the app yet; kept as a stated conjecture.

The tagging is the discipline. It is what stops the philosophy from
drifting into free speculation. When a claim moves from `open` to
`partial` to `operational`, that is the project working.

---

## 1. The graph is the substrate, not a model of it `open` · parked

Base reality is a causality DAG — call it G — taken as ontologically
primary rather than as a representation of something else. Events are
nodes. Edges are dependencies (in G, dependency *is* causation; there
is no separate physical law constraining an otherwise-unconstrained
graph). The regularity is the topology.

This is the project's central bet. The app works regardless of whether
you accept it — you can edit a story DAG and branch it either way — but
the claim tells you what the thing is *about*. Without it, Retrocause
is a small causal-story editor. With it, the editor is an instrument
for looking at the substrate.

The claim is `open` because no current test discriminates "G is
substrate" from "G is a useful abstraction over substrate." Every
observation is already projected (see §6).

---

## 2. Events are atomic, meaning is relational `partial`

Single nodes are semantically thin, like letters. Meaning lives in
relational structure: which nodes connect to which, what subgraphs they
participate in, what recurring shapes they instantiate.

The app exercises a fragment of this: a node on its own carries only a
label and a state note, but selecting it shows its incoming and
outgoing edges — its meaning *is* its position in the graph. The
stronger claim (that meaning is the set of templates a node
participates in) has no extraction procedure yet, which is why this is
`partial`.

---

## 3. All events exist; "counterfactual" is a property of a path `operational`

There is no ontological gap between events that "did happen" and
events that "didn't." Every event compatible with G's constraints is
in G. What differs across observers is which paths a given reader
threads through G. "Counterfactual" describes a path that a particular
reader did not take, not a property of the events themselves.

This is operational in the app: the builder treats the original story
and a counterfactual branch as the same kind of object, distinguished
only by edge type and by which path the analyst follows. Branching from
any state node is structurally identical to extending the story — only
which path you read differs.

---

## 4. Time = thread position; space = perceptual embedding `partial` · space parked

**Time** is the segment counter along a threading. There is no global
clock in G; "before" and "after" exist only relative to a chosen
thread. The app exercises a fragment of this: it lays nodes out
left→right by topological rank, so "later" is a position in the graph,
not a clock reading.

**Space**, in this framework, is the dimensional structure a mind adds
to unfold branching chains for simultaneous comparison without
edge-crossings. We do not perceive distance; we perceive chains of
events, and spatial dimensions are the embedding that makes those
chains laid-out and comparable. This part is `open` — no measurement.

Conjecture (`open`): the number of spatial dimensions a mind perceives
equals the minimum embedding dimension required for the typical local
branching complexity of G at that mind's resolution. Three for us
would then be a structural fact about G + human resolution, not a
contingent fact about physics.

---

## 5. Convergence nodes are real, and they create non-local influence `operational`

A convergence node is a node with multiple independent incoming paths.
These are real topological features of any DAG, not perceptual
artifacts. Two branches that share a downstream convergence are not
independent — the convergence constrains what can happen on each
branch leading into it.

This is the mechanism behind what feels like destiny: knowing the
destination constrains the routes. Nothing dynamic is happening — the
constraint is structural, baked into G — but a forward-threading
reader experiences it as pull. The future "reaches back" through
structure, not through time.

The app exercises the topological part directly: convergence nodes are
first-class, branches can rejoin them, and the layout makes the
shared-destination structure visible. This claim is the core of the
name **retrocause**.

> **Flag (disagreement kept as data, 2026-11-26).** If a state is
> defined by its possible futures (the Myhill–Nerode rule, and Propp's
> definition of a function by its significance for the course of the
> action), then a convergence node is the set of pasts that a shared
> future makes identical. That is the precise sense of "retrocause". The
> merge rule in `merge_predicate.js` deliberately never consults the
> future (2026-07-05), and `judges.js` compares the routes so far. The
> thesis looks forward; the code looks back. Proposed test: sample a few
> continuations from each candidate and merge when the futures are
> indistinguishable.
>
> **Update (2026-11-28).** The grower now merges on folded world state
> (`facts.js`), and asks a near match "can the same things happen next?"
> (`prompts/future.chat.txt`). A state that is defined by its facts is the
> Markov stand-in for one defined by its futures: if the facts hold
> everything that matters, equal facts mean equal futures. It is a proxy,
> and it fails exactly where the facts leave something out. The route judge
> that refused different routes into one situation is now an optional mode.
> Sampling futures stays the stronger test, not yet built.

---

## 6. Archetypes are parametrized templates `open`

A story shape (Booker, Vonnegut, Campbell, the monomyth) is not a
mysterious topological equivalence class. It is a parametrized subgraph
template with typed slots. Two stories are "of the same archetype" iff
there exist parameter vectors such that both equal the same template
under substitution.

This is `open` because the app cannot yet *extract* templates — given a
corpus, find the non-trivial recurring shapes. Cross-cultural agreement
on a small finite set of archetypes would be evidence that the
templates correspond to genuine topological features of G rather than
cultural conventions, and the framework predicts the same instrument
pointed at non-narrative DAGs should find templates of similar count.
It cannot yet do so — one hand-built eight-node story is not a corpus,
and no extraction procedure exists. `LOCAL_LLM.md` addresses the corpus
half of that gap only; §6 stays `open` regardless, and would still be
`open` with a thousand grown graphs and no extractor.

The number ~7 (Booker), ~6 (Vonnegut), 1 (Campbell) is *not* a claim
the framework defends. The framework claims only: the count is small
and finite, for reasons of G's topology, and what humans count is a
projection of that through human cognition.

---

## 7. Minds are narrow threading agents `partial`

A mind is a thread equipped with a position (current segment), a
resolution (the minimum subgraph depth it explicitly expands rather
than treating as atomic), and an agency function (at branch points,
something selects the next edge). The narrowness is constitutive —
widen the read-head enough and the result is no longer a mind but
something else.

The app exercises a fragment: the user *is* the agency function,
choosing which node to branch and which path to follow. Resolution and
an explicit agency model are not implemented, which is why this is
`partial`, not `operational`.

A second agency function now runs (`LOCAL_LLM.md`): a local model proposes
continuations at branch points, with depth, width and beam as an explicit,
tunable *resolution*, so §7's "resolution" is a parameter rather than a word.
The tag stays `partial`: the model chooses events, and nothing yet models
agency within the story.

Free will, in these terms, is the agency function — whether it is
determined by G's structure (the appearance of choice is an artifact
of the narrow read-head) or genuinely undetermined (the mind selects
freely among compatible edges). The framework is agnostic between
determinist and libertarian readings; both are compatible with G being
static.

---

## 8. We see only projections `partial`

We have no direct access to G. Every observation is already projected
through perception and, for communicable observations, through
language. The framework treats this as a methodological constraint,
not a flaw: every test of the framework is testing a projection of a
prediction, not the prediction itself.

Two consequences the project takes seriously:

- **Sand-castle problem.** Hand-crafted graphs embed the analyst's
  assumptions. Finding structure in a graph designed to have that
  structure proves nothing. Real tests need DAGs from external sources
  where the structure (if any) was not put there by the experimenter.
  The current seed (the Red story) is a familiar narrative used to
  exercise the editor, not yet such a test.

  Machine-grown graphs (`LOCAL_LLM.md`) do **not** escape this. A model
  trained on human text carries human narrative priors — plausibly a
  compressed average of exactly the assumptions this section warns
  about. Automating growth *launders* the sand-castle problem rather
  than removing it: finding a monomyth in graphs grown by a model
  trained on monomyth criticism would prove nothing. What it does buy is
  that the assumptions stop being *this* analyst's, become legible
  (pinned weights, versioned prompts, recorded runs), and get cheap
  enough to vary deliberately — which is a precondition for the external
  test, not a substitute for it.

- **Observable-domain insight.** Domains that show clear convergence
  patterns (ecology, markets, gene networks) do so because their
  internal dynamics make branch differences *visible* (extinction,
  bankruptcy, selection). Visibility is not the same as generative
  mechanism. Such domains are windows on G's convergence structure,
  not models of it.

This claim is `partial` because the project applies the constraint as
methodology but has not yet performed a test that uses external DAGs
in a way that could falsify the framework's predictions.

---

## 9. Observers converge on the same event structure `open`

Different learners, built differently and trained on different
projections, appear to converge on one representation of what they
observe (Huh et al. 2024, "The Platonic Representation Hypothesis").
That paper's formal world is a sequence of discrete events, and the
structure learners converge to is relational: which events occur near
which (a pointwise mutual information kernel over events).

Retrocause reads this as convergence one level up from §5: many routes
(data, objective, modality) into one destination, with the destination
constraining the routes. The paper's reading is realist (a world behind
the events); §1's is that the event structure is the world. The paper
does not decide between them.

The claim is `open`: the app has no measurement of agreement between
observers. It would move to `partial` if convergence nodes grown by
different model families coincide more than chance, with a
non-narrative control (§8: shared human text is a shared sand castle).

---

## 10. Myths are the longest-trained checkpoint of the recipe for mind `open`

This is the project's core idea (`CONCEPT.md`). The brain is a learning
network; myths are what survived tens of thousands of years of
transmission between such networks. Old tale types and motifs recur
across cultures with no contact, which is §9's evidence pattern with
brains as the learners. Stories are many in content (over 2,000 tale
types in the ATU catalogue) but few in shape (Propp's 31 functions;
a handful of emotional arcs), which is what §6 predicts: few
convergence topologies, many node contents.

What survival selects for is retellability, so a myth carries two
imprints. The human prior is not noise on top of the world: evolution
shaped the brain, so the prior is a compressed record of the world, but
of the world as it mattered for survival at human scale, and cultural
selection over a few thousand years is selection by brains. Myths are
therefore the clearest available imprint of how a mind is built, and an
imprint of reality only through that. For modern networks, which learn
from the same checkpoint, the recipe for mind may be the more valuable
of the two.

The test sorts the two imprints rather than discarding one. Base-story
shapes that also appear in event graphs no human told (ecology,
markets, gene regulation) are imprints of the world and support §1.
Shapes found only in human-made material, and in models trained on it,
are imprints of the mind recipe.

The claim is `open`: the app has no tale corpus and no extractor (open
question 8). First steps, none built: embed tale types with local
models of increasing size and measure alignment with tale-type and
Propp-function structure; seed the grower with tale types from several
cultures and check whether grown convergence nodes fall on Propp
functions.

First probe (2026-12-06, `experiments/NOTES.md`): 60 ATU Tales of Magic
summaries labelled into Propp-like blocks with debts (`blocks.js`). Closers
find their openers far more often than under any wrong pairing, and tales end
more often when nothing is owed, but the open debts do not predict the next
block beyond the last one (held-out gain −0.002 nats/step). On this sample,
the move structure constrains endings, not continuations. One labeller, who
designed the blocks: the claim stays `open`.

---

## Open questions

These are conjectures the project explicitly does not have apparatus
for. Listed so the framework cannot quietly pretend it does. Questions 1–7
are parked (2026-11-28): nothing planned moves them, and they are not on the
roadmap (`CONCEPT.md`, "Working scope").

1. **The eternal melody.** Why does G have *this* self-similar
   topology and not some other? The deepest question; no handle.
2. **The archetype count.** Can the small-finite count be derived
   from G's constraints alone, or is it purely a projection through
   human cognition? Test: do non-narrative convergence domains
   converge to similar counts?
3. **Spatial dimension.** Is 3 the minimum embedding dimension for
   G's local branching at human resolution, or contingent physics?
4. **Coincidence density.** Is the felt sense of "events lining up"
   near major life events real perception of local convergence
   density, or pattern-matching bias? The framework predicts it; no
   measurement exists.
5. **The traversal problem.** What does "threading" mean in a static
   graph? Three candidate resolutions: (a) the thread *is* the path,
   no process applies; (b) threading happens at a meta-level not
   captured by G; (c) static/dynamic is a human conceptual artifact
   and G is both, the way a block universe is. The project has not
   chosen.
6. **Retrocausation and acyclicity.** If G contains all events,
   including apparently retrocausal phenomena, does this conflict with
   acyclicity? The working answer is no — what looks retrocausal is
   convergence constraint (§5) — but the answer has not been
   stress-tested against actual physics cases.
7. **The substrate sequence.** Atoms → molecules → cells → organisms
   → language → ? Each level appears to exist *for* the next. What is
   language a substrate for? Open by construction; the framework only
   frames the question.
8. **Template extraction.** Can recurring subgraph templates be found
   in a corpus automatically? Until they can, claim §6 stays `open`.
   The blocker has two halves, and only one is now addressed: there is
   no extractor, *and* there was no corpus to point one at. The grower
   (`LOCAL_LLM.md`) is aimed at the second half. The extractor remains
   unbuilt and undesigned.

The promotion of any open question to `partial` or `operational` is a
measurable advance for the project. Demoting an `operational` claim to
`partial` because of a discovered flaw is equally valid progress.
