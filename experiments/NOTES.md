# Continuation generation — running notes

A running log, newest section last. Every config that produced a number is
written down, because a number without its config is not a result.

Everything measured on base models (2026-08-31 to 2026-10-04: frames, grading,
branch.v1–v6, the route judge's calibration on 22 labelled merges) is in
`ARCHIVE_base_models.md`. The code it describes was deleted on 2026-11-02 and is
in git at `5188d1f`. Read it for the failure taxonomy, not for numbers: none of
them were measured on the current model or prompts.

---

## 2026-11-02: base models retired, chat model in (Nemotron 3.5 Bolt E4B)

Everything in `ARCHIVE_base_models.md` was measured on base models (qwen3/smollm2) with document
prompts and is kept as the record. The code it refers to (`continue_probe.js`,
`grade.js`, `gen_probe.js`, `eval.js`, `same_judge.js`, `prompts/branch.v*`,
`experiments/out/`, the response cache) was deleted on this date; it is all in
git at `5188d1f` except `cache/` and `runs/`, which were never tracked.

The model: `NVIDIA-Nemotron-3.5-Bolt-E4B-UD-Q4_K_XL.gguf`, 5.06 GB, Gemma 4 chat
template with a thinking channel, on the existing llama.cpp build (f5b9bd3), all
layers on the 6 GB RTX 3000.

**Throughput, total tok/s by concurrent requests** (real prompt, thinking off):
1 → 21–27, 4 → 43, 8 → 70, 16 → 90–150, 24 → 165, 32 slots do not load. So 16
slots. It varies between runs with temperature; `nvidia-smi` shows the graphics
clock at 600–950 MHz of a 2100 maximum under load, in P2. Not investigated: it is
a machine setting.

**What did not help:** GBNF grammars (slower, 48 vs 66 tok/s at 8, and without an
example in the prompt a forced mid-word start ran away into one 300-char "word"; a
chat model follows a stated format on its own, zero malformed lines in hundreds);
`backend_sampling` and a shorter sampler chain (no change); `--batch-size 1024`
(no change).

**What did:** the cost is prompt evaluation, about 500 tok/s total, and it stalls
every running generation.
- Output format from four labelled fields to `event | state`, dropping the formal
  `verb(args)` nothing downstream reads, and exprs out of the prompt's path.
- Judge asks one order, routes from where they part. AUC on the 22 labelled merges
  of 2026-10-04: whole routes both orders 0.79, one order 0.74, parted routes one
  order **0.90**, at half the tokens; at P ≥ 0.5, 6 true and 0 false.
- Judge calls off the insert path: they were serialized behind a lock and 16 workers
  queued behind it. Optimistic instead (synchronous re-check before insert).
- Merge proposals by event words, not state words; state similarity ≥ 0.2 as a
  second bar dropped a quarter of the calls and none of 23 confirmed merges.

Result: 60 nodes from `red_woods` went 115 s → 35 s.

**The critic (prune) is off by default.** One more call per expansion, and on read
it cut good events ("Red decides to skip the path and follow a stream": contradiction)
and missed static ones ("A bird flies overhead"). Selectable in the Lab.

**Known weaknesses.** States drift: the model reads only the latest state, so a
fact can come back ("Red has abandoned the basket" … "carrying the basket").
Merge precision reads well by eye but the only labels are the 22 base-model cases.

### Runs from `red_woods`, 16 slots (2026-11-02)

| depth / width / beam / cap | merge | nodes | merged | refused | max depth | endings | time | nodes/s |
|---|---|---|---|---|---|---|---|---|
| 12 / 4 / 24 / 400 | off | 400 | 0 | 0 | 7 | 18 | 107 s | 3.73 |
| 12 / 4 / 24 / 400 | on, before limits | 400 | 26 | 373 | 7 | 24 | 306 s | 1.31 |
| 12 / 4 / 24 / 400 | on, tightened | 400 | 21 | 155 | 7 | 25 | 219 s | 1.83 |
| 16 / 3 / 8 / 300 | on, tightened | 300 | 14 | 103 | 16 | 60 | 204 s | 1.47 |

Depth 8 / width 3 / beam 12 / cap 150, before limits: Red 110 s (5 merged, 102
refused), Wolf 117 s (10, 87), Troy 74 s (2, 27).

**The judge is the main cost of merging on.** Judging took 65% of the 400-node run.
Over 674 judged pairs from five runs, merge rate does not rise with label similarity:
7% at ≥ 0.5, 10% at exact label. 163 exact-label pairs were judged and 16 merged, so
the refusals are mostly the same event on a different route, as designed.

Two limits came from those traces: label bar 0.5 → 0.6 (the band held 250 calls and 10
merges; of the 7 listed at exactly 0.5, read by eye, most were false: "The boy thanks
the villagers" into "The boy apologizes to the villagers"), and one judged target per
candidate instead of two (the top proposal held 38 of 45 merges). Result: 399 → 176
calls (56% fewer), 26 → 21 merges, 306 → 219 s. Judging is still about half the run. False merges remain ("The woodcutter binds the
wolf's wound" into "binds the wolf's legs", P 0.99). Merge precision has no labels on
this model.

Width and beam spend the node cap before depth: beam 24 stopped at depth 7 of 12, beam
8 reached 16 of 16. Throughput with merge off is 93 tok/s, the low end of the 90–150
measured on full slots; with merge on, 48.

---

## 2026-11-28: merging on the world, not the route

**What was wrong.** The route judge (`prompts/same.chat.txt`) answers "no when a
main event happened in one telling and not in the other". Two different routes
into one situation, the convergence INTUITIONS §5 is about, are refused by that
rule. The traces agreed: over 674 judged pairs, refusals were "mostly the same
event on a different route, as designed". What merged was paraphrase dedup. The
route judge also cost 50–65% of a run.

**What replaces it (merge mode `facts`, the default).** The expansion line is
`event | changes`, the changes being `owner.property=value` facts, the format the
seeds' `effects` already used (and no code read). The grower folds them along the
path (`facts.js`), and the prompt shows the folded world instead of the last prose
state, so a fact cannot silently drop out between steps (the drift of 2026-11-02).
Then, per candidate:

1. Its world equals its source's: a null transition, refused.
2. Its world equals an indexed node's, off its own route: a `rejoins` edge, no
   model call (`mergedOnFacts`).
3. Its world equals a node on its own route: a return to an earlier world, kept
   as a new node (an edge back would be a cycle), counted as `recurrences`.
4. Its world is 1–2 facts from a node's (`NEAR_FACTS`): one call to the future
   judge (`prompts/future.chat.txt`): can the same things happen next in A and in
   B? It sees the shared facts once and each side's last event and own facts. It
   does not see the routes.

Mode `routes` keeps the old judge for comparison; `off` is a plain tree. New
counters: `mergedOnFacts`, `mergedByJudge`, `judgeCalls`, `recurrences`,
`withoutFacts`, `convergent` (nodes with more than one way in at the end).

**What this predicts, before any run.** Exact world matches will be rare at
first, because the model will drift its vocabulary (`red.scared` vs
`red.afraid`). Showing the folded world in every prompt is the lever against
that; the future judge with `NEAR_FACTS = 2` covers one renamed fact. If
`mergedOnFacts` stays near zero over a 100-node run, the vocabulary is the
problem, and a closed key list per story is the next step. If it is high and
merges read wrong, the facts are too coarse (they leave out what matters), and
the fix is in the prompt, not in a threshold.

**Seed fact layer, first use.** Folding the seeds: every node of Red (19) and
Troy (15) has its own world. In criedWolf, `cw_laugh` and `cw_run2` fold to the
same world (villagers at the flock, trust `reduced`). They are on one route, so
it is a recurrence, not a merge, but it shows the authored facts do not record
how many times the boy has fooled them.

### First runs (2026-11-28, Nemotron 3.5 Bolt E4B, 16 slots)

From `red_woods`, depth 8 / width 3 / beam 12 / cap 150, temperature 0.8.

| mode | run | nodes | merged (on facts / judged) | judge calls | null | malformed | convergent | endings | expansions | time |
|---|---|---|---|---|---|---|---|---|---|---|
| facts | run_056902c6ba4c4bcc | 57 | 12 (4 / 8) | 43 | 9 | 8 | 9 | 14 | 27 of 50 | 50 s |
| routes | run_2f5f21a20c252148 | 150 | 6 (0 / 6) | 33 | 19 | 0 | 6 | 30 | 59 | 72 s |
| off | run_ad887d3a372ceaec | 145 | 0 | 0 | 14 | 0 | 0 | 29 | 53 | 50 s |

Throughput 31–54 tok/s total, under the 90–150 of 2026-11-02; not investigated.

- **The facts run ran out of frontier**, not budget: merged branches stop, and 14
  of 57 nodes were endings. Merging trades breadth for convergence, as it should,
  but at this ending rate it starves the queue.
- **The format holds, the content does not.** Every grown node's effects parse as
  `owner.property=value`, but read against their events many are wrong or empty:
  "The wolf ambushes Red" → `wolf.alive=no`; "The wolf waits outside the house" →
  `wolf.location=deeper_woods`; "Red reaches the house" → only `red.has_basket=yes`.
  23 distinct keys over 57 nodes; `*.action` keys (event names, not states) on 9.
- **Merges, read by eye (Claude, not a human), about half false** of the 10 that
  added an edge: a same-world merge across different events (the facts left the
  difference out), "ignores the wolf's trick" into "offers the wolf the basket",
  knocking into reaching the house. The future judge is bimodal (no ≈ 0.00–0.02,
  yes ≈ 0.75–1.00) and gave one clear false yes across a `has_basket` difference.
  9 of its first 15 questions compared against one node, the told `red_meet`.
- Two same-world merges added no edge: one into the told next node by an edge
  that existed, one into the candidate's own sibling.

Reading: the fold and the merge do what they say; the model's facts are too
sparse and too loose to carry identity. First fix, without a run yet: the prompt
lists the story's authored fact keys (`vocabularyOf`) and asks for what differs
afterwards (place, possession, knowledge, alive/awake/hurt), and `*.action`,
`*.state`, `*.status` keys are dropped at parse.

**Endings were positional.** Every ending in the three runs above sat on the last
line of its expansion (18/18 facts, 37/37 routes, 31/31 off): the prompt's example
put `| end` on its last line, and the model copied the position, so one
alternative in three ended the story, often at depth 1. That capped depth more than
beam or merging did. The example now has no ending, and the rule says any line or
none may end.

### Runs A–C (2026-11-28): vocabulary fixed, merges not

Same budget as above, facts mode. A, B on `338aa17` (key vocabulary); C on
`54802de` (also no ending in the example).

| run | nodes | merged (free / judged) | judge calls | null | malformed | convergent | endings | time |
|---|---|---|---|---|---|---|---|---|
| A run_b2d04449acbdfa37 | 145 | 11 (4 / 7) | 80 | 18 | 0 | 9 | 19 | 107 s |
| B run_a133cf014388a417 | 150 | 12 (4 / 8) | 71 | 13 | 11 | 7 | 23 | 113 s |
| C run_0b6efc544d7b5286 | 150 | 11 (3 / 8) | 74 | 8 | 0 | 7 | 17 | 114 s |

- **Vocabulary: fixed.** 87–91% of fact uses are seed keys (yesterday: mostly
  invented). The weak spot moved to values: `on_path=false` beside `no`,
  `suspicious=true|high`, `cottage` beside `grandmother_house`. Effects read
  against events (20 sampled): 13 ok, 5 wrong, 2 thin.
- **The cap is reached now**, at depth 8, in ~110 s; judge calls roughly doubled.
- **Endings stay on line 3**: 53/53 in A+B, and 22/22 in C with the ending taken
  out of the example. Line 3 is the slot the prompt described as "something goes
  wrong", and the model reads that as the ending slot.
- **Merges, read by Claude (not a human): 34 — 14 true, 3 plausible, 17 false.**
  Free equal-world merges were worst: 3 true, 1 plausible, 7 false of 11, mostly
  siblings whose thin changes matched ("answers" vs "ignores" the wolf's
  questions; "offers flowers" vs "tells the destination"). The future judge: 11
  true, 2 plausible, 10 false of 23. Its errors: a fact held by one side read as
  agreement, and yes when the one differing fact is the decisive one
  (`wolf.knows_destination`). Most true merges are duplicates or paraphrases;
  real two-route convergences: 5 (A7, A8, B4, C2, C7).
- Unparsed lines (11, all in B): the event and its facts on two lines, or no pipe.

Changes after this (not yet run): an equal world is put to the judge too when one
is loaded (a free merge only without one); the judge's question names each
difference on both sides, "not stated" included, and its prompt says a one-sided
fact is a difference and that equal facts send it to the events; `true/false` →
`yes/no`; the prompt lists each authored key's values; the two pipe-less forms
are repaired at parse; the branch prompt no longer ties "something goes wrong"
to a position and says that going wrong does not end a story.

The deeper fix suggested by these reads: judge identity by the futures the run
actually grew (once both nodes are expanded, could A's children follow B?), which
is the test INTUITIONS §5 asks for and costs no extra expansion.

### Runs D, E (2026-11-28, `8265436`): judge in front of every merge

| run | nodes | merged (equal world / near) | judge calls | null | recurrences | convergent | endings | time |
|---|---|---|---|---|---|---|---|---|
| D run_eb60e1075f1b08f9 | 124 | 17 | 99 | 21 | 6 | 12 | 17 | 127 s |
| E run_550b6e79efe8c983 | 145 | 7 | 98 | 22 | 2 | 6 | 21 | 140 s |

Read by Claude, same standard as A–C: **24 merges, 10 true, 6 plausible, 8 false**
(A–C: 34, 14 / 3 / 17). False share 50% → 33%, all of the gain on near worlds
(false 10 of 23 → 4 of 18). Equal worlds, now judged: 1 true, 1 plausible, 4 false
of 6; the judge said 1.00 to "Red collects flowers" vs "Red remembers the warning".

- **The judge follows the event sentences, not the facts.** 12 of 18 near merges
  carried an "A not stated / B yes" line and were accepted; exact duplicate events
  ("Red knocks on the door" twice) were refused at 0.01 over a one-sided fact.
  Refusals are bimodal (almost all P < 0.05, max 0.39).
- **Endings: 0/0/24 and 0/0/26 by line.** Seven runs, every ending on the last
  line, whatever the prompt says. The position decides the role.
- **Values: fixed enough.** Off-seed values on seed keys are mostly legitimate
  opposites (`wolf.disguised=no`, `red.tempted=no`); garbage 4–5 per run
  (`red.suspicious=high`, `woodcutter.location=inside_wolf`). New: owner errors
  (`red.knows_destination`), synonyms (`woodcutter.has_tool|has_axe|has_weapon`),
  and **the vocabulary leaks into labels**: 9/124 and 32/145 labels hold fact
  syntax ("Red knocks on grandmother.door"; one event was "Grandmother.door=open").
- Cost: judge calls 71–80 → 98–99, runs ~110 s → 127–140 s, mostly refusals.

Reading: the fact layer earns its keep for the prompt (vocabulary, no drift) and
for retrieval (which pairs to ask about). As identity it does not: the facts the
model writes are too thin to separate events, and this 4B judge cannot use them.
What it reads well is sentences. So the next test of identity is the one §5 asks
for, with sentences: once both nodes have grown children, could A's actual next
events follow B, and B's follow A?

### Runs F, G (2026-11-28, `3aed505`): merge mode `futures`

| run | nodes | folds | judge calls | refused | convergent | max depth | endings | time |
|---|---|---|---|---|---|---|---|---|
| F run_b18e74d933eee9ef | 150 | 8 | 32 | 24 | 6 | 7 | 21 | 85 s |
| G run_7486115605882400 | 150 | 2 | 22 | 20 | 2 | 7 | 21 | 78 s |

Cheaper (a third of the judge calls of D/E, ~80 s), labels clean (0 of 290 with
fact syntax, after the prompt asked for plain words), endings still 0/0/22 and
0/0/23 by line. **Folds, read by Claude: 10 — 3 true, 2 plausible, 5 false**;
different parents 7 (2 / 1 / 4), siblings 3.

Why: 6 of 10 folds, and 4 of the 5 false, were into a told seed node with one next
event, which is no evidence; the judge never saw either side's past, so it could
not apply "repeats what already happened" ("Red meets the wolf" after a route on
which she had); one fold passed at 0.52 (refusals sit near 0, folds 0.85–1.00);
lists carried duplicate labels after a fold.

Changed after this (`MIN_FUTURES = 2` distinct next events each side, the last 3
events before each node shown as "Before that", `FUTURES_THRESHOLD = 0.8`, children
deduplicated by label, a third prompt example where B's future repeats A's past).

### Runs H, I (2026-11-28, `ee7d655`): precise, nearly blind

| run | nodes | folds | judge calls | convergent | max depth | time |
|---|---|---|---|---|---|---|
| H run_011de5ddc3eadeef | 150 | 2 | 25 | 2 | 7 | 89 s |
| I run_93a6a067d5c4f901 | 150 | 0 | 26 | 0 | 7 | 85 s |

Folds read by Claude: H1 false (two consecutive steps on different branches: "the
wolf offers Red something" into "Red accepts the shiny object"), H2 true (two routes
into "Red reaches the grandmother's house", matching futures). I: none, top
P 0.49. The F/G failure kinds are gone; recall is near zero. The picker spent most
calls on consecutive-step pairs, because one step changes one or two facts, so
"fewest differing facts" finds a node's neighbour on another branch.

Changed after this: candidates ranked by shared event words first, then facts;
pairs where one's event is in the other's past or next events are skipped; up to 2
candidates per expanded node (`MAX_FUTURES_PER_NODE`). Max depth is 7 in all four
futures runs against 8 in the facts runs at the same budget; not explained yet.

### Runs J, K (2026-11-28, `58f30d1`): still nearly blind; `futures` made the default

| run | nodes | folds | judge calls | convergent | max depth | time |
|---|---|---|---|---|---|---|
| J run_ad0ca3cf9d5078b1 | 150 | 0 | 42 | 0 | 7 | 89 s |
| K run_3e87a6a89e55707a | 150 | 1 | 43 | 1 | 7 | 101 s |

One fold in 85 questions (K1, two routes into "Red reaches the grandmother house",
plausible). A clear true merge refused at 0.19 ("Red tells the wolf about her
grandmother's house" twice, after the same interception, near-identical futures).
Consecutive-step pairs still fill the top of the P list: the skip matches exact
labels only, and paraphrases ("tells wolf about grandmother's location") or
cross-branch steps (knock vs open) pass it.

**Max depth 7 is the budget.** Nothing merges on insert in this mode, so every
level fills to about beam × width; depths 1–6 held 139 of J's 150 nodes. Facts runs
reached 8 because insert-time merges absorbed shallow candidates. Not a bug; a
larger cap or a lower beam reaches 8.

**Where the day leaves merging**, all reads by Claude, none by a human:

| mode | runs | merges read | true / plausible / false | judge calls per run |
|---|---|---|---|---|
| facts, free equal worlds + near judge | A–C | 34 | 14 / 3 / 17 | 71–80 |
| facts, every merge judged | D, E | 24 | 10 / 6 / 8 | 98–99 |
| futures, 1 candidate, threshold 0.5 | F, G | 10 | 3 / 2 / 5 | 22–32 |
| futures, ≥2 next each, past shown, 0.8 | H, I | 2 | 1 / 0 / 1 | 25–26 |
| futures, word-ranked, 2 tries | J, K | 1 | 0 / 1 / 0 | 42–43 |

`futures` is the default from here: a false merge loses a state for good, and a
missed one costs a duplicate node, so the safe, cheap mode goes first. It finds
little. The 4B judge, asked in every form tried today, follows sentence
similarity and does not reliably read facts or lists. Next, in order:
(a) score the overlap of the two sets of next events by event words, no model;
(b) one question per event ("could A's event k happen right after B?"), fold only
on all yes; (c) the skip by word similarity, not exact label; (d) a human-labelled
set of ~30 pairs from these runs, so that the next table is not Claude's reading.
Open, unrelated to merging: every ending in eleven runs sits on the last line of
its expansion.

### Runs L–Q (2026-11-29): merge mode `words`, no model

`words` keeps the futures candidate picker and replaces the judge with shared words:
`futuresOverlap` takes, for each grown next event, its best Jaccard match on the
other side (stemmed words), averages per direction and keeps the smaller mean. A
pair folds when the two events are alike (event words ≥ 0.5) and overlap ≥ 0.35, or
on overlap ≥ 0.6 alone. Consecutive steps are skipped by word similarity ≥ 0.5.
Same command as J, K (red_woods, d8 w3 b12 cap 150).

**Offline first**, on `experiments/merge_probe/pairs.jsonl` (laptop; 40 pairs from
runs A–K, labelled by Claude, not a human; 18 same, 22 different). Only the 14
pairs with ≥ 2 next events on both sides can be scored: overlap AUC 0.81, the
judge's P(yes) 0.77. Small n; the two are level, and the overlap costs nothing.

| run | commit | nodes | comparisons | folds | true / plausible / false | time |
|---|---|---|---|---|---|---|
| L run_4652af6434326f32 | `8ab90f9` overlap ≥ 0.45 | 150 | 28 | 5 | } 3 / 2 / 6 | 69 s |
| M run_2f192c5bf37f8825 | `8ab90f9` | 150 | 32 | 6 | } | 70 s |
| N run_332337a698886cf8 | `781e359` one-sided veto | 150 | 8 | 0 | — | — |
| O run_5a8427788fd8a4ca | `781e359` one-sided veto | 150 | 23 | 5 | 3 / 2 / 0 | 62 s |
| P run_51e91174851c88f2 | `1d66924` both-sided veto | 150 | 7 | 5 | 2 / 2 / 1 | 65 s |
| Q run_03df813cd2356e7a | `1d66924` | 150 | 11 | 0 | — | 64 s |

L, M's false folds were mostly one event in two situations: the wolf already in
the house on one side and not on the other. Event words and next-event words cannot
see that, so `2231d05` added the event rule and `299d81f` a veto: a differing
`*.location` or `*.alive` fact refuses the fold. Re-scored offline under the new
rule, L, M kept 7 folds, 5 / 1 / 1. The veto on a fact one side leaves unstated
(`781e359`) starved N (8 comparisons, 0 folds) and was taken back (`1d66924`);
O ran with it and did fine, so N was partly bad luck. `781e359` also fixed a real
bug kept since: after a fold the survivor's route stood in for the victim's past,
so each node's own route is now recorded when it is created.

O–Q together: **10 folds, 5 true, 4 plausible, 1 false**, against the judge's
1 fold in 85 questions (J, K). The false one (P5) is the wolf-inside case with one
side silent on the wolf's location, so the both-sided veto does not fire.
Plausible ones are order swaps (the wolf and Red reach the house in either order,
both ending at the door) or one side's future repeating the other's past.

**Recall is now limited by the facts prefilter, not the rule.** In the final
graphs, of 800–1200 pairs of expanded, unrelated nodes, only 23–61 (3–7 %) differ
in ≤ 2 facts (`NEAR_FACTS`); the veto and the consecutive skip take more, leaving
7–32 comparisons. Run-to-run spread in comparisons is the spread in how many pairs
fall within 2 facts. Pairs by number of differing facts, 0 / 1 / 2 / 3 / 4+:
L 1/9/22/65/820, M 1/3/21/44/715, O 2/15/44/108/746, P 1/5/17/57/784,
Q 0/3/28/74/1063. Grown worlds drift (the model writes its own facts), so most
pairs that are the same situation still differ in 3+ facts.

Next: in `words` mode, count only the keys that decide a situation (location,
alive, knows) toward `NEAR_FACTS`, or drop the prefilter and rank by event words;
keep the location/alive veto. Then decide whether `words` becomes the default.

### Offline: does a looser facts prefilter buy recall? (2026-11-29, `d114775`)

`tools/words_offline.js` on the six graphs L–Q, no model: every further pair the
words verdict would fold under a looser prefilter. Pairs admitted / folding:

| run | ≤ 2 facts (current) | ≤ 4 facts | ≤ 2 situation facts | none |
|---|---|---|---|---|
| L | 18 / 2 | 92 / 4 | 133 / 6 | 219 / 6 |
| M | 12 / 0 | 65 / 1 | 97 / 1 | 106 / 2 |
| N | 13 / 0 | 82 / 7 | 128 / 6 | 238 / 10 |
| O | 25 / 0 | 94 / 4 | 109 / 4 | 195 / 5 |
| P | 2 / 0 | 39 / 6 | 71 / 9 | 94 / 10 |
| Q | 11 / 0 | 57 / 4 | 68 / 3 | 95 / 4 |

Read by Claude: the 27 extra folds of "≤ 2 situation facts" are 3 true, 10
plausible, 14 false; the 3 more of "≤ 4 facts" are 0 / 2 / 1. Half false, against
1 in 10 live under the current filter. **The two-fact filter is what tells
situations apart, not a recall bug**, so it stays. The false folds are: overlap
alone at 0.60–0.80 (9 folds, 0 true), a situation fact both sides state differently
(has_basket), one side silent on a situation (wolf inside, grandmother dead), a
next event repeating the other's past, and consecutive steps.

So `8f495fa` tightens instead: overlap-alone folds at ≥ 0.8 (the one true live
overlap-alone fold, P1, was 0.83), and the both-sided veto covers has*, knows*,
door, disguised and owner as well as location and alive. `words` becomes the
default: 10 folds at 1 false in O–Q against `futures`' 1 fold in 85 judge calls.

**No model judge beats it.** The merge-judge thread (laptop,
`experiments/merge_probe/RESULTS.md`): on the 14 pairs both can score, overlap AUC
0.97 (3 positives under the corrected labels), pointwise probes 0.91, thinking on
0.82; a model veto asking about event history removed 2 of the words decision's 4
false merges on all 40 pairs but also a true one. What stays wrong is latent state,
a situation one side does not state; neither words nor this model see it.

### Runs R–T (2026-11-29, `744a57c`): `words` as the default

Same command, no `--merge` flag (manifest: mergeMode words).

| run | comparisons | folds | true / plausible / false | time |
|---|---|---|---|---|
| R run_b27f6f4f41784cb9 | 30 | 2 | 2 / 0 / 0 | 70 s |
| S run_73c287e8e5770a8e | 26 | 0 | — | 63 s |
| T run_29d68f7f5f53124d | 10 | 0 | — | 62 s |

Both folds true (one meeting told two ways; two routes into Red at the door with the
wolf outside). Nothing near the bar was wrongly refused but one miss by design:
"Red ignores the warning" and "Red deviates from the path" share no event words.
Precision is clean and recall is low, about 0.7 folds per 150-node run. Over N–T:
12 folds, 7 true, 4 plausible, 1 false. The lever left is budget (more expanded
nodes, so more same-event pairs), not looser rules.

### Runs U, V (2026-11-29, `1d9c025`): breadth pays, depth does not

| run | depth / beam / cap | nodes | comparisons | folds | true / plausible / false | convergent | time |
|---|---|---|---|---|---|---|---|
| U run_8ecd3b9a72e1d17c | 10 / 12 / 300 | 259 | 54 | 6 | 5 / 1 / 0 | 5 | 108 s |
| V run_2662a7131ce1412d | 14 / 6 / 250 | 207 | 19 | 0 | — | 0 | 111 s |

Both ran out of beam before the cap. U's folds include two convergences of
different routes into one situation (the wolf at the house, Red at the door, the
wolf not yet inside), the yield the project is after. V reached depth 14 and folded
nothing: with 6 expansions per level the same event seldom recurs within reach.
The misses left are one act in other words ("stops to pick a flower" / "deviates
from the path"), which only a synonym-aware event match would catch. Endings are
18 % of nodes in both. Over N–V on the current picker: 18 folds, 12 true, 5
plausible, 1 false (Claude-read).

### Offline: one act in other words, matched by its own changes? No (2026-11-29)

Tried at `e221bbf`, reverted: two events counted as one when the facts each wrote
were alike (Jaccard ≥ 0.5). On L–V under the current prefilter it added 4 folds,
1 true and 3 false (Claude-read). A node's own changes are one or two facts, mostly
location and on_path, so equal changes say "Red is in the woods", not "the same
event". It did not recover the misses it was meant for ("stops to pick a flower" /
"deviates from the path"). If it is tried again: at least 3 changes per side, one
of them not location, on_path, tempted, delayed or suspicious.

### Runs 1–5 (2026-11-29): merge mode `rollout`, tellings to the end aligned

A different way to grow, not another merge rule (design write-up:
https://claude.ai/artifact/FHyUxRwRvpzc5XsTUUrVy1). From a branch point, one
expansion writes `width` alternatives and each is told to the end of the story in
one call; tellings are placed by alignment (`align.js`): a run of ≥ 2 consecutive
matching events fuses, off its own branch it is a `rejoins` edge, an ending fuses
alone. No model judge. Reports with every telling and rejoin:
`experiments/rollout/run*.md`. Depth 3 = rounds, width 3, beam 4, rollouts 2,
cap 150, all on the laptop.

| run | commit | from | nodes | tellings / ended | rejoins | vetoed | max depth | time |
|---|---|---|---|---|---|---|---|---|
| 1 run_33a2db2aa5224ea8 | `4346d18` | red_meet, 1 round, width 4 | 25 | 7 / 1 | 5 | — | 7 | 9 s |
| 2 run_752f939c2de1a6a2 | `4346d18` | red_woods | 121 | 51 / 3 | 50 | — | 9 | 53 s |
| 3 run_c58898fc54cc44da | `4346d18` | cw_watch | 84 | 51 / 3 | 37 | — | 10 | 46 s |
| 4 run_5fdbad99cc600e83 | `463f4bd` | red_woods | 154 | 33 / 31 | 27 | 109 | 15 | 87 s |
| 5 run_452617fd6ebb148b | `463f4bd` | cw_watch | 150 | 34 / 27 | 11 | 56 | 10 | 74 s |

**Runs 1–3, first prompt.** Rollouts came back telegraphic ("Wolf eats
grandmother"), 48 of 51 never marked an end, and none returned to the told
story's wording. Of run 2's first 27 rejoins, read by Claude: 4 true, 8 plausible,
15 false. Nearly all false ones were one event matched to another with the same
characters and a different act: "Wolf greets Red" into "Wolf eats Red" (0.50),
"Woodcutter finds wolf" into "Woodcutter finds the house". Three-word events give
the characters half the words.

**Changed (`463f4bd`).** The non-character words of two events must share more
than half; rollout lines are `event | changes`, and a match is vetoed when facts
the telling itself stated contradict the candidate's folded world on a situation
fact (VETO_KEY from the `words` work), both events' own changes applied to both
sides; the prompt asks for full sentences with a three-line example and `| end`.

**Runs 4–5.** Tellings now end (58 of 67) and reach depth 15. Run 4, read by
Claude: of 19 rejoins by a run of ≥ 2, 7 true, 5 plausible, 7 false, plus 8 ending
fusions. All 7 false came through one event match, "Wolf enters the house" into
"Wolf tricks Red into entering the house": same words, another act. Run 5: 6
rejoins by a run, 2 true, 4 plausible, 0 false; 3 more were fact lines the model
wrote on their own line and the parser took for events; no cry fused with
another (the recurrence held). Back on the told story: 2% and 0%. The rollouts
rarely use the seed's wording ("swallows" vs "eats"), so convergence lands on
grown nodes, not told ones.

**Changed after this.** The verb must match (first word after the subject that is
not a character); offline on runs 4–5 this removes exactly the 5 distinct false
pairs and no other fused pair. A line of facts alone joins the event before it.

### Run 6 (2026-11-29, `390342c`): the verb rule, measured

| run | from | nodes | tellings / ended | rejoins | vetoed | max depth | time |
|---|---|---|---|---|---|---|---|
| 6 run_22b0926a460bc294 | red_woods | 151 | 36 / 35 | 29 | 138 | 11 | 95 s |

Read by Claude, not a human: of 19 rejoins by a run of ≥ 2, **11 true, 7
plausible, 1 false**, plus 9 ending fusions ("The woodcutter kills the wolf"
reached by different routes). True ones are real two-route convergences: Red
telling, answering politely, or being intercepted all rejoin "the wolf rushes to
the grandmother's house, eats the grandmother"; picking a flower and deviating
from the path rejoin the wolf reaching the house first. The false one: "Red knocks
on the door", then "the wolf enters the house and eats the grandmother" fused into
a route where Red is still in the woods; Red's location was not stated, so the
veto could not see it. Plausible ones are mostly woodcutter tails where whether
someone was eaten is not shown. Back on the told story: 1% (the seed's wording,
"swallows", is rarely reused).

Against `words` (R–T: about 0.7 folds per 150-node run; U: 6 in 259 nodes; 1 false
in 12 over N–T), rollout gives about 19 run-rejoins per 150-node run at 1 false in
19, in 95 s, with 35 of 36 tellings reaching an ending and depth 11. The
remaining errors are latent state the tellings do not state, as for `words`.

### Runs 4–6 re-read (2026-11-30): the rejoins are the model's one tale

The person's challenge: a 4B model telling a story to its end tells nearly the same
story from every branch, so rollout merges show the model's prior, not shared
states. Counted offline from the run reports (no model): for each telling, the
new events it wrote after its fork before its first fused event, and whose telling
it fused into.

| run | tellings | fused | within ≤ 2 new events | into its own alternative's other rollout | into another alternative |
|---|---|---|---|---|---|
| 4 | 28 | 19 | 16 | 2 | 17 |
| 5 (criedWolf) | 31 | 10 | 7 | 0 | 10 |
| 6 | 33 | 25 | 18 | 3 | 22 |

In run 6 the targets are almost all the run's first tellings (#1, #3, #4, #5, #11,
#23), which together are the model's standard Red: the wolf asks, Red tells, the
wolf rushes ahead, eats the grandmother, the woodcutter kills the wolf. A fork
does not stay live: after "Red ignores the wolf" the next line is still "the wolf
rushes to the grandmother's house", with nothing that tells the wolf where it is.
Many forks are also paraphrases of one event ("Red meets the wolf", "Red
encounters the wolf", "the wolf intercepts Red"). **The run 6 reading above (11
true, 7 plausible) does not hold**: the merges measure the model's return to its
one telling, not two states with the same futures. Mode `rollout` stays in the code
as experimental and not recommended; `words` stays the default. The lesson kept
for growth: the small model should only take short local steps and never carry a
whole story, so that convergence has to come from the state, not from its prior.

### Shared words against chance (2026-12-01, `tools/words_null.js`, no model)

The test the rollout re-read showed was missing: how often does `words` fold pairs
it should not? Over 75 finished forward runs on the laptop (all but the 6
rollout runs), pairs of expanded, unrelated lookalikes (event words ≥ 0.5):

| group | pairs | fold under `words` | mean overlap |
|---|---|---|---|
| lookalikes, own next events | 1484 | 27.7 % | 0.29 |
| same pairs, B's next events from a random unrelated node at the same depth | 29680 | 12.1 % | 0.23 |
| lookalikes whose own facts differ on a situation fact (both sides stated) | 763 | **27.8 %** | 0.28 |

Next events carry something over a random node's (27.7 % against 12.1 %), but
pairs the model's own facts call different fold exactly as often as all
lookalikes. Of about 37 such pairs read by Claude, some 30 differ for real (the
wolf at the house or in the woods, the grandmother eaten or not, the wolf dead or
alive) and the rest are fact drift (woods / deeper_woods). Example: "Red reaches
the grandmother house" with the grandmother inside the wolf and with her at home
grow "the woodcutter arrives; Red knocks on the door" in both (overlap 0.63). The
next events the model writes follow where in the tale the node is, not what is
true there. So `words` cannot tell different states apart; its precision in runs
comes from the facts veto before it, not from the futures. The 18 `true`/`false`
merge runs carry no conflicting facts, so they add to the first two rows only.

### Needs and changes, A/B (2026-12-01, `e399ccf`)

Grower option `needs`: each event also states the facts it needs, and an event
whose needs the world contradicts is refused (knows_* closed-world). Same command
otherwise, red_woods, depth 10, width 3, beam 12, cap 200, merge `words`:

| run | needs | time | refused | folds | lookalikes fold | shuffled fold | known-different fold |
|---|---|---|---|---|---|---|---|
| A run_14c29191729deb3f | off | 92 s | – | 2 | 32/63 (50.8 %) | 28.8 % | 28/53 (52.8 %) |
| B run_302ce1af65f8a625 | on | 133 s | 10 of 228 | 3 | 16/38 (42.1 %) | 14.2 % | 3/11 (27.3 %) |

Read by Claude: of the 10 refusals 3 are right (Red speaking while inside the
wolf, twice; the wolf suggesting flowers with no knowledge of where Red goes) and
7 wrong. Mostly the model wrote where the event ends as its need ("Red runs away
| red.location=home"), or a need with the wrong value. Knowledge is written with
the wrong owner ("Red tells the wolf she is going to her grandmother |
red.knows_wolf_plan=yes"), and when the prior drives an event the model states
no need for it ("Wolf runs toward the grandmother house" passed). B's
known-different rate is lower, but on 11 pairs, and A alone sits far from the
75-run rate (52.8 % against 27.8 %), so run-to-run spread swamps it. Verdict: no
clear gain at 1.45× the time; the 4B model does not write preconditions well
enough to keep a fork live. Option kept, off by default, experimental.

### Endings no longer positional (2026-11-29, `b7e3b10`)

Before: the optional `| end` sat on line 3 of its expansion in every one of 154
endings of runs R–V, and 0 of 3 sampled were real endings (the woodcutter merely
arriving, say). An ending is never expanded, so this cut about a third of the
breadth. Now every line must end `| goes on` or `| over`, with "judge each line by
itself". Same command as U (depth 10, beam 12, cap 300), read by Claude:

| run | nodes | endings | by line 1 / 2 / 3 | real, of 5 read | folds: true / plausible / false | comparisons |
|---|---|---|---|---|---|---|
| U run_8ecd3b9a72e1d17c (before) | 259 | 47 (18 %) | 0 / 0 / 49 | — | 5 / 1 / 0 | 54 |
| W run_ad6e906806e83f62 | 274 | 19 (7 %) | 0 / 9 / 10 | 4 | 1 / 2 / 2 | 56 |
| X run_b917e5a159eeb707 | 272 | 22 (8 %) | 1 / 7 / 14 | 5 | 1 / 1 / 0 | 19 |

Endings are now real (9 of 10: Red eaten, the wolf killed) and come at any depth
from 1 to 9. One new slip: 3 lines in W dropped the first pipe but kept the mark
("red speaks to wolf red.suspicious=true | goes on"), giving fact-less nodes, one
of which made a false fold. The repair now splits those. Fold precision in W, X is
below U's; two runs are too few to blame the prompt.

## 2026-12-07: myths as fixed points of retelling — pre-registration (before any data)

Question (mine, not a taxonomy): is a tale what is left when a mind retells
events many times? Iterated learning converges to the learner's prior (Griffiths
& Kalish 2007), and folktales are what survived long human transmission chains.
So tales should sit near the fixed point of retelling and records nobody retold
should drift toward them. Transmitter here: the local 4B (thinking off,
temperature 0.8), so the prior measured is the model's, learned from human text.

Groups, 8 starts each, 150–350 words (`tools/myth_retell.js corpus`): T tales
(aft.csv, one per ATU type), R Old Bailey trial accounts, D Pepys diary entries,
Ts and Rs the same T and R with sentence order shuffled. Five generations, each
written from the previous one only, same length asked, same neutral instruction
for all ("an account", never "story").

Predictions, fixed now:
- **P1 stability:** per-generation drift (1 − content-word Jaccard of gen k and
  k+1, mean over gens 2–5) is lower for T than for R and D.
- **P2 repair:** retelling restores the original sentence order of Ts more than
  of Rs (Kendall tau of gen-1 sentences aligned to the unshuffled original,
  against the shuffled input's own tau).
- **P3 convergence:** chains get more alike each other over generations (mean
  between-chain Jaccard at gen 5 > gen 0), and R/D move toward T more than T
  moves toward them.
Any of the three can fail. Known confound for P1: the model may have read the
tales (familiarity is not shape). Shrinking is not an effect: lengths are held.

### 2026-12-08: shape measures, fixed before the instruct-model run

The base-model run (below, once its file lands) was read by eye before any
shape measure existed, so it cannot test one. Fixed now, before the
Qwen3-4B-Instruct chains exist; computed by `tools/myth_retell_report.js`:

- **S1 introduction opening:** the first sentence brings someone on with an
  indefinite or formula opening (`there was/lived`, `once`, `long ago`, or the
  text opens with `A`/`An` + noun). Share of texts.
- **S2 repetition:** some sentence opening (first two words, lowercased) is
  shared by ≥ 3 sentences of the text. Share of texts.
- **S3 ring:** content-word Jaccard of the last sentence with the first, minus
  its mean with the middle sentences. Above 0: the ending returns to the start.
- **S4 third person:** third-person over first- plus third-person pronouns.
- **S5 particulars:** numbers, dates and capitalised names per 100 words.

Prediction **P4**: over five generations R and D move toward T's gen-0 values on
S1–S5 by at least half the gen-0 gap on three of the five, while T moves less
than R and D. The gaps are first measured on the 1,900 pool originals (no chain
data); a measure whose T–record gap is under its pool sd/2 is dropped as blind.

## 2026-12-08: myth retell, first run — base-model transmitter (deviates from the pre-registration)

The chat model (Nemotron E4B) is no longer on the laptop; only
`qwen3-4b-base-Q5_K_M` and `qwen3-1.7b-base-Q8_0` are. The base 4B was run anyway
as a second transmitter (its prior is human text with no instruct tuning):
`chains --complete`, a plain-text frame ("Someone told me the account below. A
week later I passed it on from memory…") and llama.cpp DRY over the whole context
(multiplier 0.8, base 1.75, allowed length 3). Without DRY it copies (6-gram
overlap with its input 1.00 on a trial, 0.52 on a tale). 6 slots, 10 min for 40×5,
56 tok/s. Corpus: 322 tales, 180 trials, 1,397 diary entries; 6 of 16 R/Rs starts
still carry "(M)", "++" or "*". The jsonl files stay on the laptop
(`experiments/myth_retell/`, untracked).

Two deviations break the pre-registration's conditions, so nothing here tests it:
lengths are not held (T 263 → 102 words at gen 5, R 257 → 61, D 219 → 68), and
DRY forbids repeating any run of more than 3 tokens, which falls hardest on what
tales keep verbatim (formulae, refrains), so P1 is biased against T.

| | result |
|---|---|
| P1 drift, mean gens 2–5 | T 0.486, R 0.450, D 0.518. T not the most stable: fails |
| P2 order repair, gen-1 tau gain | Ts +0.26 (sd 0.40), Rs +0.20 (sd 0.64), 8 each: no difference |
| P3 between-chain Jaccard 0 → 5 | falls in every pair (R-R 0.119 → 0.034): chains diverge in words: fails |
| P(tale), surface classifier (92 % on held-out starts) | T 0.78 → 0.76, R 0.17 → 0.41, D 0.02 → 0.02 |

R's rise in P(tale) is mostly first person going away (witness testimony told as
report); the classifier's heaviest weight is first person (−1.99). D keeps its "I"
(first-person words per 100, 7.3 → 13.6).

Shapes (S1–S5 were written after reading this run, so this is not their test):
pool gaps keep S1–S4, drop S5. Openings that introduce someone, at gen 0 → 5:
T 0.63 → 0.88, R 0.00 → 0.38, D 0.00 → 0.00. Repetition: T 0.25 → 0.38, R 0 → 0.13,
D 0 → 0.25. Read by eye: a newspaper report of the Wandering Jew ends as "There was
a man with a black beard that lived in the city"; a theft trial grows a punishment
arc the record lacks ("sentenced to pay £5, but he did not pay … 100 lashes. He
refused the lashes. He received the lashes"); a Pepys entry becomes a run of
failed visits ("I went to see Mr. Crew, but he was ill … I went to my father, but
he could not help … could not sleep").

**Reading, with its main doubt.** Words scatter while form gathers, and the tales
move too, in the same direction as the records: if anything is a fixed point
here it lies beyond the told tales, more schematic than they are. But every
text lost 60–75 % of its length, and a 60-word text from a small model may just
*be* "There was a man… then… then": schematization by compression, not by
retelling. The instruct run, with length held, is the test.

Changes fixed after this run and before the instruct run: P4's share is taken
of the pool gap (the 8 starts' S3 gap was ~0.001 and the share exploded to 43),
and **P5**: each group's drift over the kept shapes (pool sd units) has positive
cosine with the pool's records → tales direction, for R and D, *and for T* (the
attractor lies beyond the tales). P5 fails if T's cosine is ≤ 0 or either
record group's is.

### 2026-12-08: base run 2, length held (test of S1–S5, P4, P5 for the base transmitter)

To answer the compression doubt without waiting for a new model: the same base
4B, `--complete --hold`, end of text and newlines banned, about the start's
length (1.35 tokens per start word, cut at the last full sentence); T, R and D
only, 5 generations. Nothing of this run has been read; P4 and P5 as fixed above
are its test. If S1/S2 gains vanish with length held, the base run's "form
gathers" was compression.

**Result, base run 2 (length held).** Ban list had to be every vocabulary token
containing a newline (2,179 ids; "\n" and "\n\n" alone leaked through merged
tokens such as ".\n\n"). 24 × 5 in 11.7 min, 45 tok/s. Lengths held: T 263 → 276,
R 257 → 293, D 219 → 224. In the gen-1 check one of two tellings was not a
retelling (the model talked about the story's source, inventing a Kipling citation).

| | T | R | D |
|---|---|---|---|
| P1 drift gens 2–5 | 0.538 | 0.505 | 0.591 |
| S1 intro opening, gen 0 → 5 | 0.63 → 0.63 | 0.00 → 0.38 | 0.00 → 0.00 |
| S2 repeated sentence opening | 0.25 → 1.00 | 0.00 → 0.88 | 0.00 → 0.75 |
| S3 ring | 0.005 → −0.138 | 0.006 → −0.092 | −0.017 → −0.150 |
| S4 third person | 0.72 → 0.68 | 0.57 → 0.82 | 0.34 → 0.33 |
| names per 100 words | 4.8 → 4.2 | 10.0 → 3.5 | 3.8 → 2.9 |
| numbers per 100 words | 1.7 → 0.1 | 4.2 → 0.6 | 0.3 → 0.9 |
| P(tale) | 0.78 → 0.75 | 0.17 → 0.60 | 0.02 → 0.08 |

P1 fails again (T not most stable). **P4 fails** for R (3 of 4 measures close half
the gap, but T moves more than R does) and D (1 of 4). **P5 fails**: cosine T −0.09,
R +0.29, D −0.07. Both are swamped by two measures that move in every group alike:
S2 climbs to 0.75–1.00 everywhere (a long base-model telling falls into "He said …
They asked …" runs: degeneration, not tale form), and S3 falls by ~5 pool sd
everywhere (its pool sd is 0.028, so any drift of the last sentence away from the
first looks huge). Neither separates tales from records under retelling.

What survives the length hold: trial accounts lose their particulars (names
10.0 → 3.5, numbers 4.2 → 0.6, to about the tales' level) and their first person,
and 3 of 8 open by introducing someone, as in run 1. The diary does none of
this: it keeps its "I" and never opens with an introduction. So with the base
transmitter, "form gathers" shrinks to: testimony turns into third-person report
of anonymous people. That is what any retelling of testimony does; nothing here
shows a tale shape beyond it.

## 2026-12-08: myth retell, instruct run — the pre-registered test. Every prediction fails

`Qwen3-4B-Instruct-2507-Q4_K_M` (downloaded for this; the Nemotron chat model is
gone from the laptop), chat mode, the neutral instruction, temperature 0.8, 40
chains × 5, 8 slots (16 ran out of KV memory), 18.8 min, 39 tok/s, all finish
"stop". Lengths were asked to hold but fell about a third (T 263 → 176, R 257 → 170,
D 219 → 149), alike across groups. File on the laptop:
`experiments/myth_retell/chains_Qwen3-4B-Instruct-2507-Q4_K_M.jsonl`.

| prediction | result | verdict |
|---|---|---|
| P1 T drifts least, gens 2–5 | T 0.285, R 0.262, D 0.299 (sd ~0.06, n 8) | fails (no difference; R lowest) |
| P2 Ts order repaired more than Rs | gain Ts +0.18 (sd 0.28), Rs +0.38 (sd 0.43) | fails (if anything the reverse; trials carry dates) |
| P3 chains converge; records move toward tales | T-T 0.043 → 0.044, T-R 0.038 → 0.022, R-R 0.119 → 0.098 | fails |
| P4 R, D close half the shape gap | S1 and S2 do not move at all for R or D; only S4 for R | fails |
| P5 drift along records → tales | cosine T +0.08, R +0.51, D −0.11 | fails |

The instruct model keeps a trial a trial and a diary a diary: a randomly drawn
trial (Mary Newton, buckles, acquitted) comes through five tellings nearly
intact. Its one shape change is the one both transmitters make: witness
testimony ("I am a taylor") becomes third-person report (R third-person share
0.57 → 0.96). The P(tale) rise for R (0.17 → 0.32) is that alone.

What it does to tales (one randomly drawn chain, read after the numbers): it
keeps the plot's surface and loses its logic. In ATU 366 (the liver stolen from
a hanged man, the dead man comes for it) the theft from the gallows drops out
by gen 5, the wife "ate a piece of her own liver", and the model adds its own
closing reading: "The story ends in silence: the truth swallowed by fear, by
lies, and by what was done in the name of survival." Bartlett's English subjects
did the same to "The War of the Ghosts": they rationalised what their schema
had no place for. Here the schema is a summariser's.

**Reading.** Across three runs and two transmitters, no prediction of "a tale is
a fixed point of retelling" holds. Tales are not more stable, not easier to put
back in order, and records do not drift toward them. What retelling does, with
either model, is local and generic: testimony loses its "I", and (base model
only) particulars wash out. The fixed point is the transmitter's own genre, a
summary for the instruct model, and tales are not near it. So "survived
retelling" cannot be what makes a tale, or not retelling of this kind: one
mind, one prior, mutation without selection. Human tales also went through
selection, by listeners choosing what to tell again, and a chain with no
listener has none. That is the next thing worth testing, not a rescue of this
result.

Caveats: n = 8 per group; one random seed per chain; 4B models; the instruct
model's lengths fell a third; S1–S5 were designed after reading base run 1.

## 2026-12-08: reconstruction from a gist — pre-registration (before any data)

Retelling by one model failed to single tales out. A different reading of
"retellable": memory keeps a gist and rebuilds the rest (Bartlett), so a text
survives retelling if what the gist leaves out can be rebuilt from it. One step,
no chains, so n can be larger: 30 pool texts per group not used as chain starts
(tales one per ATU type), `tools/myth_retell.js reconstruct`, instruct 4B,
temperature 0.8. Call 1 writes what one would remember a month later (≤ 3
sentences, ~40 words); call 2 tells the account in full, at the original's
length, from that gist alone.

`tools/myth_reconstruct_report.js`: content words minus names (anything the
original capitalises mid-sentence) and digits. Gain = recall of the original's
words by the expansion minus recall by the gist: what was rebuilt, not carried.

**R1:** mean gain is higher for T than for R and for D, permutation p < 0.05
each. Known confound: the model may have read some tales (familiarity would
raise T's gain for the wrong reason); aft's tales are mostly obscure local
variants, which limits but does not remove it.

**Result, R1.** 90 texts, 11.7 min. Gain T 0.057, R 0.034, D 0.033; T − R +0.023
(p 0.030), T − D +0.024 (p 0.015). **R1 passes**, narrowly. Before reading
anything into it, one control that can only take it away (added after the pass,
so said here): recall of each original by the gists and expansions of the
*other* texts of its group. Tales share generic words (farmer, king, field) that
any tale's expansion hits; if strangers gain as much, the effect is vocabulary,
not reconstruction. Result below.

| group | own gain | strangers' gain | specific gain |
|---|---|---|---|
| T | 0.057 | 0.056 | 0.001 |
| R | 0.034 | 0.043 | −0.009 |
| D | 0.033 | 0.044 | −0.011 |

Specific gain T − R +0.010 (p 0.33), T − D +0.012 (p 0.24). **The null takes R1
away.** An expansion written from some *other* tale's gist recovers as many of a
tale's words as one written from its own gist. What the model rebuilds beyond
the gist is the genre, the same for every tale, and nothing of the particular
tale; the same holds for trials and diaries. Tales' genre is a little richer in
shared words (strangers' gain 0.056 against 0.043–0.044), and that is all R1 saw.
Read by eye (three random items): the gist keeps the last and strongest episode
and drops the repeated ones (the Bogie's tops-or-bottoms rounds go, the mowing
match stays); the expansion invents names, witnesses and a closing moral for
every group alike.

**Where the myth track stands, 2026-12-08.** Four tests, two transmitters, one
question (is a tale what retelling leaves): P1–P5 fail, R1 passes and dissolves
under its control. With 4B models and word-level measures, tales look like any
other text that a model compresses and refills: the refill is the model's genre,
not the tale's structure. Untested: selection by listeners, larger or
different-family transmitters, and any measure of structure better than words.
