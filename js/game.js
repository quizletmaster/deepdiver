/* ODDFISH — game engine, pixel ocean, KRAKEN animation, modes and screens. */
(() => {
"use strict";
const $ = s => document.querySelector(s), $$ = s => Array.from(document.querySelectorAll(s));
const M = window.OFMatch, TIERS = M.TIERS;
const PACKS = window.ODDFISH_PACKS, PACK = Object.fromEntries(PACKS.map(p => [p.id, p]));
const PROMPTS = window.ODDFISH_PROMPTS.map((r, i) => M.parsePrompt(r, i));
const BY_ID = Object.fromEntries(PROMPTS.map(p => [p.id, p]));
const BY_PACK = {}; PROMPTS.forEach(p => (BY_PACK[p.pack] = BY_PACK[p.pack] || []).push(p));
const ROUNDS = 7, SECS = 25, MPP = 10;            // 7 prompts, 25 s each, 1 point = 10 m
const LAUNCH = Date.UTC(2026, 10, 1);             // Daily Dive #1 = 1 Nov 2026
const MISSED = { name: "MISSED", color: "#55606e", sq: "⬛" };

const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const fmt = n => Math.round(n || 0).toLocaleString("en-US");
const store = {
  get(k, d) { try { const v = localStorage.getItem("oddfish." + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem("oddfish." + k, JSON.stringify(v)); } catch (e) {} }
};
const SMALL = new Set(["of", "the", "and", "a", "an", "in", "on", "to", "for", "with", "at", "by", "or"]);
const TITLES = new Set(["dr", "mr", "mrs", "ms", "st", "jr", "vs", "sr"]);
const nice = s => String(s).split(" ").map((w, i) => {
  if (i && SMALL.has(w)) return w;
  if (w.length <= 4 && /^[a-z]+$/.test(w) && !/[aeiouy]/.test(w) && !TITLES.has(w)) return w.toUpperCase();
  return w.charAt(0).toUpperCase() + w.slice(1);
}).join(" ");

/* ---------------- saved progress ---------------- */
const settings = Object.assign({ sound: true, calm: false, name: "" }, store.get("settings", {}));
if (!settings.name) settings.name = "Diver-" + Math.floor(1000 + Math.random() * 9000);
const days = store.get("days", {});
const stats = Object.assign({ tiers: [0, 0, 0, 0, 0, 0, 0], krakens: 0, free: 0, packs: {}, packBest: {}, arch: {} }, store.get("stats", {}));
function save() { store.set("days", days); store.set("stats", stats); store.set("settings", settings); }
save();

/* ---------------- dates & the daily set ---------------- */
function etKey(d = new Date()) {
  try {
    const parts = new Intl.DateTimeFormat("en-US", { timeZone: "America/New_York", year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(d);
    const g = t => parts.find(p => p.type === t).value;
    return g("year") + "-" + g("month") + "-" + g("day");
  } catch (e) { return new Date(d.getTime() - 5 * 3600e3).toISOString().slice(0, 10); }
}
const keyToIdx = k => { const [y, m, d] = k.split("-").map(Number); return Math.round((Date.UTC(y, m - 1, d) - LAUNCH) / 864e5); };
const idxToKey = i => new Date(LAUNCH + i * 864e5).toISOString().slice(0, 10);
const niceDate = k => { const [y, m, d] = k.split("-").map(Number); return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" }); };
function rng(seed) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function shuffle(a, r = Math.random) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
const perms = {};
function dailySet(di) {               // rotates through the whole bank, a fresh order each cycle
  const N = PROMPTS.length, out = [];
  let pos = di * ROUNDS;
  while (out.length < ROUNDS) {
    const cyc = Math.floor(pos / N);
    const perm = perms[cyc] || (perms[cyc] = shuffle(PROMPTS, rng(cyc * 7919 + 4242)));
    const p = perm[pos % N];
    if (!out.includes(p)) out.push(p);
    pos++;
  }
  return out;
}
function streak() {
  const today = etKey(); let i = keyToIdx(today), n = 0;
  if (!(days[today] && days[today].done)) i--;
  while (i >= 0 && days[idxToKey(i)] && days[idxToKey(i)].done) { n++; i--; }
  return n;
}
function bestStreak() {
  const idx = Object.keys(days).filter(k => days[k].done).map(keyToIdx).sort((a, b) => a - b);
  let best = 0, run = 0, prev = null;
  for (const i of idx) { run = prev !== null && i === prev + 1 ? run + 1 : 1; best = Math.max(best, run); prev = i; }
  return best;
}
const scoreOf = picks => picks.reduce((s, p) => s + p.pts, 0);

/* ---------------- depth zones ---------------- */
const ZONES = [{ to: 200, name: "Sunlight Zone" }, { to: 1000, name: "Twilight Zone" }, { to: 4000, name: "Midnight Zone" }, { to: 6000, name: "Abyss" }, { to: 7000, name: "Hadal Trench" }, { to: 1e9, name: "Trench Floor" }];
const zoneOf = m => m >= 7000 ? ZONES[5] : ZONES.find(z => m < z.to);

/* ---------------- chiptune sound ---------------- */
const Snd = (() => {
  let ac = null;
  function ctx() {
    if (!settings.sound) return null;
    try {
      if (!ac) { const C = window.AudioContext || window.webkitAudioContext; if (!C) return null; ac = new C(); }
      if (ac.state === "suspended") ac.resume();
    } catch (e) { return null; }
    return ac;
  }
  function tone(f, d, o = {}) {
    const a = ctx(); if (!a) return;
    const t = a.currentTime + (o.at || 0), osc = a.createOscillator(), g = a.createGain();
    osc.type = o.type || "square"; osc.frequency.setValueAtTime(f, t);
    if (o.to) osc.frequency.exponentialRampToValueAtTime(o.to, t + d);
    g.gain.setValueAtTime(o.vol || 0.05, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    osc.connect(g).connect(a.destination); osc.start(t); osc.stop(t + d + 0.02);
  }
  function noise(d, o = {}) {
    const a = ctx(); if (!a) return;
    const t = a.currentTime + (o.at || 0), len = Math.floor(a.sampleRate * d), buf = a.createBuffer(1, len, a.sampleRate), ch = buf.getChannelData(0);
    for (let i = 0; i < len; i++) ch[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const s = a.createBufferSource(), g = a.createGain(), f = a.createBiquadFilter();
    s.buffer = buf; g.gain.value = o.vol || 0.12; f.type = "lowpass"; f.frequency.value = o.freq || 1200;
    s.connect(f).connect(g).connect(a.destination); s.start(t);
  }
  const SCALE = [262, 330, 392, 523, 659, 784, 1047];
  return {
    unlock() { ctx(); },
    click() { tone(660, 0.04, { vol: 0.025 }); },
    tick() { tone(880, 0.04, { vol: 0.03 }); },
    bad() { tone(190, 0.18, { type: "sawtooth", vol: 0.035, to: 110 }); },
    timeout() { tone(320, 0.45, { type: "triangle", vol: 0.06, to: 70 }); },
    tier(n) { for (let i = 0; i < n + 1; i++) tone(SCALE[i], 0.12, { at: i * 0.07, vol: 0.045 }); },
    kraken() {
      [196, 233, 294, 392, 466, 587, 784].forEach((f, i) => tone(f, 0.22, { at: i * 0.09, vol: 0.055 }));
      tone(98, 1.5, { type: "sawtooth", vol: 0.05, at: 0.1 }); noise(1.3, { vol: 0.08, freq: 380, at: 0.05 });
      [784, 988, 1175, 1568].forEach((f, i) => tone(f, 0.3, { at: 0.8 + i * 0.12, vol: 0.05 }));
    },
    boom() { noise(1.1, { vol: 0.25, freq: 700 }); tone(90, 0.8, { type: "sawtooth", vol: 0.08, to: 30 }); },
    pass() { tone(520, 0.06, { vol: 0.04 }); tone(780, 0.08, { at: 0.06, vol: 0.04 }); },
    fuse() { tone(1200, 0.02, { vol: 0.012 }); }
  };
})();

/* ---------------- the pixel ocean ---------------- */
const Sea = (() => {
  const cv = $("#sea"), cx = cv.getContext("2d");
  const WPM = 0.2;                         // world pixels per metre (1 px = 5 m)
  let W = 140, H = 220, img = null, px = null;
  let depth = 0, target = 0, vel = 0, t = 0, last = 0, attract = true, lastZone = "", hudM = -1, onZone = null, pose = "right", splash = [];
  const R = rng(20261204), decor = [], snow = [], bubbles = [], smoke = [];
  const add = (kind, n, from, to) => { for (let i = 0; i < n; i++) decor.push({ kind, m: from + R() * (to - from), x: R(), v: (0.12 + R() * 0.3) * (R() < 0.5 ? -1 : 1), ph: R() * 6.28, c: Math.floor(R() * 3) }); };
  add("fish", 28, 8, 700); add("school", 6, 30, 450); add("turtle", 2, 20, 160); add("ray", 3, 60, 900);
  add("jelly", 26, 250, 4200); add("lantern", 44, 700, 4800); add("angler", 16, 1500, 6800); add("squid", 7, 2600, 6000); add("snail", 9, 6100, 6985);
  for (let i = 0; i < 70; i++) snow.push({ x: Math.random(), y: Math.random(), s: Math.random() });
  const kelp = []; for (let m = 25; m < 400; m += 18) kelp.push({ m, len: 10 + R() * 22, ph: R() * 6, c: R() < 0.5 });

  const SPR = {
    diverA: ["f.....f", "ff...ff", "ff...ff", ".k...k.", ".k...k.", "..k.k..", "..kkk..", "tkkbkk.", "tkkbkk.", "tkkbkk.", "tkkkkk.", "s.kkk.s", "s.kkk.s", "..hhh..", ".hmmmh.", ".hssh..", "..hh..."],
    diverB: [".f...f.", ".ff.ff.", "..f.f..", "..k.k..", "..k.k..", "..k.k..", "..kkk..", "tkkbkk.", "tkkbkk.", "tkkbkk.", "tkkkkk.", "s.kkk.s", ".skkks.", "..hhh..", ".hmmmh.", ".hssh..", "..hh..."],
    fish: ["c..cc.", "ccccwc", "c..cc."],
    turtle: [".gg.g..", "ggggggh", "bbbbbgg", ".g..g.."],
    ray: ["...k...", ".kkkkk.", "kkkkkkk", "...k...", "...k..."],
    jelly: [".ppp.", "ppppp", "p.p.p", ".p.p.", "p.p.p"],
    angler: ["....l....", "...d.....", "..ddddd..", ".ddwdddd.", "dtdtddddd", ".ddddddd.", "..d...d.."],
    squid: [".r.", "rrr", "rrr", "rwr", "rrr", "rrr", "r.r", "r.r", "r.r"],
    snail: [".pppp.", "ppppwp", "pp..p."],
    lantern: ["ddl", "dd."]
  };
  const PAL = {
    diver: { k: "#3d5488", h: "#2c3d66", b: "#3fd0e0", t: "#d0d7de", s: "#f1c27d", m: "#9ff6ff", f: "#ffd23f" },
    fish: [{ c: "#ffd23f", w: "#1a1a1a" }, { c: "#ff8c42", w: "#1a1a1a" }, { c: "#5ad1ff", w: "#1a1a1a" }],
    turtle: { g: "#4caf50", h: "#81c784", b: "#2e7d32" },
    ray: { k: "#3c5a73" },
    jelly: [{ p: "#ff7eb6" }, { p: "#c39bff" }, { p: "#7fe7ff" }],
    angler: { l: "#fff59d", d: "#2b2f3a", w: "#e6f7ff", t: "#cfd8dc" },
    squid: { r: "#d8434b", w: "#ffe0b2" },
    snail: { p: "#f3c7d6", w: "#333" },
    lantern: { d: "#1f2c3a", l: "#7ff9ff" }
  };
  // draw a vertical sprite turned: "down" (as drawn), "up" (flipped), "right" (head pointing right)
  function sprO(rows, pal, x, y, o) {
    x = Math.round(x); y = Math.round(y);
    const H = rows.length;
    for (let r = 0; r < H; r++) for (let c = 0; c < rows[r].length; c++) {
      const ch = rows[r][c]; if (ch === "." || !pal[ch]) continue;
      cx.fillStyle = pal[ch];
      if (o === "up") cx.fillRect(x + c, y + H - 1 - r, 1, 1);
      else if (o === "right") cx.fillRect(x + r, y + c, 1, 1);
      else cx.fillRect(x + c, y + r, 1, 1);
    }
  }
  function spr(rows, pal, x, y, flip) {
    x = Math.round(x); y = Math.round(y);
    for (let r = 0; r < rows.length; r++) {
      const row = rows[r];
      for (let c = 0; c < row.length; c++) {
        const ch = row[flip ? row.length - 1 - c : c];
        if (ch === "." || !pal[ch]) continue;
        cx.fillStyle = pal[ch]; cx.fillRect(x + c, y + r, 1, 1);
      }
    }
  }
  const STOPS = [[0, [96, 206, 238]], [100, [44, 160, 210]], [300, [24, 104, 160]], [800, [14, 60, 110]], [1800, [9, 36, 74]], [3500, [6, 22, 48]], [5500, [5, 13, 32]], [7000, [3, 7, 18]]];
  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + 0.5) / 16);
  function water(m) {
    for (let i = 1; i < STOPS.length; i++) {
      if (m <= STOPS[i][0] || i === STOPS.length - 1) {
        const [m0, c0] = STOPS[i - 1], [m1, c1] = STOPS[i], f = Math.min(1, Math.max(0, (m - m0) / (m1 - m0)));
        return [c0[0] + (c1[0] - c0[0]) * f, c0[1] + (c1[1] - c0[1]) * f, c0[2] + (c1[2] - c0[2]) * f];
      }
    }
    return STOPS[STOPS.length - 1][1];
  }
  const hash = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
  function wallL(m) { let w = 0; if (m < 460) w = 26 * Math.pow(1 - m / 460, 0.8) + 2; if (m > 2860 && m < 3160) w = Math.max(w, 11 * Math.sin((m - 2860) / 300 * Math.PI)); if (m > 5700) w = Math.max(w, (m - 5700) / 1300 * 34); return w; }
  function wallR(m) { let w = 0; if (m < 140) w = 6 * (1 - m / 140); if (m > 470 && m < 680) w = Math.max(w, 14 * Math.sin((m - 470) / 210 * Math.PI)); if (m > 5800) w = Math.max(w, (m - 5800) / 1200 * 30); return w; }
  const Q = 7, q = (v, th) => { const s = v / Q, b = Math.floor(s); return Math.min(255, (s - b > th ? b + 1 : b) * Q) | 0; };

  function resize() {
    const r = cv.getBoundingClientRect();
    const scale = Math.max(2, Math.min(6, Math.round(r.width / 150)));
    W = Math.max(60, Math.ceil(r.width / scale)); H = Math.max(50, Math.ceil(r.height / scale));
    cv.width = W; cv.height = H; img = cx.createImageData(W, H); px = new Uint32Array(img.data.buffer);
  }
  function background(camY) {
    for (let y = 0; y < H; y++) {
      const wy = camY + y, m = wy / WPM;
      const sky = m < 0, floor = m >= 7000;
      const base = sky ? [150 + Math.min(60, -wy * 1.2), 214, 255] : floor ? null : water(m);
      const jit = Math.floor(hash(Math.floor(wy / 2), 7) * 3);
      const wl = !sky && !floor ? Math.round(wallL(m) * W / 100) + (wallL(m) > 0.5 ? jit : 0) : 0;
      const wr = !sky && !floor ? Math.round(wallR(m) * W / 100) + (wallR(m) > 0.5 ? jit : 0) : 0;
      const lit = Math.max(0.3, 1 - m / 2600);
      for (let x = 0; x < W; x++) {
        const th = BAYER[(y & 3) * 4 + (x & 3)];
        let c;
        if (floor) { const s = 0.55 + 0.3 * hash(x >> 1, wy >> 1); c = [64 * s + 14, 56 * s + 12, 44 * s + 12]; }
        else if (!sky && (x < wl || x >= W - wr)) { const s = 0.55 + 0.45 * hash(x >> 1, wy >> 1); c = [96 * s * lit, 80 * s * lit, 74 * s * lit]; if (x === wl - 1 || x === W - wr) c = [c[0] * 1.35, c[1] * 1.35, c[2] * 1.3]; }
        else c = base;
        px[y * W + x] = (255 << 24) | (q(c[2], th) << 16) | (q(c[1], th) << 8) | q(c[0], th);
      }
    }
    cx.putImageData(img, 0, 0);
  }
  function draw() {
    const subWY = depth * WPM;
    let camY = Math.round(subWY - H * 0.42);
    camY = Math.max(Math.round(-H * 0.3), Math.min(camY, Math.round(7000 * WPM + 16 - H)));
    background(camY);
    const sy = w => w - camY;                         // world y -> screen y
    // sky: sun + clouds
    if (camY < 0) {
      cx.fillStyle = "#fff2a8"; cx.fillRect(W - 22, sy(-26), 8, 8); cx.fillStyle = "#ffe066"; cx.fillRect(W - 21, sy(-25), 6, 6);
      for (let i = 0; i < 3; i++) { const x = ((i * 53 + t * 3) % (W + 30)) - 20, y = sy(-34 + i * 9); cx.fillStyle = "#ffffff"; cx.fillRect(x, y, 16, 3); cx.fillRect(x + 4, y - 2, 8, 2); }
      for (let x = 0; x < W; x++) { const yy = sy(0) + Math.round(Math.sin(x * 0.35 + t * 2.2)); cx.fillStyle = "#e6fbff"; cx.fillRect(x, yy, 1, 1); cx.fillStyle = "#7fd8f2"; cx.fillRect(x, yy + 1, 1, 1); }
    }
    // light rays in the shallows
    if (camY < 260 * WPM) {
      cx.globalAlpha = 0.07;
      cx.fillStyle = "#ffffff";
      for (let i = 0; i < 4; i++) { const x0 = (i * W / 3 + Math.sin(t * 0.3 + i) * 6) | 0; cx.beginPath(); cx.moveTo(x0, sy(0)); cx.lineTo(x0 + 6, sy(0)); cx.lineTo(x0 + 26, sy(240 * WPM)); cx.lineTo(x0 + 14, sy(240 * WPM)); cx.fill(); }
      cx.globalAlpha = 1;
    }
    // kelp on the shelf
    for (const k of kelp) {
      const by = sy(k.m * WPM); if (by < -40 || by > H + 2) continue;
      const bx = Math.round(wallL(k.m) * W / 100) + 1;
      for (let i = 0; i < k.len; i++) {
        const x = bx + Math.round(Math.sin(t * 1.4 + k.ph + i * 0.22) * i / 9);
        cx.fillStyle = k.c ? "#2f9e44" : "#3fb950"; cx.fillRect(x, by - i, 1, 1);
        if (i % 4 === 2) { cx.fillStyle = "#57cc6b"; cx.fillRect(x + (i % 8 ? 1 : -1), by - i, 1, 1); }
      }
    }
    // landmarks
    landmark(sy);
    // creatures
    for (const d of decor) {
      const y = sy(d.m * WPM); if (y < -12 || y > H + 12) continue;
      d.x += d.v * 0.0016; if (d.x > 1.15) d.x = -0.15; if (d.x < -0.15) d.x = 1.15;
      const x = d.x * W, flip = d.v < 0, bob = Math.sin(t * 2 + d.ph);
      if (d.kind === "fish") spr(SPR.fish, PAL.fish[d.c], x, y + bob, flip);
      else if (d.kind === "school") for (let i = 0; i < 6; i++) spr(SPR.fish, PAL.fish[2], x + (i % 3) * 7 + (i > 2 ? 3 : 0), y + (i > 2 ? 4 : 0) + Math.sin(t * 3 + i) , flip);
      else if (d.kind === "turtle") spr(SPR.turtle, PAL.turtle, x, y + bob, flip);
      else if (d.kind === "ray") spr(SPR.ray, PAL.ray, x, y + bob * 2, flip);
      else if (d.kind === "jelly") { d.x -= d.v * 0.0012; spr(SPR.jelly, PAL.jelly[d.c], x, y + Math.sin(t * 1.3 + d.ph) * 3, false); }
      else if (d.kind === "lantern") spr(SPR.lantern, PAL.lantern, x, y + bob, flip);
      else if (d.kind === "angler") { const pal = Object.assign({}, PAL.angler, { l: Math.sin(t * 3 + d.ph) > -0.3 ? "#fff59d" : "#8d7f2a" }); spr(SPR.angler, pal, x, y + bob, flip); }
      else if (d.kind === "squid") spr(SPR.squid, PAL.squid, x, y + Math.sin(t + d.ph) * 4, false);
      else if (d.kind === "snail") spr(SPR.snail, PAL.snail, x, y + bob, flip);
    }
    // marine snow
    const dark = Math.min(1, Math.max(0, (depth - 150) / 900));
    if (dark > 0) {
      cx.fillStyle = "rgba(220,240,255," + (0.35 * dark).toFixed(2) + ")";
      for (const s of snow) {
        s.y += (0.0006 + s.s * 0.0006) - vel * 0.000045; if (s.y > 1) s.y -= 1; if (s.y < 0) s.y += 1;
        cx.fillRect(Math.round(s.x * W + Math.sin(t + s.s * 9) * 2), Math.round(s.y * H), 1, 1);
      }
    }
    // the boat and the dive line down to the diver
    const bx = Math.round(W / 2 - 14), by = sy(0);
    const dy = Math.round(sy(subWY) + Math.sin(t * 2) * 0.8);
    if (pose === "right" ? vel > 22 || vel < -22 : Math.abs(vel) > 8) pose = vel > 0 ? "down" : "up";
    else if (Math.abs(vel) < 3) pose = "right";
    const lineTop = Math.max(0, by + 2), lineX = Math.round(W / 2 + 4);
    cx.fillStyle = "rgba(232,216,168," + (depth > 1200 ? 0.35 : 0.7) + ")";
    for (let y = lineTop; y < dy - 2; y += 1) if (y % 3) cx.fillRect(lineX + Math.round(Math.sin(y * 0.05 + t) * 0.6), y, 1, 1);
    if (by > -8 && by < H + 8) {
      cx.fillStyle = "#c0392b"; cx.fillRect(bx, by - 3, 26, 3); cx.fillRect(bx + 2, by, 22, 2);
      cx.fillStyle = "#e74c3c"; cx.fillRect(bx, by - 3, 26, 1);
      cx.fillStyle = "#f5f5f5"; cx.fillRect(bx + 4, by - 8, 10, 5); cx.fillStyle = "#3fd0e0"; cx.fillRect(bx + 6, by - 7, 2, 2); cx.fillRect(bx + 10, by - 7, 2, 2);
      cx.fillStyle = "#ffd23f"; cx.fillRect(bx + 18, by - 12, 1, 9); cx.fillStyle = "#ff3d6e"; cx.fillRect(bx + 19, by - 12, 4, 3);
    }
    // the diver: head-first while sinking, gliding while waiting
    const kick = Math.floor(t * (pose === "right" ? 3 : 9)) % 2, rows = kick ? SPR.diverB : SPR.diverA;
    const dW = pose === "right" ? rows.length : 7, dH = pose === "right" ? 7 : rows.length;
    const dx = Math.round(W / 2 - dW / 2), dyy = dy - Math.round(dH / 2);
    const head = pose === "down" ? [dx + 3, dyy + dH - 1] : pose === "up" ? [dx + 3, dyy] : [dx + dW - 1, dyy + 3];
    if (depth > 180) {
      const a = Math.min(0.2, (depth - 180) / 2400 + 0.05).toFixed(3), [hx, hy] = head;
      cx.fillStyle = "rgba(255,244,190," + a + ")"; cx.beginPath(); cx.moveTo(hx, hy);
      if (pose === "down") { cx.lineTo(hx - 16, hy + 40); cx.lineTo(hx + 16, hy + 40); }
      else if (pose === "up") { cx.lineTo(hx - 16, hy - 40); cx.lineTo(hx + 16, hy - 40); }
      else { cx.lineTo(hx + 40, hy - 12); cx.lineTo(hx + 40, hy + 18); }
      cx.fill();
    }
    const pal = depth > 1000 ? Object.assign({}, PAL.diver, { m: "#d6fbff", b: "#7ff9ff" }) : PAL.diver;
    if (depth > 3 || attract) sprO(rows, pal, dx, dyy, pose);
    else sprO(rows, pal, dx, Math.min(dyy, by - dH + 2), "down");
    if (Math.random() < (Math.abs(vel) > 40 ? 0.45 : 0.08)) bubbles.push({ x: head[0] + (Math.random() < 0.5 ? -1 : 1), y: head[1], l: 1 });
    cx.fillStyle = "rgba(220,250,255,.85)";
    for (let i = bubbles.length - 1; i >= 0; i--) { const b = bubbles[i]; b.y -= 0.35 + Math.max(0, vel) * 0.004; b.x += Math.sin(b.y * 0.6) * 0.2; b.l -= 0.012; if (b.l <= 0 || b.y < by) bubbles.splice(i, 1); else cx.fillRect(Math.round(b.x), Math.round(b.y), 1, 1); }
    // splash when jumping in
    cx.fillStyle = "#e6fbff";
    for (let i = splash.length - 1; i >= 0; i--) { const p = splash[i]; p.x += p.vx; p.y += p.vy; p.vy += 0.12; if (p.y > 0 && p.vy > 0) splash.splice(i, 1); else cx.fillRect(Math.round(p.x), Math.round(sy(p.y)), 1, 1); }
    // depth gauge on the right edge
    const gx = W - 5, gt = 4, gh = H - 8;
    cx.fillStyle = "rgba(2,10,20,.75)"; cx.fillRect(gx - 1, gt - 1, 4, gh + 2);
    for (const zm of [200, 1000, 4000, 6000]) { cx.fillStyle = "#4a6b85"; cx.fillRect(gx - 2, gt + Math.round(zm / 7000 * gh), 6, 1); }
    const gy = gt + Math.round(Math.max(0, Math.min(1, depth / 7000)) * gh);
    cx.fillStyle = "#3fd0e0"; cx.fillRect(gx, gt, 2, Math.max(0, gy - gt));
    cx.fillStyle = "#ffd23f"; cx.fillRect(gx - 3, gy - 1, 8, 3);
  }
  function landmark(sy) {
    // shipwreck on the ledge at ~560 m
    let y = sy(575 * WPM);
    if (y > -20 && y < H + 20) {
      const x = W - Math.round(wallR(575) * W / 100) - 25;
      cx.fillStyle = "#5d4037"; cx.fillRect(x, y, 24, 4); cx.fillRect(x + 2, y + 4, 20, 2); cx.fillRect(x + 5, y + 6, 14, 2);
      cx.fillStyle = "#795548"; cx.fillRect(x, y, 24, 1);
      cx.fillStyle = "#3e2723"; cx.fillRect(x + 9, y - 12, 1, 12); cx.fillRect(x + 5, y - 9, 8, 1); cx.fillRect(x + 16, y - 6, 1, 6);
      cx.fillStyle = "#1b1b1b"; cx.fillRect(x + 6, y + 2, 2, 2); cx.fillRect(x + 13, y + 2, 2, 2);
    }
    // whale fall at ~3,000 m
    y = sy(3010 * WPM);
    if (y > -20 && y < H + 20) {
      const x = Math.round(wallL(3010) * W / 100) + 2;
      cx.fillStyle = "#e8e4d8";
      for (let i = 0; i < 26; i++) cx.fillRect(x + i, y + (i % 7 === 0 ? 1 : 0), 1, 1);
      for (let i = 3; i < 20; i += 3) { cx.fillRect(x + i, y - 4, 1, 4); cx.fillRect(x + i + 1, y - 5, 1, 1); }
      cx.fillRect(x + 22, y - 2, 4, 2); cx.fillRect(x + 24, y - 3, 3, 1);
    }
    // trench floor: vents, smoke, flag
    y = sy(7000 * WPM);
    if (y > -30 && y < H + 10) {
      for (const vx of [0.32, 0.7]) {
        const x = Math.round(W * vx);
        cx.fillStyle = "#3b3b3b"; cx.fillRect(x - 2, y - 8, 4, 8); cx.fillStyle = "#555"; cx.fillRect(x - 3, y - 2, 6, 2); cx.fillStyle = "#ff7043"; cx.fillRect(x - 1, y - 8, 2, 1);
        if (Math.random() < 0.3) smoke.push({ x, y: 7000 * WPM - 9, l: 1 });
      }
      const fx = Math.round(W * 0.5);
      cx.fillStyle = "#cfd8dc"; cx.fillRect(fx, y - 12, 1, 12); cx.fillStyle = "#ff3d6e"; cx.fillRect(fx + 1, y - 12, 6, 4); cx.fillStyle = "#ffd23f"; cx.fillRect(fx + 3, y - 11, 2, 2);
    }
    cx.fillStyle = "rgba(40,40,46,.8)";
    for (let i = smoke.length - 1; i >= 0; i--) { const s = smoke[i]; s.y -= 0.3; s.x += Math.sin(s.y * 0.3) * 0.25; s.l -= 0.01; if (s.l <= 0) smoke.splice(i, 1); else cx.fillRect(Math.round(s.x), Math.round(sy(s.y)), 2, 2); }
  }
  function hud() {
    const m = Math.round(depth / 10) * 10;
    if (m === hudM) return;
    hudM = m; $("#hud-depth").textContent = fmt(Math.max(0, m)) + " m";
    const z = zoneOf(Math.max(0, m));
    $("#hud-zone").textContent = z.name;
    if (z.name !== lastZone) { if (lastZone && !attract && onZone) onZone(z.name); lastZone = z.name; }
  }
  function frame(now) {
    const dt = Math.min(0.05, last ? (now - last) / 1000 : 0.016); last = now; t += dt;
    if (attract && !settings.calm) target = 3560 - 3500 * Math.cos(t * 2 * Math.PI / 90);
    const diff = target - depth;
    const step = settings.calm ? diff : (Math.abs(diff) < 1 ? diff : diff * Math.min(1, dt * 2.2) + Math.sign(diff) * Math.min(Math.abs(diff), dt * 60));
    depth += step; vel = dt ? step / dt : 0;
    if (!document.hidden && cv.width) { draw(); hud(); }
    requestAnimationFrame(frame);
  }
  return {
    start() { resize(); new ResizeObserver(resize).observe(cv); requestAnimationFrame(frame); },
    dive(m) { attract = false; target = Math.max(0, Math.min(7000, m)); },
    jump() {   // back to the boat, then splash in
      attract = false; depth = -14; target = 14; vel = 0; pose = "down";
      if (!settings.calm) for (let i = 0; i < 18; i++) splash.push({ x: W / 2 + (Math.random() * 10 - 5), y: -1, vx: (Math.random() - 0.5) * 1.6, vy: -1 - Math.random() * 1.6 });
    },
    home() { if (!attract) { attract = true; t = Math.acos(Math.max(-1, Math.min(1, (3560 - depth) / 3500))) * 90 / (2 * Math.PI); } if (settings.calm) { target = 60; } },
    set onZone(fn) { onZone = fn; }
  };
})();
Sea.onZone = name => {
  const el = $("#zone-toast");
  el.hidden = true; void el.offsetWidth;
  el.textContent = name === "Trench Floor" ? "You touched the trench floor!" : "Entering the " + name;
  el.hidden = false; clearTimeout(el._t); el._t = setTimeout(() => { el.hidden = true; }, 2700);
};

/* ---------------- KRAKEN! celebration ---------------- */
const Kraken = (() => {
  const box = $("#kraken"), cv = $("#kraken-cv"), cx = cv.getContext("2d"), sub = $("#kraken-sub");
  let raf = 0;
  function play(text) {
    return new Promise(res => {
      sub.textContent = text; box.hidden = false; Snd.kraken();
      if (settings.calm || matchMedia("(prefers-reduced-motion: reduce)").matches) {
        cx.clearRect(0, 0, cv.width, cv.height);
        setTimeout(() => { box.hidden = true; res(); }, 1500); return;
      }
      const app = $("#app"); app.classList.remove("quake"); void app.offsetWidth; app.classList.add("quake");
      const W = 160, H = Math.max(90, Math.round(160 * innerHeight / Math.max(1, innerWidth)));
      cv.width = W; cv.height = H;
      const tents = Array.from({ length: 7 }, (_, i) => ({ x: (i + 0.5) * W / 7 + (Math.random() * 8 - 4), len: H * (0.5 + Math.random() * 0.4), ph: Math.random() * 6, w: 6 + Math.random() * 4, dir: i < 3 ? 1 : i > 3 ? -1 : (Math.random() < 0.5 ? 1 : -1) }));
      const bub = Array.from({ length: 50 }, () => ({ x: Math.random() * W, y: H + Math.random() * H, v: 0.6 + Math.random() * 1.2, r: Math.random() < 0.3 ? 2 : 1 }));
      const t0 = performance.now(), DUR = 2900;
      let finished = false;
      const end = () => { if (finished) return; finished = true; cancelAnimationFrame(raf); box.hidden = true; box.onclick = null; app.classList.remove("quake"); res(); };
      box.onclick = end;
      function eye(t, p) {
        const r = Math.min(1, (t - 0.35) / 0.4) * H * 0.15, ex = W / 2, ey = H * 0.36;
        const open = p > 0.78 ? Math.max(0.05, 1 - (p - 0.78) / 0.1) : Math.min(1, (t - 0.35) / 0.3);
        const rx = r * 1.45, ry = r * open, look = Math.sin(t * 2) * r * 0.25;
        for (let y = -Math.ceil(r); y <= Math.ceil(r); y++) for (let x = -Math.ceil(rx); x <= Math.ceil(rx); x++) {
          const e = (x * x) / (rx * rx + 0.01) + (y * y) / (ry * ry + 0.01);
          if (e > 1) { if (e < 1.35 && Math.abs(y) <= r) { cx.fillStyle = "#6d0f33"; cx.fillRect(ex + x, ey + y, 1, 1); } continue; }
          const ix = x - look, d = Math.hypot(ix, y);
          cx.fillStyle = Math.abs(ix) < r * 0.13 && Math.abs(y) < r * 0.62 ? "#120208" : d < r * 0.68 ? (d < r * 0.4 ? "#ffd23f" : "#ff9f1c") : "#fff4e6";
          cx.fillRect(ex + x, ey + y, 1, 1);
        }
      }
      function draw(now) {
        const t = (now - t0) / 1000, p = Math.min(1, (now - t0) / DUR);
        cx.clearRect(0, 0, W, H);
        cx.fillStyle = t < 0.12 ? "rgba(255,70,120,.6)" : "rgba(28,0,14,.45)"; cx.fillRect(0, 0, W, H);
        const rise = Math.min(1, t / 0.75) * (p > 0.84 ? Math.max(0, 1 - (p - 0.84) / 0.16) : 1);
        for (const tn of tents) {
          const segs = Math.floor(tn.len * rise);
          for (let s = 0; s < segs; s++) {
            const k = s / tn.len, y = H - s;
            const x = tn.x + Math.sin(t * 4 + tn.ph + s * 0.09) * k * 14 * tn.dir + (k > 0.8 ? Math.sin(k * 18 + t * 7) * 4 * (k - 0.8) * 5 : 0);
            const w = Math.max(1, tn.w * (1 - k * 0.85)), x0 = Math.round(x - w / 2);
            cx.fillStyle = "#a3124a"; cx.fillRect(x0, y, Math.ceil(w), 1);
            cx.fillStyle = "#e8467f"; cx.fillRect(x0, y, 1, 1);
            if (s % 5 === 0 && w > 2.5) { cx.fillStyle = "#ffc2d8"; cx.fillRect(tn.dir > 0 ? x0 + Math.ceil(w) - 1 : x0 + 1, y, 1, 1); }
          }
        }
        if (t > 0.35 && p < 0.92) eye(t, p);
        cx.fillStyle = "rgba(210,245,255,.8)";
        for (const b of bub) { b.y -= b.v; if (b.y < -2) b.y = H + 2; cx.fillRect(Math.round(b.x + Math.sin(b.y / 6) * 2), Math.round(b.y), b.r, b.r); }
        if (now - t0 < DUR) raf = requestAnimationFrame(draw); else end();
      }
      raf = requestAnimationFrame(draw);
    });
  }
  return { play };
})();

/* ---------------- views ---------------- */
const VIEWS = ["home", "dive", "results", "packs", "archive", "board", "log", "party", "party-play"];
let view = "home";
function show(v) {
  if (v === "howto") return howto();
  if (v === "settings") return openSettings();
  if (v === "free") return startDive({ mode: "free" });
  if (view === "dive" && v !== "dive") stopDive();
  if (view === "party-play" && v !== "party-play") Party.stop();
  view = v;
  for (const id of VIEWS) $("#v-" + id).hidden = id !== v;
  document.body.classList.toggle("diving", v === "dive" || v === "party-play");
  $("#panel").scrollTop = 0;
  const r = { home: renderHome, packs: renderPacks, archive: renderArchive, board: renderBoard, log: renderLog, party: Party.setup }[v];
  if (r) r();
  if (["home", "packs", "archive", "log", "board", "party"].includes(v)) Sea.home();
}
document.addEventListener("click", e => {
  const b = e.target.closest("[data-go]");
  if (b) { Snd.unlock(); Snd.click(); show(b.dataset.go); }
});
const fb = (el, msg, cls) => { el.textContent = msg; el.className = "feedback" + (cls ? " " + cls : ""); };

/* ---------------- home ---------------- */
function tierStrip() {
  return TIERS.map(t => `<li style="--tc:${t.color}"><b>${esc(t.name)}</b><span>${t.pts} pts</span></li>`).join("");
}
function renderHome() {
  const k = etKey(), di = keyToIdx(k), d = days[k], s = streak();
  $("#daily-num").textContent = "Daily Dive #" + (di + 1);
  $("#daily-streak").textContent = s ? s + "-day streak" : "";
  if (d && d.done) { $("#daily-cta").textContent = fmt(d.score) + " pts · " + fmt(d.score * MPP) + " m"; $("#daily-sub").textContent = "Done for today. See your dive, or come back after midnight ET."; }
  else if (d && d.picks && d.picks.length) { $("#daily-cta").textContent = "Resume dive ▾"; $("#daily-sub").textContent = d.picks.length + " of 7 answered · the clock keeps running"; }
  else { $("#daily-cta").textContent = "Dive in ▾"; $("#daily-sub").textContent = "7 prompts · 25 seconds each · same for everyone"; }
}
$("#btn-daily").addEventListener("click", () => {
  Snd.unlock(); Snd.click();
  const k = etKey();
  if (days[k] && days[k].done) showResults(dailyRun(k)); else startDive({ mode: "daily", key: k });
});

/* ---------------- dive engine ---------------- */
let D = null, timer = 0, lastTick = -1;
function startDive(o) {
  Snd.unlock();
  let ps, label, key = null;
  if (o.mode === "daily" || o.mode === "archive") { key = o.key; ps = dailySet(keyToIdx(key)); label = (o.mode === "daily" ? "Daily Dive #" : "Archive dive #") + (keyToIdx(key) + 1); }
  else if (o.mode === "pack") { ps = shuffle(BY_PACK[o.pack]).slice(0, ROUNDS); label = PACK[o.pack].name; }
  else {
    const seen = new Set(store.get("seen", []));
    let pool = PROMPTS.filter(p => !seen.has(p.id));
    if (pool.length < ROUNDS) { pool = PROMPTS; seen.clear(); }
    ps = shuffle(pool).slice(0, ROUNDS);
    store.set("seen", [...seen, ...ps.map(p => p.id)].slice(-98));
    label = "Free Dive";
  }
  show("dive");
  D = { mode: o.mode, key, pack: o.pack, ps, label, picks: [], i: 0, state: "idle" };
  if (o.mode === "daily") { const rec = days[key] || (days[key] = { picks: [], score: 0, done: false }); D.picks = rec.picks.slice(); }
  $("#dive-label").textContent = label;
  if (D.picks.length) Sea.dive(scoreOf(D.picks) * MPP); else Sea.jump();
  nextPrompt();
}
function stopDive() { clearInterval(timer); D = null; }
function renderLog() {} // replaced below (logbook); kept for hoisting clarity
function diveLog() {
  $("#dive-log").innerHTML = Array.from({ length: ROUNDS }, (_, i) => {
    const p = D.picks[i];
    if (p) { const T = p.t ? TIERS[p.t - 1] : MISSED; return `<li data-t="${p.t}" style="--tc:${T.color}" title="${esc(T.name)}"></li>`; }
    return `<li class="${i === D.picks.length ? "now" : ""}"></li>`;
  }).join("");
}
function nextPrompt() {
  if (!D) return;
  D.i = D.picks.length;
  if (D.i >= ROUNDS) return finish();
  const p = D.ps[D.i], pk = PACK[p.pack];
  $("#dive-count").textContent = (D.i + 1) + "/" + ROUNDS;
  $("#prompt-pack").textContent = pk.name + " · " + pk.kicker;
  $("#prompt-pack").style.setProperty("--pc", pk.color);
  $("#prompt-text").textContent = p.text;
  $("#reveal").hidden = true;
  const inp = $("#answer"); inp.disabled = false; inp.value = ""; $("#btn-submit").disabled = false;
  fb($("#feedback"), "");
  diveLog();
  let ms = SECS * 1000;
  if (D.mode === "daily") {
    const rec = days[D.key];
    if (rec.ask && rec.ask.i === D.i) {
      const el = Date.now() - rec.ask.at;
      if (el >= ms) { D.state = "ask"; resolve(null, ""); return; }
      ms -= el;
    } else { rec.ask = { i: D.i, at: Date.now() }; save(); }
  }
  D.deadline = performance.now() + ms; D.state = "ask"; lastTick = -1;
  clearInterval(timer); timer = setInterval(tickTimer, 100); tickTimer();
  setTimeout(() => { if (D && D.state === "ask") inp.focus(); }, 30);
}
function tickTimer() {
  if (!D || D.state !== "ask") return;
  const left = Math.max(0, (D.deadline - performance.now()) / 1000), s = Math.ceil(left);
  $("#timer-bar").style.width = (left / SECS * 100).toFixed(1) + "%";
  $("#timer-num").textContent = s;
  $(".timer").classList.toggle("low", left <= 5);
  if (left <= 5 && s !== lastTick && s > 0) { lastTick = s; Snd.tick(); }
  if (left <= 0) resolve(null, "");
}
const MISSES = ["Not in our logbook. Try another!", "Nothing on the sonar for that. Keep fishing!", "That one's not on our chart. Try again!", "No match. Check the spelling or try another."];
$("#answer-form").addEventListener("submit", e => {
  e.preventDefault();
  if (!D || D.state !== "ask") return;
  const v = $("#answer").value.trim();
  if (!v) return;
  const m = M.match(D.ps[D.i], v);
  if (!m) {
    const f = $("#answer-form"); f.classList.remove("shake"); void f.offsetWidth; f.classList.add("shake");
    fb($("#feedback"), MISSES[Math.floor(Math.random() * MISSES.length)], "bad"); Snd.bad(); $("#answer").select();
    return;
  }
  resolve(m, v);
});
async function resolve(m, typed) {
  if (!D || D.state !== "ask") return;
  D.state = "reveal"; clearInterval(timer);
  const p = D.ps[D.i], tier = m ? m.tier : 0, T = m ? TIERS[tier - 1] : null, pts = T ? T.pts : 0;
  D.picks.push({ p: p.id, a: typed, m: m ? m.name : null, t: tier, pts });
  if (D.mode === "daily") { const rec = days[D.key]; rec.picks = D.picks.slice(); rec.score = scoreOf(rec.picks); delete rec.ask; save(); }
  $("#answer").disabled = true; $("#btn-submit").disabled = true;
  $("#timer-bar").style.width = "0%";
  Sea.dive(Math.max(14, scoreOf(D.picks) * MPP));
  const card = $("#rv-card");
  card.style.setProperty("--tc", T ? T.color : MISSED.color);
  card.style.animation = "none"; void card.offsetWidth; card.style.animation = "";
  $("#rv-badge").textContent = T ? T.name : "MISSED";
  $("#rv-answer").textContent = m ? nice(m.name) : "Time's up";
  $("#rv-points").textContent = m ? "+" + pts + " · +" + fmt(pts * MPP) + " m" : "+0 m";
  $("#rv-krakens").textContent = p.answers.filter(a => a.tier === 6).map(a => nice(a.name)).join(" · ");
  $("#rv-common").textContent = p.answers.filter(a => a.tier === 1).slice(0, 3).map(a => nice(a.name)).join(" · ");
  $("#btn-next").textContent = D.picks.length >= ROUNDS ? "See results ▸" : "Next prompt ▸";
  $("#reveal").hidden = false;
  fb($("#feedback"), m ? T.note + "." : "No answer, no depth.", m ? "good" : "bad");
  diveLog();
  if (tier === 6) await Kraken.play("“" + nice(m.name) + "”  +100  ·  +1,000 m");
  else if (m) Snd.tier(tier); else Snd.timeout();
  if (D && D.state === "reveal") $("#btn-next").focus();
}
$("#btn-next").addEventListener("click", () => { Snd.click(); if (D && D.state === "reveal") nextPrompt(); });
document.addEventListener("keydown", e => {
  if (e.key === "Escape" && !$("#modal").hidden) closeModal();
  if (e.key === "Enter" && view === "dive" && D && D.state === "reveal" && document.activeElement !== $("#btn-next") && $("#kraken").hidden) { e.preventDefault(); nextPrompt(); }
});
function finish() {
  clearInterval(timer);
  const run = { mode: D.mode, key: D.key, pack: D.pack, label: D.label, ps: D.ps, picks: D.picks.slice(), score: scoreOf(D.picks) };
  const already = D.mode === "daily" && days[D.key].done;
  if (!already) {
    run.picks.forEach(p => { stats.tiers[p.t] = (stats.tiers[p.t] || 0) + 1; });
    stats.krakens += run.picks.filter(p => p.t === 6).length;
    if (D.mode === "daily") { days[D.key].done = true; days[D.key].score = run.score; }
    else if (D.mode === "archive") stats.arch[D.key] = Math.max(stats.arch[D.key] || 0, run.score);
    else if (D.mode === "pack") { stats.packBest[D.pack] = Math.max(stats.packBest[D.pack] || 0, run.score); stats.packs[D.pack] = (stats.packs[D.pack] || 0) + 1; }
    else stats.free++;
    save();
    if (D.mode === "daily") submitDaily(run);
  }
  D = null;
  showResults(run);
}
function dailyRun(k) {
  const d = days[k];
  return { mode: "daily", key: k, label: "Daily Dive #" + (keyToIdx(k) + 1), ps: dailySet(keyToIdx(k)), picks: d.picks, score: d.score };
}
const squares = picks => picks.map(p => p.t ? TIERS[p.t - 1].sq : MISSED.sq).join("");
function submitDaily(run) {
  window.OFBoard.submit({ name: settings.name, date: run.key, score: run.score, depth: run.score * MPP, tiers: squares(run.picks), krakens: run.picks.filter(p => p.t === 6).length, streak: streak() })
    .then(r => { if (r && r.why === "readonly" && view === "results") $("#res-rank").textContent = "Your score is saved on this device. Ask the game's owner for Contributor access to post to the online board."; })
    .catch(() => {});
}

/* ---------------- results ---------------- */
let lastRun = null;
function verdict(s) {
  return s >= 700 ? "A perfect dive!" : s >= 550 ? "Into the deep." : s >= 400 ? "Now that's a dive." : s >= 250 ? "A respectable descent." : s >= 100 ? "A shallow paddle." : "Barely got your fins wet.";
}
function shareText(run) {
  const m = run.score * MPP, k = run.picks.filter(p => p.t === 6).length;
  const head = run.mode === "daily" ? "ODDFISH #" + (keyToIdx(run.key) + 1) : run.mode === "archive" ? "ODDFISH #" + (keyToIdx(run.key) + 1) + " (replay)" : "ODDFISH · " + run.label;
  return head + "\n" + fmt(run.score) + " pts · " + fmt(m) + " m · " + zoneOf(m).name + "\n" + squares(run.picks) + (k ? "\nKRAKEN ×" + k : "");
}
function showResults(run) {
  lastRun = run;
  show("results");
  Sea.dive(run.score * MPP);
  const m = run.score * MPP;
  $("#res-label").textContent = run.label;
  $("#res-score").textContent = fmt(run.score);
  $("#res-depth").textContent = fmt(m) + " m";
  $("#res-zone").textContent = verdict(run.score) + " You reached the " + zoneOf(m).name + ".";
  $("#res-rank").textContent = "";
  $("#res-list").innerHTML = run.picks.map((pk, i) => {
    const p = BY_ID[pk.p] || run.ps[i], T = pk.t ? TIERS[pk.t - 1] : MISSED;
    const ans = pk.m ? nice(pk.m) : pk.a ? "“" + pk.a + "”" : "No answer";
    return `<li style="--tc:${T.color}"><span class="q">${esc(p ? p.text : "")}</span><span class="a">${esc(ans)}</span><span class="p">${esc(T.name)} · ${pk.pts}</span></li>`;
  }).join("");
  $("#res-share").textContent = shareText(run);
  $("#btn-copy").textContent = "Copy result";
  const again = $("#btn-again");
  again.hidden = run.mode === "daily";
  again.textContent = run.mode === "archive" ? "Back to archive" : "Dive again";
  if (run.mode === "daily") rankLine(run);
}
async function rankLine(run) {
  if (window.OFBoard.info().mode === "local") return;
  try {
    const rows = await window.OFBoard.daily(run.key);
    if (view !== "results" || lastRun !== run) return;
    const n = rows.length, below = rows.filter(r => r.score < run.score).length, rank = rows.filter(r => r.score > run.score).length + 1;
    $("#res-rank").textContent = n > 1 ? "Rank " + rank + " of " + n + " today: deeper than " + Math.round(below / (n - 1) * 100) + "% of divers." : "You're the first diver on today's board!";
  } catch (e) {}
}
$("#btn-copy").addEventListener("click", async () => {
  const text = $("#res-share").textContent;
  try { await navigator.clipboard.writeText(text); $("#btn-copy").textContent = "Copied!"; }
  catch (e) {
    const r = document.createRange(); r.selectNodeContents($("#res-share"));
    const s = getSelection(); s.removeAllRanges(); s.addRange(r);
    $("#btn-copy").textContent = "Selected: press Ctrl+C";
  }
});
$("#btn-again").addEventListener("click", () => {
  if (!lastRun) return;
  if (lastRun.mode === "archive") show("archive");
  else startDive({ mode: lastRun.mode, pack: lastRun.pack });
});

/* ---------------- packs & archive ---------------- */
function renderPacks() {
  $("#pack-grid").innerHTML = PACKS.map(p => {
    const best = stats.packBest[p.id];
    return `<button type="button" class="pack" data-pack="${p.id}" style="--pc:${p.color}"><span class="k">${esc(p.kicker)}</span><b>${esc(p.name)}</b><span>${BY_PACK[p.id].length} prompts · ${best ? "best " + fmt(best * MPP) + " m" : "not dived yet"}</span></button>`;
  }).join("");
}
$("#pack-grid").addEventListener("click", e => { const b = e.target.closest("[data-pack]"); if (b) { Snd.click(); startDive({ mode: "pack", pack: b.dataset.pack }); } });
function renderArchive() {
  const today = keyToIdx(etKey()), out = [];
  for (let i = today - 1; i >= 0; i--) {
    const k = idxToKey(i), d = days[k], done = d && d.done;
    const sc = done ? fmt(d.score) + " pts" : stats.arch[k] != null ? fmt(stats.arch[k]) + " pts replay" : "";
    out.push(`<li><span><span class="d">#${i + 1}</span> ${esc(niceDate(k))}</span><span class="s">${sc}</span><button class="btn small alt" type="button" data-arch="${k}">${done ? "View" : "Dive"}</button></li>`);
  }
  $("#arch-list").innerHTML = out.join("") || "<li>No past dives yet. Come back tomorrow.</li>";
}
$("#arch-list").addEventListener("click", e => {
  const b = e.target.closest("[data-arch]"); if (!b) return;
  Snd.click(); const k = b.dataset.arch;
  if (days[k] && days[k].done) showResults(dailyRun(k)); else startDive({ mode: "archive", key: k });
});

/* ---------------- leaderboard ---------------- */
let boardTab = "today";
async function renderBoard() {
  $("#diver-name").value = settings.name;
  const inf = window.OFBoard.info();
  $("#board-status").textContent = inf.label + (inf.readOnly ? " You can view it, but posting needs Contributor access." : "");
  $$(".tabs button").forEach(b => { b.classList.toggle("on", b.dataset.tab === boardTab); b.setAttribute("aria-selected", b.dataset.tab === boardTab); });
  const list = $("#board-list"), tab = boardTab;
  list.innerHTML = "<li><span></span><span class='n'>Sounding the depths…</span><span></span></li>";
  try {
    const rows = tab === "today" ? await window.OFBoard.daily(etKey()) : await window.OFBoard.top(tab);
    if (view !== "board" || boardTab !== tab) return;
    if (!rows.length) { list.innerHTML = `<li><span></span><span class="n">${tab === "today" ? "No divers yet today. Be the first!" : "No dives logged yet."}</span><span></span></li>`; return; }
    list.innerHTML = rows.map((r, i) => {
      const v = tab === "today" ? fmt(r.score) + " pts<br>" + fmt(r.depth) + " m" : tab === "best" ? fmt(r.best) + " pts<br>" + fmt((r.best || 0) * MPP) + " m" : tab === "total" ? fmt((r.total || 0) * MPP) + " m" : "×" + fmt(r.krakens);
      const sub = tab === "today" ? (r.tiers || "") : fmt(r.dives) + " dives · " + fmt(r.streak) + "-day streak";
      return `<li class="${r.id === inf.uid ? "me" : ""}"><span class="r">${i + 1}</span><span class="n">${esc(r.name || "Diver")}<small>${esc(sub)}</small></span><span class="v">${v}</span></li>`;
    }).join("");
  } catch (e) {
    if (view === "board") list.innerHTML = "<li><span></span><span class='n'>Couldn't reach the leaderboard. Try again in a moment.</span><span></span></li>";
  }
}
$(".tabs").addEventListener("click", e => { const b = e.target.closest("[data-tab]"); if (b) { boardTab = b.dataset.tab; Snd.click(); renderBoard(); } });
$("#name-form").addEventListener("submit", e => {
  e.preventDefault();
  const n = $("#diver-name").value.trim().slice(0, 18); if (!n) return;
  settings.name = n; save();
  window.OFBoard.rename(n).catch(() => {}).then(() => renderBoard());
});

/* ---------------- logbook ---------------- */
renderLog = function () {
  const done = Object.keys(days).filter(k => days[k].done).sort().reverse();
  const scores = done.map(k => days[k].score);
  const tiles = [["Current streak", streak() + " d"], ["Best streak", bestStreak() + " d"], ["Daily dives", fmt(done.length)], ["Best daily", scores.length ? fmt(Math.max(...scores)) + " pts" : "—"], ["Average daily", scores.length ? fmt(scores.reduce((a, b) => a + b, 0) / scores.length) + " pts" : "—"], ["Krakens caught", fmt(stats.krakens)], ["Free dives", fmt(stats.free)], ["Pack dives", fmt(Object.values(stats.packs).reduce((a, b) => a + b, 0))]];
  $("#log-stats").innerHTML = tiles.map(([k, v]) => `<div><b>${esc(v)}</b><span>${esc(k)}</span></div>`).join("");
  const counts = [...TIERS.map(t => stats.tiers[t.n] || 0), stats.tiers[0] || 0], max = Math.max(1, ...counts);
  $("#log-tiers").innerHTML = [...TIERS, MISSED].map((t, i) => `<div style="--tc:${t.color}"><span>${esc(t.name)}</span><i style="width:${(counts[i] / max * 100).toFixed(1)}%"></i><em>${fmt(counts[i])}</em></div>`).join("");
  $("#log-packs").innerHTML = PACKS.map(p => { const b = stats.packBest[p.id] || 0; return `<div style="--tc:${p.color}"><span>${esc(p.name)}</span><i style="width:${(b / 700 * 100).toFixed(1)}%"></i><em>${b ? fmt(b * MPP) + " m" : "—"}</em></div>`; }).join("");
  $("#log-recent").innerHTML = done.slice(0, 10).map(k => `<li><span><span class="d">#${keyToIdx(k) + 1}</span> ${esc(niceDate(k))}</span><span class="s">${esc(squares(days[k].picks))}</span><span class="s">${fmt(days[k].score)} pts</span></li>`).join("") || "<li>No daily dives yet. Today's is waiting!</li>";
};

/* ---------------- Depth Charge (party) ---------------- */
const Party = (() => {
  let names = store.get("party", ["Diver 1", "Diver 2"]), pack = "all", G = null, raf = 0, lastFuse = 0;
  function setup() {
    $("#party-players").innerHTML = names.map((n, i) => `<div><input type="text" maxlength="14" data-pi="${i}" value="${esc(n)}" aria-label="Diver ${i + 1} name">${names.length > 2 ? `<button type="button" class="icon" data-prm="${i}" aria-label="Remove diver ${i + 1}">×</button>` : ""}</div>`).join("");
    $("#party-pack").innerHTML = `<option value="all">All packs</option>` + PACKS.map(p => `<option value="${p.id}"${p.id === pack ? " selected" : ""}>${esc(p.name)}</option>`).join("");
    $("#party-add").disabled = names.length >= 8;
  }
  $("#party-players").addEventListener("input", e => { const i = e.target.dataset.pi; if (i != null) names[+i] = e.target.value; });
  $("#party-players").addEventListener("click", e => { const b = e.target.closest("[data-prm]"); if (b) { names.splice(+b.dataset.prm, 1); setup(); } });
  $("#party-add").addEventListener("click", () => { if (names.length < 8) { names.push("Diver " + (names.length + 1)); setup(); const ins = $$("#party-players input"); ins[ins.length - 1].select(); } });
  $("#party-pack").addEventListener("change", e => { pack = e.target.value; });
  $("#party-start").addEventListener("click", () => {
    Snd.unlock();
    names = names.map((n, i) => n.trim() || "Diver " + (i + 1)); store.set("party", names);
    G = { players: names.map(n => ({ name: n, lives: 1, out: false })), cur: 0, round: 0 };
    show("party-play"); drawMine(); newRound();
  });
  function newRound() {
    if (!G) return;
    G.round++;
    const pool = pack === "all" ? PROMPTS : BY_PACK[pack];
    G.prompt = pool[Math.floor(Math.random() * pool.length)];
    G.used = []; G.end = performance.now() + (10 + Math.random() * 20) * 1000; G.live = true;
    $("#pp-form").hidden = false; $("#pp-answer").value = ""; fb($("#pp-feedback"), "New mine armed. The fuse is hidden!");
    render(); setTimeout(() => G && $("#pp-answer").focus(), 30);
    cancelAnimationFrame(raf);
    const step = now => { if (!G || !G.live) return; if (now >= G.end) return explode(); if (now - lastFuse > 450) { lastFuse = now; Snd.fuse(); } raf = requestAnimationFrame(step); };
    raf = requestAnimationFrame(step);
  }
  const nextAlive = i => { const n = G.players.length; for (let k = 1; k <= n; k++) { const j = (i + k) % n; if (!G.players[j].out) return j; } return i; };
  $("#pp-form").addEventListener("submit", e => {
    e.preventDefault();
    if (!G || !G.live) return;
    const v = $("#pp-answer").value.trim(); if (!v) return;
    const m = M.match(G.prompt, v), out = $("#pp-feedback");
    if (!m) { fb(out, "Not in the logbook. Hurry!", "bad"); Snd.bad(); $("#pp-answer").select(); return; }
    if (G.used.some(u => u.name === m.name)) { fb(out, nice(m.name) + " was already said!", "bad"); Snd.bad(); $("#pp-answer").select(); return; }
    G.used.push({ name: m.name, tier: m.tier });
    const p = G.players[G.cur];
    if (m.tier === 6) { p.lives = Math.min(3, p.lives + 1); fb(out, "KRAKEN! " + p.name + " earns an extra life.", "good"); Snd.kraken(); }
    else { fb(out, nice(m.name) + " · " + TIERS[m.tier - 1].name + ". Passed!", "good"); Snd.pass(); }
    const now = performance.now(); if (G.end - now < 8000) G.end = now + 8000;
    G.cur = nextAlive(G.cur);
    $("#pp-answer").value = ""; render(); $("#pp-answer").focus();
  });
  function explode() {
    G.live = false; Snd.boom();
    if (!settings.calm) { const b = $("#boom"); b.hidden = true; void b.offsetWidth; b.hidden = false; setTimeout(() => { b.hidden = true; }, 650); const app = $("#app"); app.classList.remove("quake"); void app.offsetWidth; app.classList.add("quake"); setTimeout(() => app.classList.remove("quake"), 2100); }
    const p = G.players[G.cur]; p.lives--;
    if (p.lives <= 0) p.out = true;
    fb($("#pp-feedback"), "BOOM! " + p.name + (p.out ? " is out." : " loses a life."), "bad");
    $("#pp-form").hidden = true; render();
    const alive = G.players.filter(x => !x.out);
    if (alive.length <= 1) return setTimeout(() => win(alive[0]), 1300);
    if (p.out) G.cur = nextAlive(G.cur);
    setTimeout(newRound, 1900);
  }
  function win(p) {
    if (!G) return;
    $("#pp-who").textContent = p ? p.name : "Nobody";
    $("#pp-prompt").textContent = (p ? p.name : "Nobody") + " is the last diver floating!";
    $("#pp-used").innerHTML = `<li style="border:0;background:none;padding:0"><button type="button" class="btn" id="pp-again">Play again</button></li>`;
    $("#pp-again").onclick = () => { G = { players: names.map(n => ({ name: n, lives: 1, out: false })), cur: 0, round: 0 }; newRound(); };
  }
  function render() {
    $("#pp-round").textContent = "Round " + G.round;
    $("#pp-who").textContent = G.players[G.cur].name;
    $("#pp-prompt").textContent = G.prompt.text;
    $("#pp-players").innerHTML = G.players.map((p, i) => `<li class="${p.out ? "out" : i === G.cur && G.live ? "cur" : ""}">${esc(p.name)} <i>${"♥".repeat(Math.max(0, p.lives))}</i></li>`).join("");
    $("#pp-used").innerHTML = G.used.map(u => `<li style="--tc:${TIERS[u.tier - 1].color}">${esc(nice(u.name))}</li>`).join("");
  }
  function drawMine() {
    const c = $("#mine").getContext("2d"); c.clearRect(0, 0, 32, 32);
    const X = 16, Y = 18, r = 9;
    c.fillStyle = "#1c2329";
    for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; for (let s = r - 1; s < r + 4; s++) c.fillRect(Math.round(X + Math.cos(a) * s), Math.round(Y + Math.sin(a) * s), 2, 2); c.fillStyle = "#cfd8dc"; c.fillRect(Math.round(X + Math.cos(a) * (r + 4)), Math.round(Y + Math.sin(a) * (r + 4)), 2, 2); c.fillStyle = "#1c2329"; }
    for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) { const d = Math.hypot(x, y); if (d > r) continue; c.fillStyle = d > r - 1.2 ? "#0d1114" : x + y < -5 ? "#7d8f9c" : x + y < 2 ? "#4b5a66" : "#33404a"; c.fillRect(X + x, Y + y, 1, 1); }
    c.fillStyle = "#ff3d6e"; c.fillRect(15, 8, 3, 2); c.fillStyle = "#555"; c.fillRect(16, 2, 1, 6);
  }
  return { setup, stop() { G = null; cancelAnimationFrame(raf); } };
})();

/* ---------------- modals: how to play, settings ---------------- */
function modal(html) { $("#modal-body").innerHTML = html; $("#modal").hidden = false; $("#modal-x").focus(); }
function closeModal() { $("#modal").hidden = true; }
$("#modal-x").addEventListener("click", closeModal);
$("#modal").addEventListener("click", e => { if (e.target.id === "modal") closeModal(); });
function howto() {
  modal(`<h2 id="modal-title">How to dive</h2>
  <ul>
    <li>Every day there are <b>7 prompts</b>, the same for everyone. You get <b>25 seconds</b> for each.</li>
    <li>Type any correct answer. Spelling slips are forgiven. If it isn't in our logbook, try another before time runs out.</li>
    <li>The <b>rarer</b> your answer, the more points. Every point sinks you <b>10 m</b>. A perfect 700 reaches the trench floor at <b>7,000 m</b>.</li>
    <li>Each prompt hides exactly <b>two KRAKEN answers</b>. Find one and something big wakes up.</li>
    <li>One scored Daily Dive per day; a new one starts at midnight Eastern Time. Keep a streak going!</li>
  </ul>
  <ul class="tier-strip">${tierStrip()}</ul>
  <p>Clever Clam is the "clever" answer everyone thinks only they know. It scores less than a solid Mackerel.</p>
  <p>Depth zones: Sunlight (0–200 m), Twilight (to 1,000 m), Midnight (to 4,000 m), Abyss (to 6,000 m), Hadal Trench, Trench Floor (7,000 m).</p>
  <p class="lede">ODDFISH is an independent fan-made game inspired by the rare-answer trivia format. All names, art and questions are original.</p>
  <button type="button" class="btn wide" id="howto-go">Let's dive</button>`);
  $("#howto-go").onclick = closeModal;
}
function openSettings() {
  const tog = (id, label, on) => `<div class="toggle"><span>${label}</span><button type="button" id="${id}" aria-pressed="${on}">${on ? "On" : "Off"}</button></div>`;
  modal(`<h2 id="modal-title">Settings</h2>
    <form id="set-name" class="name-form"><label for="set-name-in">Diver name (shown on the leaderboard)</label><input id="set-name-in" type="text" maxlength="18" value="${esc(settings.name)}"><button class="btn small" type="submit">Save</button></form>
    ${tog("set-sound", "Sound effects", settings.sound)}
    ${tog("set-calm", "Reduce motion (no shaking or attract mode)", settings.calm)}
    <div class="toggle"><span>Erase all progress on this device</span><button type="button" id="set-reset">Erase</button></div>
    <p class="lede">Board: ${esc(window.OFBoard.info().label)}</p>`);
  $("#set-name").onsubmit = e => { e.preventDefault(); const n = $("#set-name-in").value.trim().slice(0, 18); if (n) { settings.name = n; save(); window.OFBoard.rename(n).catch(() => {}); } closeModal(); };
  $("#set-sound").onclick = e => { settings.sound = !settings.sound; save(); e.target.setAttribute("aria-pressed", settings.sound); e.target.textContent = settings.sound ? "On" : "Off"; if (settings.sound) { Snd.unlock(); Snd.click(); } };
  $("#set-calm").onclick = e => { settings.calm = !settings.calm; save(); document.body.classList.toggle("calm", settings.calm); e.target.setAttribute("aria-pressed", settings.calm); e.target.textContent = settings.calm ? "On" : "Off"; Sea.home(); };
  $("#set-reset").onclick = e => {
    if (e.target.dataset.armed) { try { Object.keys(localStorage).filter(k => k.startsWith("oddfish.")).forEach(k => localStorage.removeItem(k)); } catch (err) {} location.reload(); }
    else { e.target.dataset.armed = "1"; e.target.textContent = "Tap again"; }
  };
}

/* ---------------- boot ---------------- */
if (settings.calm) document.body.classList.add("calm");
$("#tier-strip").innerHTML = tierStrip();
Sea.start();
show("home");
window.OFBoard.init().then(() => { if (view === "board") renderBoard(); });
if (!store.get("seenHelp", false)) { store.set("seenHelp", true); howto(); }
})();
