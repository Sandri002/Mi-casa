"use strict";
/* =========================================================
   Mi casa · app
   ========================================================= */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const uuid = () => (crypto.randomUUID ? crypto.randomUUID() : "x" + Date.now().toString(36) + Math.random().toString(36).slice(2));
const eur = v => (Number(v) || 0).toLocaleString("es-ES", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + " €";
const num = v => { const n = parseFloat(String(v ?? "").replace(",", ".")); return isFinite(n) ? n : null; };
const COLORS = ["#1F4A3A", "#C07A5A", "#7C8F6A", "#8C7BA8", "#C9A54E", "#4F7A99"];
const DIAS = ["Domingo", "Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado"];
const DIAS_C = ["DOM", "LUN", "MAR", "MIÉ", "JUE", "VIE", "SÁB"];
const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
const MESES_C = ["ENE", "FEB", "MAR", "ABR", "MAY", "JUN", "JUL", "AGO", "SEP", "OCT", "NOV", "DIC"];
const TIPOS = ["Pasta y arroz", "Legumbres", "Carnes y pescados", "Verduras y cremas", "Ensaladas", "Huevos", "Otros"];
const CATS = ["Casa", "Suministros", "Conexión", "Seguros", "Suscripciones", "Impuestos", "Otros"];
const FRECS = { mensual: ["Mensual", 1], bimestral: ["Bimestral", 2], trimestral: ["Trimestral", 3], semestral: ["Semestral", 6], anual: ["Anual", 12] };

/* ---------- fechas (hora local del móvil) ---------- */
const pad = n => String(n).padStart(2, "0");
const ymd = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const parseD = s => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d); };
const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
const today = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; };
const mondayOf = d => { const x = new Date(d); x.setHours(0, 0, 0, 0); return addDays(x, -((x.getDay() + 6) % 7)); };
const daysBetween = (a, b) => Math.round((b - a) / 864e5);
const hace = n => n == null ? "Nunca" : n <= 0 ? "Hoy" : n === 1 ? "Ayer" : `Hace ${n} días`;

/* ---------- estado ---------- */
const S = { me: null, casa: null, members: [], recetas: [], menu: [], propuestas: [], recibos: [], pagos: [], compra: [] };
window.S_MAIN = S;
const UI = { tab: "inicio", semana: "esta", comTab: "agenda", recMom: "comida", recQ: "", year: null, month: null, luzDia: "hoy" };

const ICON = {
  home: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"><path d="M3.5 11 12 4l8.5 7V20h-6v-5h-5v5h-6z"/></svg>',
  cal: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><rect x="3.5" y="5" width="17" height="15" rx="2"/><path d="M3.5 10h17M8 3v4M16 3v4"/></svg>',
  book: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3z"/><path d="M5 17a3 3 0 0 1 3-3h11M9 8h6"/></svg>',
  bill: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9 8h6M9 12h6M9 16h3"/></svg>',
  bag: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M5 8h14l-1.2 12H6.2z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/></svg>',
  back: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M15 6l-6 6 6 6"/></svg>',
  chev: '<svg class="chev" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M9 6l6 6-6 6"/></svg>',
  x: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg>',
  search: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="#5F5B53" stroke-width="1.8"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>',
  handle: '<svg class="hd" width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><circle cx="9" cy="6" r="1.6"/><circle cx="15" cy="6" r="1.6"/><circle cx="9" cy="12" r="1.6"/><circle cx="15" cy="12" r="1.6"/><circle cx="9" cy="18" r="1.6"/><circle cx="15" cy="18" r="1.6"/></svg>',
  star: '<svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor"><path d="M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8-4.3-4.1 5.9-.8z"/></svg>',
  logo: '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"><path d="M3.5 11 12 4l8.5 7"/><path d="M6 9.5V20h12V9.5"/><path d="M12 19.5c0-3 1.4-5 3.6-5.6-.2 3-1.6 5-3.6 5.6zM12 19.5c0-2.4-1.2-4-3-4.5.1 2.4 1.3 4 3 4.5z"/></svg>',
  pin: '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 21s-7-6.5-7-12a7 7 0 0 1 14 0c0 5.5-7 12-7 12z"/><circle cx="12" cy="9" r="2.5"/></svg>',
  rise: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#C0843D" stroke-width="1.6" stroke-linecap="round"><path d="M3 18h18M7 18a5 5 0 0 1 10 0M12 4v4M9.5 6.5 12 4l2.5 2.5"/></svg>',
  set: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#7A6A55" stroke-width="1.6" stroke-linecap="round"><path d="M3 18h18M7 18a5 5 0 0 1 10 0M12 8V4M9.5 5.5 12 8l2.5-2.5"/></svg>',
  moto: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><circle cx="5.5" cy="16.5" r="3"/><circle cx="18.5" cy="16.5" r="3"/><path d="M5.5 16.5 9.5 10h4.5l4.5 6.5M14 10l-1.6-4H15M8 10H6"/></svg>',
  ropa: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"><path d="M9 4 4 6.5l1.8 4 2.2-1V20h8V9.5l2.2 1 1.8-4L15 4c-.6 1.5-1.6 2.3-3 2.3S9.6 5.5 9 4z"/></svg>',
  paseo: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><circle cx="13" cy="4.5" r="1.8"/><path d="M9.5 21l2.3-6.5 2.7 2.6V21M11.8 14.5 11 9.5l-3 2.3V15M11 9.5l3.4.8 1.6 2.7"/></svg>',
  warn: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#2E4458" stroke-width="1.7" stroke-linecap="round"><path d="M12 3 2 20h20z"/><path d="M12 10v4M12 17v.5"/></svg>'
};
const WX_ICON = {
  sol: '<svg width="58" height="58" viewBox="0 0 24 24" fill="none" stroke="#C0843D" stroke-width="1.3" stroke-linecap="round"><circle cx="12" cy="12" r="4.2"/><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4"/></svg>',
  nubes: '<svg width="58" height="58" viewBox="0 0 24 24" fill="none" stroke-width="1.3" stroke-linecap="round"><circle cx="9" cy="9" r="3.2" stroke="#C0843D"/><path d="M9 2.6v1.2M3.9 4.4l.8.8M2.6 9h1.2M14.1 4.4l-.8.8" stroke="#C0843D"/><path d="M8 20h9.5a3.5 3.5 0 0 0 .4-7 5 5 0 0 0-9.6 1.2A3 3 0 0 0 8 20z" stroke="#1E3A2B"/></svg>',
  nublado: '<svg width="58" height="58" viewBox="0 0 24 24" fill="none" stroke="#1E3A2B" stroke-width="1.3" stroke-linecap="round"><path d="M7 19h10.5a4 4 0 0 0 .4-8 5.5 5.5 0 0 0-10.6 1.3A3.4 3.4 0 0 0 7 19z"/></svg>',
  niebla: '<svg width="58" height="58" viewBox="0 0 24 24" fill="none" stroke="#1E3A2B" stroke-width="1.3" stroke-linecap="round"><path d="M7 13h10.5a3.5 3.5 0 0 0 .2-7 5 5 0 0 0-9.4 1.3A3 3 0 0 0 7 13z"/><path d="M4 16.5h16M6 19.5h12" stroke="#8A8A80"/></svg>',
  lluvia: '<svg width="58" height="58" viewBox="0 0 24 24" fill="none" stroke-width="1.3" stroke-linecap="round"><path d="M7 15h10.5a3.5 3.5 0 0 0 .4-7 5 5 0 0 0-9.6 1.2A3 3 0 0 0 7 15z" stroke="#1E3A2B"/><path d="M9 18l-1 2.5M13 18l-1 2.5M17 18l-1 2.5" stroke="#4F7A99"/></svg>',
  nieve: '<svg width="58" height="58" viewBox="0 0 24 24" fill="none" stroke-width="1.3" stroke-linecap="round"><path d="M7 15h10.5a3.5 3.5 0 0 0 .4-7 5 5 0 0 0-9.6 1.2A3 3 0 0 0 7 15z" stroke="#1E3A2B"/><path d="M9 18.5v.1M13 19.5v.1M17 18.5v.1M11 21v.1M15 21v.1" stroke="#4F7A99" stroke-width="2.2"/></svg>',
  tormenta: '<svg width="58" height="58" viewBox="0 0 24 24" fill="none" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"><path d="M7 14h10.5a3.5 3.5 0 0 0 .4-7 5 5 0 0 0-9.6 1.2A3 3 0 0 0 7 14z" stroke="#1E3A2B"/><path d="M12.5 15.5 10.5 19h3l-2 3.5" stroke="#C0843D"/></svg>'
};
function wmo(c) {
  if (c === 0) return ["Despejado", "sol"];
  if (c === 1) return ["Casi despejado", "sol"];
  if (c === 2) return ["Sol y nubes", "nubes"];
  if (c === 3) return ["Nublado", "nublado"];
  if (c === 45 || c === 48) return ["Niebla", "niebla"];
  if (c >= 51 && c <= 57) return ["Llovizna", "lluvia"];
  if (c >= 61 && c <= 67) return [c >= 65 ? "Lluvia fuerte" : "Lluvia", "lluvia"];
  if (c >= 71 && c <= 77) return ["Nieve", "nieve"];
  if (c >= 80 && c <= 82) return ["Chubascos", "lluvia"];
  if (c === 85 || c === 86) return ["Chubascos de nieve", "nieve"];
  if (c >= 95) return ["Tormentas", "tormenta"];
  return ["Variable", "nubes"];
}

/* =========================================================
   Datos: Supabase (los dos móviles) o modo demo local
   ========================================================= */
const cfg = window.APP_CONFIG || {};
const DEMO = new URLSearchParams(location.search).has("demo");
const REMOTE = !DEMO && !!(cfg.SUPABASE_URL && cfg.SUPABASE_ANON_KEY && window.supabase);
const TABLES = ["casa_recetas", "casa_menu", "casa_propuestas", "casa_recibos", "casa_pagos"];
const KEY_OF = { casa_recetas: "recetas", casa_menu: "menu", casa_propuestas: "propuestas", casa_recibos: "recibos", casa_pagos: "pagos" };
let sb = null, uid = null;

const Remote = {
  async q(p) { const { data, error } = await p; if (error) throw error; return data; },
  async init() {
    if (!sb) sb = window.supabase.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_ANON_KEY, { auth: { persistSession: true, autoRefreshToken: true } });
    let { data: { session } } = await sb.auth.getSession();
    if (!session) { const r = await sb.auth.signInAnonymously(); if (r.error) throw r.error; session = r.data.session; }
    uid = session.user.id;
    const m = await this.q(sb.from("members").select("*").eq("user_id", uid).maybeSingle());
    if (!m) return false;
    S.me = { name: m.name, color: m.color }; S.casa = m.list_id; return true;
  },
  async join(code, name, color) {
    const c = code.trim();
    try { await this.q(sb.rpc("join_list", { p_code: c, p_name: name, p_color: color })); }
    catch (e) { if (c === c.toUpperCase()) throw e; await this.q(sb.rpc("join_list", { p_code: c.toUpperCase(), p_name: name, p_color: color })); }
    return this.init();
  },
  async load() {
    const desde = ymd(addDays(today(), -400));
    const [members, recetas, menu, propuestas, recibos, pagos] = await Promise.all([
      this.q(sb.from("members").select("*")),
      this.q(sb.from("casa_recetas").select("*").order("nombre")),
      this.q(sb.from("casa_menu").select("*").gte("fecha", desde)),
      this.q(sb.from("casa_propuestas").select("*")),
      this.q(sb.from("casa_recibos").select("*").order("nombre")),
      this.q(sb.from("casa_pagos").select("*").order("fecha"))
    ]);
    Object.assign(S, { members, recetas, menu, propuestas, recibos, pagos });
  },
  async ins(t, row) { const [r] = await this.q(sb.from(t).insert(row).select()); return r; },
  async insMany(t, rows) { return this.q(sb.from(t).insert(rows).select()); },
  async upd(t, id, p) { await this.q(sb.from(t).update(p).eq("id", id)); },
  async del(t, id) { await this.q(sb.from(t).delete().eq("id", id)); },
  async upsertMenu(rows) { return this.q(sb.from("casa_menu").upsert(rows, { onConflict: "list_id,fecha,momento" }).select()); },
  async delMenu(fecha, momento) { await this.q(sb.from("casa_menu").delete().eq("fecha", fecha).eq("momento", momento)); },
  async claimSeed() {
    const r = await this.q(sb.from("casa_ajustes").upsert({ list_id: S.casa }, { onConflict: "list_id", ignoreDuplicates: true }).select());
    return r.length > 0;
  },
  async claimProp(semana) {
    const { error } = await sb.from("casa_propuestas").insert({ list_id: S.casa, semana });
    if (error) { if (error.code === "23505") return false; throw error; }
    return true;
  },
  async updProp(semana, p) { await this.q(sb.from("casa_propuestas").update(p).eq("semana", semana)); },
  async setMe(name, color) { await this.q(sb.from("members").update({ name, color }).eq("user_id", uid)); S.me = { name, color }; },
  async foto(file) {
    const blob = await shrink(file, 1100, .82);
    const path = `${S.casa}/${uuid()}.jpg`;
    const { error } = await sb.storage.from("mi-casa").upload(path, blob, { contentType: "image/jpeg" });
    if (error) throw error;
    return sb.storage.from("mi-casa").getPublicUrl(path).data.publicUrl;
  },
  subscribe() {
    let t; const reload = () => { clearTimeout(t); t = setTimeout(async () => { if (drag || sheetCur) return reload(); try { await this.load(); render(true); } catch (e) {} }, 300); };
    const ch = sb.channel("mi-casa");
    TABLES.forEach(tb => ch.on("postgres_changes", { event: "*", schema: "public", table: tb }, reload));
    ch.subscribe();
    document.addEventListener("visibilitychange", () => { if (!document.hidden) { reload(); maybePropose(); } });
  }
};

