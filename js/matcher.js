/* ODDFISH answer matching: parses the question bank and matches typed answers.
   Forgives: case, accents, punctuation, "the/a/an", plurals, possessives, number words vs digits,
   roman numerals, titles like "professor"/"lord", British/American spellings, word order,
   partial titles ("yellow sub"), first or last names ("malfoy"), sound-alike spellings and typos.
   Safety: fuzzy matches never prefer a rarer answer over a more common one at the same distance,
   short inputs must match exactly, and ambiguous partial answers are rejected. */
(function (root) {
  "use strict";
  const TIERS = [
    { n: 1, name: "Minnow",      pts: 10,  color: "#a9b6c8", sq: "⬜", note: "The answer everyone gives" },
    { n: 2, name: "Clever Clam", pts: 15,  color: "#c79bff", sq: "🟪", note: "The 'clever' pick everyone else had too" },
    { n: 3, name: "Mackerel",    pts: 30,  color: "#3fd0e0", sq: "🟦", note: "A solid, well-known answer" },
    { n: 4, name: "Moray",       pts: 60,  color: "#5be37d", sq: "🟩", note: "Real knowledge" },
    { n: 5, name: "Anglerfish",  pts: 85,  color: "#ffc23d", sq: "🟨", note: "A deep cut" },
    { n: 6, name: "KRAKEN",      pts: 100, color: "#ff3d6e", sq: "🟥", note: "One of the two rarest finds" }
  ];

  const ONES = { zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19 };
  const TENS = { twenty: 20, thirty: 30, forty: 40, fourty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90 };
  const ROMAN = { ii: "2", iii: "3", iv: "4", vi: "6", vii: "7", viii: "8", ix: "9" };
  const TITLES = new Set(["professor", "prof", "lord", "sir", "dame", "madam", "madame", "mr", "mrs", "ms", "miss", "master", "general", "admiral", "captain", "capt", "commander", "count", "darth", "uncle", "aunt", "auntie", "princess", "prince", "dr"]);
  const STOP = new Set(["the", "a", "an", "of", "and", "to", "in", "on", "at", "for", "by"]);
  const SPELL = [[/our$/, "or"], [/ise$/, "ize"], [/ised$/, "ized"], [/ising$/, "izing"], [/yse$/, "yze"], [/tre$/, "ter"], [/^grey/, "gray"], [/ae/g, "e"], [/^(till|until)$/, "til"], [/^(ok|okay)$/, "ok"], [/^thru$/, "through"], [/^(nite)$/, "night"], [/^(lite)$/, "light"]];

  // lowercase, strip accents/punctuation, words for symbols; keep the words inside brackets
  function clean(s) {
    return String(s).toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "")
      .replace(/&/g, " and ").replace(/\+\+/g, " plusplus ").replace(/#/g, " sharp ").replace(/\$/g, "s")
      .replace(/['’‘`".!?,]/g, "").replace(/[^a-z0-9]+/g, " ")
      .replace(/\bsaint\b/g, "st").replace(/\bmount\b/g, "mt").replace(/\bdoctor\b/g, "dr").replace(/\bmister\b/g, "mr")
      .replace(/\b(n|nd)\b/g, "and")
      .replace(/\b(taylors version|from the vault|reprise|remastered|remaster|radio edit|single version|album version|\d+ minute version)\b/g, " ")
      .replace(/\s+/g, " ").trim();
  }
  // number words -> digits ("sixty four" -> "64"), roman numerals ii..ix -> digits, spelling variants
  function words(s) {
    const w = clean(s).split(" ").filter(Boolean), out = [];
    for (let i = 0; i < w.length; i++) {
      const t = w[i];
      if (TENS[t] != null) { let v = TENS[t]; if (ONES[w[i + 1]] != null && ONES[w[i + 1]] < 10) { v += ONES[w[i + 1]]; i++; } out.push(String(v)); continue; }
      if (ONES[t] != null) { if (w[i + 1] === "hundred") { out.push(String(ONES[t] * 100)); i++; } else out.push(String(ONES[t])); continue; }
      if (ROMAN[t] && i > 0) { out.push(ROMAN[t]); continue; }
      let x = t; for (const [re, r] of SPELL) x = x.replace(re, r);
      out.push(x);
    }
    return out;
  }
  function applyStrip(w, strip) {
    w = w.slice();
    if (w.length > 1 && (w[0] === "the" || w[0] === "a" || w[0] === "an")) w.shift();
    for (const p of strip.pre) { const pw = p.split(" "); if (w.length > pw.length && pw.every((x, i) => w[i] === x)) w.splice(0, pw.length); }
    while (w.length > 1 && strip.suf.includes(w[w.length - 1])) w.pop();
    return w;
  }
  const keyOf = (s, strip) => applyStrip(words(s), strip).join("");
  // loose tokens: no small words, no titles, no trailing plural s
  function looseTokens(w) {
    let t = w.filter(x => !STOP.has(x));
    if (t.length > 1) { const u = t.filter(x => !TITLES.has(x)); if (u.length) t = u; }
    if (!t.length) t = w.slice();
    return t.map(x => x.length > 3 && /[^s]s$/.test(x) ? x.slice(0, -1) : x.length > 4 && /ses$|xes$|ches$|shes$/.test(x) ? x.slice(0, -2) : x);
  }
  // sound-alike key: "beetles"~"beatles", "chiuaua"~"chihuahua", "fotograf"~"photograph"
  function phon(k) {
    return k.replace(/ph/g, "f").replace(/ck/g, "k").replace(/q/g, "k").replace(/x/g, "ks").replace(/z/g, "s")
      .replace(/c(?=[eiy])/g, "s").replace(/c/g, "k").replace(/wh/g, "w").replace(/kn/g, "n").replace(/wr/g, "r")
      .replace(/gh/g, "").replace(/([^st])h/g, "$1").replace(/^h/, "").replace(/dg/g, "j").replace(/y/g, "i")
      .replace(/[aeiou]{2,}/g, "a").replace(/([a-z])\1+/g, "$1");
  }
  function lev(a, b, max) {   // Damerau (adjacent swap = 1 edit), early exit beyond max
    if (Math.abs(a.length - b.length) > max) return max + 1;
    let pp = null, prev = Array.from({ length: b.length + 1 }, (_, i) => i);
    for (let i = 1; i <= a.length; i++) {
      const cur = [i]; let best = i;
      for (let j = 1; j <= b.length; j++) {
        let v = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
        if (pp && i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v = Math.min(v, pp[j - 2] + 1);
        cur[j] = v; if (v < best) best = v;
      }
      if (best > max) return max + 1;
      pp = prev; prev = cur;
    }
    return prev[b.length];
  }
  const cap = n => n < 5 ? 0 : n < 8 ? 1 : n < 12 ? 2 : n < 16 ? 3 : 4;   // typos allowed by length

  function variants(name) {   // automatic aliases: without a parenthetical, before a colon
    const v = [name];
    const noParen = name.replace(/\s*\([^)]*\)\s*/g, " ").trim(); if (noParen && noParen !== name) v.push(noParen);
    if (name.includes(":")) v.push(name.split(":")[0].trim());
    return v;
  }
  function parsePrompt(row, idx) {
    const [pack, text, stripRaw, tiers] = row;
    const strip = { pre: [], suf: [] };
    String(stripRaw || "").split("|").map(s => s.trim()).filter(Boolean).forEach(s => {
      if (s === "@names") strip.names = true;
      else if (s[0] === "^") strip.pre.push(words(s.slice(1)).join(" ")); else strip.suf.push(words(s).join(" "));
    });
    const answers = [];
    String(tiers).split("|").forEach((group, ti) => {
      group.split(",").map(s => s.trim()).filter(Boolean).forEach(a => {
        const strict = a[0] === "~";   // "~" = imported deep cut: short names must be spelled exactly
        const names = (strict ? a.slice(1) : a).split("/").map(s => s.trim()).filter(Boolean);
        const forms = [];
        for (const n of names) for (const v of variants(n)) {
          const w = applyStrip(words(v), strip); if (!w.length) continue;
          const lt = looseTokens(w), key = w.join(""), loose = lt.join("");
          forms.push({ key, loose, lt, phon: phon(loose) });
        }
        answers.push({ name: names[0], alts: names, tier: ti + 1, strict, forms, keys: forms.map(f => f.key) });
      });
    });
    return { idx, pack, text, strip, names: !!strip.names, answers, id: pack + ":" + idx };
  }

  function index(p) {
    if (p._ix) return p._ix;
    const ix = { key: new Map(), loose: new Map(), sorted: new Map(), phon: new Map() };
    const put = (m, k, a) => { if (k && (!m.has(k) || a.tier < m.get(k).tier)) m.set(k, a); };
    for (const a of p.answers) for (const f of a.forms) {
      put(ix.key, f.key, a); put(ix.loose, f.loose, a); put(ix.sorted, f.lt.slice().sort().join(" "), a);
      if (f.loose.length >= (a.strict ? 9 : 5)) put(ix.phon, f.phon, a);
    }
    p._ix = ix; return ix;
  }
  const better = (a, b) => !b || a.tier < b.tier;

  // partial answers: the typed words are a whole run of words inside one answer ("strawberry fields",
  // "yellow sub", "malfoy"). Accepted when it points to one answer, or to a few people sharing a name.
  function partial(p, lt) {
    const typed = lt.join("");
    if (typed.length < 4) return null;
    const hits = new Set();
    for (const a of p.answers) for (const f of a.forms) {
      const A = f.lt; if (A.length < lt.length || (A.length === lt.length && lt.length < 2)) continue;
      for (let s = 0; s + lt.length <= A.length; s++) {
        let ok = true;
        for (let i = 0; i < lt.length && ok; i++) {
          const last = i === lt.length - 1;
          ok = A[s + i] === lt[i] || (last && lt.length > 1 && lt[i].length >= 3 && A[s + i].startsWith(lt[i]));
        }
        if (!ok) continue;
        const cover = typed.length / f.loose.length, edge = s === 0 || s + lt.length === A.length;
        if (lt.length > 1 ? (cover >= 0.4 || (s === 0 && typed.length >= 6)) : (p.names && edge && A.length <= 4 && typed.length >= 4)) hits.add(a);
        break;
      }
    }
    if (!hits.size) return null;
    if (hits.size === 1) return hits.values().next().value;
    if (lt.length === 1 && p.names && hits.size <= 5) { let best = null; for (const a of hits) if (better(a, best)) best = a; return best; }
    return null;
  }

  // closest answer within the typo allowance; ties go to the more common answer
  function fuzzy(p, s, fld, capFn) {
    let best = null, bestD = 99;
    const max = capFn(s.length); if (!max) return null;
    for (const a of p.answers) for (const f of a.forms) {
      const k = f[fld]; if (k.length < 4 || (a.strict && k.length < 9)) continue;
      if (k.length < 8 && k[0] !== s[0]) continue;
      if (k.length < 7 && s.length < 7 && k[k.length - 1] !== s[s.length - 1] && k.slice(0, 2) !== s.slice(0, 2)) continue;
      const c = Math.min(max, capFn(k.length)); if (!c) continue;
      const d = lev(s, k, c);
      if (d <= c && (d < bestD || (d === bestD && better(a, best)))) { bestD = d; best = a; }
    }
    return best;
  }

  function match(p, input) {
    const r = match1(p, input);
    if (r || !/[(:]/.test(input)) return r;
    return match1(p, input.replace(/\([^)]*\)?/g, " ").split(":")[0]);   // "i want you (she's so heavy)" -> "i want you"
  }
  function match1(p, input) {
    const w = applyStrip(words(input), p.strip); if (!w.length) return null;
    const key = w.join(""); if (!key) return null;
    const ix = index(p);
    if (ix.key.has(key)) return ix.key.get(key);
    const lt = looseTokens(w), loose = lt.join("");
    if (ix.loose.has(loose)) return ix.loose.get(loose);
    if (lt.length > 1) { const sorted = lt.slice().sort().join(" "); if (ix.sorted.has(sorted)) return ix.sorted.get(sorted); }
    return fuzzy(p, loose, "loose", cap)
      || (loose.length >= 5 && ix.phon.get(phon(loose)))
      || partial(p, lt)
      || fuzzy(p, phon(loose), "phon", n => n < 8 ? 0 : n < 12 ? 1 : 2)
      || null;
  }

  const api = { TIERS, clean, words, keyOf, phon, lev, parsePrompt, match };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else root.OFMatch = api;
})(typeof window !== "undefined" ? window : globalThis);
