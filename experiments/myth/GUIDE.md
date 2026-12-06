# Labelling tales into blocks

The blocks are in `blocks.js`. One tale per line in a labels file:
`atu_id | BLOCK BLOCK A+B ...`, in story order (not order of mention when the
summary flashes back). `A+B` is one event that does both, expanded in the
written order.

Source: the ATU plot summaries in [trilogy](https://github.com/j-hagedorn/trilogy)
(`data/atu_df.csv`, column `tale_type`, CC BY-SA 4.0). The summaries are not
copied here; `atu_id` finds them. Pilot sample: 60 of the 200 "Tales Of Magic"
summaries of 60 to 450 words, `random.seed(20261206)`, `random.sample(pool, 60)`
in Python. Main line only: no "In some variants", no "Cf. Types". A type that
lists several forms is labelled by its first form (by intro (1) plus the main
part when it says so), with the shared ending when it gives one.

## Rules

Label what an event is on the surface. Never look at which debts are open:
the pairing of openers and closers is what the test checks, so a labeller who
uses it builds the result in.

| Block | When |
|---|---|
| HARM | someone is hurt, threatened with death, taken, robbed, killed, enchanted, imprisoned, driven out, abandoned; also illness and loss |
| LACK | someone lacks or wants something: a spouse, a child, a cure, home, luck, an object; falling in love counts when stated as a want |
| FORBID | a prohibition, warning, condition not to do, oath of silence |
| TASK | a task, test, contest, quest condition or "whoever does X gets Y" is set, stated on the page |
| FORETELL | a prophecy, curse on the future, vow, bargain, promise of something later |
| TRANSGRESS | a prohibition or rule is broken; a theft by a protagonist |
| SOLVE | a set task is done; kindness to a donor who tests (Propp's D/E) |
| FAIL | a task is failed; unkindness to a donor |
| MEND | a harm undone or a want met: rescue, release, escape from captivity, cure, revival, disenchantment, recovery, finding the sought, reaching home when home was the want |
| FULFIL | the foretold comes due: fulfilled, enforced, or escaped |
| MOVE | setting out, travel, arrival, return, flight without a captor |
| HELP | a helper or donor appears or gives an object, power or advice |
| TRICK | a deception, disguise, false claim, ruse |
| FIGHT | combat, pursuit, struggle; killing an active threat |
| REVEAL | recognition, exposure, discovery of the truth, learning who someone is |
| PUNISH | punishment or killing as payback once the threat is over |
| REWARD | marriage (always), wealth, a kingdom, honour as a prize |
| OTHER | none of the above |

Only stated events. An implied step (a task the reader infers was done) gets
no block.

## Known weaknesses of the pilot labels

- One labeller (Claude, 2026-12-06), who also designed the blocks. Both the
  inventory and the labels lean on Propp, whom the labeller knows; a second,
  independent labeller is the next step, not an extra.
- HARM is broad: threats and attempts count, so many HARMs are never mended
  (the tale moves on, or PUNISH settles it, which the pre-registered pairing
  does not count).
- Implicit donor tests (an old man asks a question) give SOLVE and FAIL with no
  TASK before them; those closers are unmatched by construction.