const Local = {
  key: "micasa-demo",
  db: null,
  save() { localStorage.setItem(this.key, JSON.stringify(this.db)); },
  async init() {
    this.db = JSON.parse(localStorage.getItem(this.key) || "null") || { me: null, ajustes: false, casa_recetas: [], casa_menu: [], casa_propuestas: [], casa_recibos: [], casa_pagos: [] };
    uid = "local"; S.casa = "DEMO";
    if (this.db.me) S.me = this.db.me;
    return !!S.me;
  },
  async join(code, name, color) { this.db.me = { name, color }; this.save(); S.me = this.db.me; return true; },
  async load() {
    TABLES.forEach(t => S[KEY_OF[t]] = this.db[t].map(r => ({ ...r })));
    S.members = S.me ? [{ ...S.me, user_id: uid }] : [];
  },
  async ins(t, row) { const r = { id: uuid(), list_id: S.casa, created_at: new Date().toISOString(), ...row }; this.db[t].push(r); this.save(); return { ...r }; },
  async insMany(t, rows) { const out = []; for (const r of rows) out.push(await this.ins(t, r)); return out; },
  async upd(t, id, p) { const r = this.db[t].find(x => x.id === id); if (r) Object.assign(r, p); this.save(); },
  async del(t, id) { this.db[t] = this.db[t].filter(x => x.id !== id); this.save(); },
  async upsertMenu(rows) {
    const out = [];
    for (const row of rows) {
      let r = this.db.casa_menu.find(x => x.fecha === row.fecha && x.momento === row.momento);
      if (r) Object.assign(r, row); else { r = { id: uuid(), list_id: S.casa, ...row }; this.db.casa_menu.push(r); }
      out.push({ ...r });
    }
    this.save(); return out;
  },
  async delMenu(fecha, momento) { this.db.casa_menu = this.db.casa_menu.filter(x => !(x.fecha === fecha && x.momento === momento)); this.save(); },
  async claimSeed() { if (this.db.ajustes) return false; this.db.ajustes = true; this.save(); return true; },
  async claimProp(semana) { if (this.db.casa_propuestas.some(p => p.semana === semana)) return false; this.db.casa_propuestas.push({ list_id: S.casa, semana, revisada: false }); this.save(); return true; },
  async updProp(semana, p) { const r = this.db.casa_propuestas.find(x => x.semana === semana); if (r) Object.assign(r, p); this.save(); },
  async setMe(name, color) { this.db.me = S.me = { name, color }; this.save(); },
  async foto(file) { const b = await shrink(file, 500, .7); return await new Promise(res => { const fr = new FileReader(); fr.onload = () => res(fr.result); fr.readAsDataURL(b); }); },
  subscribe() { document.addEventListener("visibilitychange", () => { if (!document.hidden) { maybePropose(); render(true); } }); }
};
const DB = REMOTE ? Remote : Local;

function shrink(file, max, q) {
  return new Promise((res, rej) => {
    const img = new Image();
    img.onload = () => {
      const k = Math.min(1, max / Math.max(img.width, img.height));
      const c = document.createElement("canvas"); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
      c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
      c.toBlob(b => b ? res(b) : rej(new Error("foto")), "image/jpeg", q);
      URL.revokeObjectURL(img.src);
    };
    img.onerror = rej; img.src = URL.createObjectURL(file);
  });
}

/* ---------- recetas iniciales ---------- */
const SEMILLA = [
  ["Gnocchis con longaniza", "comida", "Pasta y arroz"], ["Arroz con curry", "comida", "Pasta y arroz"],
  ["Ensaladilla de pasta", "comida", "Pasta y arroz"], ["Lasaña de carne", "comida", "Pasta y arroz"],
  ["Lentejas", "comida", "Legumbres"], ["Garbanzos con bacalao", "comida", "Legumbres"],
  ["Ensalada de garbanzos, lentejas o alubias", "comida", "Legumbres"],
  ["Pollo guisado o al horno con patatas", "comida", "Carnes y pescados"], ["Albóndigas con arroz o pasta", "comida", "Carnes y pescados"],
  ["Cremas (calabaza, verduras, pollo o champiñones)", "ambas", "Verduras y cremas"], ["Salteado de verduras con jamoncito", "comida", "Verduras y cremas"],
  ["Huevo al plato con tomate", "cena", "Huevos"], ["Pollo o pescado a la plancha", "cena", "Carnes y pescados"],
  ["Ensalada de quinoa", "cena", "Ensaladas"], ["Ensalada", "cena", "Ensaladas"], ["Verduras", "cena", "Verduras y cremas"],
  ["Fritos", "cena", "Otros"], ["Quesadillas", "cena", "Otros"]
];
async function seedIfNeeded() {
  if (S.recetas.length) { if (REMOTE) await DB.claimSeed().catch(() => {}); return; }
  if (!(await DB.claimSeed())) return;
  const rows = SEMILLA.map(([nombre, momento, tipo]) => ({ list_id: S.casa, nombre, momento, tipo }));
  const ins = await DB.insMany("casa_recetas", rows);
  S.recetas.push(...ins);
}

/* =========================================================
   Comidas: menú, historial y propuesta del viernes
   ========================================================= */
const slotOf = (fecha, momento) => S.menu.find(m => m.fecha === fecha && m.momento === momento);
const receta = id => S.recetas.find(r => r.id === id);
const encaja = (r, momento) => r.momento === momento || r.momento === "ambas";
function slotNombre(s) {
  if (!s) return null;
  if (s.fuera) return "No comemos en casa";
  if (s.receta_id) { const r = receta(s.receta_id); if (r) return r.nombre; }
  return s.texto || null;
}
function stats() {
  const hoy = ymd(today()), last = {}, count = {}, lim = ymd(addDays(today(), -90));
  for (const m of S.menu) {
    if (!m.receta_id || m.fuera || m.fecha > hoy || m.propuesta) continue;
    if (!last[m.receta_id] || m.fecha > last[m.receta_id]) last[m.receta_id] = m.fecha;
    if (m.fecha >= lim) count[m.receta_id] = (count[m.receta_id] || 0) + 1;
  }
  return { last, count };
}
const diasDesde = f => f ? daysBetween(parseD(f), today()) : null;

function temporadaActual() { const m = new Date().getMonth() + 1; return (m >= 5 && m <= 9) ? "verano" : "invierno"; }

/* Plantea un menú para la semana que empieza en `lunes`. Solo rellena huecos vacíos
   o que siguen siendo propuesta. Evita lo comido hace poco, varía los tipos y prima
   lo mejor valorado; con un poco de azar para que no salga siempre igual. */
function plan(lunes, evitar = new Set()) {
  const { last } = stats(), temp = temporadaActual();
  const usados = new Set(), tipoCount = { comida: {}, cena: {} };
  const fijos = [];
  for (let i = 0; i < 7; i++) for (const mom of ["comida", "cena"]) {
    const s = slotOf(ymd(addDays(lunes, i)), mom);
    if (s && !s.propuesta) { fijos.push(s); if (s.receta_id) { usados.add(s.receta_id); const r = receta(s.receta_id); if (r) tipoCount[mom][r.tipo] = (tipoCount[mom][r.tipo] || 0) + 1; } }
  }
  const out = [];
  let prevTipo = { comida: null, cena: null };
  for (let i = 0; i < 7; i++) {
    const fecha = ymd(addDays(lunes, i));
    let tipoDia = null;
    for (const mom of ["comida", "cena"]) {
      const s = slotOf(fecha, mom);
      if (s && !s.propuesta) { const r = receta(s.receta_id); prevTipo[mom] = r ? r.tipo : null; tipoDia = r ? r.tipo : tipoDia; continue; }
      const cands = S.recetas.filter(r => encaja(r, mom) && (r.temporada === "todo" || !r.temporada || r.temporada === temp));
      if (!cands.length) continue;
      let best = null, bestScore = -1e9;
      for (const r of cands) {
        const d = diasDesde(last[r.id]);
        let sc = d == null ? 40 : Math.min(d, 60);
        if (d != null && d < 7) sc -= 50;
        sc += (r.valoracion || 3) * 4;
        sc += Math.random() * 14;
        if (usados.has(r.id)) sc -= 80;
        if (evitar.has(r.id)) sc -= 35;
        const n = tipoCount[mom][r.tipo] || 0;
        sc -= n * 14;
        if (mom === "comida" && r.tipo === "Legumbres" && n < 2) sc += 10;
        if (r.tipo === prevTipo[mom]) sc -= 18;
        if (r.tipo === tipoDia) sc -= 12;
        if (sc > bestScore) { bestScore = sc; best = r; }
      }
      usados.add(best.id); tipoCount[mom][best.tipo] = (tipoCount[mom][best.tipo] || 0) + 1;
      prevTipo[mom] = best.tipo; tipoDia = best.tipo;
      out.push({ list_id: S.casa, fecha, momento: mom, receta_id: best.id, texto: null, fuera: false, propuesta: true, updated_at: new Date().toISOString() });
    }
  }
  return out;
}
async function aplicarPlan(rows) {
  if (!rows.length) return;
  const saved = await DB.upsertMenu(rows);
  for (const r of saved) { const i = S.menu.findIndex(m => m.fecha === r.fecha && m.momento === r.momento); if (i >= 0) S.menu[i] = r; else S.menu.push(r); }
}
const proxLunes = () => ymd(addDays(mondayOf(today()), 7));
function propuestaPendiente() { const p = S.propuestas.find(x => x.semana === proxLunes()); return p && !p.revisada ? p : null; }
async function maybePropose() {
  if (!S.casa || !S.recetas.length) return;
  const now = new Date(), lunes = mondayOf(now);
  const viernes15 = addDays(lunes, 4); viernes15.setHours(15, 0, 0, 0);
  if (now < viernes15) return;
  const semana = proxLunes();
  if (S.propuestas.some(p => p.semana === semana)) return;
  try {
    if (!(await DB.claimProp(semana))) { if (REMOTE) await DB.load(); render(true); return; }
    S.propuestas.push({ list_id: S.casa, semana, revisada: false });
    await aplicarPlan(plan(parseD(semana)));
    render(true);
  } catch (e) { console.warn(e); }
}
async function otraPropuesta() {
  const lunes = parseD(proxLunes());
  const evitar = new Set(S.menu.filter(m => m.propuesta && m.fecha >= proxLunes() && m.fecha < ymd(addDays(lunes, 7))).map(m => m.receta_id));
  await aplicarPlan(plan(lunes, evitar));
  render(true); toast("Nueva propuesta lista");
}
async function aceptarPropuesta() {
  const semana = proxLunes(), fin = ymd(addDays(parseD(semana), 7));
  const rows = S.menu.filter(m => m.propuesta && m.fecha >= semana && m.fecha < fin).map(m => ({ ...m, propuesta: false }));
  if (rows.length) await aplicarPlan(rows.map(({ id, ...r }) => r));
  if (!S.propuestas.some(p => p.semana === semana)) { await DB.claimProp(semana).catch(() => {}); S.propuestas.push({ list_id: S.casa, semana, revisada: false }); }
  await DB.updProp(semana, { revisada: true });
  const p = S.propuestas.find(x => x.semana === semana); if (p) p.revisada = true;
  render(true); toast("Menú de la próxima semana guardado");
}
async function setSlot(fecha, momento, data) {
  await aplicarPlan([{ list_id: S.casa, fecha, momento, receta_id: null, texto: null, fuera: false, ...data, propuesta: false, updated_at: new Date().toISOString() }]);
}
async function clearSlot(fecha, momento) { await DB.delMenu(fecha, momento); S.menu = S.menu.filter(m => !(m.fecha === fecha && m.momento === momento)); }
async function swapSlots(a, b) {
  if (a.f === b.f && a.m === b.m) return;
  const sa = slotOf(a.f, a.m), sb2 = slotOf(b.f, b.m);
  const pick = s => s ? { receta_id: s.receta_id, texto: s.texto, fuera: s.fuera } : null;
  const da = pick(sa), dbb = pick(sb2);
  const rows = [];
  if (da) rows.push({ list_id: S.casa, fecha: b.f, momento: b.m, ...da, propuesta: false, updated_at: new Date().toISOString() });
  if (dbb) rows.push({ list_id: S.casa, fecha: a.f, momento: a.m, ...dbb, propuesta: false, updated_at: new Date().toISOString() });
  if (!dbb) await clearSlot(a.f, a.m);
  if (!da) await clearSlot(b.f, b.m);
  await aplicarPlan(rows);
}

