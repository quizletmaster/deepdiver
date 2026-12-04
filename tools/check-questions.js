// Checks the ODDFISH question bank. Run: node tools/check-questions.js
const fs = require("fs"), path = require("path"), vm = require("vm");
const M = require("../js/matcher.js");
const ctx = { window: {} };
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(__dirname, "../js/questions.js"), "utf8"), ctx);
const packs = ctx.window.ODDFISH_PACKS, rows = ctx.window.ODDFISH_PROMPTS;
let errors = 0, answers = 0;
const err = m => { errors++; console.log("ERROR " + m); };
if (rows.length < 100) err("only " + rows.length + " prompts");
const packIds = new Set(packs.map(p => p.id)), perPack = {};
rows.forEach((row, i) => {
  if (row.length !== 4) return err(`#${i} has ${row.length} fields`);
  if (!packIds.has(row[0])) err(`#${i} unknown pack ${row[0]}`);
  perPack[row[0]] = (perPack[row[0]] || 0) + 1;
  const groups = row[3].split("|");
  if (groups.length !== 6) err(`#${i} "${row[1]}" has ${groups.length} tiers`);
  if (/\?/.test(row[3])) err(`#${i} "${row[1]}" contains a "?" placeholder: ` + row[3].match(/[^,|]*\?[^,|]*/g).join(" ; "));
  const p = M.parsePrompt(row, i);
  answers += p.answers.length;
  const krakens = p.answers.filter(a => a.tier === 6);
  if (krakens.length !== 2) err(`#${i} "${row[1]}" has ${krakens.length} KRAKEN answers`);
  if (!p.answers.some(a => a.tier === 1)) err(`#${i} "${row[1]}" has no Minnow answers`);
  const seen = new Map();
  for (const a of p.answers) for (const k of a.keys) {
    if (seen.has(k) && seen.get(k) !== a) err(`#${i} "${row[1]}" duplicate "${k}" (${seen.get(k).name} t${seen.get(k).tier} / ${a.name} t${a.tier})`);
    seen.set(k, a);
  }
  // every answer must match itself, and KRAKEN answers must not be stolen by fuzzy matching
  for (const a of p.answers) {
    const m = M.match(p, a.name);
    if (m !== a) err(`#${i} "${row[1]}" answer "${a.name}" matched "${m && m.name}"`);
  }
});
console.log(`${rows.length} prompts, ${answers} answers, ${packs.length} packs`, perPack);
console.log(errors ? `${errors} problem(s)` : "All good");
process.exit(errors ? 1 : 0);
