"use strict";
/* =========================================================
   La compra, integrada en Mi casa.
   La lógica de productos, precios y secciones es la misma que la app
   «La compra» y usa sus mismas tablas: no cambia ningún dato.
   ========================================================= */
const Compra = (() => {
const STORES=["Mercadona","Lidl"];
const COLORS=["#1F4A3A","#C07A5A","#7C8F6A","#8C7BA8","#C9A54E","#4F7A99"];
const STORE_COLOR={Mercadona:"var(--merc)",Lidl:"var(--lidl)",Otro:"var(--otro)"};
const EXTRA_COLORS=["#B07D4F","#7C8F6A","#8C7BA8","#4F7A99","#B5656B","#9A8C4E"];
const storeColor=s=>STORE_COLOR[s]||EXTRA_COLORS[[...s].reduce((a,c)=>a+c.charCodeAt(0),0)%EXTRA_COLORS.length];
const shortStore=s=>s==="Mercadona"?"Merc.":s;
const $=s=>document.querySelector(s);
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const eur=n=>n==null?"–":n.toFixed(2).replace(".",",")+" €";
const num=n=>String(+(+n).toFixed(3)).replace(".",",");
const cap=s=>s?s[0].toUpperCase()+s.slice(1):s;
const uuid=()=>crypto.randomUUID?crypto.randomUUID():Date.now().toString(36)+Math.random().toString(36).slice(2);
const monthKey=d=>{d=new Date(d);return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")};
const MONTHS=["enero","febrero","marzo","abril","mayo","junio","julio","agosto","septiembre","octubre","noviembre","diciembre"];
const monthName=k=>{const [y,m]=k.split("-");return cap(MONTHS[+m-1])+" "+y};
function toast(t,undo){const e=$("#toast");e.textContent=t;e.onclick=null;e.classList.toggle("act",!!undo);
  if(undo){const u=document.createElement("u");u.textContent="Deshacer";e.appendChild(u);e.onclick=()=>{e.classList.remove("show","act");e.onclick=null;undo()}}
  e.classList.add("show");clearTimeout(e._t);e._t=setTimeout(()=>{e.classList.remove("show","act");e.onclick=null},undo?4500:2600)}

/* ============ Productos y cantidades ============ */
const norm=s=>s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g,"").replace(/[^a-z0-9ñ ]/g," ").replace(/\s+/g," ").trim();
const stemW=w=>w.length>3&&/[lnrdzj]es$/.test(w)?w.slice(0,-2):(w.length>2&&w.endsWith("s")?w.slice(0,-1):w);
const stem=s=>norm(s).split(" ").map(stemW).join(" ");
// Para reconocer productos: trata igual singular y plural (chicle/chicles, nuez/nueces, limón/limones)
const mstemW=w=>{if(w.length<=3)return w;if(w.endsWith("s"))w=w.slice(0,-1);if(w.length>3&&w.endsWith("ce"))return w.slice(0,-2)+"z";if(w.length>3&&/[lnrdzj]e$/.test(w))return w.slice(0,-1);return w};
const mstem=s=>norm(s).split(" ").map(mstemW).join(" ");
const REF_INDEX=[];
for(const [k,v] of Object.entries(window.PRECIOS_REF||{})){
  const ref={key:k,desc:v[0],unit:v[1],def:v[2],price:{Mercadona:v[3],Lidl:v[4]},pack:v[6]||null};
  [k,...(v[5]||[])].forEach(a=>REF_INDEX.push({s:mstem(a),ref}));
}
REF_INDEX.sort((a,b)=>b.s.length-a.s.length);
const refCache={};
function findRef(name){
  const s=mstem(name); if(s in refCache) return refCache[s];
  let r=null;
  for(const e of REF_INDEX){ if(s===e.s||(" "+s+" ").includes(" "+e.s+" ")){r=e.ref;break} }
  return refCache[s]=r;
}
/* Reconocer nombres parecidos ("spray plancha" ≈ "spray planchado fácil") */
const STOP=new Set(["de","del","la","el","los","las","con","para","en","y","al"]);
const words=s=>mstem(s).split(" ").filter(w=>w&&!STOP.has(w));
function lev(a,b){if(Math.abs(a.length-b.length)>1)return 2;const d=[...Array(b.length+1).keys()];
  for(let i=1;i<=a.length;i++){let prev=d[0];d[0]=i;for(let j=1;j<=b.length;j++){const t=d[j];d[j]=Math.min(d[j]+1,d[j-1]+1,prev+(a[i-1]===b[j-1]?0:1));prev=t}}return d[b.length]}
const wordMatch=(a,b)=>a===b||(Math.min(a.length,b.length)>=4&&(a.startsWith(b)||b.startsWith(a)))||(a.length>=5&&b.length>=5&&lev(a,b)<=1);
function similarity(qa,ka){
  if(!qa.length||!ka.length||!wordMatch(qa[0],ka[0]))return 0;         // la primera palabra (el producto) tiene que coincidir
  const [sh,lo]=qa.length<=ka.length?[qa,ka]:[ka,qa];
  if(!sh.every(w=>lo.some(x=>wordMatch(w,x))))return 0;
  return sh.length/lo.length;
}
// Productos propios ya conocidos (con precio o sección guardados) → clave
function knownKeys(){
  const set=new Set();
  S.prices.forEach(p=>{const k=String(p.product_key);set.add(k.startsWith("__sec:")?k.slice(6):k)});
  S.purchases.forEach(p=>{if(!findRef(p.name))set.add(stem(p.name))});
  return [...set].filter(k=>!window.PRECIOS_REF[k]);
}
const keyCache={};
function productKey(name){
  const r=findRef(name);if(r)return r.key;
  const k=stem(name),known=knownKeys();
  if(known.includes(k))return k;
  const ck=k+"|"+known.length;if(ck in keyCache)return keyCache[ck];
  const qa=words(name);let best=null,score=0.5;
  known.forEach(x=>{const sc=similarity(qa,words(x));if(sc>score){score=sc;best=x}});
  return keyCache[ck]=best||k;
}
// Nombre bonito para una clave (el último nombre con que se compró, si lo hay)
function displayName(key){const p=S.purchases.find(p=>productKey(p.name)===key&&stem(p.name)===key);return cap(p?p.name:key)}

/* Secciones del súper */
const SECTIONS=(window.SECCIONES||[]).map(x=>x[0]).concat("Otros");
const SEC_BY_KEY={},SEC_WORDS=[];
// Cada palabra tiene su sección y su posición de estantería (rank) dentro de ella
(window.SECCIONES||[]).forEach(([sec,list])=>list.forEach((w,rank)=>{
  if(window.PRECIOS_REF[w]&&!SEC_BY_KEY[w])SEC_BY_KEY[w]={sec,rank};
  SEC_WORDS.push({s:mstem(w),sec,rank});
}));
SEC_WORDS.sort((a,b)=>b.s.length-a.s.length);
const secCache={};
const SEC_PREFIX="__sec:";
function sectionOverride(name){
  const k=SEC_PREFIX+productKey(name);let best=null;
  S.prices.forEach(p=>{if(p.product_key===k&&SECTIONS.includes(p.store)&&(!best||+p.value>+best.value))best=p});
  return best?best.store:null;
}
// Sección y posición en la estantería → {sec, rank}
function naturalPlace(name){
  const s=mstem(name);if(s in secCache)return secCache[s];
  const pad=" "+s+" ",cands=[];
  // en español el producto principal va delante ("salsa de tomate" → salsa): gana la coincidencia más temprana y, a igualdad, la más larga
  for(const e of REF_INDEX){const i=pad.indexOf(" "+e.s+" ");const k=SEC_BY_KEY[e.ref.key];if(i>=0&&k)cands.push({i,l:e.s.length,sec:k.sec,rank:k.rank})}
  for(const w of SEC_WORDS){const i=pad.indexOf(" "+w.s+" ");if(i>=0)cands.push({i,l:w.s.length,sec:w.sec,rank:w.rank})}
  cands.sort((x,y)=>x.i-y.i||y.l-x.l);
  return secCache[s]=cands[0]?{sec:cands[0].sec,rank:cands[0].rank}:{sec:"Otros",rank:9999};
}
function placeOf(name){
  const n=naturalPlace(name),o=sectionOverride(name);
  if(!o||o===n.sec)return n;
  // sección elegida a mano: busca su sitio dentro de esa sección si alguna palabra encaja
  const pad=" "+mstem(name)+" ",w=SEC_WORDS.filter(w=>w.sec===o&&pad.includes(" "+w.s+" ")).sort((a,b)=>b.s.length-a.s.length)[0];
  return {sec:o,rank:w?w.rank:9999};
}
const sectionOf=name=>placeOf(name).sec;

const UNITS={kg:"kg",kilo:"kg",kilos:"kg",k:"kg",g:"g",gr:"g",grs:"g",gramos:"g",l:"l",litro:"l",litros:"l",lt:"l",ml:"ml",cl:"cl",
  ud:"ud",uds:"ud",u:"ud",unidad:"ud",unidades:"ud",docena:"docena",docenas:"docena",
  paquete:"paquete",paquetes:"paquete",paq:"paquete",lata:"lata",latas:"lata",bote:"bote",botes:"bote",bolsa:"bolsa",bolsas:"bolsa",botella:"botella",botellas:"botella",pack:"pack",packs:"pack"};
const NUMRE="(\\d+(?:[.,]\\d+)?)";
function parseInput(str){
  str=str.trim().replace(/\s+/g," ");
  let m=str.match(new RegExp("^(.*?)\\s*"+NUMRE+"\\s*([a-zA-Zñ]+)?\\.?$"));
  if(m&&m[1]){const u=m[3]?UNITS[m[3].toLowerCase()]:"ud";if(u) return {name:m[1].replace(/\s+de$/,""),qty:+m[2].replace(",","."),unit:u};}
  m=str.match(new RegExp("^"+NUMRE+"\\s*([a-zA-Zñ]+)?\\s+(?:de\\s+)?(.+)$"));
  if(m){const u=m[2]?UNITS[m[2].toLowerCase()]:null;
    if(u) return {name:m[3],qty:+m[1].replace(",","."),unit:u};
    return {name:(m[2]?m[2]+" ":"")+m[3],qty:+m[1].replace(",","."),unit:"ud"};}
  return {name:str,qty:null,unit:null};
}
function qtyLabel(it){
  if(it.qty==null) return "";
  const u=it.unit||"ud";
  const plural={ud:"uds",docena:"docenas",paquete:"paquetes",lata:"latas",bote:"botes",bolsa:"bolsas",botella:"botellas",pack:"packs"};
  const lbl=u==="l"?"L":it.qty===1?(u==="ud"?"ud":u):(plural[u]||u);
  return num(it.qty)+" "+lbl;
}
// Convierte la cantidad a {t:'kg'|'l'|'ud', n}
function baseQty(it){
  if(it.qty==null) return null;
  const q=+it.qty,u=it.unit||"ud";
  if(u==="kg")return{t:"kg",n:q}; if(u==="g")return{t:"kg",n:q/1000};
  if(u==="l")return{t:"l",n:q}; if(u==="ml")return{t:"l",n:q/1000}; if(u==="cl")return{t:"l",n:q/100};
  if(u==="docena")return{t:"ud",n:q*12,dozen:true};
  return{t:"ud",n:q,generic:u==="ud"};
}
// Cantidad equivalente en la unidad T (o null si no se puede convertir)
function qtyIn(it,T,ref){
  const b=baseQty(it);
  if(!b) return ref&&ref.unit===T?ref.def:(T==="ud"?1:null);
  if(b.t===T){
    if(T==="ud"&&ref&&ref.pack&&(b.generic||b.dozen)) return Math.max(1,Math.ceil(b.n/ref.pack));
    return b.n;
  }
  if(T==="ud") return 1;
  if(b.generic&&ref&&ref.unit===T&&T==="l") return b.n*ref.def; // "leche 6" = 6 briks
  return null;
}
// Precio estimado de un producto en un súper → {v, src} o null
// Firma de cantidad para recordar el precio exacto pagado: "=1 kg", "=6 ud", "=" (sin cantidad)
const exactSig=it=>"="+(it.qty==null?"":num(it.qty)+" "+(it.unit||"ud"));
function estimate(it,store){
  const ref=findRef(it.name), key=productKey(it.name);
  const all=S.prices.filter(p=>p.product_key===key&&p.store===store);
  const ex=all.find(p=>p.unit===exactSig(it));
  if(ex) return {v:+ex.value,src:"real",exact:true};
  const learned=all.filter(p=>!String(p.unit).startsWith("="));
  const b=baseQty(it);
  const order=[];
  if(b) order.push(...learned.filter(p=>p.unit===b.t));
  else if(ref) order.push(...learned.filter(p=>p.unit===ref.unit));
  for(const p of order){const q=qtyIn(it,p.unit,ref); if(q!=null) return {v:p.value*q,src:"real"}}
  if(ref&&ref.price[store]!=null){const q=qtyIn(it,ref.unit,ref); if(q!=null) return {v:ref.price[store]*q,src:"ref"}}
  for(const p of learned){const q=qtyIn(it,p.unit,ref); if(q!=null) return {v:p.value*q,src:"real"}}
  return null;
}
// Súper extra (además de Mercadona y Lidl) donde se ha comprado este producto
function extraStoresFor(it){const key=productKey(it.name);return [...new Set(S.prices.filter(p=>p.product_key===key&&!STORES.includes(p.store)&&p.store!=="Otro").map(p=>p.store))]}
// Todos los súper usados alguna vez
function knownStores(){const set=new Set();S.prices.forEach(p=>{if(!String(p.product_key).startsWith(SEC_PREFIX))set.add(p.store)});S.purchases.forEach(p=>p.store&&set.add(p.store));S.monthly.forEach(m=>set.add(m.store));
  return [...set].filter(x=>x&&!STORES.includes(x)&&x!=="Otro").sort()}
// Precio unitario a guardar a partir de un precio pagado
function unitPriceFrom(it,price){
  const ref=findRef(it.name), b=baseQty(it);
  if(b){const q=qtyIn(it,b.t,ref);return {unit:b.t,value:price/(q||1)}}
  if(ref) return {unit:ref.unit,value:price/(ref.def||1)};
  return {unit:"ud",value:price};
}

/* ============ Estado y datos (mismas tablas que La compra) ============ */
const S = { me: null, list: null, members: [], items: [], purchases: [], prices: [], monthly: [] };
let view = "lista", listo = false;

const Local = {
  key: "micasa-demo-compra",
  save() { localStorage.setItem(this.key, JSON.stringify({ list: S.list, items: S.items, purchases: S.purchases, prices: S.prices, monthly: S.monthly })); },
  async load() {
    const d = JSON.parse(localStorage.getItem(this.key) || "null");
    if (d) Object.assign(S, d);
    else { S.list = { id: "DEMO", postal_code: "46001" }; ["leche 2 l", "huevos", "tomate triturado", "pan", "tortillas de trigo"].forEach(t => { const p = parseInput(t); S.items.push({ id: uuid(), name: p.name, qty: p.qty, unit: p.unit, added_by: uid, created_at: new Date().toISOString() }); }); this.save(); }
  },
  async addItem(p) { S.items.push({ id: uuid(), ...p, added_by: uid, created_at: p.created_at || new Date().toISOString() }); this.save(); },
  async updateItem(id, p) { Object.assign(S.items.find(i => i.id === id), p); this.save(); },
  async deleteItem(id) { S.items = S.items.filter(i => i.id !== id); this.save(); },
  async buy(it) {
    const p = { id: uuid(), name: it.name, qty: it.qty, unit: it.unit, bought_by: uid, buyer_name: S.me.name, buyer_color: S.me.color, store: null, price: null, bought_at: new Date().toISOString() };
    S.purchases.push(p); S.items = S.items.filter(i => i.id !== it.id); this.save(); return p;
  },
  async updatePurchase(id, p) { Object.assign(S.purchases.find(x => x.id === id), p); this.save(); },
  async deletePurchase(id) { S.purchases = S.purchases.filter(x => x.id !== id); this.save(); },
  async setPrice(key, store, unit, value) { S.prices = S.prices.filter(p => !(p.product_key === key && p.store === store && p.unit === unit)); S.prices.push({ product_key: key, store, unit, value }); this.save(); },
  async setPostal(cp) { S.list.postal_code = cp; this.save(); },
  async archive() {
    const lim = Date.now() - 5 * 864e5, old = S.purchases.filter(p => new Date(p.bought_at).getTime() < lim);
    for (const p of old) {
      const m = monthKey(p.bought_at), st = p.store || "Otro";
      let r = S.monthly.find(x => x.month === m && x.store === st); if (!r) { r = { month: m, store: st, amount: 0, unpriced: 0 }; S.monthly.push(r); }
      if (p.price != null) r.amount += +p.price; else r.unpriced++;
    }
    if (old.length) { S.purchases = S.purchases.filter(p => !old.includes(p)); this.save(); }
  },
  subscribe() {}
};

const Remote = {
  async call(q) { const { data, error } = await q; if (error) throw error; return data; },
  async load() {
    const [lists, items, purchases, prices, monthly] = await Promise.all([
      this.call(sb.from("lists").select("*")), this.call(sb.from("items").select("*").order("created_at")),
      this.call(sb.from("purchases").select("*").order("bought_at", { ascending: false })),
      this.call(sb.from("prices").select("*")), this.call(sb.from("monthly_totals").select("*"))]);
    Object.assign(S, { list: lists[0] || null, items, purchases, prices, monthly });
  },
  async addItem(p) { const row = { ...p, list_id: S.list.id }; const [r] = await this.call(sb.from("items").insert(row).select()); S.items.push(r); },
  async updateItem(id, p) { await this.call(sb.from("items").update(p).eq("id", id)); Object.assign(S.items.find(i => i.id === id) || {}, p); },
  async deleteItem(id) { S.items = S.items.filter(i => i.id !== id); await this.call(sb.from("items").delete().eq("id", id)); },
  async buy(it) {
    const row = { list_id: S.list.id, name: it.name, qty: it.qty, unit: it.unit, buyer_name: S.me.name, buyer_color: S.me.color };
    S.items = S.items.filter(i => i.id !== it.id);
    const [p] = await this.call(sb.from("purchases").insert(row).select());
    await this.call(sb.from("items").delete().eq("id", it.id));
    S.purchases.unshift(p); return p;
  },
  async updatePurchase(id, p) { await this.call(sb.from("purchases").update(p).eq("id", id)); Object.assign(S.purchases.find(x => x.id === id) || {}, p); },
  async deletePurchase(id) { S.purchases = S.purchases.filter(x => x.id !== id); await this.call(sb.from("purchases").delete().eq("id", id)); },
  async setPrice(key, store, unit, value) {
    const row = { list_id: S.list.id, product_key: key, store, unit, value, updated_at: new Date().toISOString() };
    await this.call(sb.from("prices").upsert(row));
    S.prices = S.prices.filter(p => !(p.product_key === key && p.store === store && p.unit === unit)); S.prices.push(row);
  },
  async setPostal(cp) { await this.call(sb.from("lists").update({ postal_code: cp }).eq("id", S.list.id)); S.list.postal_code = cp; },
  async archive() { await this.call(sb.rpc("archive_old")); },
  subscribe() {
    let t; const reload = () => { clearTimeout(t); t = setTimeout(async () => { if (drag || sheetCur) return reload(); try { await this.load(); refrescar(); } catch (e) {} }, 300); };
    sb.channel("compra").on("postgres_changes", { event: "*", schema: "public" }, payload => {
      if (!["items", "purchases", "prices", "monthly_totals", "lists"].includes(payload.table)) return;
      const r = payload.new || {};
      if (payload.table === "items" && payload.eventType === "INSERT" && r.added_by && r.added_by !== uid) {
        const who = S.members.find(m => m.user_id === r.added_by); toast(`${who ? who.name : "Alguien"} ha añadido ${cap(r.name)}`);
      }
      if (payload.table === "purchases" && payload.eventType === "INSERT" && r.bought_by !== uid) toast(`${r.buyer_name || "Alguien"} ha comprado ${cap(r.name)}`);
      reload();
    }).subscribe();
    document.addEventListener("visibilitychange", () => { if (!document.hidden) reload(); });
  }
};
const db = () => (REMOTE ? Remote : Local);

function sincronizar() { S.me = window.S_MAIN.me; S.members = window.S_MAIN.members; }
function refrescar() { if (typeof render === "function") render(true); }

/* ============ Pantallas ============ */
function vista(el) {
  sincronizar();
  if (!listo) { el.innerHTML = `<div class="top"><h1 class="big" style="margin:0">La compra</h1></div><div class="empty">Cargando la lista…</div>`; return; }
  if (!S.list) { el.innerHTML = `<div class="top"><h1 class="big" style="margin:0">La compra</h1></div><div class="empty">No se encontró la lista de la compra de esta casa.</div>`; return; }
  const pi = document.getElementById("newItem");
  const st = pi ? { v: pi.value, f: document.activeElement === pi } : { v: "", f: false };
  el.innerHTML = `
    <div class="top"><h1 class="big" style="margin:0">La compra</h1></div>
    <div class="sub">Lista compartida · ${S.members.map(m => esc(m.name)).join(" y ")}</div>
    <div class="seg" style="margin-top:16px"><button data-cv="lista" class="${view === "lista" ? "on" : ""}">Lista</button><button data-cv="historial" class="${view === "historial" ? "on" : ""}">Historial</button></div>
    <div id="cmp"></div>`;
  el.querySelectorAll("[data-cv]").forEach(b => b.onclick = () => { view = b.dataset.cv; refrescar(); });
  const box = el.querySelector("#cmp");
  view === "lista" ? renderLista(box, st) : renderHistorial(box);
}

function renderLista(el, st) {
  const focused = st.f, draft = st.v;
  const tot = {}, miss = {}; STORES.forEach(s => { tot[s] = 0; miss[s] = 0; });
  const rowsBy = {};
  S.items.forEach((it, idx) => { const pl = placeOf(it.name); (rowsBy[pl.sec] = rowsBy[pl.sec] || []).push({ it, rank: pl.rank, first: words(it.name)[0] || "", idx }); });
  Object.values(rowsBy).forEach(a => a.sort((x, y) => x.rank - y.rank || (x.rank === 9999 ? x.first.localeCompare(y.first) : 0) || x.idx - y.idx));
  const rowHtml = it => {
    const e = {}; STORES.forEach(s => { e[s] = estimate(it, s); e[s] ? tot[s] += e[s].v : miss[s]++; });
    const ref = findRef(it.name);
    extraStoresFor(it).forEach(s => { e[s] = estimate(it, s); });
    const known = Object.keys(e).filter(s => e[s]);
    let best = "";
    if (!known.length) best = `<div class="c-other">Sin precio aún</div>`;
    else {
      const win = known.reduce((a, b) => e[b].v < e[a].v ? b : a);
      const oth = Object.keys(e).filter(s => s !== win).map(s => e[s] ? shortStore(s) + " " + eur(e[s].v) : shortStore(s) + " sin precio");
      best = `<span class="c-tag" style="color:${storeColor(win)}">${esc(win)}</span><div class="c-price">${eur(e[win].v)}</div><div class="c-other">${oth.map(esc).join(" · ")}</div>`;
    }
    const pk = ref ? null : productKey(it.name);
    const meta = ref ? ref.desc : pk !== stem(it.name) ? `Como «${displayName(pk)}»` : known.length ? "Precio según lo que pagasteis" : "Producto nuevo · apunta el precio al comprarlo";
    return `<div class="c-swipe"><button class="c-del" data-del="${it.id}">Eliminar</button><div class="c-item" data-id="${it.id}">
      <button class="c-check" aria-label="Marcar ${esc(it.name)} como comprado" data-buy="${it.id}"></button>
      <button class="c-info" data-edit="${it.id}"><span class="c-name">${esc(cap(it.name))}${it.qty != null ? ` <span class="c-q">· ${esc(qtyLabel(it))}</span>` : ""}</span>
      <span class="c-meta">${esc(meta)}</span></button>
      <div class="c-best">${best}</div></div></div>`;
  };
  const rows = SECTIONS.filter(sec => rowsBy[sec]).map(sec => `<div class="sec"><span class="label">${esc(sec)}</span><small>${rowsBy[sec].length}</small></div>` + rowsBy[sec].map(r => rowHtml(r.it)).join("")).join("");
  let hero = "";
  if (S.items.length) {
    let a = 0, b = 0; S.items.forEach(it => { const m = estimate(it, "Mercadona"), l = estimate(it, "Lidl"); if (m && l) { a += m.v; b += l.v; } });
    const win = b < a ? "Lidl" : "Mercadona", lose = win === "Lidl" ? "Mercadona" : "Lidl", diff = Math.abs(a - b);
    hero = `<section class="card dark" style="margin-top:16px"><div class="label">Más barato en total</div>
      <div class="c-win">${win}</div>
      <div class="luz-2">${STORES.map(s => `<div class="${s === win ? "" : "lose"}"><small>${s}</small><b>${eur(tot[s])}</b>${miss[s] ? `<em>Falta${miss[s] > 1 ? "n" : ""} ${miss[s]} precio${miss[s] > 1 ? "s" : ""}</em>` : ""}</div>`).join("")}</div>
      <div class="luz-tip">${diff >= 0.005 ? `Ahorras ${eur(diff)} frente a ${lose}` : "Mismo precio en los dos"} · CP ${esc(S.list.postal_code || "")}</div></section>`;
  }
  const freq = frequent();
  el.innerHTML = `${hero}
    <form class="c-add" id="addForm"><input id="newItem" placeholder="Añadir… (ej. tomates 1 kg)" autocomplete="off" enterkeyhint="done" aria-label="Añadir producto"><button aria-label="Añadir">+</button></form>
    <div class="c-chips" id="chips">${freq.map(f => `<button class="c-chip" data-quick="${esc(f)}">+ ${esc(cap(f))}</button>`).join("")}</div>
    ${rows || `<div class="empty"><b class="c-empty">Lista vacía</b>Añade lo que haga falta y verás dónde sale más barato.</div>`}`;
  const inp = document.getElementById("newItem"); inp.value = draft; if (focused) inp.focus();
  document.getElementById("addForm").onsubmit = async e => { e.preventDefault(); const v = inp.value.trim(); if (!v) return; inp.value = ""; await addItem(v); const n = document.getElementById("newItem"); if (n) n.focus(); };
  inp.oninput = () => showSuggestions(inp.value); if (draft) showSuggestions(draft);
  bindChips();
  el.querySelectorAll("[data-buy]").forEach(b => b.onclick = () => buy(b.dataset.buy));
  el.querySelectorAll("[data-edit]").forEach(b => b.onclick = () => editItem(b.dataset.edit));
  el.querySelectorAll("[data-del]").forEach(b => b.onclick = e => { e.stopPropagation(); removeItem(b.dataset.del); });
  el.querySelectorAll(".c-swipe .c-item").forEach(enableSwipe);
}

// Sugerencias mientras escribes: productos ya conocidos, para escribirlos siempre igual
function showSuggestions(text) {
  const box = document.getElementById("chips"); if (!box) return;
  const q = parseInput(text).name || ""; const qa = words(q);
  if (!qa.length) { box.innerHTML = frequent().map(f => `<button class="c-chip" data-quick="${esc(f)}">+ ${esc(cap(f))}</button>`).join(""); bindChips(); return; }
  const names = new Map();
  S.purchases.forEach(p => names.set(stem(p.name), cap(p.name)));
  knownKeys().forEach(k => { if (!names.has(k)) names.set(k, displayName(k)); });
  Object.entries(window.PRECIOS_REF).forEach(([k]) => { if (!names.has(k)) names.set(k, cap(k)); });
  const res = [...names.entries()].map(([k, n]) => {
    const wa = words(n);
    const ok = qa.every((w, i) => wa.some(x => x.startsWith(w) || (i < qa.length - 1 && wordMatch(w, x))));
    return ok ? { n, first: wa[0] && wa[0].startsWith(qa[0]) ? 0 : 1, len: n.length } : null;
  }).filter(Boolean).sort((a, b) => a.first - b.first || a.len - b.len).slice(0, 5);
  box.innerHTML = res.map(r => `<button class="c-chip" data-fill="${esc(r.n.toLowerCase())}">${esc(r.n)}</button>`).join("");
  bindChips();
}
function bindChips() {
  document.querySelectorAll("#chips [data-quick]").forEach(b => b.onclick = () => addItem(b.dataset.quick));
  document.querySelectorAll("#chips [data-fill]").forEach(b => b.onmousedown = b.ontouchstart = e => e.preventDefault());
  document.querySelectorAll("#chips [data-fill]").forEach(b => b.onclick = () => {
    const inp = document.getElementById("newItem"); const p = parseInput(inp.value);
    inp.value = b.dataset.fill + (p.qty != null ? " " + qtyLabel(p) : " "); inp.focus(); showSuggestions("");
  });
}
function frequent() {
  const c = {}, inList = new Set(S.items.map(i => stem(i.name)));
  S.purchases.forEach(p => { const k = p.name.toLowerCase(); c[k] = (c[k] || 0) + 1; });
  let list = Object.entries(c).sort((a, b) => b[1] - a[1]).map(x => x[0]);
  ["pan", "leche", "huevos", "tomates", "plátanos", "café"].forEach(d => { if (!list.includes(d)) list.push(d); });
  return list.filter(x => !inList.has(stem(x))).slice(0, 8);
}

// Gasto por mes (calendario): totales archivados + compras de los últimos 5 días
function monthsData() {
  const M = {}; const get = k => M[k] = M[k] || { by: { Mercadona: 0, Lidl: 0, Otro: 0 }, unpriced: 0, total: 0 };
  S.monthly.forEach(m => { const r = get(m.month); r.by[m.store] = (r.by[m.store] || 0) + +m.amount; r.unpriced += +m.unpriced || 0; });
  S.purchases.forEach(p => { const r = get(monthKey(p.bought_at)), st = p.store || "Otro"; if (p.price != null) r.by[st] = (r.by[st] || 0) + +p.price; else r.unpriced++; });
  get(monthKey(new Date()));
  Object.values(M).forEach(r => r.total = Object.values(r.by).reduce((a, b) => a + b, 0));
  return M;
}
function splitHtml(r) {
  const seg = Object.entries(r.by).filter(([, v]) => v > 0);
  const names = [...STORES, ...Object.keys(r.by).filter(s => !STORES.includes(s) && r.by[s] > 0).sort((a, b) => r.by[b] - r.by[a])];
  return `<div class="c-bar">${seg.map(([s, v]) => `<div style="width:${v / r.total * 100}%;background:${storeColor(s)}"></div>`).join("")}</div>
    <div class="c-split">${names.map(s => `<span><span class="c-dot" style="background:${storeColor(s)}"></span> ${esc(s)} ${eur(r.by[s] || 0)}${r.total > 0 && r.by[s] > 0 ? ` <span style="opacity:.7">(${Math.round(r.by[s] / r.total * 100)}%)</span>` : ""}</span>`).join("")}</div>
    ${r.unpriced ? `<div class="c-warn">${r.unpriced} compra${r.unpriced > 1 ? "s" : ""} sin precio no cuenta${r.unpriced > 1 ? "n" : ""}</div>` : ""}`;
}
function mesesPage() {
  pushPage(m => {
    const M = monthsData(), keys = Object.keys(M).sort().reverse();
    const cur = monthKey(new Date()), withData = keys.filter(k => k !== cur && M[k].total > 0);
    const avg = withData.length ? withData.reduce((a, k) => a + M[k].total, 0) / withData.length : 0;
    m.innerHTML = `<div class="top"><button class="back" data-b aria-label="Volver">${ICON.back}</button></div>
      <h1 class="big">Gasto por meses</h1><div class="sub">La compra</div>
      ${withData.length ? `<section class="card dark" style="margin-top:16px"><div class="label">Media mensual · meses completos</div><div class="luz-big"><b>${eur(avg)}</b></div></section>` : ""}
      ${keys.map((k, i) => {
        const r = M[k], prev = M[keys[i + 1]];
        let d = "";
        if (k === cur) d = `<div class="c-delta">Mes en curso${prev && prev.total > 0 ? " · " + MONTHS[+keys[i + 1].split("-")[1] - 1] + " fue " + eur(prev.total) : ""}</div>`;
        else if (prev && prev.total > 0 && r.total > 0) { const pc = Math.round((r.total - prev.total) / prev.total * 100); d = `<div class="c-delta ${pc > 0 ? "up" : pc < 0 ? "down" : ""}">${pc > 0 ? "▲ " + pc + "% más" : pc < 0 ? "▼ " + (-pc) + "% menos" : "Igual"} que ${MONTHS[+keys[i + 1].split("-")[1] - 1]}</div>`; }
        return `<section class="card" style="margin-top:14px"><div class="c-mhead"><span class="label">${monthName(k)}</span><b>${eur(r.total)}</b></div>${d}${splitHtml(r)}</section>`;
      }).join("")}
      <p class="sub" style="text-align:center;margin-top:16px">El detalle de cada compra se borra a los 5 días; los totales de cada mes se guardan siempre.</p>`;
    m.querySelector("[data-b]").onclick = popPage;
  });
}
function renderHistorial(el) {
  const cur = monthKey(new Date()), r = monthsData()[cur];
  const days = {}; const lim = Date.now() - 5 * 864e5;
  S.purchases.filter(p => new Date(p.bought_at).getTime() >= lim).sort((a, b) => new Date(b.bought_at) - new Date(a.bought_at))
    .forEach(p => { const d = new Date(p.bought_at); const k = d.toDateString(); (days[k] = days[k] || []).push(p); });
  const today = new Date().toDateString(), yest = new Date(Date.now() - 864e5).toDateString();
  const dayLbl = k => k === today ? "Hoy" : k === yest ? "Ayer" : cap(new Date(k).toLocaleDateString("es-ES", { weekday: "long", day: "numeric" }));
  const daysHtml = Object.entries(days).map(([k, arr]) => {
    const t = arr.reduce((a, p) => a + (p.price != null ? +p.price : 0), 0);
    return `<div class="sec"><span class="label">${dayLbl(k)}</span><small>${eur(t)}</small></div><div class="group">` + arr.map(p => `
      <button class="row" data-p="${p.id}"><span class="c-dot" style="background:${esc(p.buyer_color || "#999")}"></span>
      <span class="main"><span class="t">${esc(cap(p.name))}${p.qty != null ? ` <span class="muted">· ${esc(qtyLabel(p))}</span>` : ""}</span>
      <span class="m" style="display:block">${esc(p.buyer_name || "")}${p.store ? " · " + esc(p.store) : ""}</span></span>
      <span class="amt ${p.price == null ? "c-none" : ""}">${p.price != null ? eur(+p.price) : "+ apuntar precio"}</span></button>`).join("") + `</div>`;
  }).join("");
  el.innerHTML = `<button class="card" id="monthCard" style="margin-top:16px;width:100%;text-align:left;display:block">
      <div class="label">Gasto de ${MONTHS[new Date().getMonth()]} · mes en curso</div>
      <div class="c-big">${eur(r.total)}</div>
      ${splitHtml(r)}
      <div class="c-link">Ver todos los meses →</div></button>
    ${daysHtml || `<div class="empty"><b class="c-empty">Sin compras recientes</b>Lo que marquéis como comprado aparecerá aquí durante 5 días.</div>`}`;
  el.querySelector("#monthCard").onclick = mesesPage;
  el.querySelectorAll("[data-p]").forEach(b => b.onclick = () => priceSheet(b.dataset.p));
}

/* ============ Acciones ============ */
async function addItem(text) {
  const p = parseInput(text); if (!p.name) return;
  try { await db().addItem({ name: p.name.toLowerCase(), qty: p.qty, unit: p.unit }); refrescar(); } catch (e) { toast("No se pudo añadir: " + e.message); }
}
async function buy(id) {
  const it = S.items.find(i => i.id === id); if (!it) return;
  const row = document.querySelector(`.c-item[data-id="${id}"]`); if (row) { row.style.transition = ".2s"; row.style.opacity = ".3"; }
  try { const p = await db().buy(it); refrescar(); priceSheet(p.id, true); } catch (e) { toast("Error: " + e.message); refrescar(); }
}
async function removeItem(id) {
  const it = S.items.find(i => i.id === id); if (!it) return;
  const copy = { name: it.name, qty: it.qty, unit: it.unit, created_at: it.created_at };
  try {
    await db().deleteItem(id); closeSheet(); refrescar();
    toast(`${cap(it.name)} eliminado`, async () => { await db().addItem(copy); S.items.sort((a, b) => String(a.created_at).localeCompare(String(b.created_at))); refrescar(); });
  } catch (e) { toast("No se pudo eliminar: " + e.message); }
}
function enableSwipe(row) {
  let x0 = null, y0 = 0, dx = 0, open = false, drag = false;
  const set = v => { row.style.transform = v ? `translateX(${v}px)` : ""; if (v) row.parentNode.classList.add("sw"); else setTimeout(() => { if (!open) row.parentNode.classList.remove("sw"); }, 220); };
  row.addEventListener("touchstart", e => { const t = e.touches[0]; x0 = t.clientX; y0 = t.clientY; dx = 0; drag = false; row.style.transition = "none"; }, { passive: true });
  row.addEventListener("touchmove", e => {
    if (x0 == null) return; const t = e.touches[0]; const mx = t.clientX - x0, my = t.clientY - y0;
    if (!drag && Math.abs(mx) > 10 && Math.abs(mx) > Math.abs(my)) drag = true;
    if (drag) { dx = Math.min(0, (open ? -92 : 0) + mx); set(Math.max(dx, -140)); }
  }, { passive: true });
  row.addEventListener("touchend", () => { row.style.transition = ""; if (drag) { open = dx < -50; set(open ? -92 : 0); } x0 = null; });
  row.addEventListener("click", e => { if (open) { e.stopPropagation(); e.preventDefault(); open = false; set(0); } }, true);
}

function priceSheet(pid, fresh) {
  const p = S.purchases.find(x => x.id === pid); if (!p) return;
  const extras = knownStores();
  let store = p.store || "Mercadona", other = "";
  if (!STORES.includes(store) && !extras.includes(store)) { other = store === "Otro" ? "" : store; store = "Otro"; }
  const est = s => { const e = estimate(p, s === "Otro" ? (other || "Mercadona") : s); return e ? e.v : null; };
  openSheet(`${cap(p.name)}${p.qty != null ? " · " + qtyLabel(p) : ""}`, b => {
    const draw = () => {
      const e = est(store);
      const keep = b.querySelector("#pPrice") ? b.querySelector("#pPrice").value : (p.price != null ? String(p.price).replace(".", ",") : "");
      b.innerHTML = `<p class="sub" style="margin-top:0">${fresh ? "Pasa al historial. " : ""}El precio es opcional: puedes apuntarlo ahora o más tarde.</p>
        <div class="f"><span>¿Dónde lo has comprado?</span><div class="opts">${[...STORES, ...extras, "Otro"].map(s => `<button data-s="${esc(s)}" class="${s === store ? "on" : ""}">${s === "Otro" ? "Otro…" : esc(s)}</button>`).join("")}</div></div>
        ${store === "Otro" ? `<label class="f">¿Qué supermercado?<input id="pOther" placeholder="Ej. Eroski, Dia, Carrefour…" value="${esc(other)}" autocapitalize="words" maxlength="25"></label>` : ""}
        <label class="f">Precio pagado (total)<input id="pPrice" inputmode="decimal" placeholder="${e != null ? "≈ " + eur(e) : "0,00 €"}" value="${esc(keep)}"></label>
        <div class="btns"><button class="btn ghost" id="pLater">${fresh ? "Ahora no" : "Cancelar"}</button><button class="btn" id="pSave">Guardar</button></div>
        ${!fresh ? `<div class="btns"><button class="btn danger" id="pUndo">Devolver a la lista</button></div>` : ""}`;
      b.querySelectorAll("[data-s]").forEach(x => x.onclick = () => { if (b.querySelector("#pOther")) other = b.querySelector("#pOther").value.trim(); store = x.dataset.s; draw(); if (store === "Otro") b.querySelector("#pOther").focus(); });
      b.querySelector("#pLater").onclick = () => closeSheet();
      b.querySelector("#pSave").onclick = async () => {
        const raw = b.querySelector("#pPrice").value.replace("€", "").replace(",", ".").trim();
        const price = raw === "" ? null : +raw;
        if (raw !== "" && !(price >= 0)) return toast("Precio no válido");
        let st = store;
        if (st === "Otro") {
          const o = (b.querySelector("#pOther").value || "").trim();
          if (o) st = extras.find(x => norm(x) === norm(o)) || [...STORES].find(x => norm(x) === norm(o)) || o.replace(/\s+/g, " ").replace(/(^|\s)\S/g, c => c.toUpperCase());
        }
        try {
          await db().updatePurchase(p.id, { store: st, price });
          if (price != null && price > 0 && st !== "Otro") {
            const key = productKey(p.name), u = unitPriceFrom(p, price);
            await db().setPrice(key, st, u.unit, u.value);
            await db().setPrice(key, st, exactSig(p), price);
          }
          closeSheet(); refrescar(); if (price != null) toast(st === "Otro" ? "Guardado · escribe el súper para que se compare" : "Precio guardado · la próxima vez te lo daré exacto");
        } catch (er) { toast("Error: " + er.message); }
      };
      const u = b.querySelector("#pUndo");
      if (u) u.onclick = async () => { try { await db().deletePurchase(p.id); await db().addItem({ name: p.name, qty: p.qty, unit: p.unit }); closeSheet(); refrescar(); toast("Devuelto a la lista"); } catch (er) { toast("Error: " + er.message); } };
    };
    draw();
  });
}

function editItem(id) {
  const it = S.items.find(i => i.id === id); if (!it) return;
  const ref = findRef(it.name);
  const lines = [...STORES, ...extraStoresFor(it)].map(s => { const e = estimate(it, s); return `<div class="row"><span class="main"><span class="t">${esc(s)}</span></span><span class="amt">${e ? eur(e.v) : ""}<span class="m" style="display:block;font-weight:400">${e ? (e.exact ? "lo que pagasteis" : e.src === "real" ? "según lo pagado" : "orientativo") : "sin precio"}</span></span></div>`; }).join("");
  openSheet("Editar producto", b => {
    b.innerHTML = `<p class="sub" style="margin-top:0">${esc(ref ? ref.desc : "Producto sin precio de referencia")}</p>
      <label class="f">Producto<input id="eName" value="${esc(it.name)}"></label>
      <label class="f">Cantidad (ej. 1 kg, 500 g, 6 uds, 2 L)<input id="eQty" value="${esc(qtyLabel(it))}" placeholder="opcional"></label>
      <label class="f">Sección · se recordará para este producto<select id="eSec">${SECTIONS.map(x => `<option ${x === sectionOf(it.name) ? "selected" : ""}>${esc(x)}</option>`).join("")}</select></label>
      <div class="group" style="margin-top:14px">${lines}</div>
      <div class="btns"><button class="btn danger" id="eDel">Eliminar</button><button class="btn" id="eSave">Guardar</button></div>`;
    b.querySelector("#eDel").onclick = () => removeItem(id);
    b.querySelector("#eSave").onclick = async () => {
      const name = b.querySelector("#eName").value.trim().toLowerCase() || it.name, q = b.querySelector("#eQty").value.trim();
      let qty = null, unit = null; if (q) { const p = parseInput("x " + q); if (p.qty != null) { qty = p.qty; unit = p.unit; } }
      const sec = b.querySelector("#eSec").value;
      try {
        await db().updateItem(id, { name, qty, unit });
        if (sec !== sectionOf(name)) { await db().setPrice(SEC_PREFIX + productKey(name), sec, "sec", Date.now()); toast(`${cap(name)} → ${sec}. Lo recordaré`); }
        closeSheet(); refrescar();
      } catch (e) { toast("Error: " + e.message); }
    };
  });
}

/* ============ Arranque ============ */
async function cargar() {
  sincronizar();
  try { await db().archive(); } catch (e) { console.warn(e); }
  await db().load(); listo = true;
}
return {
  cargar, vista,
  subscribe: () => db().subscribe(),
  pendientes: () => S.items,
  postal: () => S.list ? S.list.postal_code : "",
  setPostal: async cp => { if (S.list && /^\d{5}$/.test(cp) && cp !== S.list.postal_code) await db().setPostal(cp); }
};
})();