/* =========================================================
   Recibos
   ========================================================= */
function vence(r, y, m) { // ¿se cobra este recibo en el mes m (0-11) del año y?
  if (!r.activo) return false;
  const k = (FRECS[r.frecuencia] || FRECS.mensual)[1];
  if (k === 1) return true;
  const ini = (r.mes_inicio || 1) - 1;
  return ((m - ini) % k + k) % k === 0;
}
const pagosMes = (y, m) => S.pagos.filter(p => { const d = parseD(p.fecha); return d.getFullYear() === y && d.getMonth() === m; }).sort((a, b) => a.fecha.localeCompare(b.fecha));
const totalMes = (y, m) => pagosMes(y, m).reduce((t, p) => t + (+p.importe || 0), 0);
function pendientesMes(y, m) {
  const pag = new Set(pagosMes(y, m).map(p => p.recibo_id).filter(Boolean));
  return S.recibos.filter(r => vence(r, y, m) && !pag.has(r.id)).map(r => {
    const ult = new Date(y, m + 1, 0).getDate();
    return { r, fecha: new Date(y, m, Math.min(r.dia || 1, ult)) };
  }).sort((a, b) => a.fecha - b.fecha);
}
function recibosAviso() {
  const t = today();
  return pendientesMes(t.getFullYear(), t.getMonth()).filter(x => daysBetween(t, x.fecha) <= (x.r.aviso_dias ?? 3));
}

/* =========================================================
   Luz (Red Eléctrica, PVPC) y tiempo (Open-Meteo)
   ========================================================= */
const W = { luz: {}, tiempo: null, sitio: null, geoErr: null, cargando: {} };
async function cargarLuz(fecha) {
  const ck = "micasa-luz-" + fecha;
  const c = JSON.parse(localStorage.getItem(ck) || "null");
  if (c && c.length >= 23) { W.luz[fecha] = c; return; }
  if (W.cargando[ck]) return; W.cargando[ck] = 1;
  try {
    const url = `https://apidatos.ree.es/es/datos/mercados/precios-mercados-tiempo-real?start_date=${fecha}T00:00&end_date=${fecha}T23:59&time_trunc=hour&geo_trunc=electric_system&geo_limit=peninsular&geo_ids=8741`;
    const r = await fetch(url); if (!r.ok) throw new Error(r.status);
    const j = await r.json();
    const inc = (j.included || []).find(x => /pvpc/i.test((x.type || "") + " " + (x.attributes?.title || ""))) || (j.included || [])[0];
    const horas = Array.from({ length: 24 }, () => []);
    for (const v of inc?.attributes?.values || []) {
      const h = parseInt(String(v.datetime).slice(11, 13), 10);
      if (String(v.datetime).slice(0, 10) === fecha && h >= 0 && h < 24) horas[h].push(+v.value);
    }
    const arr = horas.map(a => a.length ? a.reduce((s, x) => s + x, 0) / a.length / 1000 : null);
    if (arr.filter(v => v != null).length < 20) { W.luz[fecha] = "nodata"; return; }
    W.luz[fecha] = arr; localStorage.setItem(ck, JSON.stringify(arr));
    Object.keys(localStorage).filter(k => k.startsWith("micasa-luz-") && k < "micasa-luz-" + ymd(addDays(today(), -3))).forEach(k => localStorage.removeItem(k));
  } catch (e) { W.luz[fecha] = "error"; }
  finally { delete W.cargando[ck]; if (UI.tab === "inicio") renderLuz(); }
}
function pedirUbicacion(forzar) {
  if (!navigator.geolocation) { W.geoErr = "Este móvil no permite la ubicación"; renderTiempo(); return; }
  navigator.geolocation.getCurrentPosition(p => {
    const g = { lat: +p.coords.latitude.toFixed(3), lon: +p.coords.longitude.toFixed(3) };
    localStorage.setItem("micasa-geo", JSON.stringify(g)); W.geoErr = null; cargarTiempo(g, true);
  }, () => { W.geoErr = "Activa la ubicación para ver el tiempo"; if (!W.tiempo) renderTiempo(); },
  { enableHighAccuracy: false, timeout: 10000, maximumAge: forzar ? 0 : 30 * 60 * 1000 });
}
async function cargarTiempo(g, nuevoSitio) {
  try {
    const u = `https://api.open-meteo.com/v1/forecast?latitude=${g.lat}&longitude=${g.lon}&current=temperature_2m,weather_code&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,precipitation_sum,sunrise,sunset,wind_gusts_10m_max&hourly=temperature_2m,weather_code,visibility,precipitation_probability,precipitation,relative_humidity_2m,wind_gusts_10m&timezone=auto&forecast_days=2`;
    const r = await fetch(u); if (!r.ok) throw new Error(r.status);
    W.tiempo = await r.json(); W.tiempo._t = Date.now();
    localStorage.setItem("micasa-tiempo", JSON.stringify(W.tiempo));
  } catch (e) { if (!W.tiempo) W.geoErr = "No se pudo cargar el tiempo"; }
  renderTiempo();
  if (nuevoSitio || !localStorage.getItem("micasa-sitio")) {
    try {
      const r = await fetch(`https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${g.lat}&longitude=${g.lon}&localityLanguage=es`);
      const j = await r.json(); const n = j.city || j.locality || "";
      if (n) { localStorage.setItem("micasa-sitio", n); renderTiempo(); }
    } catch (e) {}
  }
}
function initTiempo() {
  const c = JSON.parse(localStorage.getItem("micasa-tiempo") || "null");
  if (c && c.daily && c.daily.time[0] === ymd(today()) && c.hourly && c.hourly.precipitation_probability) W.tiempo = c;
  const g = JSON.parse(localStorage.getItem("micasa-geo") || "null");
  if (g && (!W.tiempo || Date.now() - W.tiempo._t > 45 * 60 * 1000)) cargarTiempo(g);
  pedirUbicacion(false);
}
/* Consejos prácticos: carretera (moto), tender la ropa y salir a pasear */
function consejosTiempo(t) {
  const now = new Date(), manana = now.getHours() >= 20;
  const f = ymd(manana ? addDays(today(), 1) : today());
  const desde = manana ? 6 : Math.max(now.getHours(), 6);
  const h = t.hourly, H = [];
  for (let i = 0; i < h.time.length; i++) {
    if (!h.time[i].startsWith(f)) continue;
    const hr = +h.time[i].slice(11, 13); if (hr < desde) continue;
    H.push({ hr, code: h.weather_code[i], vis: h.visibility?.[i], prob: h.precipitation_probability?.[i] ?? 0, prec: h.precipitation?.[i] ?? 0, temp: h.temperature_2m[i], hum: h.relative_humidity_2m?.[i] ?? 60, gust: h.wind_gusts_10m?.[i] ?? 0 });
  }
  const nieve = x => (x.code >= 71 && x.code <= 77) || x.code === 85 || x.code === 86;
  const lluvia = x => x.prec >= 0.3 || x.prob >= 60 || (x.code >= 51 && x.code <= 67) || (x.code >= 80 && x.code <= 82) || x.code >= 95;
  const niebla = x => x.code === 45 || x.code === 48 || (x.vis != null && x.vis < 1000);
  const hielo = x => x.temp <= 1 && x.hr <= 10;
  const viento = x => x.gust >= 50;
  const per = hr => hr < 12 ? "por la mañana" : hr < 16 ? "a mediodía" : hr < 21 ? "por la tarde" : "por la noche";
  const cuando = xs => { const p = [...new Set(xs.map(x => per(x.hr)))]; return p.length >= 3 ? "casi todo el día" : p.join(" y "); };
  const out = [];
  // carretera
  const riesgos = [
    [nieve, w => `Nieve ${w}: deja la moto en casa`],
    [hielo, () => "Hielo a primera hora: cuidado con la moto"],
    [niebla, w => `Niebla ${w}: mejor sin moto`],
    [lluvia, w => `Lluvia ${w}: mejor coche que moto`],
    [viento, w => `Viento fuerte ${w}: cuidado con la moto`]
  ].map(([fn, txt]) => { const xs = H.filter(fn); return xs.length ? txt(cuando(xs)) : null; }).filter(Boolean);
  if (riesgos.length) riesgos.slice(0, 2).forEach((m, i) => out.push({ ic: "moto", tono: i ? "warn" : "bad", t: m }));
  else if (H.length) out.push({ ic: "moto", tono: "ok", t: "Carretera sin problemas: buen día para la moto" });
  // tender
  const T = H.filter(x => x.hr >= 9 && x.hr <= 19);
  if (T.length >= 3) {
    let best = null, run = [];
    for (const x of T) { if (!lluvia(x) && !niebla(x) && x.hum < 85) { run.push(x); if (!best || run.length > best.length) best = run.slice(); } else run = []; }
    if (best && best.length >= 3) {
      const fin = best[best.length - 1].hr + 1, luego = H.find(x => x.hr >= fin && lluvia(x));
      out.push({ ic: "ropa", tono: luego ? "warn" : "ok", t: `Tiende de ${best[0].hr} a ${fin} h` + (luego ? (luego.hr <= fin + 1 ? ", antes de que llueva" : ` · llueve a las ${luego.hr} h`) : "") });
    } else {
      const ll = T.filter(lluvia);
      out.push({ ic: "ropa", tono: "bad", t: ll.length ? `No tiendas fuera: lluvia ${cuando(ll)}` : "Mucha humedad: mejor tender dentro" });
    }
  }
  // pasear
  const P = H.filter(x => x.hr >= 9 && x.hr <= 21);
  let bp = null;
  for (let i = 0; i + 1 < P.length; i++) {
    const a = P[i], b = P[i + 1]; if (b.hr !== a.hr + 1 || lluvia(a) || lluvia(b)) continue;
    const tm = (a.temp + b.temp) / 2, sc = -Math.abs(tm - 20) - (a.gust >= 40 ? 4 : 0) - (niebla(a) ? 3 : 0);
    if (!bp || sc > bp.sc) bp = { hr: a.hr, tm, sc };
  }
  if (bp) out.push({ ic: "paseo", tono: "ok", t: `Para pasear: de ${bp.hr} a ${bp.hr + 2} h (${Math.round(bp.tm)}°)` });
  else if (P.length >= 2) out.push({ ic: "paseo", tono: "warn", t: "Para pasear, mejor otro rato: lluvia " + cuando(P.filter(lluvia)) });
  return { manana, out };
}

/* =========================================================
   Navegación: pestañas, pantallas que entran desde la derecha y hojas
   ========================================================= */
