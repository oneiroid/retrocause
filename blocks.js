// Story blocks: base stories as composable functions with debts.
//
// A block is a story function in the sense of Propp (what an act does to what
// follows), compressed to 17 kinds plus OTHER. Five kinds OPEN a debt, something
// the story now owes; five CLOSE one; the rest change no debt. A node's abstract
// state is its stack of open debts. A move is an opener and what settles it, and
// moves chain, nest or interleave through the stack. The pairing below was fixed
// before any fitting (2026-12-06) and is what `tools/myth_h1.js` tests: does the
// debt stack predict the next block beyond the last block alone?
//
// Labelling rules (experiments/myth/GUIDE.md) go by what an event is on the
// surface, never by the stack: a labeller must not need the pairing to label.
//
// Dual-mode: <script> in the page, require() in Node.

(function attachBlocks(root) {
  const OPENERS = {
    HARM: "harm", // someone is hurt, taken, robbed, killed, enchanted, driven out
    LACK: "lack", // someone lacks or desires something (spouse, child, cure, home, luck)
    FORBID: "forbid", // a prohibition, warning, oath of silence or condition is set
    TASK: "task", // a task, test, contest or condition to win is set
    FORETELL: "foretell", // a prophecy, curse, vow, bargain or promise about the future
  };
  // Which debt types each closer settles; it pops the most recent open one.
  const CLOSERS = {
    TRANSGRESS: ["forbid"], // the prohibition or rule is broken
    SOLVE: ["task"], // the task is done, the test passed
    FAIL: ["task"], // the task or test is failed
    MEND: ["harm", "lack"], // a harm undone or a lack filled (rescue, cure, return, recovery)
    FULFIL: ["foretell"], // the foretold comes due: fulfilled, enforced, or escaped
  };
  const NEUTRAL = ["MOVE", "HELP", "TRICK", "FIGHT", "REVEAL", "PUNISH", "REWARD", "OTHER"];
  const BLOCKS = [...Object.keys(OPENERS), ...Object.keys(CLOSERS), ...NEUTRAL];
  const DEBTS = ["forbid", "task", "harm", "lack", "foretell"];

  // "HARM MEND+SOLVE" -> ["HARM", "MEND", "SOLVE"]. Unknown names throw.
  function parseBlocks(text) {
    const out = [];
    for (const word of String(text || "").trim().split(/\s+/).filter(Boolean)) {
      for (const name of word.split("+")) {
        if (!BLOCKS.includes(name)) throw new Error(`unknown block ${name}`);
        out.push(name);
      }
    }
    return out;
  }

  // Walk a block sequence and return the debt stack before each step and at the
  // end. `closers` can be swapped for a permuted pairing (the control).
  // A closer with nothing to settle is counted as unmatched and pops nothing.
  function debtTrace(blocks, closers = CLOSERS) {
    const stack = [];
    const before = [];
    let unmatched = 0;
    const settled = [];
    for (const block of blocks) {
      before.push(stack.slice());
      if (OPENERS[block]) stack.push(OPENERS[block]);
      else if (closers[block]) {
        let i = stack.length - 1;
        while (i >= 0 && !closers[block].includes(stack[i])) i--;
        if (i < 0) unmatched++;
        else settled.push([stack.splice(i, 1)[0], block]);
      }
    }
    return { before, after: stack.slice(), unmatched, settled };
  }

  function top(stack) {
    return stack.length ? stack[stack.length - 1] : "none";
  }

  const api = { OPENERS, CLOSERS, NEUTRAL, BLOCKS, DEBTS, parseBlocks, debtTrace, top };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.StoryBlocks = api;
})(typeof window !== "undefined" ? window : global);
