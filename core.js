/* VILLA LAS FLORES — núcleo: datos en la nube, estado, navegación y piezas comunes. */
'use strict';
const L = window.TAL;
const money = L.money;
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const clean = o => JSON.parse(JSON.stringify(o));
const $ = (s, el) => (el || document).querySelector(s);

const ICONS = {
  home: '<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
  grid: '<rect x="3" y="3" width="7.5" height="7.5" rx="1.6"/><rect x="13.5" y="3" width="7.5" height="7.5" rx="1.6"/><rect x="3" y="13.5" width="7.5" height="7.5" rx="1.6"/><rect x="13.5" y="13.5" width="7.5" height="7.5" rx="1.6"/>',
  users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.6-3.4 3.2-5.5 6.5-5.5s5.9 2.1 6.5 5.5"/><path d="M16 4.8a3.5 3.5 0 0 1 0 6.4M18.5 14.8c1.7.8 2.7 2.6 3 5.2"/>',
  wallet: '<path d="M3 7.5A2.5 2.5 0 0 1 5.5 5H18a1 1 0 0 1 1 1v2"/><path d="M3 7.5V17a3 3 0 0 0 3 3h13a2 2 0 0 0 2-2v-8a2 2 0 0 0-2-2H5.5A2.5 2.5 0 0 1 3 7.5z"/><circle cx="16.5" cy="14" r="1.1"/>',
  more: '<circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.8-3.8"/>',
  back: '<path d="M19 12H5M11 6l-6 6 6 6"/>',
  x: '<path d="M6 6l12 12M18 6 6 18"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  alert: '<path d="M12 4 2.8 19.5h18.4z"/><path d="M12 10v4.5M12 17.2v.2"/>',
  dollar: '<path d="M12 3v18M16.5 7.5c-.8-1.5-2.4-2.3-4.5-2.3-2.6 0-4.3 1.3-4.3 3.3 0 4.6 9.1 2 9.1 6.9 0 2-1.8 3.4-4.8 3.4-2.4 0-4.2-1-5-2.7"/>',
  file: '<path d="M6 3h8l4 4v13a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1z"/><path d="M14 3v4h4M8.5 12.5h7M8.5 16h7"/>',
  camera: '<path d="M4 8h3l1.5-2.5h7L17 8h3a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z"/><circle cx="12" cy="13.5" r="3.5"/>',
  upload: '<path d="M12 16V4M7 9l5-5 5 5M4 17v2a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-2"/>',
  download: '<path d="M12 4v12M7 11l5 5 5-5M4 17v2a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-2"/>',
  edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  chart: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
  settings: '<path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/>',
  history: '<path d="M4 12a8 8 0 1 0 2.5-5.8"/><path d="M4 4v4.5h4.5M12 8v4.5l3 2"/>',
  chev: '<path d="M9 6l6 6-6 6"/>',
  lock: '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
  userplus: '<circle cx="10" cy="8" r="3.5"/><path d="M3 20c.6-3.4 3.4-5.5 7-5.5 1.6 0 3 .4 4.2 1.1M19 14v6M16 17h6"/>',
  tag: '<path d="M3 12V4h8l10 10-8 8z"/><circle cx="7.5" cy="8.5" r="1.3"/>',
  trash: '<path d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13"/>',
  zin: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.8-3.8M11 8v6M8 11h6"/>',
  zout: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.8-3.8M8 11h6"/>',
  chat: '<path d="M4 20l1.3-4.2A8 8 0 1 1 8.4 19z"/>',
  flag: '<path d="M5 21V4h11l-1.5 4L16 12H5"/>',
  shield: '<path d="M12 3l8 3v6c0 4.5-3.2 8-8 9-4.8-1-8-4.5-8-9V6z"/>',
  refresh: '<path d="M20 11a8 8 0 0 0-14.5-4M4 4v4h4M4 13a8 8 0 0 0 14.5 4M20 20v-4h-4"/>',
  eye: '<path d="M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  mountain: '<path d="M2 18 L7 9 L11 14 L15 6 L22 18 Z"/>'
};
const ic = (n, cls) => '<svg class="i ' + (cls || '') + '" viewBox="0 0 24 24" aria-hidden="true">' + (ICONS[n] || '') + '</svg>';

const ESTADOS = {
  disponible: { t: 'Disponible', c: 'ok' }, apartado: { t: 'Apartado', c: 'warn' }, vendido: { t: 'Vendido', c: 'bad' },
  liquidado: { t: 'Liquidado', c: 'info' }, bloqueado: { t: 'Bloqueado', c: '' }
};
const APP_NAME = 'Fraccionamiento Villa Las Flores'; // nombre de la aplicación; cada desarrollo lleva su propio nombre en Configuración
const DEFAULT_CFG = {
  nombre: 'Fraccionamiento Villa Las Flores', ubicacion: '', telefono: '', correo: '', leyendaRecibo: '', monedaPrincipal: 'USD',
  lada: '52', validarPagos: false, logo: '', cobradores: [],
  manzanas: [1, 2, 3, 4, 5].map(n => ({ id: 'm' + n, nombre: 'Manzana ' + n, lotes: 9 })),
  mora: { pct: 2, dias: 7, desde: '2026-12-01' } // interés por atraso sobre la mensualidad
};
function normCfg(d) {
  const c = Object.assign({}, DEFAULT_CFG, d || {});
  if (!Array.isArray(c.manzanas) || !c.manzanas.length) c.manzanas = DEFAULT_CFG.manzanas;
  c.manzanas = c.manzanas.map((m, i) => ({ id: String(m.id || 'm' + (i + 1)), nombre: String(m.nombre || 'Manzana ' + (i + 1)), lotes: Math.max(0, Math.min(200, parseInt(m.lotes, 10) || 0)) }));
  c.monedaPrincipal = c.monedaPrincipal === 'MXN' ? 'MXN' : 'USD';
  if (!Array.isArray(c.cobradores)) c.cobradores = DEFAULT_CFG.cobradores;
  c.cobradores = c.cobradores.map(n => String(n || '').trim().slice(0, 40)).filter(Boolean).slice(0, 20);
  const mo = Object.assign({}, DEFAULT_CFG.mora, c.mora || {});
  c.mora = { pct: Math.max(0, Math.min(100, Number(mo.pct) || 0)), dias: Math.max(0, Math.min(90, parseInt(mo.dias, 10) || 0)), desde: L.valid(mo.desde) ? mo.desde : '' };
  L.mora = c.mora;
  return c;
}