const stack = [];
function pushPage(build) {
  const el = document.createElement("div");
  el.className = "page";
  el.innerHTML = '<div class="scroller"><main></main></div>';
  $("#pages").appendChild(el);
  const entry = { el, build };
  stack.push(entry);
  build($("main", el), entry);
  const prev = stack.length > 1 ? stack[stack.length - 2].el : $("#base");
  requestAnimationFrame(() => requestAnimationFrame(() => { el.classList.add("in"); prev.classList.add("behind"); }));
  edgeSwipe(el);
  return entry;
}
function popPage() {
  const e = stack.pop(); if (!e) return;
  const prev = stack.length ? stack[stack.length - 1].el : $("#base");
  e.el.classList.remove("in"); prev.classList.remove("behind");
  setTimeout(() => e.el.remove(), 520);
  if (stack.length) rebuildTop(); else render(true);
}
function rebuildTop() { const e = stack[stack.length - 1]; if (!e) return; const m = $("main", e.el); const st = $(".scroller", e.el).scrollTop; e.build(m, e); $(".scroller", e.el).scrollTop = st; }
function edgeSwipe(el) {
  let x0 = null, y0 = 0, dx = 0, t0 = 0, active = false;
  el.addEventListener("touchstart", e => { const t = e.touches[0]; if (t.clientX > 28) return; x0 = t.clientX; y0 = t.clientY; dx = 0; t0 = Date.now(); active = false; }, { passive: true });
  el.addEventListener("touchmove", e => {
    if (x0 == null) return; const t = e.touches[0]; dx = Math.max(0, t.clientX - x0);
    if (!active) { if (Math.abs(t.clientY - y0) > 12 && dx < 12) { x0 = null; return; } if (dx > 8) active = true; else return; }
    e.preventDefault();
    const prev = stack.length > 1 ? stack[stack.length - 2].el : $("#base");
    el.classList.add("drag"); prev.classList.add("drag");
    const w = innerWidth, p = Math.min(1, dx / w);
    el.style.transform = `translateX(${dx}px)`; prev.style.transform = `translateX(${-26 * (1 - p)}%)`; prev.style.filter = `brightness(${.94 + .06 * p})`;
  }, { passive: false });
  el.addEventListener("touchend", () => {
    if (x0 == null) return; x0 = null; if (!active) return;
    const prev = stack.length > 1 ? stack[stack.length - 2].el : $("#base");
    el.classList.remove("drag"); prev.classList.remove("drag");
    el.style.transform = ""; prev.style.transform = ""; prev.style.filter = "";
    const v = dx / Math.max(1, Date.now() - t0);
    if (dx > innerWidth * .35 || v > .5) popPage();
  });
}
let sheetCur = null;
function openSheet(title, build, opts = {}) {
  closeSheet(true);
  const bd = document.createElement("div"); bd.className = "backdrop";
  const sh = document.createElement("div"); sh.className = "sheet"; sh.setAttribute("role", "dialog"); sh.setAttribute("aria-label", title);
  sh.innerHTML = `<div class="grab"><i></i></div><div class="sh-head"><h2>${esc(title)}</h2><button class="back" data-close aria-label="Cerrar">${ICON.x}</button></div><div class="sh-body"></div>`;
  $("#sheets").append(bd, sh);
  sheetCur = { bd, sh, onClose: opts.onClose };
  bd.onclick = () => closeSheet(); $("[data-close]", sh).onclick = () => closeSheet();
  build($(".sh-body", sh), sh);
  requestAnimationFrame(() => requestAnimationFrame(() => { bd.classList.add("in"); sh.classList.add("in"); }));
  // deslizar hacia abajo para cerrar
  let y0 = null, dy = 0;
  const start = e => { y0 = (e.touches ? e.touches[0] : e).clientY; dy = 0; sh.classList.add("drag"); };
  const move = e => { if (y0 == null) return; dy = Math.max(0, (e.touches ? e.touches[0] : e).clientY - y0); sh.style.transform = `translateY(${dy}px)`; if (e.cancelable) e.preventDefault(); };
  const end = () => { if (y0 == null) return; y0 = null; sh.classList.remove("drag"); sh.style.transform = ""; if (dy > 110) closeSheet(); };
  [$(".grab", sh), $(".sh-head h2", sh)].forEach(h => { h.addEventListener("touchstart", start, { passive: true }); h.addEventListener("touchmove", move, { passive: false }); h.addEventListener("touchend", end); });
  return sh;
}
function closeSheet(instant) {
  if (!sheetCur) return; const { bd, sh, onClose } = sheetCur; sheetCur = null;
  if (document.activeElement) document.activeElement.blur();
  if (instant) { bd.remove(); sh.remove(); } else { bd.classList.remove("in"); sh.classList.remove("in"); setTimeout(() => { bd.remove(); sh.remove(); }, 460); }
  if (onClose) onClose();
}
let toastT;
function toast(t) { const e = $("#toast"); e.textContent = t; e.classList.add("show"); clearTimeout(toastT); toastT = setTimeout(() => e.classList.remove("show"), 2400); }
async function guard(fn) { try { await fn(); } catch (e) { console.error(e); toast("No se pudo guardar. Revisa la conexión."); } }

/* =========================================================
   Render
   ========================================================= */
function goTab(t) {
  if (stack.length) { while (stack.length > 1) { const e = stack.pop(); e.el.remove(); } popPage(); }
  if (UI.tab === t) { $("#scroller").scrollTo({ top: 0, behavior: "smooth" }); return; }
  if (t === "inicio") compraFrase++;
  UI.tab = t; $("#scroller").scrollTop = 0; render();
}
function renderTabbar() {
  const it = [["inicio", "Inicio", ICON.home], ["comidas", "Comidas", ICON.cal], ["recetas", "Recetas", ICON.book], ["recibos", "Recibos", ICON.bill], ["compra", "La compra", ICON.bag]];
  $("#tabbar").innerHTML = it.map(([k, l, i]) => `<button data-tab="${k}" class="${UI.tab === k ? "on" : ""}" ${UI.tab === k ? 'aria-current="page"' : ""}>${i}${l}</button>`).join("");
  $$("#tabbar [data-tab]").forEach(b => b.onclick = () => goTab(b.dataset.tab));
}
function render(keep) {
  if (!S.me) return;
  renderTabbar();
  const v = $("#view");
  const sc = $("#scroller"), st = sc.scrollTop;
  v.className = keep ? "" : "fade";
  ({ inicio: vInicio, comidas: vComidas, recetas: vRecetas, recibos: vRecibos, compra: Compra.vista })[UI.tab](v);
  if (keep) sc.scrollTop = st;
  if (stack.length && keep) rebuildTop();
}

/* ---------- INICIO ---------- */
function saludo() { const h = new Date().getHours(); return h < 6 ? "Buenas noches" : h < 14 ? "Buenos días" : h < 21 ? "Buenas tardes" : "Buenas noches"; }
function fechaLarga(d) { return `${DIAS[d.getDay()]}, ${d.getDate()} de ${MESES[d.getMonth()]}`; }
/* Recordatorio de la compra: la frase cambia cada vez que vuelves a Inicio */
let compraFrase = Math.floor(Math.random() * 5);
function fraseCompra(n) {
  const p = n === 1 ? "1 producto" : `${n} productos`;
  return [`<b>${p}</b> en la lista de la compra`, `<b>Toca hacer la compra:</b> ${p}`, `<b>¿Vas al súper?</b> Hay ${p} apuntados`.replace("1 producto apuntados", "1 producto apuntado"),
    `<b>${p}</b> ${n === 1 ? "espera" : "esperan"} en la lista`, `<b>No te olvides de la compra:</b> ${p}`][compraFrase % 5];
}
function vInicio(v) {
  const t = today(), f = ymd(t);
  const avisos = [];
  const aviso = (tipo, go, ic, txt, accion) => `<button class="aviso ${tipo}" data-go="${go}"><span class="ai">${ic}</span><span class="tx">${txt}</span><span class="go">${accion} →</span></button>`;
  if (propuestaPendiente()) avisos.push(aviso("menu", "prop", ICON.cal, "<b>Menú de la próxima semana listo</b>", "Ver"));
  const n = Compra.pendientes().length;
  if (n) avisos.push(aviso("compra", "compra", ICON.bag, fraseCompra(n), "Abrir"));
  for (const x of recibosAviso()) {
    const d = daysBetween(t, x.fecha);
    const cuando = d < 0 ? `venció el día ${x.fecha.getDate()}` : d === 0 ? "se cobra hoy" : d === 1 ? "se cobra mañana" : `se cobra el día ${x.fecha.getDate()}`;
    avisos.push(aviso("recibo", "recibos", ICON.bill, `<b>${esc(x.r.nombre)}</b> ${cuando}${x.r.importe != null ? " · " + eur(x.r.importe) : ""}`, "Ver"));
  }
  const sc = slotOf(f, "comida"), sce = slotOf(f, "cena");
  const c = slotNombre(sc), ce = slotNombre(sce);
  const rec = x => x && !x.fuera && x.receta_id && receta(x.receta_id) ? x.receta_id : "";
  // Basura: a partir de las 19 h, recordatorio arriba del todo
  const bz = BASURA[(t.getDay() + 6) % 7];
  if (new Date().getHours() >= 19 && bz.cubos) avisos.unshift(aviso("basura", "basura", cubosHtml(bz.cubos, bz.cubos.length > 1 ? 15 : 20), `<b>Esta noche saca:</b> ${bz.t.toLowerCase()}`, "Ver"));
  v.innerHTML = `
    <div class="top"><div class="brand">${ICON.logo}Mi casa</div>
      <button class="avatar" style="background:${esc(S.me.color)}" data-go="ajustes" aria-label="Ajustes">${esc((S.me.name || "?")[0].toUpperCase())}</button></div>
    <h1 class="big">${saludo()}</h1>
    <div class="sub">${fechaLarga(t)}</div>
    <div class="stack">
      ${avisos.join("")}
      <div class="hoy">
        <button data-rec="${rec(sc)}"><div class="label">Hoy comemos</div><div class="n ${c ? "" : "vacio"}">${esc(c || "Sin decidir")}</div></button>
        <button data-rec="${rec(sce)}"><div class="label">Hoy cenamos</div><div class="n ${ce ? "" : "vacio"}">${esc(ce || "Sin decidir")}</div></button>
      </div>
      <section class="card basura" id="basura"></section>
      <section class="card" id="tiempo"></section>
      <section class="card dark" id="luz"></section>
    </div>`;
  $$("[data-go]", v).forEach(b => b.onclick = () => {
    const g = b.dataset.go;
    if (g === "prop") { UI.semana = "prox"; UI.comTab = "agenda"; goTab("comidas"); }
    else if (g === "ajustes") abrirAjustes();
    else if (g === "basura") { const e = $("#basura"); if (e) e.scrollIntoView({ behavior: "smooth", block: "center" }); }
    else goTab(g);
  });
  $$(".hoy [data-rec]", v).forEach(b => b.onclick = () => b.dataset.rec ? fichaReceta(b.dataset.rec) : goTab("comidas"));
  renderBasura(); renderTiempo(); renderLuz();
}

