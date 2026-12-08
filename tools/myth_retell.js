#!/usr/bin/env node
// Myths as fixed points of retelling. Iterated retelling (a transmission chain,
// Bartlett 1932; iterated learning converges to the learner's prior, Griffiths &
// Kalish 2007) of folktales and of records nobody retold: Old Bailey trial
// accounts and Pepys's diary. If what makes a tale a tale is that it survived
// retelling, tales should sit nearer the retelling's fixed point than records,
// and records should drift toward them.
//
//   node tools/myth_retell.js corpus  [--out experiments/myth_retell] [--seed 1]
//       fetches aft.csv (trilogy), Old Bailey trials (dhi.ac.uk API) and Pepys
//       (Gutenberg 4200) into <out>/raw/, keeps 150–350-word texts in
//       <out>/pool.jsonl, and picks the chain starts in <out>/starts.jsonl:
//       --per texts each of tales (T), trials (R), diary (D), plus T and R with
//       their sentences shuffled (Ts, Rs).
//   node tools/myth_retell.js chains  [--out …] [--gens 5] [--temp 0.8]
//       retells every start --gens times, each generation from the last only,
//       into <out>/chains_<model>.jsonl. Resumable: lines already there are kept.
//       --complete: for a base model, a plain-text frame and DRY instead of chat.
//       --hold (with --complete): end of text and newlines are banned, so every
//       telling runs to about the start's length and is cut at its last full
//       sentence; --groups T,R,D runs only those groups.
//   node tools/myth_retell.js reconstruct [--out …] [--n 30] [--seed 2]
//       Bartlett's reconstructive memory in two calls: each of --n pool texts per
//       group (not chain starts) is cut to what one would remember a month later
//       (≤ 3 sentences), then told again in full from that gist alone, into
//       <out>/reconstruct_<model>.jsonl.
//
// Model: whatever llama-server serves at LLAMA_URL (tools/serve_model.sh).

"use strict";

const fs = require("fs");
const path = require("path");
const REPO = path.join(__dirname, "..");

function args(argv) {
  const out = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    if (argv[i].startsWith("--")) out[argv[i].slice(2)] = argv[i + 1] && !argv[i + 1].startsWith("--") ? argv[++i] : true;
    else out._.push(argv[i]);
  }
  return out;
}

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffle(xs, rand) {
  const a = xs.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

const words = (s) => s.split(/\s+/).filter(Boolean).length;
// Old Bailey text keeps a space before punctuation ("Mac Daniel , spinster ,"),
// a leading case number ("2. (M.)") and asterisks; none of that may tell the
// groups apart, so all of it goes.
const clean = (s) => s.replace(/\[[^\]]*\]/g, " ").replace(/\*/g, " ").replace(/\s+/g, " ")
  .replace(/\s+([,.;:!?)])/g, "$1").replace(/^\d+\.\s*(\([A-Z]\.\)\s*)?/, "").trim();