const S = {
  status: 'loading', slow: false, err: '', cfg: normCfg(null), cfgExists: false,
  lotDocs: {}, clientes: [], contratos: [], pagos: [], tcs: [], prospectos: [], solicitudes: [], cortes: [], egresos: [], comisiones: [], asesores: [], audit: [],
  acc: {}, pagosBy: {}, names: {},
  me: { id: null, name: '', admin: false, write: true, role: '', asesorId: '' },
  db: null, assets: null, downloads: null, user: null,
  route: 'inicio', ui: { mz: 'todas', q: '', cobTab: 'rec', cobDia: 'todos', expTab: 'datos', rep: 'balance', repMes: '' }
};

/* ---------- lectura de datos ---------- */
const col = n => S.db.collection(n);
const isAdmin = () => !!S.me.admin;
const isAsesor = () => S.me.role === 'asesor';
const roleLabel = () => isAdmin() ? 'Administrador' : (isAsesor() ? 'Asesor' : 'Colaborador');
const canW = () => S.status === 'ready' && S.me.write !== false;
/* Asesor solo ve ventas/apartados/comisiones ligadas a su asesorId. */
function filterAsesorData() {
  if (!isAsesor() || !S.me.asesorId) return;
  const aid = S.me.asesorId;
  S.contratos = S.contratos.filter(k => k.asesorId === aid);
  S.solicitudes = S.solicitudes.filter(s => s.asesorId === aid);
  S.prospectos = S.prospectos.filter(p => !p.asesorId || p.asesorId === aid || String(p.asesor || '') === aid);
  S.comisiones = S.comisiones.filter(c => c.asesorId === aid);
  const kids = new Set(S.contratos.map(k => k.id));
  const cids = new Set(S.contratos.map(k => k.clienteId).concat(S.solicitudes.map(s => s.clienteId)).filter(Boolean));
  S.pagos = S.pagos.filter(p => kids.has(p.contratoId));
  if (cids.size) S.clientes = S.clientes.filter(c => cids.has(c.id));
}
function lots() {
  if (S._lots) return S._lots;
  const out = [], map = {};
  S.cfg.manzanas.forEach((m, i) => {
    for (let n = 1; n <= m.lotes; n++) {
      const id = m.id + '-' + L.p2(n), d = S.lotDocs[id] || {};
      const l = Object.assign({ moneda: S.cfg.monedaPrincipal }, d, { id, mz: m.id, mzNombre: m.nombre, mzNum: i + 1, numero: n });
      if (!ESTADOS[l.estado]) l.estado = 'disponible';
      out.push(l); map[id] = l;
    }
  });
  S._lots = out; S._lotMap = map; return out;
}
const lot = id => (lots(), S._lotMap[id] || null);
const mzShort = n => String(n || '').replace(/^manzana\s+/i, 'Mz ');
const lotLabel = l => l ? mzShort(l.mzNombre) + ' · Lote ' + L.p2(l.numero) : 'Lote no encontrado';
const lotLong = l => l ? 'lote ' + L.p2(l.numero) + ', ' + String(l.mzNombre).toLowerCase() : 'su lote';
/* ---------- clave catastral ---------- */
const catNorm = s => String(s == null ? '' : s).toUpperCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const catKey = l => String((l && l.claveCatastral) || '').trim();
/* La clave catastral trae manzana y lote al final: 4-AE001001 -> mz 001, lote 001. */
function catSugiere(clave) {
  const s = catNorm(clave), out = { mz: '', lote: '' };
  const m6 = /(\d{3})(\d{3})$/.exec(s);
  if (m6) { out.mz = m6[1]; out.lote = m6[2]; return out; }
  const m3 = /(\d{3})$/.exec(s);
  if (m3) out.lote = m3[1];
  return out;
}
function catMatch(l, q) {
  const a = catNorm(catKey(l)), b = catNorm(q);
  if (!a || !b) return false;
  if (/^\d{3}$/.test(b)) { const s = catSugiere(a); return s.mz === b || a.indexOf(b) >= 0; }
  return a === b || a.indexOf(b) >= 0 || b.indexOf(a) >= 0;
}
/* Contado vs a plazos: se guarda en el lote y se hereda a preliminar/venta. Nunca forzar contado en silencio. */
function detectTipoPago(d) {
  d = d || {};
  const plazo = L.num(d.plazoMeses != null ? d.plazoMeses : d.plazo);
  const mens = L.num(d.pagoMensual);
  const explicit = String(d.tipoPago || d.tipo || '').toLowerCase();
  if (explicit === 'contado' || explicit === 'financiado') {
    if (explicit === 'contado' && (plazo > 0 || mens > 0)) return 'financiado';
    return explicit;
  }
  if (plazo > 0 || mens > 0) return 'financiado';
  if (L.num(d.precioFinanciado) > 0 && !(L.num(d.precioContado) > 0)) return 'financiado';
  if (L.num(d.precioContado) > 0 && !(L.num(d.precioFinanciado) > 0)) return 'contado';
  return 'financiado';
}
const lotTipoPago = l => detectTipoPago(l || {});
const tipoPagoLabel = t => t === 'contado' ? 'De contado' : 'A plazos (mensualidades)';
const tipoPagoChip = t => chip(tipoPagoLabel(t), t === 'contado' ? 'ok' : 'info');
function lotPrecioPorTipo(l, tipo) {
  if (!l) return 0;
  const t = tipo || lotTipoPago(l);
  if (t === 'contado') return L.num(l.precioContado) || L.num(l.precioTotal) || 0;
  return L.num(l.precioFinanciado) || L.num(l.precioTotal) || L.num(l.precioContado) || 0;
}
const cliente = id => S.clientes.find(c => c.id === id) || null;
const contrato = id => S.contratos.find(c => c.id === id) || null;
const vigentes = () => S.contratos.filter(c => c.estado !== 'cancelado');
const contratosDe = cid => S.contratos.filter(c => c.clienteId === cid && c.estado !== 'cancelado');
const solicitud = id => S.solicitudes.find(s => s.id === id) || null;
const solVigentes = cid => S.solicitudes.filter(s => s.estado === 'vigente' && (!cid || s.clienteId === cid));
function nextFolio() { // siguiente número consecutivo; se puede cambiar a mano para seguir la numeración en papel
  let max = 0, w = 4;
  S.solicitudes.forEach(s => { const m = /(\d+)$/.exec(s.id || ''); if (m) { const n = parseInt(m[1], 10); if (n > max) { max = n; w = Math.max(4, m[1].length); } } });
  return String(max + 1).padStart(w, '0');
}
const fullName = c => c ? [c.nombre, c.apPaterno, c.apMaterno].filter(Boolean).join(' ').trim() || 'Sin nombre' : 'Cliente eliminado';
const firstName = c => c ? String(c.nombre || '').trim().split(/\s+/)[0] || fullName(c) : '';
const initials = c => { const p = fullName(c).split(/\s+/); return ((p[0] || '?')[0] + ((p[1] || '')[0] || '')).toUpperCase(); };
const tcHoy = () => S.tcs[0] || null;
const fLada = (pre, v, name) => fseg('País del celular (para WhatsApp)', name || 'lada', v === '1' || v === '52' ? v : (S.cfg.lada === '1' ? '1' : '52'), [['52', 'México +52'], ['1', 'USA +1']], { pre: pre });
/* Personas autorizadas para recibir dinero (hasta 20). Se elige una en cada pago y firma el recibo impreso. */
const cobradores = () => S.cfg.cobradores;
function cobradorDef() {
  const list = cobradores(), me = String(S.me.name || '').toLowerCase(); let last = '';
  try { last = localStorage.getItem('ta-recibio') || ''; } catch (e) { /* sin memoria local */ }
  return list.find(n => me && me.indexOf(n.toLowerCase().split(' ')[0]) >= 0) || (list.indexOf(last) >= 0 ? last : '') || (list.length === 1 ? list[0] : '');
}
const fRecibio = (pre, val) => fsel('¿Quién recibió el dinero?', 'recibio', val == null ? cobradorDef() : val, [['', '— Elige —']].concat(cobradores().map(n => [n, n])), { pre: pre });
const userName = uid => !uid ? '—' : uid === S.me.id ? (S.me.name || 'Tú') : (S.names[uid] || 'Otro usuario');
function equiv(monto, cur) { // equivalente informativo al tipo de cambio vigente
  const t = tcHoy(); if (!t || !(monto > 0)) return '';
  return cur === 'USD' ? '≈ ' + money(monto * t.valor, 'MXN') : '≈ ' + money(monto / t.valor, 'USD');
}
function lotStats() {
  const s = { total: 0, disponible: 0, apartado: 0, vendido: 0, liquidado: 0, bloqueado: 0 };
  lots().forEach(l => { s.total++; s[l.estado]++; });
  return s;
}
function monthStats() {
  const items = vigentes().map(c => ({ contrato: c, cuenta: S.acc[c.id] })).filter(x => x.cuenta);
  return L.monthStats(items, S.pagos, L.ym(L.today()), p => (contrato(p.contratoId) || {}).moneda || 'USD');
}
function clientStatus(cid) {
  const cs = contratosDe(cid);
  if (!cs.length) return solVigentes(cid).length ? { k: 'apartado', t: 'Apartado', c: 'warn' } : { k: 'sin', t: 'Sin lote', c: '' };
  let late = 0, liq = 0;
  cs.forEach(c => { const a = S.acc[c.id]; if (!a) return; if (a.cargosVencidos) late++; if (a.liquidado) liq++; });
  if (late) return { k: 'atrasado', t: 'Atrasado', c: 'bad' };
  if (liq === cs.length) return { k: 'liquidado', t: 'Liquidado', c: 'info' };
  if (cs.some(c => S.acc[c.id] && S.acc[c.id].montoAdelantado > 0 && !S.acc[c.id].liquidado)) return { k: 'adelantado', t: 'Adelantado', c: 'ok' };
  return { k: 'corriente', t: 'Al corriente', c: 'ok' };
}
/* Recordatorios: se calculan cada vez con el saldo real, así desaparecen solos al pagar. */
function recordatorios(dia) {
  const out = { vencidos: [], hoy: [], proximos: [], completados: [] }, ymNow = L.ym(L.today());
  const okDia = due => !dia || dia === 'todos' || String(+String(due).slice(8, 10)) === dia;
  vigentes().forEach(c => {
    const a = S.acc[c.id]; if (!a) return;
    const base = { c, a, cl: cliente(c.clienteId), lt: lot(c.loteId) };
    const venc = a.charges.filter(x => x.estado === 'vencido' && okDia(x.due));
    if (venc.length) out.vencidos.push(Object.assign({ tipo: 'vencido', monto: L.r2(venc.reduce((s, x) => s + x.pendiente, 0)), n: venc.length, due: venc[0].due, dias: venc[0].dias, x: venc[0] }, base));
    a.charges.forEach(x => {
      if (!okDia(x.due)) return;
      if (x.estado === 'hoy') out.hoy.push(Object.assign({ tipo: 'hoy', monto: x.pendiente, due: x.due, dias: 0, x }, base));
      else if (x.estado === 'pagado' && L.ym(x.due) === ymNow) out.completados.push(Object.assign({ tipo: 'pagado', monto: x.monto, due: x.due, dias: x.dias, x }, base));
    });
    const nx = a.charges.find(x => x.pendiente > 0 && x.dias > 0 && okDia(x.due));
    if (nx && nx.dias <= 31) out.proximos.push(Object.assign({ tipo: 'proximo', monto: nx.pendiente, due: nx.due, dias: nx.dias, x: nx }, base));
  });
  out.vencidos.sort((a, b) => a.dias - b.dias);
  out.proximos.sort((a, b) => a.dias - b.dias);
  out.completados.sort((a, b) => (a.due < b.due ? 1 : -1));
  return out;
}
function recompute() {
  const today = L.today(), by = {};
  S.pagos.forEach(p => { (by[p.contratoId] = by[p.contratoId] || []).push(p); });
  S.acc = {};
  S.contratos.forEach(c => { S.acc[c.id] = L.account(c, by[c.id] || [], today); });
  S.pagosBy = by; S._lots = null;
}