/* ---------- Basura (San Esteban): qué sacar cada noche ---------- */
const CUBO = { O: ["marron", "Orgánico", "Cubo marrón con agujeros"], E: ["blanco", "Envases", "Cubo blanco"], P: ["blanco", "Papel y cartón", "Directo en el cubo blanco"], R: ["blanco", "Restos", "Cubo blanco (viernes)"] };
const BASURA = [ // lunes … domingo
  { c: "L", n: "lunes", cubos: "E", t: "Envases", d: "Cubo blanco" },
  { c: "M", n: "martes", cubos: "O", t: "Orgánico", d: "Cubo marrón con agujeros" },
  { c: "X", n: "miércoles", cubos: "P", t: "Papel y cartón", d: "Directo en el cubo blanco" },
  { c: "J", n: "jueves", cubos: "E", t: "Envases", d: "Cubo blanco" },
  { c: "V", n: "viernes", cubos: "OR", t: "Orgánico y restos", d: "Orgánico al marrón · restos al cubo blanco" },
  { c: "S", n: "sábado", cubos: "", t: "Nada que sacar", d: "Los sábados no hay recogida" },
  { c: "D", n: "domingo", cubos: "O", t: "Orgánico", d: "Cubo marrón con agujeros" }
];
function cuboSvg(l, w) {
  const m = CUBO[l][0] === "marron", h = Math.round(w * 36 / 32);
  const st = m ? "#5E3B22" : "#8C857A", body = m ? "#8A5A3B" : "#FFFFFF", lid = m ? "#7A4E31" : "#FFFFFF", tx = m ? "#F4EFE7" : "#1E3A2B";
  const holes = m ? `<circle cx="11" cy="14.5" r="1.2" fill="#F4EFE7"/><circle cx="16" cy="14.5" r="1.2" fill="#F4EFE7"/><circle cx="21" cy="14.5" r="1.2" fill="#F4EFE7"/>` : "";
  return `<svg width="${w}" height="${h}" viewBox="0 0 32 36" aria-hidden="true"><path d="M12 5V3h8v2" fill="none" stroke="${st}" stroke-width="1.7"/><rect x="3.5" y="5" width="25" height="4.5" rx="1.6" fill="${lid}" stroke="${st}" stroke-width="1.3"/><path d="M6 10.5h20l-1.9 21.6a2 2 0 0 1-2 1.9H9.9a2 2 0 0 1-2-1.9z" fill="${body}" stroke="${st}" stroke-width="1.3"/>${holes}<text x="16" y="${m ? 28.8 : 26.8}" text-anchor="middle" font-family="Inter, sans-serif" font-size="12" font-weight="700" fill="${tx}">${l}</text></svg>`;
}
const NADA_SVG = w => `<svg width="${w}" height="${w}" viewBox="0 0 24 24" fill="none" stroke="#A39B8D" stroke-width="1.7" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/><path d="M6 6l12 12"/></svg>`;
const cubosHtml = (cubos, w) => cubos ? [...cubos].map(l => cuboSvg(l, cubos.length > 1 && w < 20 ? 14 : w)).join("") : NADA_SVG(w < 20 ? 16 : 28);
function renderBasura() {
  const el = $("#basura"); if (!el) return;
  const hoy = (today().getDay() + 6) % 7;
  if (UI.basuraSel == null || UI.basuraDia !== ymd(today())) { UI.basuraSel = hoy; UI.basuraDia = ymd(today()); }
  const s = BASURA[UI.basuraSel];
  el.innerHTML = `<div class="bz-top"><div class="label">Basura · ${UI.basuraSel === hoy ? "esta noche" : "el " + s.n}</div><button class="bz-ver" id="bzVer">Ver cubos →</button></div>
    <div class="bz-main"><div class="bz-ico">${cubosHtml(s.cubos, 28)}</div><div class="bz-tx"><b>${s.t}</b><span>${s.d}</span></div></div>
    <div class="bz-sem">${BASURA.map((d, i) => `<button class="${i === hoy ? "hoy-d" : i === UI.basuraSel ? "sel" : ""}" data-i="${i}" aria-label="${d.n}: ${d.t}"><span>${d.c}</span><i>${cubosHtml(d.cubos, 18)}</i></button>`).join("")}</div>`;
  $$(".bz-sem button", el).forEach(b => b.onclick = () => { UI.basuraSel = +b.dataset.i; renderBasura(); });
  $("#bzVer", el).onclick = () => openSheet("Los cubos", body => {
    body.innerHTML = `<div class="bz-ley">${["O", "E", "P", "R"].map(l => `<div>${cuboSvg(l, 34)}<div><b>${CUBO[l][1]}</b><span>${CUBO[l][2]}</span></div></div>`).join("")}</div>
      <div class="bz-cal">${BASURA.map((d, i) => `<div class="${i === hoy ? "on" : ""}"><span>${cap(d.n)}</span><b>${d.t}</b></div>`).join("")}</div>`;
  });
}
const cap = s => { s = String(s || ""); return s.charAt(0).toUpperCase() + s.slice(1); };
function renderTiempo() {
  const el = $("#tiempo"); if (!el) return;
  const t = W.tiempo;
  if (!t) {
    el.innerHTML = `<div class="label">El tiempo</div><div class="wx-msg">${esc(W.geoErr || "Buscando tu ubicación…")}</div>
      ${W.geoErr ? `<div class="btns"><button class="btn light" id="geo">Usar mi ubicación</button></div>` : ""}`;
    const b = $("#geo", el); if (b) b.onclick = () => pedirUbicacion(true);
    return;
  }
  const { manana, out } = consejosTiempo(t), k = manana ? 1 : 0, d = t.daily;
  const [desc, ic] = wmo(d.weather_code[k]);
  const hh = s => s ? s.slice(11, 16).replace(/^0/, "") : "–";
  el.innerHTML = `<div class="wx-top"><div class="label">${manana ? "El tiempo mañana" : "El tiempo hoy"}</div><span class="wx-place">${esc(localStorage.getItem("micasa-sitio") || "")}</span></div>
    <div class="wx-main"><span class="wx-ic">${WX_ICON[ic]}</span><div class="d"><b>${desc}</b><span>${Math.round(d.temperature_2m_max[k])}° máx · ${Math.round(d.temperature_2m_min[k])}° mín${!manana && t.current ? ` · ahora ${Math.round(t.current.temperature_2m)}°` : ""}</span></div></div>
    ${out.length ? `<ul class="wx-tips">${out.map(c => `<li class="${c.tono}">${ICON[c.ic]}<span>${esc(c.t)}</span></li>`).join("")}</ul>` : ""}
    <div class="wx-sun">${ICON.rise}${hh(d.sunrise[k])}<span class="sep"></span>${ICON.set}${hh(d.sunset[k])}</div>`;
}
function renderLuz() {
  const el = $("#luz"); if (!el) return;
  const hoy = ymd(today()), man = ymd(addDays(today(), 1));
  const f = UI.luzDia === "hoy" ? hoy : man;
  if (W.luz[f] === undefined) cargarLuz(f);
  const d = W.luz[f];
  const head = `<div class="luz-top"><div class="label">Precio de la luz</div>
    <div class="mini-seg"><button data-d="hoy" class="${UI.luzDia === "hoy" ? "on" : ""}">Hoy</button><button data-d="man" class="${UI.luzDia === "man" ? "on" : ""}">Mañana</button></div></div>`;
  let body;
  if (!Array.isArray(d)) {
    const msg = d === undefined ? "Cargando precios…" : d === "nodata" ? (f === man ? "Los precios de mañana se publican sobre las 20:30." : "Aún no hay precios para hoy.") : "No se pudo cargar el precio. Revisa la conexión.";
    body = `<div class="luz-tip">${msg}</div>${d === "error" ? `<div class="btns"><button class="btn light" id="luzRe">Reintentar</button></div>` : ""}`;
  } else {
    const vals = d.filter(v => v != null), ord = vals.slice().sort((a, b) => a - b);
    const t1 = ord[Math.floor(ord.length / 3)], t2 = ord[Math.floor(ord.length * 2 / 3)];
    const media = vals.reduce((s, x) => s + x, 0) / vals.length;
    const nivel = v => v == null ? "" : v < t1 ? "lo" : v >= t2 ? "hi" : "mid";
    const NOMBRE = { lo: "Barata", mid: "Normal", hi: "Cara" };
    const nowH = new Date().getHours(), esHoy = f === hoy;
    const bloque = (desde, hasta, peor) => { let b = null; for (let h = desde; h < hasta; h++) { if (d[h] == null || d[h + 1] == null) continue; const v = (d[h] + d[h + 1]) / 2; if (!b || (peor ? v > b[1] : v < b[1])) b = [h, v]; } return b; };
    const lo = bloque(0, 23, false) || [0, ord[0]], hi = bloque(0, 23, true) || [0, ord[ord.length - 1]], tip = bloque(8, 23, false) || lo;
    const f2 = v => (v * 100).toFixed(1).replace(".", ",");
    const ref = esHoy && d[nowH] != null ? d[nowH] : media, nv = esHoy && d[nowH] != null ? nivel(d[nowH]) : "";
    body = `<div class="lz-now"><div><small>${esHoy && d[nowH] != null ? `Ahora · ${nowH}–${nowH + 1} h` : "Media del día"}</small><b>${f2(ref)} <i>cént/kWh</i></b></div>${nv ? `<span class="lz-chip ${nv}">${NOMBRE[nv]}</span>` : ""}</div>
      <div class="lz-strip" aria-hidden="true">${d.map((v, i) => `<i class="${nivel(v)}${esHoy && i === nowH ? " now" : ""}"></i>`).join("")}</div>
      <div class="lz-axis"><span>0 h</span><span>6 h</span><span>12 h</span><span>18 h</span><span>24 h</span></div>
      <div class="lz-2"><div><i class="dot lo"></i><span>Barata</span><b>${lo[0]}–${lo[0] + 2} h</b></div><div><i class="dot hi"></i><span>Cara</span><b>${hi[0]}–${hi[0] + 2} h</b></div></div>
      <div class="lz-tip">Lavadora o lavavajillas${esHoy ? "" : " mañana"}: <b>de ${tip[0]} a ${tip[0] + 2} h</b></div>`;
  }
  el.innerHTML = head + body + `<div class="luz-src">PVPC · Red Eléctrica</div>`;
  $$("[data-d]", el).forEach(b => b.onclick = () => { UI.luzDia = b.dataset.d; renderLuz(); });
  const re = $("#luzRe", el); if (re) re.onclick = () => { delete W.luz[f]; renderLuz(); };
}

/* ---------- COMIDAS ---------- */
function vComidas(v) {
  v.innerHTML = `
    <div class="top"><h1 class="big" style="margin:0">Comidas</h1><button class="pill light" data-rec>Recetas →</button></div>
    <div class="sub">Vuestra agenda de comidas y cenas</div>
    <div class="seg" style="margin-top:16px"><button data-ct="agenda" class="${UI.comTab === "agenda" ? "on" : ""}">Agenda</button><button data-ct="historial" class="${UI.comTab === "historial" ? "on" : ""}">Historial</button></div>
    <div id="cbody"></div>`;
  $("[data-rec]", v).onclick = () => goTab("recetas");
  $$("[data-ct]", v).forEach(b => b.onclick = () => { UI.comTab = b.dataset.ct; render(); });
  const body = $("#cbody", v);
  UI.comTab === "agenda" ? agenda(body) : historial(body);
}
function agenda(el) {
  const lunes = UI.semana === "esta" ? mondayOf(today()) : addDays(mondayOf(today()), 7);
  const dom = addDays(lunes, 6), hoy = ymd(today());
  const rango = lunes.getMonth() === dom.getMonth() ? `${lunes.getDate()} – ${dom.getDate()} ${MESES[dom.getMonth()]}` : `${lunes.getDate()} ${MESES_C[lunes.getMonth()].toLowerCase()} – ${dom.getDate()} ${MESES_C[dom.getMonth()].toLowerCase()}`;
  const prop = UI.semana === "prox" && (!!propuestaPendiente() || S.menu.some(m => m.propuesta && m.fecha >= ymd(lunes) && m.fecha <= ymd(dom)));
  let html = `<div class="seg" style="margin-top:12px"><button data-w="esta" class="${UI.semana === "esta" ? "on" : ""}">Esta semana</button><button data-w="prox" class="${UI.semana === "prox" ? "on" : ""}">Próxima</button></div>`;
  if (prop) html += `<div class="card dark prop-card" style="margin-top:16px"><div class="label">Propuesta del viernes</div><div class="t">Semana del ${lunes.getDate()} al ${dom.getDate()}</div>
    <p>Hecha con platos que no habéis comido últimamente. Toca un plato para cambiarlo o mantenlo pulsado para moverlo.</p>
    <div class="btns"><button class="btn light" id="pOk">Me vale</button><button class="btn ghost" id="pOtra" style="color:var(--bg);border-color:rgba(244,239,231,.35)">Proponer otro</button></div></div>`;
  else if (UI.semana === "prox" && !S.propuestas.some(p => p.semana === ymd(lunes))) html += `<div class="sub" style="margin:14px 4px 0">El viernes a las 15 h aparecerá aquí una propuesta de menú. <button id="pYa" style="color:var(--green);font-weight:600;font-size:13.5px">Proponer ahora</button></div>`;
  html += `<div class="sec"><span class="label">${rango}</span><small>Mantén pulsado para mover</small></div><div class="stack" style="margin-top:0;gap:10px">`;
  for (let i = 0; i < 7; i++) {
    const d = addDays(lunes, i), f = ymd(d), esHoy = f === hoy;
    html += `<div class="day ${esHoy ? "today" : ""} ${f < hoy ? "past" : ""}"><div class="dn"><small>${DIAS_C[d.getDay()]}</small><b>${d.getDate()}</b>${esHoy ? "<em>HOY</em>" : ""}</div><div class="slots">`;
    for (const mom of ["comida", "cena"]) {
      const s = slotOf(f, mom), n = slotNombre(s), r = s && s.receta_id ? receta(s.receta_id) : null;
      html += `<button class="slot" data-f="${f}" data-m="${mom}">${r && r.foto ? `<span class="th" style="background-image:url('${esc(r.foto)}')"></span>` : ""}
        <span class="main"><small>${mom.toUpperCase()}</small><span class="nm ${!n ? "vacio" : s.fuera ? "fuera" : ""} ${s && s.propuesta ? "prop" : ""}">${esc(n || "+ Añadir")}</span></span>${n ? ICON.handle : ""}</button>`;
    }
    html += `</div></div>`;
  }
  el.innerHTML = html + `</div>`;
  $$("[data-w]", el).forEach(b => b.onclick = () => { UI.semana = b.dataset.w; render(); });
  const ok = $("#pOk", el); if (ok) ok.onclick = () => guard(aceptarPropuesta);
  const ot = $("#pOtra", el); if (ot) ot.onclick = () => guard(otraPropuesta);
  const ya = $("#pYa", el); if (ya) ya.onclick = () => guard(async () => { const s = ymd(lunes); await DB.claimProp(s); if (!S.propuestas.some(p => p.semana === s)) S.propuestas.push({ list_id: S.casa, semana: s, revisada: false }); await aplicarPlan(plan(lunes)); render(true); });
  $$(".slot", el).forEach(s => dragable(s));
}
function slotSheet(f, m) {
  const d = parseD(f), s = slotOf(f, m);
  openSheet(`${DIAS[d.getDay()]} ${d.getDate()} · ${cap(m)}`, (b) => {
    const { last } = stats();
    let q = "";
    const draw = () => {
      const lista = S.recetas.filter(r => encaja(r, m) && (!q || norm(r.nombre).includes(norm(q))));
      const grupos = TIPOS.concat([...new Set(S.recetas.map(r => r.tipo))].filter(t => !TIPOS.includes(t)))
        .map(t => [t, lista.filter(r => r.tipo === t)]).filter(g => g[1].length);
      $("#sl", b).innerHTML = grupos.map(([t, rs]) => `<div class="sec" style="margin-top:14px"><span class="label">${esc(t)}</span></div><div class="group">${rs.map(r => {
        const dd = diasDesde(last[r.id]);
        return `<button class="row" data-r="${r.id}">${r.foto ? `<span class="thumb" style="background-image:url('${esc(r.foto)}')"></span>` : ""}<span class="main"><span class="t">${esc(r.nombre)}</span><span class="m" style="display:block">${dd == null ? "Aún no la habéis hecho" : "Última vez: " + hace(dd).toLowerCase()}</span></span></button>`;
      }).join("")}</div>`).join("") || `<div class="empty">No hay recetas con ese nombre.${q ? ` <button id="libre" style="color:var(--green);font-weight:600">Poner «${esc(q)}» sin receta</button>` : ""}</div>`;
      $$("[data-r]", b).forEach(x => x.onclick = () => guard(async () => { await setSlot(f, m, { receta_id: x.dataset.r }); closeSheet(); render(true); }));
      const lb = $("#libre", b); if (lb) lb.onclick = () => guard(async () => { await setSlot(f, m, { texto: q.trim() }); closeSheet(); render(true); });
    };
    const r = s && s.receta_id ? receta(s.receta_id) : null;
    b.innerHTML = `<div class="search">${ICON.search}<input id="q" placeholder="Buscar o escribir un plato" aria-label="Buscar plato" autocomplete="off"></div>
      <div class="opts" style="margin-top:12px"><button id="fuera">No comemos en casa</button>${r ? `<button id="ver">Ver receta</button>` : ""}${s ? `<button id="quitar">Dejar vacío</button>` : ""}</div>
      <div id="sl"></div>`;
    $("#q", b).oninput = e => { q = e.target.value; draw(); };
    $("#fuera", b).onclick = () => guard(async () => { await setSlot(f, m, { fuera: true }); closeSheet(); render(true); });
    const ver = $("#ver", b); if (ver) ver.onclick = () => { closeSheet(); fichaReceta(r.id); };
    const qu = $("#quitar", b); if (qu) qu.onclick = () => guard(async () => { await clearSlot(f, m); closeSheet(); render(true); });
    draw();
  });
}
const norm = s => String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");

