/* ODDFISH answer matching: parses the question bank and matches typed answers
   (case, accents, "the/a/an", plurals, punctuation and small typos are forgiven). */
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

  function clean(s) {
    return String(s).toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "")
      .replace(/&/g, " and ").replace(/\+\+/g, " plusplus ").replace(/#/g, " sharp ").replace(/['’‘`".!?,()]/g, "").replace(/\$/g, "s")
      .replace(/[^a-z0-9]+/g, " ").replace(/\bsaint\b/g, "st").trim();
  }
  function keyOf(s, strip) {
    let t = clean(s).replace(/^(the|a|an) /, "");
    for (const p of strip.pre) if (t.startsWith(p + " ") && t.length > p.length + 1) t = t.slice(p.length + 1);
    let w = t.split(" ");
    while (w.length > 1 && strip.suf.includes(w[w.length - 1])) w.pop();
    return w.join("");
  }
  function depl(k) {
    if (k.length > 4 && k.endsWith("es")) return k.slice(0, -2);
    if (k.length > 3 && k.endsWith("s")) return k.slice(0, -1);
    return k;
  }
  // edit distance where a swap of two neighbouring letters counts as one typo
  function lev(a, b, max) {
    if (Math.abs(a.length - b.length) > max) return max + 1;
    let pp = null, prev = Array.from({ length: b.length + 1 }, (_, i) => i);
    for (let i = 1; i <= a.length; i++) {
      const cur = [i];
      let best = i;
      for (let j = 1; j <= b.length; j++) {
        let v = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
        if (pp && i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v = Math.min(v, pp[j - 2] + 1);
        cur[j] = v;
        if (v < best) best = v;
      }
      if (best > max) return max + 1;
      pp = prev; prev = cur;
    }
    return prev[b.length];
  }

  function parsePrompt(row, idx) {
    const [pack, text, stripRaw, tiers] = row;
    const strip = { pre: [], suf: [] };
    String(stripRaw || "").split("|").map(s => s.trim()).filter(Boolean).forEach(s => {
      if (s[0] === "^") strip.pre.push(clean(s.slice(1))); else strip.suf.push(clean(s));
    });
    const answers = [];
    String(tiers).split("|").forEach((group, ti) => {
      group.split(",").map(s => s.trim()).filter(Boolean).forEach(a => {
        const names = a.split("/").map(s => s.trim()).filter(Boolean);
        answers.push({ name: names[0], alts: names, tier: ti + 1, keys: names.map(n => keyOf(n, strip)).filter(Boolean) });
      });
    });
    return { idx, pack, text, strip, answers, id: pack + ":" + idx };
  }

  function buildIndex(p) {
    if (p._ix) return p._ix;
    const exact = new Map(), plur = new Map();
    for (const a of p.answers) for (const k of a.keys) {
      if (!exact.has(k)) exact.set(k, a);
      const d = depl(k);
      if (!plur.has(d)) plur.set(d, a);
    }
    p._ix = { exact, plur };
    return p._ix;
  }

  function match(p, input) {
    const k = keyOf(input, p.strip);
    if (!k) return null;
    const ix = buildIndex(p);
    if (ix.exact.has(k)) return ix.exact.get(k);
    const d = depl(k);
    if (ix.plur.has(d)) return ix.plur.get(d);
    const max = k.length < 5 ? 0 : k.length < 9 ? 1 : 2;
    if (!max) return null;
    let best = null, bestD = max + 1;
    for (const a of p.answers) for (const key of a.keys) {
      if (key.length < 5 || (key.length < 8 && key[0] !== k[0])) continue;
      const cap = Math.min(max, key.length < 9 ? 1 : 2);
      const dist = lev(k, key, cap);
      if (dist <= cap && dist < bestD) { bestD = dist; best = a; }
    }
    return bestD <= max ? best : null;
  }

  const api = { TIERS, clean, keyOf, depl, lev, parsePrompt, match };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else root.OFMatch = api;
})(typeof window !== "undefined" ? window : globalThis);