/* ---------- conexión ---------- */
async function TA_boot() {
  paint();
  window.addEventListener('hashchange', onHash); onHash();
  const c = window.claude;
  if (!c || !c.use) { S.status = 'nodata'; paint(); return; }
  if (typeof c.ensureAuth === 'function') {
    S.status = 'login'; paint();
    const ok = await c.ensureAuth();
    if (!ok) return;
  }
  S.status = 'loading'; paint();
  const use = n => Promise.resolve().then(() => c.use(n)).catch(() => null);
  const [db, user, assets, downloads] = await Promise.all([use('db'), use('user'), use('assets'), use('downloads')]);
  S.db = db; S.user = user; S.assets = assets; S.downloads = downloads;
  if (user) {
    try {
      const me = await user.me();
      S.me.id = me.id; S.me.name = me.name || ''; S.me.role = me.role || ''; S.me.asesorId = me.asesorId || '';
      S.me.admin = !!(me.canEdit || me.isOwner || me.role === 'admin');
      const w = await user.can('data.write'); S.me.write = S.me.admin || w !== false;
    } catch (e) { /* sin identidad: se queda en solo lectura si la nube rechaza */ }
  }
  if (!db) { S.status = 'nodata'; paint(); return; }
  subscribe();
}
function subscribe() {
  const need = new Set(['cfg', 'lotes', 'clientes', 'contratos', 'pagos']);
  const got = k => { if (need.delete(k) && !need.size) { S.status = 'ready'; S.slow = false; clearTimeout(S._slowT); } dataChanged(); };
  const fail = e => { S.err = (e && e.code) || 'unavailable'; if (S.status !== 'ready') S.status = 'error'; paint(); };
  const rows = s => s.docs.map(d => Object.assign({}, d.data(), { id: d.id }));
  S.db.doc('config/desarrollo').onSnapshot(s => { S.cfgExists = s.exists; S.cfg = normCfg(s.exists ? s.data() : null); got('cfg'); }, fail);
  col('lotes').onSnapshot(s => { const m = {}; s.docs.forEach(d => { m[d.id] = d.data(); }); S.lotDocs = m; got('lotes'); }, fail);
  col('clientes').onSnapshot(s => { S.clientes = mergeHeldClientes(rows(s)); got('clientes'); }, fail);
  col('contratos').onSnapshot(s => { S.contratos = rows(s); got('contratos'); }, fail);
  col('pagos').onSnapshot(s => { S.pagos = rows(s).sort((a, b) => (b.ts || 0) - (a.ts || 0)); got('pagos'); }, fail);
  col('tc').orderBy('ts', 'desc').limit(90).onSnapshot(s => { S.tcs = rows(s); dataChanged(); }, fail);
  col('prospectos').onSnapshot(s => { S.prospectos = rows(s).sort((a, b) => (b.ts || 0) - (a.ts || 0)); dataChanged(); }, fail);
  col('asesores').onSnapshot(s => { S.asesores = rows(s); dataChanged(); }, fail);
  if (isAdmin() || isAsesor()) col('comisiones').onSnapshot(s => { S.comisiones = rows(s); dataChanged(); }, () => {});
  if (isAdmin()) col('egresos').onSnapshot(s => { S.egresos = rows(s); dataChanged(); }, () => {}); // finanzas: solo el administrador
  col('cortes').onSnapshot(s => { S.cortes = rows(s); dataChanged(); }, fail);
  col('solicitudes').onSnapshot(s => { S.solicitudes = rows(s).sort((a, b) => (b.ts || 0) - (a.ts || 0)); dataChanged(); }, fail);
  col('auditoria').orderBy('ts', 'desc').limit(150).onSnapshot(s => { S.audit = rows(s); dataChanged(); }, fail);
  S._slowT = setTimeout(() => { if (S.status === 'loading') { S.slow = true; paint(); } }, 10000);
}
function dataChanged() { filterAsesorData(); recompute(); resolveNames(); schedulePaint(); if (S.status === 'ready' && typeof solAutoCancel === 'function') solAutoCancel(); }
function resolveNames() {
  if (!S.user) return;
  const ids = new Set();
  S.tcs.forEach(t => t.uid && ids.add(t.uid)); S.audit.forEach(t => t.uid && ids.add(t.uid)); S.pagos.slice(0, 200).forEach(t => t.uid && ids.add(t.uid)); S.cortes.forEach(t => t.uid && ids.add(t.uid)); S.solicitudes.slice(0, 80).forEach(t => t.uid && ids.add(t.uid));
  const miss = [...ids].filter(i => !(i in S.names) && i !== S.me.id);
  if (!miss.length) return;
  miss.forEach(i => { S.names[i] = ''; });
  S.user.profiles(miss).then(ps => { miss.forEach(i => { S.names[i] = (ps[i] && ps[i].name) || ''; }); schedulePaint(); }).catch(() => {});
}