/* arrastrar platos: mantener pulsado y soltar sobre otro hueco (se intercambian) */
let drag = null;
document.addEventListener("touchmove", e => { if (drag && drag.on) e.preventDefault(); }, { passive: false });
function dragable(el) {
  let timer = null, sx = 0, sy = 0;
  const cancel = () => { clearTimeout(timer); timer = null; };
  el.addEventListener("pointerdown", e => {
    if (e.button > 0) return;
    sx = e.clientX; sy = e.clientY;
    const tiene = !!slotOf(el.dataset.f, el.dataset.m);
    if (!tiene) return;
    timer = setTimeout(() => startDrag(el, e.clientX, e.clientY, e.pointerId), 380);
  });
  el.addEventListener("pointermove", e => { if (timer && Math.hypot(e.clientX - sx, e.clientY - sy) > 8) cancel(); });
  el.addEventListener("pointerup", cancel); el.addEventListener("pointercancel", cancel);
  el.addEventListener("contextmenu", e => e.preventDefault());
  el.addEventListener("click", () => { if (drag && drag.justDropped) return; slotSheet(el.dataset.f, el.dataset.m); });
}
function startDrag(el, x, y, pid) {
  if (navigator.vibrate) navigator.vibrate(12);
  const g = document.createElement("div"); g.className = "drag-ghost";
  g.textContent = $(".nm", el).textContent; document.body.appendChild(g);
  el.classList.add("lifted");
  drag = { on: true, el, g, over: null, x, y, raf: 0 };
  const place = () => { g.style.left = (drag.x - 60) + "px"; g.style.top = (drag.y - 26) + "px"; };
  place();
  const sc = $("#scroller");
  const loop = () => {
    if (!drag || !drag.on) return;
    const H = innerHeight; if (drag.y < 90) sc.scrollTop -= 8; else if (drag.y > H - 120) sc.scrollTop += 8;
    drag.raf = requestAnimationFrame(loop);
  };
  drag.raf = requestAnimationFrame(loop);
  const mv = e => {
    drag.x = e.clientX; drag.y = e.clientY; place();
    const t = document.elementFromPoint(e.clientX, e.clientY); const s = t && t.closest(".slot");
    if (drag.over && drag.over !== s) drag.over.classList.remove("over");
    if (s && s !== el) { s.classList.add("over"); drag.over = s; } else drag.over = null;
  };
  const up = async () => {
    document.removeEventListener("pointermove", mv); document.removeEventListener("pointerup", up); document.removeEventListener("pointercancel", up);
    cancelAnimationFrame(drag.raf);
    const tgt = drag.over; g.remove(); el.classList.remove("lifted"); if (tgt) tgt.classList.remove("over");
    drag.on = false; drag.justDropped = true; setTimeout(() => { drag = null; }, 60);
    if (tgt) await guard(async () => { await swapSlots({ f: el.dataset.f, m: el.dataset.m }, { f: tgt.dataset.f, m: tgt.dataset.m }); if (navigator.vibrate) navigator.vibrate(8); render(true); });
  };
  try { el.releasePointerCapture(pid); } catch (e) {}
  document.addEventListener("pointermove", mv); document.addEventListener("pointerup", up); document.addEventListener("pointercancel", up);
}
function historial(el) {
  const lunesHoy = mondayOf(today()), hoyS = ymd(today());
  const { last, count } = stats();
  const top = Object.entries(count).map(([id, n]) => [receta(id), n]).filter(x => x[0]).sort((a, b) => b[1] - a[1]).slice(0, 6);
  const olvidadas = S.recetas.map(r => [r, diasDesde(last[r.id])]).filter(x => x[1] == null || x[1] > 21).sort((a, b) => (b[1] ?? 999) - (a[1] ?? 999)).slice(0, 5);
  let html = `<div class="sec"><span class="label">Lo que más coméis</span><small>últimos 3 meses</small></div>`;
  html += top.length ? `<div class="group">${top.map(([r, n]) => `<button class="row" data-r="${r.id}"><span class="main"><span class="t">${esc(r.nombre)}</span></span><span class="amt">${n} ${n === 1 ? "vez" : "veces"}</span></button>`).join("")}</div>` : `<div class="group"><div class="empty">Cuando paséis unas semanas usando la agenda, aquí veréis lo que más se repite.</div></div>`;
  if (olvidadas.length) html += `<div class="sec"><span class="label">Hace tiempo que no las hacéis</span></div><div class="group">${olvidadas.map(([r, d]) => `<button class="row" data-r="${r.id}"><span class="main"><span class="t">${esc(r.nombre)}</span><span class="m" style="display:block">${d == null ? "Aún no la habéis hecho" : hace(d)}</span></span>${ICON.chev}</button>`).join("")}</div>`;
  for (let w = 1; w <= 8; w++) {
    const lun = addDays(lunesHoy, -7 * w), dom = addDays(lun, 6);
    const dias = []; for (let i = 0; i < 7; i++) { const f = ymd(addDays(lun, i)); const c = slotNombre(slotOf(f, "comida")), ce = slotNombre(slotOf(f, "cena")); if (c || ce) dias.push([addDays(lun, i), c, ce]); }
    if (!dias.length) continue;
    html += `<div class="sec"><span class="label">${lun.getDate()} ${MESES_C[lun.getMonth()]} – ${dom.getDate()} ${MESES_C[dom.getMonth()]}</span></div><div class="group">${dias.map(([d, c, ce]) => `<div class="row"><span style="width:38px;font-size:11px;font-weight:600;letter-spacing:.08em;color:var(--muted)">${DIAS_C[d.getDay()]} ${d.getDate()}</span><span class="main"><span class="t">${esc(c || "—")}</span><span class="m" style="display:block">Cena: ${esc(ce || "—")}</span></span></div>`).join("")}</div>`;
  }
  if (hoyS && !S.menu.some(m => m.fecha < ymd(lunesHoy))) html += `<div class="empty" style="margin-top:10px">Las semanas pasadas irán apareciendo aquí.</div>`;
  el.innerHTML = html;
  $$("[data-r]", el).forEach(b => b.onclick = () => fichaReceta(b.dataset.r));
}

