/* ODDFISH leaderboard: one interface, three backends.
   - "claude":   the artifact's shared database (inside claude.ai)
   - "supabase": a Supabase table (when js/config.js has keys, e.g. on GitHub Pages)
   - "local":    this device only
   Each player has one row: name, last daily (date/score/depth/tiers), best, total, dives, krakens, streak. */
window.OFBoard = (function () {
  "use strict";
  const cfg = window.ODDFISH_CONFIG || {};
  let mode = "local", db = null, uid = null, readOnly = false;

  const ls = {
    get(k, d) { try { const v = localStorage.getItem("oddfish." + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem("oddfish." + k, JSON.stringify(v)); } catch (e) {} }
  };
  function localId() {
    let id = ls.get("pid", null);
    if (!id) { id = "p" + Math.random().toString(36).slice(2, 10) + Date.now().toString(36); ls.set("pid", id); }
    return id;
  }
  function withTimeout(promise, ms) {
    return Promise.race([promise, new Promise((_, rej) => setTimeout(() => rej(new Error("timeout")), ms))]);
  }
  function merge(old, e) {
    old = old || {};
    return {
      name: String(e.name || "Diver").slice(0, 18),
      date: e.date, score: e.score, depth: e.depth, tiers: e.tiers,
      best: Math.max(old.best || 0, e.score),
      total: (old.total || 0) + e.score,
      dives: (old.dives || 0) + 1,
      krakens: (old.krakens || 0) + e.krakens,
      streak: e.streak,
      updated: Date.now()
    };
  }

  async function init() {
    try {
      if (window.claude && typeof window.claude.use === "function") {
        const [d, u] = await Promise.all([window.claude.use("db"), window.claude.use("user")]);
        if (d && u) {
          const id = await u.id();
          if (id) { db = d; uid = id; mode = "claude"; }
        }
      }
    } catch (e) { /* fall through */ }
    if (mode === "local" && cfg.supabaseUrl && cfg.supabaseAnonKey) { mode = "supabase"; uid = localId(); }
    if (mode === "local") uid = localId();
    return mode;
  }

  /* ---------- supabase (PostgREST) ---------- */
  const SB_TABLE = "oddfish_lb";
  function sbHeaders(extra) {
    return Object.assign({ apikey: cfg.supabaseAnonKey, Authorization: "Bearer " + cfg.supabaseAnonKey, "Content-Type": "application/json" }, extra || {});
  }
  async function sbGet(query) {
    const r = await withTimeout(fetch(cfg.supabaseUrl.replace(/\/$/, "") + "/rest/v1/" + SB_TABLE + "?" + query, { headers: sbHeaders() }), 10000);
    if (!r.ok) throw new Error("board " + r.status);
    return r.json();
  }
  async function sbUpsert(row) {
    const r = await withTimeout(fetch(cfg.supabaseUrl.replace(/\/$/, "") + "/rest/v1/" + SB_TABLE + "?on_conflict=player_id", {
      method: "POST", headers: sbHeaders({ Prefer: "resolution=merge-duplicates,return=minimal" }), body: JSON.stringify(row)
    }), 10000);
    if (!r.ok) throw new Error("board " + r.status);
  }
  function fromSb(r) { return { id: r.player_id, name: r.name, date: r.date, score: r.score, depth: r.depth, tiers: r.tiers, best: r.best, total: r.total, dives: r.dives, krakens: r.krakens, streak: r.streak }; }

  /* ---------- public API ---------- */
  async function submit(e) {
    if (mode === "claude") {
      if (readOnly) return { ok: false, why: "readonly" };
      const ref = db.doc("lb/" + uid);
      const snap = await withTimeout(ref.get(), 10000);
      const old = snap.exists ? snap.data() : null;
      if (old && old.date === e.date) return { ok: true, already: true };
      try { await withTimeout(ref.set(merge(old, e)), 10000); return { ok: true }; }
      catch (err) { if (err && err.code === "invalid_argument") readOnly = true; return { ok: false, why: readOnly ? "readonly" : "error" }; }
    }
    if (mode === "supabase") {
      const rows = await sbGet("select=*&player_id=eq." + encodeURIComponent(uid));
      const old = rows[0] ? fromSb(rows[0]) : null;
      if (old && old.date === e.date) return { ok: true, already: true };
      const m = merge(old, e);
      await sbUpsert({ player_id: uid, name: m.name, date: m.date, score: m.score, depth: m.depth, tiers: m.tiers, best: m.best, total: m.total, dives: m.dives, krakens: m.krakens, streak: m.streak });
      return { ok: true };
    }
    const me = ls.get("lbself", null);
    if (me && me.date === e.date) return { ok: true, already: true };
    ls.set("lbself", merge(me, e));
    return { ok: true };
  }

  async function daily(date) {
    if (mode === "claude") {
      const snap = await withTimeout(db.collection("lb").where("date", "==", date).orderBy("score", "desc").limit(100).get(), 10000);
      return snap.docs.map(d => Object.assign({ id: d.id }, d.data()));
    }
    if (mode === "supabase") return (await sbGet("select=*&date=eq." + encodeURIComponent(date) + "&order=score.desc&limit=100")).map(fromSb);
    const me = ls.get("lbself", null);
    return me && me.date === date ? [Object.assign({ id: uid }, me)] : [];
  }

  async function top(field) {
    field = field === "total" ? "total" : field === "krakens" ? "krakens" : "best";
    if (mode === "claude") {
      const snap = await withTimeout(db.collection("lb").orderBy(field, "desc").limit(100).get(), 10000);
      return snap.docs.map(d => Object.assign({ id: d.id }, d.data()));
    }
    if (mode === "supabase") return (await sbGet("select=*&order=" + field + ".desc&limit=100")).map(fromSb);
    const me = ls.get("lbself", null);
    return me ? [Object.assign({ id: uid }, me)] : [];
  }

  async function rename(name) {
    name = String(name || "").trim().slice(0, 18);
    if (!name) return;
    if (mode === "claude" && !readOnly) {
      const ref = db.doc("lb/" + uid);
      const snap = await withTimeout(ref.get(), 10000);
      if (snap.exists) await withTimeout(ref.update({ name }), 10000);
    } else if (mode === "supabase") {
      const r = await fetch(cfg.supabaseUrl.replace(/\/$/, "") + "/rest/v1/" + SB_TABLE + "?player_id=eq." + encodeURIComponent(uid), {
        method: "PATCH", headers: sbHeaders({ Prefer: "return=minimal" }), body: JSON.stringify({ name })
      });
      if (!r.ok) throw new Error("board " + r.status);
    } else {
      const me = ls.get("lbself", null);
      if (me) { me.name = name; ls.set("lbself", me); }
    }
  }

  function info() {
    const label = mode === "claude" ? "Online board (shared with everyone who can open this game)"
      : mode === "supabase" ? "Online board"
      : "This device only. Open the game on claude.ai, or add a Supabase key, to go online.";
    return { mode, uid, readOnly, label };
  }

  return { init, submit, daily, top, rename, info };
})();