/* ---------- escritura ---------- */
function errMsg(e) {
  const c = e && e.code;
  if (c === 'not_granted') return 'Sin permiso para guardar. En Supabase corre sql/05_permisos_registro.sql y vuelve a intentar.';
  if (c === 'invalid_argument') return 'No tienes permiso para guardar este cambio.';
  if (c === 'quota_exceeded' || c === 'quota_or_state') return 'El almacenamiento está lleno. Borra registros o archivos que ya no uses.';
  if (c === 'too_large') return 'El archivo pesa más de 20 MB. Usa uno más ligero.';
  if (c === 'unsupported_type' || c === 'bad_image') return 'No se pudo leer esa foto. Prueba JPG, PNG o PDF, o corre sql/08_storage_archivos.sql en Supabase.';
  if (c === 'no_assets') return 'No hay conexión para subir archivos. Recarga la página.';
  if (c === 'revoked') return 'Tu acceso cambió. Vuelve a abrir la aplicación.';
  if (e && e.user) return e.message;
  if (e && e.message && e.message.length < 220) return e.message;
  return 'No se pudo guardar. Revisa tu conexión e inténtalo otra vez.';
}
const fail = msg => { const e = new Error(msg); e.user = true; return e; };
function audit(accion, detalle) {
  if (!S.db) return;
  col('auditoria').add({ ts: Date.now(), uid: S.me.id || '', accion: accion, detalle: String(detalle || '').slice(0, 300) }).catch(() => {});
}
/* Muestra de inmediato lo recién guardado; la nube lo confirma después con la misma información. */
function localAdd(key, row) { if (!S[key].some(x => x.id === row.id)) { S[key] = [row].concat(S[key]); recompute(); schedulePaint(); } }
const newFolio = () => { const d = new Date(), abc = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; let r = ''; for (let i = 0; i < 4; i++) r += abc[Math.floor(Math.random() * abc.length)]; return 'TT-' + String(d.getFullYear()).slice(2) + L.p2(d.getMonth() + 1) + L.p2(d.getDate()) + '-' + r; };
async function leaseLot(loteId) { // evita vender o apartar dos veces el mismo lote
  const ref = col('lotes').doc(loteId);
  const lease = await ref.acquire({ holder: S.me.id || 'anon-' + Math.random().toString(36).slice(2), ttlMs: 20000 });
  if (!lease.acquired) throw fail('Otra persona está trabajando con este lote en este momento. Inténtalo de nuevo en unos segundos.');
  const snap = await ref.get(), cur = snap.exists ? (snap.data() || {}) : {};
  if (cur.contratoId || cur.estado === 'vendido' || cur.estado === 'liquidado') throw fail('Este lote ya está vendido. No se puede vender dos veces.');
  if (cur.estado === 'bloqueado') throw fail('Este lote está bloqueado.');
  return cur;
}
async function saveLot(id, patch, base) {
  const next = clean(Object.assign({}, base || S.lotDocs[id] || {}, patch));
  await col('lotes').doc(id).set(next);
  S.lotDocs[id] = next;
  S._lots = null;
  recompute();
  schedulePaint();
  return next;
}
async function saveCfg(patch) {
  const next = clean(Object.assign({}, S.cfg, patch));
  await S.db.doc('config/desarrollo').set(next);
  S.cfg = normCfg(next);
  S.cfgExists = true;
  schedulePaint();
  return next;
}