/* ---------- RECETAS ---------- */
function vRecetas(v) {
  v.innerHTML = `
    <div class="top"><h1 class="big" style="margin:0">Recetas</h1><button class="pill" id="nueva">+ Nueva receta</button></div>
    <div class="sub">${S.recetas.length} platos · ordenados por tipo</div>
    <div class="search" style="margin-top:16px">${ICON.search}<input id="rq" placeholder="Buscar receta" aria-label="Buscar receta" value="${esc(UI.recQ)}" autocomplete="off"></div>
    <div class="seg" style="margin-top:12px"><button data-mm="comida" class="${UI.recMom === "comida" ? "on" : ""}">Comidas</button><button data-mm="cena" class="${UI.recMom === "cena" ? "on" : ""}">Cenas</button></div>
    <div id="rl"></div>`;
  $("#nueva", v).onclick = () => editarReceta(null);
  $$("[data-mm]", v).forEach(b => b.onclick = () => { UI.recMom = b.dataset.mm; render(true); });
  $("#rq", v).oninput = e => { UI.recQ = e.target.value; listaRecetas(); };
  listaRecetas();
}
function listaRecetas() {
  const el = $("#rl"); if (!el) return;
  const q = norm(UI.recQ);
  const lista = S.recetas.filter(r => encaja(r, UI.recMom) && (!q || norm(r.nombre).includes(q)));
  const tipos = TIPOS.concat([...new Set(S.recetas.map(r => r.tipo))].filter(t => !TIPOS.includes(t)));
  const html = tipos.map(t => [t, lista.filter(r => r.tipo === t).sort((a, b) => a.nombre.localeCompare(b.nombre, "es"))]).filter(g => g[1].length).map(([t, rs]) =>
    `<div class="sec"><span class="label">${esc(t)}</span><small>${rs.length} ${rs.length === 1 ? "receta" : "recetas"}</small></div><div class="group">${rs.map(r =>
      `<button class="row" data-r="${r.id}">${r.foto ? `<span class="thumb" style="background-image:url('${esc(r.foto)}')"></span>` : ""}<span class="main"><span class="t">${esc(r.nombre)}</span></span>${ICON.chev}</button>`).join("")}</div>`).join("");
  el.innerHTML = html || `<div class="empty">${q ? "No hay recetas con ese nombre." : "Aún no hay recetas aquí."}</div>`;
  $$("[data-r]", el).forEach(b => b.onclick = () => fichaReceta(b.dataset.r));
}
function fichaReceta(id) {
  pushPage((m) => {
    const r = receta(id);
    if (!r) { m.innerHTML = `<div class="top"><button class="back" data-b aria-label="Volver">${ICON.back}</button></div><div class="empty">Esta receta ya no existe.</div>`; $("[data-b]", m).onclick = popPage; return; }
    const { last, count } = stats(), d = diasDesde(last[r.id]);
    const lines = s => String(s || "").split("\n").map(x => x.trim()).filter(Boolean);
    const ing = lines(r.ingredientes), pas = lines(r.pasos);
    const chips = [r.momento === "ambas" ? "Comida y cena" : cap(r.momento), r.tipo, r.tiempo ? `${r.tiempo} min` : "", r.temporada && r.temporada !== "todo" ? cap(r.temporada) : "", r.valoracion ? "★".repeat(r.valoracion) : ""].filter(Boolean);
    m.innerHTML = `
      <div class="top"><button class="back" data-b aria-label="Volver">${ICON.back}</button><button class="pill light" data-e>Editar</button></div>
      ${r.foto ? `<div class="hero-img" style="background-image:url('${esc(r.foto)}')"></div>` : ""}
      <h1 class="big">${esc(r.nombre)}</h1>
      <div class="chips">${chips.map(c => `<span class="chip">${esc(c)}</span>`).join("")}</div>
      <div class="sub" style="margin-top:12px">${d == null ? "Aún no la habéis hecho" : `Última vez: ${hace(d).toLowerCase()}`}${count[r.id] ? ` · ${count[r.id]} ${count[r.id] === 1 ? "vez" : "veces"} en 3 meses` : ""}</div>
      <div class="sec"><span class="label">Ingredientes</span></div>
      <div class="card prose">${ing.length ? `<ul>${ing.map(x => `<li>${esc(x)}</li>`).join("")}</ul>` : `<span class="muted">Sin apuntar todavía.</span>`}</div>
      <div class="sec"><span class="label">Preparación</span></div>
      <div class="card prose">${pas.length ? `<ol>${pas.map(x => `<li>${esc(x)}</li>`).join("")}</ol>` : `<span class="muted">Sin apuntar todavía.</span>`}</div>
      ${r.notas ? `<div class="sec"><span class="label">Notas</span></div><div class="card prose">${esc(r.notas).replace(/\n/g, "<br>")}</div>` : ""}`;
    $("[data-b]", m).onclick = popPage;
    $("[data-e]", m).onclick = () => editarReceta(r.id);
  });
}
function editarReceta(id) {
  const r0 = id ? receta(id) : null;
  const r = r0 ? { ...r0 } : { nombre: "", momento: UI.recMom, tipo: TIPOS[0], ingredientes: "", pasos: "", tiempo: null, temporada: "todo", valoracion: 0, foto: null, notas: "" };
  pushPage((m, entry) => {
    if (entry.drawn) return; entry.drawn = true;
    const tipos = TIPOS.concat([...new Set(S.recetas.map(x => x.tipo))].filter(t => !TIPOS.includes(t)));
    m.innerHTML = `
      <div class="top"><button class="back" data-b aria-label="Volver">${ICON.back}</button><button class="pill" data-s>Guardar</button></div>
      <h1 class="big">${r0 ? "Editar receta" : "Nueva receta"}</h1>
      <div class="f"><span>Foto</span><div class="photo-pick"><span class="thumb" id="ph" style="${r.foto ? `background-image:url('${esc(r.foto)}')` : ""}"></span>
        <label class="pill light" style="cursor:pointer">${r.foto ? "Cambiar" : "Añadir foto"}<input type="file" accept="image/*" id="fi" hidden></label>
        <button class="pill light" id="fq" ${r.foto ? "" : "hidden"}>Quitar</button></div></div>
      <label class="f">Nombre<input id="n" value="${esc(r.nombre)}" placeholder="Ej. Lentejas con chorizo" autocomplete="off"></label>
      <div class="f"><span>¿Para cuándo?</span><div class="opts" id="mo">${[["comida", "Comida"], ["cena", "Cena"], ["ambas", "Las dos"]].map(([k, l]) => `<button data-v="${k}" class="${r.momento === k ? "on" : ""}">${l}</button>`).join("")}</div></div>
      <label class="f">Tipo de plato<input id="ti" list="tipos" value="${esc(r.tipo)}" autocomplete="off"><datalist id="tipos">${tipos.map(t => `<option value="${esc(t)}">`).join("")}</datalist></label>
      <div class="f2"><label class="f">Tiempo (min)<input id="tm" inputmode="numeric" value="${r.tiempo ?? ""}" placeholder="30"></label>
        <div class="f"><span>Temporada</span><div class="opts" id="te">${[["todo", "Todo el año"], ["invierno", "Invierno"], ["verano", "Verano"]].map(([k, l]) => `<button data-v="${k}" class="${r.temporada === k ? "on" : ""}">${l}</button>`).join("")}</div></div></div>
      <div class="f"><span>¿Cuánto os gusta?</span><div class="stars" id="va">${[1, 2, 3, 4, 5].map(i => `<button data-v="${i}" class="${(r.valoracion || 0) >= i ? "on" : ""}" aria-label="${i} estrellas">${ICON.star}</button>`).join("")}</div></div>
      <label class="f">Ingredientes (uno por línea)<textarea id="in" placeholder="300 g de lentejas&#10;1 zanahoria">${esc(r.ingredientes || "")}</textarea></label>
      <label class="f">Preparación (un paso por línea)<textarea id="pa" placeholder="Poner las lentejas en remojo…">${esc(r.pasos || "")}</textarea></label>
      <label class="f">Notas<textarea id="no" style="min-height:70px">${esc(r.notas || "")}</textarea></label>
      <div class="btns"><button class="btn" data-s>Guardar</button></div>
      ${r0 ? `<div class="btns"><button class="btn danger" id="del">Borrar receta</button></div>` : ""}`;
    const pick = (box, key) => $$("button", $(box, m)).forEach(b => b.onclick = () => { r[key] = b.dataset.v; $$("button", $(box, m)).forEach(x => x.classList.toggle("on", x === b)); });
    pick("#mo", "momento"); pick("#te", "temporada");
    $$("#va button", m).forEach(b => b.onclick = () => { const v = +b.dataset.v; r.valoracion = r.valoracion === v ? 0 : v; $$("#va button", m).forEach(x => x.classList.toggle("on", +x.dataset.v <= r.valoracion)); });
    $("#fi", m).onchange = async e => {
      const file = e.target.files[0]; if (!file) return;
      toast("Subiendo foto…");
      try { r.foto = await DB.foto(file); $("#ph", m).style.backgroundImage = `url('${r.foto}')`; $("#fq", m).hidden = false; toast("Foto lista"); } catch (er) { console.error(er); toast("No se pudo subir la foto"); }
    };
    $("#fq", m).onclick = () => { r.foto = null; $("#ph", m).style.backgroundImage = ""; $("#fq", m).hidden = true; };
    $("[data-b]", m).onclick = popPage;
    const save = () => guard(async () => {
      const nombre = $("#n", m).value.trim(); if (!nombre) { toast("Ponle un nombre"); $("#n", m).focus(); return; }
      const row = { nombre, momento: r.momento, tipo: $("#ti", m).value.trim() || "Otros", tiempo: num($("#tm", m).value), temporada: r.temporada, valoracion: r.valoracion || null,
        ingredientes: $("#in", m).value.trim() || null, pasos: $("#pa", m).value.trim() || null, notas: $("#no", m).value.trim() || null, foto: r.foto || null };
      if (r0) { row.updated_at = new Date().toISOString(); await DB.upd("casa_recetas", r0.id, row); Object.assign(r0, row); }
      else { const n = await DB.ins("casa_recetas", { list_id: S.casa, ...row }); S.recetas.push(n); }
      toast("Receta guardada"); popPage();
    });
    $$("[data-s]", m).forEach(b => b.onclick = save);
    const del = $("#del", m);
    if (del) del.onclick = () => { if (!confirm(`¿Borrar «${r0.nombre}»?`)) return; guard(async () => { await DB.del("casa_recetas", r0.id); S.recetas = S.recetas.filter(x => x.id !== r0.id); S.menu.forEach(x => { if (x.receta_id === r0.id) { x.receta_id = null; x.texto = r0.nombre; } }); while (stack.length) { const e = stack.pop(); e.el.remove(); } $("#base").classList.remove("behind"); render(); toast("Receta borrada"); }); };
  });
}