// Sentences: a stop, then space, then something that can start one.
function sentences(text) {
  return text.split(/(?<=[.!?]["'”’)]?)\s+(?=["'“‘(]?[A-Z0-9])/).map((s) => s.trim()).filter(Boolean);
}

// ---- corpus ---------------------------------------------------------------

function parseCsv(text) {
  const rows = [];
  let row = [], field = "", q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) {
      if (c === '"' && text[i + 1] === '"') { field += '"'; i++; }
      else if (c === '"') q = false;
      else field += c;
    } else if (c === '"') q = true;
    else if (c === ",") { row.push(field); field = ""; }
    else if (c === "\n") { row.push(field); rows.push(row); row = []; field = ""; }
    else if (c !== "\r") field += c;
  }
  if (field || row.length) { row.push(field); rows.push(row); }
  const head = rows.shift();
  return rows.filter((r) => r.length === head.length).map((r) => Object.fromEntries(head.map((h, i) => [h, r[i]])));
}

async function get(url, file) {
  if (fs.existsSync(file) && fs.statSync(file).size > 0) return fs.readFileSync(file, "utf8");
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${url} returned ${res.status}`);
  const text = await res.text();
  fs.writeFileSync(file, text);
  return text;
}

// A prose telling, not a song: several sentences of ordinary length.
function prose(text) {
  const ss = sentences(text);
  return ss.length >= 6 && words(text) / ss.length >= 9 && words(text) / ss.length <= 45;
}

async function tales(raw) {
  const rows = parseCsv(await get("https://raw.githubusercontent.com/j-hagedorn/trilogy/master/data/aft.csv", path.join(raw, "aft.csv")));
  return rows
    .map((r) => ({ src: "aft", id: `aft:${r.atu_id}:${r.tale_title}`, atu: r.atu_id, title: r.tale_title, text: clean(r.text) }))
    .filter((r) => words(r.text) >= 150 && words(r.text) <= 350 && prose(r.text));
}

// Pepys: a day's entry starts a paragraph with its day ("5th.", "Jan. 1st (Lord's day).").
async function diary(raw) {
  const text = await get("https://www.gutenberg.org/cache/epub/4200/pg4200.txt", path.join(raw, "pepys.txt"));
  const body = text.split(/\*\*\* START OF[^\n]*\n/)[1] || text;
  const paras = body.split(/\r?\n\s*\r?\n/).map((p) => p.replace(/\s+/g, " ").trim()).filter(Boolean);
  const start = /^(?:[A-Z][a-z]{2,4}\.\s+)?\d{1,2}(?:st|nd|rd|th|d)\b[^.]{0,40}\./;
  const out = [];
  let cur = null;
  for (const p of paras) {
    if (start.test(p)) {
      if (cur) out.push(cur);
      cur = { src: "pepys", id: `pepys:${out.length}`, text: p };
    } else if (cur && /^[a-z(]|^[A-Z][a-z]/.test(p) && !/^[A-Z ]{6,}$/.test(p)) cur.text += " " + p;
    else if (cur) { out.push(cur); cur = null; }
  }
  if (cur) out.push(cur);
  return out
    .map((e) => ({ ...e, text: clean(e.text.replace(start, (m) => m)) }))
    .filter((e) => words(e.text) >= 150 && words(e.text) <= 350 && prose(e.text));
}

// Old Bailey: search pages for trial ids across the 18th century, then each trial's text.
async function trials(raw, want) {
  const dir = path.join(raw, "oldbailey");
  fs.mkdirSync(dir, { recursive: true });
  const api = "https://www.dhi.ac.uk/api-proto/view";
  const ids = new Set();
  for (const [lo, hi] of [[1720, 1729], [1740, 1749], [1760, 1769], [1780, 1789]]) {
    for (let from = 0; from < 300; from += 10) {
      const j = JSON.parse(await get(`${api}/oldbailey_record?year_gte=${lo}&year_lte=${hi}&from=${from}`, path.join(dir, `search_${lo}_${from}.json`)));
      for (const h of (j.hits && j.hits.hits) || []) if (h._source && h._source.idkey && /^t/.test(h._source.idkey)) ids.add(h._source.idkey);
    }
  }
  const out = [];
  for (const id of ids) {
    if (out.length >= want) break;
    let j;
    try { j = JSON.parse(await get(`${api}/oldbailey_record_single?idkey=${id}`, path.join(dir, `${id}.json`))); } catch (e) { console.error(id, e.message); continue; }
    const src = j.hits && j.hits.hits && j.hits.hits[0] && j.hits.hits[0]._source;
    if (!src || !src.text) continue;
    const text = clean(src.text);
    if (words(text) >= 150 && words(text) <= 350 && prose(text)) out.push({ src: "oldbailey", id: `ob:${id}`, text });
  }
  return out;
}

async function corpus(o) {
  const out = o.out, raw = path.join(out, "raw");
  fs.mkdirSync(raw, { recursive: true });
  const rand = mulberry32(Number(o.seed || 1));
  const per = Number(o.per || 8);
  const T = await tales(raw); console.log(`tales: ${T.length}`);
  const D = await diary(raw); console.log(`diary entries: ${D.length}`);
  const R = await trials(raw, Number(o.trials || 200)); console.log(`trials: ${R.length}`);
  const pool = [...T.map((x) => ({ ...x, group: "T" })), ...R.map((x) => ({ ...x, group: "R" })), ...D.map((x) => ({ ...x, group: "D" }))];
  fs.writeFileSync(path.join(out, "pool.jsonl"), pool.map((x) => JSON.stringify(x)).join("\n") + "\n");

  // One tale per ATU type, so no type counts twice.
  const seen = new Set();
  const Tpick = shuffle(T, rand).filter((t) => !seen.has(t.atu) && seen.add(t.atu)).slice(0, per);
  const Rpick = shuffle(R, rand).slice(0, per);
  const Dpick = shuffle(D, rand).slice(0, per);
  const scramble = (x, g) => {
    const ss = sentences(x.text);
    let s = shuffle(ss, rand), tries = 0;
    while (tries++ < 20 && s.some((v, i) => v === ss[i])) s = shuffle(ss, rand);
    return { ...x, group: g, text: s.join(" "), order: s.map((v) => ss.indexOf(v)) };
  };
  const starts = [
    ...Tpick.map((x) => ({ ...x, group: "T" })),
    ...Rpick.map((x) => ({ ...x, group: "R" })),
    ...Dpick.map((x) => ({ ...x, group: "D" })),
    ...Tpick.map((x) => scramble(x, "Ts")),
    ...Rpick.map((x) => scramble(x, "Rs")),
  ].map((x) => ({ ...x, chain: `${x.group}:${x.id}`, words: words(x.text) }));
  fs.writeFileSync(path.join(out, "starts.jsonl"), starts.map((x) => JSON.stringify(x)).join("\n") + "\n");
  console.log(`starts: ${starts.length} (${per} each of T R D Ts Rs) -> ${path.join(out, "starts.jsonl")}`);
}

// ---- chains ---------------------------------------------------------------

// The instruction is the same for every group and says nothing of stories,
// tales or records, so the model's own way of telling is what comes back.
const SYSTEM = "You will be shown an account. Write it again in your own words, the way you would pass it on to someone who has not read it. Keep it about {{n}} words. Write only the account: no title, no comment.";

// A base model has no instructions to follow, so it is shown a frame that a
// retelling would follow in ordinary text. With the account in its context it
// copies it (6-gram overlap 1.00 on a trial, 0.52 on a tale, probe 2026-12-08),
// which is no memory at all; DRY over the whole context forbids repeating any
// run longer than DRY_ALLOWED tokens, so it has to say it again. Side effects:
// texts shrink by about 60 %, and DRY falls hardest on verbatim formulae.
const FRAME = "Someone told me the account below. A week later I passed it on from memory, in my own words, to a friend who had never heard it. It came to about {{n}} words.\n\nWhat I was told:\n{{text}}\n\nWhat I told my friend, a week later:\n";
const DRY = { dry_multiplier: 0.8, dry_base: 1.75, dry_allowed_length: 3, dry_penalty_last_n: -1 };

// Token ids that end a telling early, banned under --hold (MYTH_BAN, comma-separated).
const BAN = (process.env.MYTH_BAN || "").split(",").filter(Boolean).map((t) => [Number(t), false]);

async function complete({ prompt, maxTokens, temperature, hold }) {
  const url = (process.env.LLAMA_URL || "http://127.0.0.1:8080").replace(/\/$/, "");
  const res = await fetch(`${url}/completion`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(hold
      ? { prompt, n_predict: maxTokens, temperature, ignore_eos: true, logit_bias: BAN, stop: ["What I was told", "What I told"], cache_prompt: true, ...DRY }
      : { prompt, n_predict: maxTokens, temperature, stop: ["\n\n", "What I was told", "What I told"], cache_prompt: true, ...DRY }),
  });
  if (!res.ok) throw new Error(`/completion returned ${res.status}`);
  const j = await res.json();
  let content = j.content;
  if (hold) { const m = content.match(/^[\s\S]*[.!?]["'”’)]?/); if (m) content = m[0]; }
  return { content, tokens: j.tokens_predicted, finishReason: j.stop_type || (j.stopped_limit ? "length" : "stop") };
}

async function chains(o) {
  const { createClient } = require(path.join(REPO, "llm_client.js"));
  const client = createClient();
  const props = await client.props().catch(() => ({}));
  const model = (o.model || path.basename(props.model_path || "model").replace(/\.gguf$/, "")).replace(/[^\w.-]/g, "_");
  const only = o.groups ? new Set(String(o.groups).split(",")) : null;
  const starts = fs.readFileSync(path.join(o.out, "starts.jsonl"), "utf8").trim().split("\n").map((l) => JSON.parse(l)).filter((x) => !only || only.has(x.group));
  const file = path.join(o.out, `chains_${model}.jsonl`);
  const done = new Map();
  if (fs.existsSync(file)) for (const l of fs.readFileSync(file, "utf8").trim().split("\n").filter(Boolean)) { const r = JSON.parse(l); done.set(`${r.chain}#${r.gen}`, r); }
  const gens = Number(o.gens || 5), temp = Number(o.temp || 0.8), conc = Number(o.conc || 16);
  const total = starts.length * gens;
  let finished = [...done.keys()].length, tokens = 0;
  const t0 = Date.now();
  console.log(`${model}: ${starts.length} chains x ${gens} gens, ${finished} already done, ${conc} at a time`);

  async function run(start) {
    let text = start.text;
    for (let g = 1; g <= gens; g++) {
      const key = `${start.chain}#${g}`;
      if (done.has(key)) { text = done.get(key).text; continue; }
      const maxTokens = o.hold ? Math.round(start.words * 1.35) : Math.round(start.words * 2.5) + 60;
      const res = o.complete
        ? await complete({ prompt: FRAME.replace("{{n}}", String(start.words)).replace("{{text}}", text), maxTokens, temperature: temp, hold: !!o.hold })
        : await client.chat({ system: SYSTEM.replace("{{n}}", String(start.words)), user: text, maxTokens, temperature: temp });
      text = res.content.trim();
      const rec = { chain: start.chain, group: start.group, gen: g, text, words: words(text), tokens: res.tokens, finish: res.finishReason, model, mode: o.complete ? (o.hold ? "complete+dry+hold" : "complete+dry") : "chat" };
      fs.appendFileSync(file, JSON.stringify(rec) + "\n");
      finished++; tokens += res.tokens;
      const s = (Date.now() - t0) / 1000;
      console.log(`[${finished}/${total}] ${start.chain.slice(0, 40)} gen ${g}: ${rec.words} words | ${(tokens / s).toFixed(0)} tok/s, ${s.toFixed(0)} s`);
    }
  }
  const queue = starts.slice();
  await Promise.all(Array.from({ length: conc }, async () => { while (queue.length) await run(queue.shift()); }));
  console.log(`done: ${file}`);
}

const GIST = "Read the account. Write down, in at most three short sentences (about 40 words in all), what you would still remember of it a month from now. Write only that.";
const EXPAND = "Below is all that someone still remembers of an account they heard a month ago. Tell the account in full, in about {{n}} words, filling it out as it most likely went. Write only the account: no title, no comment.";

async function reconstruct(o) {
  const { createClient } = require(path.join(REPO, "llm_client.js"));
  const client = createClient();
  const props = await client.props().catch(() => ({}));
  const model = (o.model || path.basename(props.model_path || "model").replace(/\.gguf$/, "")).replace(/[^\w.-]/g, "_");
  const rand = mulberry32(Number(o.seed || 2));
  const used = new Set(fs.readFileSync(path.join(o.out, "starts.jsonl"), "utf8").trim().split("\n").map((l) => JSON.parse(l).id));
  const pool = fs.readFileSync(path.join(o.out, "pool.jsonl"), "utf8").trim().split("\n").map((l) => JSON.parse(l)).filter((x) => !used.has(x.id));
  const n = Number(o.n || 30);
  const items = [];
  for (const g of ["T", "R", "D"]) {
    const seen = new Set();
    items.push(...shuffle(pool.filter((x) => x.group === g), rand).filter((x) => g !== "T" || (!seen.has(x.atu) && seen.add(x.atu))).slice(0, n));
  }
  const file = path.join(o.out, `reconstruct_${model}.jsonl`);
  const done = new Set(fs.existsSync(file) ? fs.readFileSync(file, "utf8").trim().split("\n").filter(Boolean).map((l) => JSON.parse(l).id) : []);
  const temp = Number(o.temp || 0.8), conc = Number(o.conc || 8);
  let k = done.size, tokens = 0;
  const t0 = Date.now();
  console.log(`${model}: ${items.length} texts (${n} per group), ${done.size} already done`);
  const queue = items.filter((x) => !done.has(x.id));
  await Promise.all(Array.from({ length: conc }, async () => {
    while (queue.length) {
      const x = queue.shift();
      const w = words(x.text);
      const g1 = await client.chat({ system: GIST, user: x.text, maxTokens: 120, temperature: temp });
      const gist = g1.content.trim();
      const g2 = await client.chat({ system: EXPAND.replace("{{n}}", String(w)), user: gist, maxTokens: Math.round(w * 2.5) + 60, temperature: temp });
      const rec = { id: x.id, group: x.group, words: w, gist, expansion: g2.content.trim(), finish: g2.finishReason, model };
      fs.appendFileSync(file, JSON.stringify(rec) + "\n");
      k++; tokens += g1.tokens + g2.tokens;
      const s = (Date.now() - t0) / 1000;
      console.log(`[${k}/${items.length}] ${x.id.slice(0, 40)}: gist ${words(gist)} → ${words(rec.expansion)} words | ${(tokens / s).toFixed(0)} tok/s, ${s.toFixed(0)} s`);
    }
  }));
  console.log(`done: ${file}`);
}

async function main() {
  const o = args(process.argv.slice(2));
  o.out = path.resolve(o.out || path.join(REPO, "experiments", "myth_retell"));
  fs.mkdirSync(o.out, { recursive: true });
  if (o._[0] === "corpus") return corpus(o);
  if (o._[0] === "chains") return chains(o);
  if (o._[0] === "reconstruct") return reconstruct(o);
  console.error("usage: node tools/myth_retell.js corpus|chains [--out dir]");
  process.exit(2);
}

if (require.main === module) main().catch((e) => { console.error(e); process.exit(1); });
module.exports = { sentences, prose, parseCsv };