/* ---------- archivos ---------- */
const _blobPending = new Set();
function blobUrl(id) {
  if (!id) return '';
  if (S.assets && typeof S.assets.urlSync === 'function') {
    const u = S.assets.urlSync(id);
    if (u) return u;
    if (typeof S.assets.url === 'function' && !_blobPending.has(id)) {
      _blobPending.add(id);
      S.assets.url(id).then(() => { _blobPending.delete(id); schedulePaint(); }).catch(() => { _blobPending.delete(id); });
    }
  }
  return 'supabase-asset:' + encodeURIComponent(id);
}
function imgToJpeg(file) {
  return new Promise((res, rej) => {
    const finish = (img, w, h) => {
      const max = 2200, k = Math.min(1, max / Math.max(w, h || 1));
      const cv = document.createElement('canvas');
      cv.width = Math.max(1, Math.round(w * k)); cv.height = Math.max(1, Math.round((h || 1) * k));
      const g = cv.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, cv.width, cv.height); g.drawImage(img, 0, 0, cv.width, cv.height);
      if (img.close) try { img.close(); } catch (e) {}
      cv.toBlob(b => (b ? res(b) : rej({ code: 'bad_image' })), 'image/jpeg', 0.86);
    };
    const fromUrl = () => {
      const url = URL.createObjectURL(file), img = new Image();
      img.onload = () => { URL.revokeObjectURL(url); finish(img, img.naturalWidth, img.naturalHeight); };
      img.onerror = () => { URL.revokeObjectURL(url); rej({ code: 'bad_image' }); };
      img.src = url;
    };
    if (typeof createImageBitmap === 'function') {
      createImageBitmap(file).then(bmp => finish(bmp, bmp.width, bmp.height)).catch(fromUrl);
    } else fromUrl();
  });
}
function fileKind(file) {
  const name = String(file && file.name || ''), type = String(file && file.type || '');
  if (type === 'application/pdf' || /\.pdf$/i.test(name)) return { tipo: 'pdf', mime: 'application/pdf', ext: 'pdf' };
  if (/word|officedocument\.wordprocessing|msword/i.test(type) || /\.docx?$/i.test(name)) return { tipo: 'doc', mime: type || 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', ext: /\.doc$/i.test(name) && !/\.docx$/i.test(name) ? 'doc' : 'docx' };
  if (/spreadsheet|excel/i.test(type) || /\.xlsx?$/i.test(name)) return { tipo: 'xls', mime: type || 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', ext: /\.xlsx$/i.test(name) ? 'xlsx' : 'xls' };
  if (/heic|heif/i.test(type) || /\.(heic|heif)$/i.test(name)) return { tipo: 'img', mime: type || 'image/heic', ext: 'heic', convert: true };
  if (/^image\//.test(type) || /\.(jpe?g|png|gif|webp|bmp)$/i.test(name)) return { tipo: 'img', mime: type || 'image/jpeg', ext: 'jpg', convert: true };
  const ext = (name.split('.').pop() || 'bin').replace(/[^a-z0-9]/gi, '').slice(0, 8) || 'bin';
  return { tipo: 'file', mime: type || 'application/octet-stream', ext: ext };
}
function fileSlug(s) {
  return String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40);
}
function fileFolder(o) {
  o = o || {};
  if (o.cid) return ['c', fileSlug(o.cid) || 'cliente', fileSlug(o.cat || 'otros') || 'otros'].join('/');
  if (o.loteId) return ['l', fileSlug(o.loteId) || 'lote', fileSlug(o.cat || 'fotos') || 'fotos'].join('/');
  if (o.pagoId) return ['p', fileSlug(o.pagoId) || 'pago'].join('/');
  if (o.comisionId) return ['com', fileSlug(o.comisionId) || 'comision'].join('/');
  if (o.scope === 'cfg') return 'cfg';
  return 'x';
}
function fileNameTag(o, file) {
  o = o || {};
  const parts = [fileSlug(o.label), fileSlug(o.cat)].filter(Boolean);
  return parts.join('-') || fileSlug(file && file.name) || 'doc';
}
function fileTag(o) {
  o = o || {};
  if (o.cid) return 'cliente:' + o.cid + (o.cat ? ':' + o.cat : '');
  if (o.loteId) return 'lote:' + o.loteId + (o.cat ? ':' + o.cat : '');
  if (o.pagoId) return 'pago:' + o.pagoId;
  if (o.comisionId) return 'comision:' + o.comisionId;
  return o.scope === 'cfg' ? 'cfg' : '';
}
function ownDocs(c) {
  return (c && c.docs || []).filter(d => !d.cid || d.cid === c.id);
}
function applyCliente(cid, patch) {
  const i = S.clientes.findIndex(x => x.id === cid);
  if (i < 0) return;
  S.clientes[i] = Object.assign({}, S.clientes[i], patch);
  S._docsHold = S._docsHold || {};
  S._docsHold[cid] = Date.now() + 15000;
  schedulePaint();
}
function mergeHeldClientes(remote) {
  const hold = S._docsHold || {}, now = Date.now();
  return remote.map(r => {
    if (!(hold[r.id] > now)) return r;
    const loc = S.clientes.find(c => c.id === r.id);
    if (!loc) return r;
    const ld = loc.docs || [], rd = r.docs || [];
    return ld.length > rd.length ? Object.assign({}, r, { docs: ld }) : r;
  });
}
async function confirmAsset(id) {
  if (!id || !S.assets || typeof S.assets.url !== 'function') throw fail('No se pudo confirmar el archivo en la nube.');
  const u = await S.assets.url(id);
  if (!u) throw fail('El archivo no quedó en Supabase. Inténtalo otra vez.');
  return u;
}
async function saveClienteDocs(cid, docs) {
  const next = clean(docs);
  await col('clientes').doc(cid).update({ docs: next });
  applyCliente(cid, { docs: next });
  const snap = await col('clientes').doc(cid).get();
  const remote = snap.exists ? (snap.data() || {}) : {};
  const rdocs = remote.docs || [];
  const ok = next.every(n => rdocs.some(r => (n.id && r.id === n.id) || (n.asset && r.asset === n.asset)));
  if (!ok) throw fail('Supabase no confirmó el documento en el expediente. Inténtalo otra vez.');
  applyCliente(cid, Object.assign({}, remote, { docs: rdocs }));
  return rdocs;
}
async function uploadFile(file, owner) {
  if (!S.assets) throw { code: 'no_assets' };
  owner = owner || {};
  const kind = fileKind(file);
  let blob = file, mime = kind.mime, tipo = kind.tipo, ext = kind.ext;
  if (kind.convert) {
    try { blob = await imgToJpeg(file); mime = 'image/jpeg'; ext = 'jpg'; tipo = 'img'; }
    catch (e) {
      blob = file;
      if (/heic|heif/i.test(kind.mime) || kind.ext === 'heic') tipo = 'file';
    }
  }
  if (blob.size > 20 * 1024 * 1024) throw { code: 'too_large' };
  const r = await S.assets.upload(blob, {
    type: mime, ext: ext,
    folder: fileFolder(owner),
    name: fileNameTag(owner, file),
    cid: owner.cid || '', cat: owner.cat || '', tag: fileTag(owner)
  });
  await confirmAsset(r.id);
  const out = { asset: r.id, tipo: tipo, nombre: String(file.name || '').slice(0, 80), ts: Date.now(), uid: S.me.id || '', tag: fileTag(owner) };
  if (owner.cid) out.cid = owner.cid;
  if (owner.loteId) out.loteId = owner.loteId;
  if (owner.pagoId) out.pagoId = owner.pagoId;
  if (owner.cat) out.cat = owner.cat;
  return out;
}

/* ---------- navegación y pintado ---------- */
const ROUTES = [['inicio', 'Inicio', 'home'], ['lotes', 'Lotes', 'grid'], ['clientes', 'Clientes', 'users'], ['cobranza', 'Cobranza', 'wallet'], ['mas', 'Más', 'more']];
function onHash() {
  const r = (location.hash || '').replace('#', '');
  const next = ROUTES.some(x => x[0] === r) ? r : 'inicio';
  if (next !== S.route) { S.route = next; paint(); const m = $('#main'); if (m) m.scrollTop = 0; }
}
function go(r) { if (S.route === r) { paint(); return; } try { location.hash = r; } catch (e) { /* sin hash */ } S.route = r; paint(); $('#main').scrollTop = 0; }
let _raf = 0;
function schedulePaint() { if (_raf) return; _raf = requestAnimationFrame(() => { _raf = 0; paint(); }); }
function paint() {
  paintNav();
  const main = $('#main'); if (!main) return;
  if (S.status === 'login' && $('#taLogin', main)) return; // no pisar el formulario de acceso
  if (S.status !== 'ready') { main.innerHTML = bootHtml(); return; }
  const act = document.activeElement, keep = act && act.id && main.contains(act) ? { id: act.id, a: act.selectionStart, b: act.selectionEnd } : null;
  const y = main.scrollTop;
  main.innerHTML = '<div class="page">' + (VIEWS[S.route] || VIEWS.inicio)() + '</div>';
  main.scrollTop = y;
  if (keep) { const el = document.getElementById(keep.id); if (el) { el.focus(); try { el.setSelectionRange(keep.a, keep.b); } catch (e) { /* no aplica */ } } }
  // las fichas abiertas se actualizan solas, salvo que se esté escribiendo en ellas
  sheets.forEach(sh => { const a = document.activeElement; if (sh.live && !(a && sh.el.contains(a) && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName))) paintSheet(sh); });
}
function bootHtml() {
  if (S.status === 'login') return '<div class="boot"><div class="spinner"></div><p>Inicia sesión para continuar…</p></div>';
  if (S.status === 'nodata') return '<div class="boot">' + ic('lock', 'l') + '<p><b>No se pudo abrir tu información.</b></p><p>Falta la conexión a Supabase. Revisa que supabase-adapter.js esté cargado.</p></div>';
  if (S.status === 'error') return '<div class="boot">' + ic('alert', 'l') + '<p><b>No se pudieron leer los datos.</b></p><p>Revisa tu conexión y vuelve a abrir la aplicación.</p></div>';
  return '<div class="boot"><div class="spinner"></div><p>' + (S.slow ? 'Todavía no hay respuesta de la nube. Revisa tu conexión; seguimos intentando.' : 'Cargando tu desarrollo…') + '</p></div>';
}
function paintNav() {
  let alerts = 0;
  if (S.status === 'ready') { const r = recordatorios(); alerts = r.vencidos.length + r.hoy.length; }
  const html = ROUTES.map(r => '<button type="button" data-act="go" data-r="' + r[0] + '"' + (S.route === r[0] ? ' aria-current="page"' : '') + '>' + ic(r[2]) + '<span>' + r[1] + '</span>' + (r[0] === 'cobranza' && alerts ? '<span class="dot">' + alerts + '</span>' : '') + '</button>').join('');
  const b = $('#bnav'), s = $('#sideNav');
  if (b && b._h !== html) { b.innerHTML = html; b._h = html; }
  if (s && s._h !== html) { s.innerHTML = html; s._h = html; }
  const bn = $('#brandName'); if (bn) bn.textContent = APP_NAME;
  const bm = $('#brandMark'); const mh = S.cfg.logo ? '<img alt="" src="' + blobUrl(esc(S.cfg.logo)) + '">' : ic('mountain');
  if (bm && bm._h !== mh) { bm.innerHTML = mh; bm._h = mh; }
  const su = $('#sideUser'); if (su) su.textContent = (S.me.name || 'Sesión iniciada') + ' · ' + roleLabel();
  if (document.title !== APP_NAME) document.title = APP_NAME;
}

/* ---------- hojas ---------- */
const sheets = [];
function openSheet(def) {
  const wrap = document.createElement('div');
  wrap.className = 'sheet-wrap';
  wrap.innerHTML = '<div class="sheet' + (def.wide ? ' wide' : '') + '" role="dialog" aria-modal="true"><header class="sh-head"><button type="button" class="icon-btn" data-act="close" aria-label="Regresar">' + ic('back') + '</button><h2></h2><span class="sh-x row"></span></header><div class="sh-tabs"></div><div class="sh-body"></div><footer class="sh-foot"></footer></div>';
  def.el = wrap; sheets.push(def);
  $('#sheets').appendChild(wrap);
  paintSheet(def, true);
  return def;
}
function paintSheet(def, first) {
  const el = def.el, body = $('.sh-body', el), y = body.scrollTop;
  $('h2', el).textContent = typeof def.title === 'function' ? def.title() : def.title;
  $('.sh-x', el).innerHTML = def.extra ? def.extra() : '';
  const tabs = $('.sh-tabs', el); tabs.innerHTML = def.tabs ? '<div class="tabs" role="tablist">' + def.tabs() + '</div>' : '';
  body.className = 'sh-body' + (def.bodyCls ? ' ' + def.bodyCls : '');
  body.innerHTML = def.body();
  $('.sh-foot', el).innerHTML = def.foot ? def.foot() : '';
  body.scrollTop = first ? 0 : y;
  if (def.mount) def.mount(el, !!first);
}
function closeSheet(n) { for (let i = 0; i < (n || 1); i++) { const d = sheets.pop(); if (d) { if (d.unmount) d.unmount(); d.el.remove(); } } }
function closeAll() { closeSheet(sheets.length); }
const topSheet = () => sheets[sheets.length - 1] || null;
function confirmBox(title, text, okLabel, danger) {
  return new Promise(res => {
    const w = document.createElement('div'); w.className = 'sheet-wrap'; w.style.zIndex = 80;
    w.innerHTML = '<div class="dialog" role="alertdialog" aria-modal="true"><h3>' + esc(title) + '</h3><p>' + esc(text || '') + '</p><div class="row"><button type="button" class="btn ghost grow" data-k="0">Cancelar</button><button type="button" class="btn grow ' + (danger ? 'danger' : '') + '" data-k="1">' + esc(okLabel || 'Aceptar') + '</button></div></div>';
    w.addEventListener('click', e => { const b = e.target.closest('[data-k]'); if (!b) return; e.stopPropagation(); w.remove(); res(b.dataset.k === '1'); });
    document.body.appendChild(w); $('[data-k="1"]', w).focus();
  });
}
function toast(msg, kind) {
  const t = document.createElement('div'); t.className = 'toast ' + (kind || ''); t.textContent = msg;
  const box = $('#toasts'); while (box.children.length >= 2) box.firstChild.remove();
  box.appendChild(t); setTimeout(() => t.remove(), kind === 'bad' ? 5200 : 3200);
}

/* ---------- piezas de formulario ---------- */
let _fid = 0;
function fld(label, name, val, o) {
  o = o || {}; const id = 'f' + (o.pre || '') + '-' + name;
  const attrs = (o.type ? ' type="' + o.type + '"' : ' type="text"') + (o.req ? ' required' : '') + (o.mode ? ' inputmode="' + o.mode + '"' : '') + (o.ph ? ' placeholder="' + esc(o.ph) + '"' : '') + (o.step ? ' step="' + o.step + '"' : '') + (o.max ? ' maxlength="' + o.max + '"' : '') + (o.ac ? ' autocomplete="' + o.ac + '"' : ' autocomplete="off"') + (o.ro ? ' readonly' : '');
  return '<label class="f ' + (o.cls || '') + '" for="' + id + '"><span>' + esc(label) + (o.req ? ' *' : '') + '</span><input id="' + id + '" name="' + name + '" value="' + esc(val == null ? '' : val) + '"' + attrs + '>' + (o.hint ? '<span class="hint">' + esc(o.hint) + '</span>' : '') + '</label>';
}
const fnum = (label, name, val, o) => fld(label, name, val === 0 || val ? val : '', Object.assign({ type: 'number', mode: 'decimal', step: 'any' }, o || {}));
function fsel(label, name, val, opts, o) {
  o = o || {}; const id = 'f' + (o.pre || '') + '-' + name;
  return '<label class="f" for="' + id + '"><span>' + esc(label) + (o.req ? ' *' : '') + '</span><select id="' + id + '" name="' + name + '"' + (o.req ? ' required' : '') + '>' + opts.map(op => { const v = Array.isArray(op) ? op[0] : op, t = Array.isArray(op) ? op[1] : op; return '<option value="' + esc(v) + '"' + (String(v) === String(val == null ? '' : val) ? ' selected' : '') + '>' + esc(t) + '</option>'; }).join('') + '</select></label>';
}
function farea(label, name, val, o) {
  o = o || {}; const id = 'f' + (o.pre || '') + '-' + name;
  return '<label class="f" for="' + id + '"><span>' + esc(label) + '</span><textarea id="' + id + '" name="' + name + '" rows="' + (o.rows || 2) + '">' + esc(val || '') + '</textarea>' + (o.hint ? '<span class="hint">' + esc(o.hint) + '</span>' : '') + '</label>';
}
function fseg(label, name, val, opts, o) {
  o = o || {};
  return '<div class="f"><span>' + esc(label) + '</span><div class="seg fill" role="radiogroup" aria-label="' + esc(label) + '">' + opts.map((op, i) => '<label><input type="radio" id="f' + (o.pre || '') + '-' + name + i + '" name="' + name + '" value="' + esc(op[0]) + '"' + (String(op[0]) === String(val) ? ' checked' : '') + '><span>' + esc(op[1]) + '</span></label>').join('') + '</div></div>';
}
function formData(form) {
  const o = {};
  new FormData(form).forEach((v, k) => { if (typeof v === 'string') o[k] = v.trim(); });
  form.querySelectorAll('input[type=checkbox]').forEach(c => { if (c.name) o[c.name] = c.checked; });
  return o;
}
const chip = (t, c) => '<span class="chip ' + (c || '') + '">' + esc(t) + '</span>';
const emptyBox = (t, d, btn) => '<div class="empty"><b>' + esc(t) + '</b><span>' + esc(d || '') + '</span>' + (btn || '') + '</div>';

/* ---------- eventos ---------- */
const A = {}; // acciones de botones: data-act
const F = {}; // envíos de formularios: data-form
document.addEventListener('click', e => {
  const el = e.target.closest('[data-act]'); if (!el) return;
  const fn = A[el.dataset.act]; if (!fn) return;
  if (el.tagName !== 'A') e.preventDefault();
  Promise.resolve().then(() => fn(el.dataset, el, e)).catch(err => { if (!(err && err.user)) console.error(err); toast(errMsg(err), 'bad'); });
});
document.addEventListener('submit', async e => {
  e.preventDefault();
  const f = e.target, fn = F[f.dataset.form]; if (!fn || f._busy) return;
  const fid = f.getAttribute('id'); // f.id puede ser un campo llamado "id"
  const btns = [...document.querySelectorAll('button[form="' + fid + '"],#' + fid + ' button[type=submit]')];
  f._busy = true; btns.forEach(b => { b.disabled = true; });
  try { await fn(formData(f), f, e.submitter); } catch (err) { if (!(err && err.user)) console.error(err); toast(errMsg(err), 'bad'); }
  f._busy = false; btns.forEach(b => { b.disabled = false; });
});
document.addEventListener('keydown', e => { if (e.key === 'Escape' && sheets.length && !document.querySelector('.dialog')) closeSheet(); });
A.go = d => { closeAll(); go(d.r); };
A.close = () => closeSheet();
A.nowa = () => toast('Este cliente no tiene WhatsApp registrado. Agrégalo en su expediente.', 'bad');
A.ro = () => toast('Tu usuario es de solo consulta.', 'bad');
A.logout = async () => {
  if (!(await confirmBox('Cerrar sesión', 'Vas a salir de esta cuenta en este dispositivo.', 'Cerrar sesión'))) return;
  if (window.claude && window.claude.signOut) await window.claude.signOut();
};