/* ---------- RECIBOS ---------- */
function vRecibos(v) {
  const t = today();
  const years = [...new Set(S.pagos.map(p => +p.fecha.slice(0, 4)).concat([t.getFullYear()]))].sort();
  if (UI.year == null || !years.includes(UI.year)) UI.year = t.getFullYear();
  if (UI.month == null) UI.month = t.getMonth();
  const y = UI.year, mi = UI.month;
  const esActual = y === t.getFullYear() && mi === t.getMonth();
  const tot = Array.from({ length: 12 }, (_, i) => totalMes(y, i));
  const fut = i => y > t.getFullYear() || (y === t.getFullYear() && i > t.getMonth());
  const max = Math.max(1, ...tot);
  const conDatos = tot.map((x, i) => [x, i]).filter(x => x[0] > 0 && !(y === t.getFullYear() && x[1] === t.getMonth()));
  const media = conDatos.length ? conDatos.reduce((s, x) => s + x[0], 0) / conDatos.length : null;
  const prevT = mi > 0 ? tot[mi - 1] : totalMes(y - 1, 11);
  const pend = esActual ? pendientesMes(y, mi) : [];
  const falta = pend.reduce((s, x) => s + (+x.r.importe || 0), 0);
  let dif = "";
  if (esActual) dif = pend.length ? `Mes en curso · faltan ${eur(falta)}` : "Mes en curso · todo pagado";
  else if (prevT > 0 && tot[mi] > 0) { const p = (tot[mi] - prevT) / prevT * 100; dif = `${p >= 0 ? "+" : "−"}${Math.abs(p).toFixed(1).replace(".", ",")}% vs ${MESES[(mi + 11) % 12]}`; }
  const yearSel = years.length > 1 ? `<select class="year" id="yr" aria-label="Año">${years.map(a => `<option ${a === y ? "selected" : ""}>${a}</option>`).join("")}</select>` : `<span class="year">${y}</span>`;
  const pagos = pagosMes(y, mi);
  v.innerHTML = `
    <div class="top"><h1 class="big" style="margin:0">Recibos y gastos</h1></div>
    <div class="sub" style="display:flex;justify-content:space-between;align-items:center">Lo que pagáis cada mes ${yearSel}</div>
    <section class="card" style="margin-top:16px">
      <div style="display:flex;justify-content:space-between;align-items:baseline"><span class="label">Mes a mes</span><small class="muted" style="font-size:12px">${media != null ? "Media " + eur(media).replace(",00", "") : ""}</small></div>
      <div class="chart">${tot.map((x, i) => `<button data-mo="${i}" class="${i === mi ? "on" : ""} ${fut(i) ? "fut" : ""}" aria-label="${cap(MESES[i])}: ${eur(x)}"><span>${x > 0 ? Math.round(x) : ""}</span><i style="height:${Math.round(x / max * 92)}px"></i></button>`).join("")}</div>
      <div class="chart-l">${MESES_C.map((n, i) => `<span class="${i === mi ? "on" : ""}">${n[0]}</span>`).join("")}</div>
    </section>
    <section class="card dark" style="margin-top:14px">
      <div class="label">${MESES[mi].toUpperCase()} ${y} · ${esActual ? "pagado hasta hoy" : "total pagado"}</div>
      <div class="luz-big"><b>${eur(tot[mi])}</b></div>
      <div class="luz-now">${dif}</div>
    </section>
    ${pend.length ? `<div class="sec"><span class="label">Por pagar este mes</span><small>${eur(falta)}</small></div><div class="group">${pend.map(x => `<div class="row"><span class="main"><span class="t">${esc(x.r.nombre)}</span><span class="m" style="display:block">${daysBetween(t, x.fecha) < 0 ? "Venció" : "Vence"} el ${x.fecha.getDate()} de ${MESES[x.fecha.getMonth()]}</span></span><span class="amt">${x.r.importe != null ? eur(x.r.importe) : ""}</span><button class="paybtn" data-pay="${x.r.id}">Pagado</button></div>`).join("")}</div>` : ""}
    <div class="sec"><span class="label">Pagado en ${MESES[mi]}</span><small>${pagos.length} ${pagos.length === 1 ? "pago" : "pagos"}</small></div>
    <div class="group">${pagos.map(p => `<button class="row" data-p="${p.id}"><span class="main"><span class="t">${esc(p.nombre)}</span><span class="m" style="display:block">${parseD(p.fecha).getDate()} de ${MESES[mi]} · ${esc(p.categoria)}</span></span><span class="amt">${eur(p.importe)}</span></button>`).join("")}
      <button class="addrow" id="addPago">+ Añadir gasto en ${MESES[mi]}</button></div>
    <div class="sec"><span class="label">Recibos fijos</span><small>${S.recibos.filter(r => r.activo).length} activos</small></div>
    <div class="group">${S.recibos.map(r => `<button class="row" data-rb="${r.id}" style="${r.activo ? "" : "opacity:.5"}"><span class="main"><span class="t">${esc(r.nombre)}</span><span class="m" style="display:block">${frecTxt(r)}</span></span><span class="amt">${r.importe != null ? eur(r.importe) : ""}</span></button>`).join("")}
      <button class="addrow" id="addRecibo">+ Nuevo recibo fijo</button></div>`;
  const yr = $("#yr", v); if (yr) yr.onchange = () => { UI.year = +yr.value; UI.month = UI.year === t.getFullYear() ? t.getMonth() : 11; render(true); };
  $$("[data-mo]", v).forEach(b => b.onclick = () => { UI.month = +b.dataset.mo; render(true); });
  $$("[data-pay]", v).forEach(b => b.onclick = () => { const r = S.recibos.find(x => x.id === b.dataset.pay); pagoSheet(null, { recibo_id: r.id, nombre: r.nombre, categoria: r.categoria, importe: r.importe, fecha: ymd(t) }); });
  $$("[data-p]", v).forEach(b => b.onclick = () => pagoSheet(S.pagos.find(p => p.id === b.dataset.p)));
  $("#addPago", v).onclick = () => { const d = esActual ? t : new Date(y, mi, 1); pagoSheet(null, { fecha: ymd(d), categoria: "Casa" }); };
  $$("[data-rb]", v).forEach(b => b.onclick = () => reciboSheet(S.recibos.find(r => r.id === b.dataset.rb)));
  $("#addRecibo", v).onclick = () => reciboSheet(null);
}
function frecTxt(r) {
  const f = (FRECS[r.frecuencia] || FRECS.mensual)[0];
  if (r.frecuencia === "mensual") return `${f}${r.dia ? ` · día ${r.dia}` : ""} · ${r.categoria}`;
  if (r.frecuencia === "anual") return `${f} · ${r.dia ? r.dia + " de " : ""}${MESES[(r.mes_inicio || 1) - 1]} · ${r.categoria}`;
  return `${f}${r.dia ? ` · día ${r.dia}` : ""} · desde ${MESES[(r.mes_inicio || 1) - 1]} · ${r.categoria}`;
}
function catField(val) {
  return `<label class="f">Categoría<input id="ca" list="cats" value="${esc(val || "Casa")}" autocomplete="off"><datalist id="cats">${[...new Set(CATS.concat(S.recibos.map(r => r.categoria), S.pagos.map(p => p.categoria)))].map(c => `<option value="${esc(c)}">`).join("")}</datalist></label>`;
}
function pagoSheet(p, pre = {}) {
  const d = p || pre;
  openSheet(p ? "Editar pago" : pre.recibo_id ? "Marcar como pagado" : "Nuevo gasto", b => {
    b.innerHTML = `
      <label class="f">Concepto<input id="n" value="${esc(d.nombre || "")}" placeholder="Ej. Luz, reparación lavadora" autocomplete="off"></label>
      <div class="f2"><label class="f">Importe (€)<input id="im" inputmode="decimal" value="${d.importe != null ? String(d.importe).replace(".", ",") : ""}" placeholder="0,00"></label>
        <label class="f">Fecha<input id="fe" type="date" value="${esc(d.fecha || ymd(today()))}"></label></div>
      ${catField(d.categoria)}
      <label class="f">Notas<input id="no" value="${esc(d.notas || "")}" autocomplete="off"></label>
      <div class="btns">${p ? `<button class="btn danger" id="del" style="width:auto;padding:0 18px">Borrar</button>` : ""}<button class="btn" id="ok">Guardar</button></div>`;
    $("#ok", b).onclick = () => guard(async () => {
      const nombre = $("#n", b).value.trim(), importe = num($("#im", b).value), fecha = $("#fe", b).value;
      if (!nombre || importe == null || !fecha) { toast("Falta el concepto, el importe o la fecha"); return; }
      const row = { nombre, importe, fecha, categoria: $("#ca", b).value.trim() || "Otros", notas: $("#no", b).value.trim() || null };
      if (p) { await DB.upd("casa_pagos", p.id, row); Object.assign(p, row); }
      else { const n = await DB.ins("casa_pagos", { list_id: S.casa, recibo_id: pre.recibo_id || null, ...row }); S.pagos.push(n); }
      const fd = parseD(fecha); UI.year = fd.getFullYear(); UI.month = fd.getMonth();
      closeSheet(); render(true); toast("Guardado");
    });
    const del = $("#del", b); if (del) del.onclick = () => guard(async () => { await DB.del("casa_pagos", p.id); S.pagos = S.pagos.filter(x => x.id !== p.id); closeSheet(); render(true); toast("Pago borrado"); });
  });
}
function reciboSheet(r) {
  const d = r ? { ...r } : { nombre: "", categoria: "Casa", importe: null, frecuencia: "mensual", dia: null, mes_inicio: new Date().getMonth() + 1, aviso_dias: 3, notas: "", activo: true };
  openSheet(r ? "Editar recibo" : "Nuevo recibo fijo", b => {
    b.innerHTML = `
      <label class="f">Nombre<input id="n" value="${esc(d.nombre)}" placeholder="Ej. Luz, Agua, Seguro hogar" autocomplete="off"></label>
      <div class="f2"><label class="f">Importe aprox. (€)<input id="im" inputmode="decimal" value="${d.importe != null ? String(d.importe).replace(".", ",") : ""}" placeholder="0,00"></label>${catField(d.categoria)}</div>
      <div class="f"><span>Frecuencia</span><div class="opts" id="fr">${Object.entries(FRECS).map(([k, [l]]) => `<button data-v="${k}" class="${d.frecuencia === k ? "on" : ""}">${l}</button>`).join("")}</div></div>
      <div class="f2"><label class="f">Día de cargo<input id="di" inputmode="numeric" value="${d.dia ?? ""}" placeholder="5"></label>
        <label class="f" id="miw">Primer mes de cobro<select id="mi">${MESES.map((m, i) => `<option value="${i + 1}" ${d.mes_inicio === i + 1 ? "selected" : ""}>${cap(m)}</option>`).join("")}</select></label></div>
      <label class="f">Avisar en el inicio (días antes)<input id="av" inputmode="numeric" value="${d.aviso_dias ?? 3}"></label>
      <label class="f">Notas<input id="no" value="${esc(d.notas || "")}" placeholder="Compañía, nº de contrato, cuenta…" autocomplete="off"></label>
      ${r ? `<div class="f"><span>Estado</span><div class="opts" id="ac"><button data-v="1" class="${d.activo ? "on" : ""}">Activo</button><button data-v="0" class="${d.activo ? "" : "on"}">Ya no lo pagamos</button></div></div>` : ""}
      <div class="btns">${r ? `<button class="btn danger" id="del" style="width:auto;padding:0 18px">Borrar</button>` : ""}<button class="btn" id="ok">Guardar</button></div>`;
    const showMi = () => { $("#miw", b).style.visibility = d.frecuencia === "mensual" ? "hidden" : "visible"; };
    $$("#fr button", b).forEach(x => x.onclick = () => { d.frecuencia = x.dataset.v; $$("#fr button", b).forEach(y => y.classList.toggle("on", y === x)); showMi(); });
    $$("#ac button", b).forEach(x => x.onclick = () => { d.activo = x.dataset.v === "1"; $$("#ac button", b).forEach(y => y.classList.toggle("on", y === x)); });
    showMi();
    $("#ok", b).onclick = () => guard(async () => {
      const nombre = $("#n", b).value.trim(); if (!nombre) { toast("Ponle un nombre"); return; }
      const dia = num($("#di", b).value);
      const row = { nombre, importe: num($("#im", b).value), categoria: $("#ca", b).value.trim() || "Otros", frecuencia: d.frecuencia,
        dia: dia ? Math.min(31, Math.max(1, Math.round(dia))) : null, mes_inicio: +$("#mi", b).value, aviso_dias: Math.max(0, Math.round(num($("#av", b).value) ?? 3)),
        notas: $("#no", b).value.trim() || null, activo: d.activo };
      if (r) { await DB.upd("casa_recibos", r.id, row); Object.assign(r, row); }
      else { const n = await DB.ins("casa_recibos", { list_id: S.casa, ...row }); S.recibos.push(n); }
      closeSheet(); render(true); toast("Recibo guardado");
    });
    const del = $("#del", b); if (del) del.onclick = () => { if (!confirm(`¿Borrar el recibo «${r.nombre}»? Los pagos ya apuntados se mantienen.`)) return; guard(async () => { await DB.del("casa_recibos", r.id); S.recibos = S.recibos.filter(x => x.id !== r.id); closeSheet(); render(true); }); };
  });
}

/* ---------- AJUSTES ---------- */
function abrirAjustes() {
  let color = S.me.color || COLORS[0];
  openSheet("Ajustes", b => {
    b.innerHTML = `
      <label class="f">Tu nombre<input id="n" value="${esc(S.me.name)}" autocomplete="off"></label>
      <div class="f"><span>Tu color</span><div class="colors">${COLORS.map(c => `<button data-c="${c}" class="${c === color ? "on" : ""}" style="background:${c}" aria-label="Color"></button>`).join("")}</div></div>
      ${REMOTE ? `<div class="f"><span>Código de casa (el mismo que en La compra)</span><span class="code">${esc(S.casa)}</span></div>` : `<div class="f"><span>Modo demostración: los datos solo se guardan en este móvil.</span></div>`}
      <div class="f"><span>En casa: ${esc(S.members.map(m => m.name).join(", "))}</span></div>
      <label class="f">Código postal de la compra (zona de precios)<input id="cp" inputmode="numeric" maxlength="5" value="${esc(Compra.postal() || "")}"></label>
      <div class="btns"><button class="btn ghost" id="geo">Actualizar mi ubicación</button></div>
      <div class="btns"><button class="btn" id="ok">Guardar</button></div>`;
    $$("[data-c]", b).forEach(x => x.onclick = () => { color = x.dataset.c; $$("[data-c]", b).forEach(y => y.classList.toggle("on", y === x)); });
    $("#geo", b).onclick = () => { localStorage.removeItem("micasa-sitio"); pedirUbicacion(true); toast("Buscando ubicación…"); };
    $("#ok", b).onclick = () => guard(async () => { const n = $("#n", b).value.trim(); if (!n) return; await DB.setMe(n, color); const mm = S.members.find(m => m.user_id === uid); if (mm) { mm.name = n; mm.color = color; } await Compra.setPostal($("#cp", b).value.trim()); closeSheet(); render(true); toast("Guardado"); });
  });
}

/* ---------- ENTRADA ---------- */
function onboarding(err) {
  $("#tabbar").style.display = "none";
  let color = COLORS[0];
  $("#view").innerHTML = `<div class="onb">
    <div class="brand" style="margin-bottom:28px">${ICON.logo}Mi casa</div>
    <h1>Vuestra casa,<br>en un sitio.</h1>
    <p class="lead">Comidas, recetas, recibos, la luz y el tiempo. Entra con el mismo código de casa que usáis en La compra.</p>
    <div class="card">
      <label class="f" style="margin-top:0">Tu nombre<input id="n" autocomplete="given-name"></label>
      <div class="f"><span>Tu color</span><div class="colors">${COLORS.map(c => `<button data-c="${c}" class="${c === color ? "on" : ""}" style="background:${c}" aria-label="Color"></button>`).join("")}</div></div>
      <label class="f">Código de casa<input id="c" autocapitalize="characters" autocomplete="off" placeholder="Lo tienes en La compra → Ajustes"></label>
      ${err ? `<p style="color:var(--red);font-size:13px;margin-top:10px">${esc(err)}</p>` : ""}
      <div class="btns"><button class="btn" id="go">Entrar</button></div>
    </div></div>`;
  $$("[data-c]").forEach(x => x.onclick = () => { color = x.dataset.c; $$("[data-c]").forEach(y => y.classList.toggle("on", y === x)); });
  $("#go").onclick = async () => {
    const n = $("#n").value.trim(), c = $("#c").value.trim();
    if (!n || (REMOTE && !c)) { toast("Escribe tu nombre y el código de casa"); return; }
    $("#go").disabled = true; $("#go").textContent = "Entrando…";
    try { const ok = await DB.join(c, n, color); if (!ok) throw new Error("no"); await arrancar(); }
    catch (e) { console.error(e); onboarding("Ese código no existe. Revísalo en La compra → Ajustes."); }
  };
}

/* ---------- ARRANQUE ---------- */
async function arrancar() {
  $("#tabbar").style.display = "";
  await DB.load();
  await seedIfNeeded();
  render();
  try { await Compra.cargar(); render(true); } catch (e) { console.warn(e); }
  DB.subscribe();
  Compra.subscribe();
  initTiempo();
  maybePropose();
  setInterval(() => { maybePropose(); if (UI.tab === "inicio" && !stack.length && !sheetCur && !drag) render(true); }, 5 * 60 * 1000);
}
(async function () {
  try {
    const dentro = await DB.init();
    if (!dentro) return onboarding();
    await arrancar();
  } catch (e) {
    console.error(e);
    $("#view").innerHTML = `<div class="onb"><h1>Sin conexión</h1><p class="lead">No se pudo conectar. Comprueba internet y vuelve a abrir la app.</p><button class="btn" onclick="location.reload()">Reintentar</button></div>`;
  }
})();
