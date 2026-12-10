/* VILLA LAS FLORES — las cinco secciones: Inicio, Lotes, Clientes, Cobranza y Más. */
'use strict';
const VIEWS = {};

function dual(o) { // cantidades separadas por moneda, nunca sumadas
  const u = o.USD > 0, m = o.MXN > 0;
  if (u && m) return money(o.USD, 'USD') + '<small>' + money(o.MXN, 'MXN') + '</small>';
  if (m) return money(o.MXN, 'MXN');
  if (u) return money(o.USD, 'USD');
  return '$0';
}
function cargoWord(x, c) {
  if (!x) return 'su pago';
  if (x.tipo === 'enganche') return 'su enganche';
  if (x.tipo === 'mensualidad') return c && c.diaPago === 'ambos' ? 'su pago quincenal' : 'su mensualidad';
  return 'su pago';
}
function reminderCard(r, compact) {
  const cur = r.c.moneda, name = fullName(r.cl);
  const tone = r.tipo === 'vencido' ? 'bad' : r.tipo === 'hoy' ? 'warn' : r.tipo === 'pagado' ? 'ok' : (r.dias <= 7 ? 'warn' : 'info');
  const st = r.tipo === 'pagado' ? chip('Pagado', 'ok') : chip(L.diasTxt(r.dias), tone);
  const what = r.tipo === 'vencido' ? (r.n > 1 ? r.n + ' pagos vencidos' : (r.x.label || 'Pago vencido')) : (r.x.label || 'Pago');
  const parcial = r.tipo !== 'pagado' && r.x && r.x.pagado > 0 && r.x.pendiente > 0 ? '<div class="tiny muted">Falta cubrir; ya abonó ' + money(r.x.pagado) + '</div>' : '';
  const eq = r.tipo !== 'pagado' ? equiv(r.monto, cur) : '';
  let btns = '';
  if (r.tipo !== 'pagado') {
    btns = '<div class="row wrap acts">' + (canW() ? '<button type="button" class="btn sm soft" data-act="pago" data-c="' + r.c.id + '">Cobrar</button>' : '') +
      waBtn(r.cl, msgRecordatorio(r), compact ? 'Recordar' : 'WhatsApp', 'sm') +
      (compact ? '' : '<button type="button" class="btn sm ghost" data-act="exp" data-id="' + esc(r.c.clienteId) + '">Expediente</button>') + '</div>';
    if (compact && r.tipo === 'vencido') btns = '<div class="row wrap acts"><button type="button" class="btn sm ghost" data-act="exp" data-id="' + esc(r.c.clienteId) + '">Expediente</button>' + waBtn(r.cl, msgRecordatorio(r), 'WhatsApp', 'sm') + '</div>';
  }
  return '<div class="card ' + tone + '"><div class="row top between"><button type="button" class="grow" style="background:none;border:0;padding:0;text-align:left" data-act="exp" data-id="' + esc(r.c.clienteId) + '"><h3>' + esc(name) + '</h3><div class="muted small">' + esc(lotLabel(r.lt)) + ' · ' + esc(what) + '</div></button>' +
    '<div class="right"><div class="amt">' + money(r.monto, cur) + '</div>' + (eq ? '<div class="tiny muted">' + eq + '</div>' : '') + '</div></div>' +
    '<div class="row wrap between">' + st + '<span class="small muted">' + (r.tipo === 'vencido' ? 'Venció el ' : 'Vence el ') + L.fdate(r.due, true) + '</span></div>' + parcial + btns + '</div>';
}
function onboarding() {
  if (S.clientes.length || S.contratos.length) return '';
  return '<div class="banner">' + ic('flag') + '<div><b>Tu desarrollo está listo para empezar.</b><br>1. Revisa cuántos lotes tiene cada manzana en Más → Configuración.<br>2. Registra el dólar de hoy.<br>3. Captura tu primera venta.</div></div>';
}

/* ---------- INICIO ---------- */
VIEWS.inicio = function () {
  const st = lotStats(), ms = monthStats(), rec = recordatorios(), tc = tcHoy(), today = L.today();
  const both = (ms.esperado.USD > 0 || ms.cobrado.USD > 0) && (ms.esperado.MXN > 0 || ms.cobrado.MXN > 0);
  const porValidar = S.pagos.filter(p => p.estado === 'pendiente').length;
  const pct = k => (st.total ? (st[k] / st.total * 100).toFixed(2) : 0);
  let h = '<section class="hero"><div class="hero-top"><div><h1>' + esc(S.cfg.nombre) + '</h1><div class="sub">' + (S.cfg.nombre !== APP_NAME ? APP_NAME + ' · ' : '') + L.fdate(today) + '</div></div>' +
    '<button type="button" class="tc-pill" data-act="tc">' + (tc ? '<b>' + money(tc.valor) + '</b><span>dólar · ' + (tc.fecha === today ? 'hoy' : L.fdate(tc.fecha, true)) + '</span>' : '<b>Dólar</b><span>sin registrar</span>') + '</button></div>' +
    '<div class="tri"><div><span class="lab">Debo cobrar este mes</span><span class="val">' + dual(ms.esperado) + '</span></div>' +
    '<div class="ya"><span class="lab">Ya cobré</span><span class="val">' + dual(ms.cobrado) + '</span></div>' +
    '<div class="falta"><span class="lab">Falta por cobrar</span><span class="val">' + dual(ms.falta) + '</span></div></div>' +
    (both ? '<div class="sub tiny">Dólares y pesos se muestran por separado. No se suman sin conversión.</div>' : '') + '</section>';
  h += onboarding();
  if (tc && tc.fecha !== today && isAdmin()) h += '<div class="banner warn">' + ic('dollar') + '<div class="grow">El dólar no se ha actualizado hoy. Último: ' + money(tc.valor) + ' del ' + L.fdate(tc.fecha, true) + '.</div><button type="button" class="link" data-act="tc">Actualizar</button></div>';
  const apV = solVigentes().slice().sort((a, b) => (((a.apartado || {}).vigencia || '9') < ((b.apartado || {}).vigencia || '9') ? -1 : 1)), apU = solPorVencer().length;
  if (apV.length) h += '<section class="sec"><div class="sec-h"><h2>Preliminares pendientes <span class="count ' + (apU ? 'warn' : '') + '">' + apV.length + '</span></h2><button type="button" class="link" data-act="solicitudes">Ver todos</button></div>' + (apU ? '<div class="small muted" style="padding:0 4px">' + apU + (apU === 1 ? ' vence' : ' vencen') + ' en los próximos 7 días o ya venció.</div>' : '') + apV.slice(0, 6).map(solVenceCard).join('') + (apV.length > 6 ? '<button type="button" class="btn sm ghost" data-act="solicitudes">Ver los ' + apV.length + ' preliminares</button>' : '') + '</section>';
  if (porValidar && isAdmin()) h += '<div class="banner warn">' + ic('shield') + '<div class="grow"><b>' + porValidar + (porValidar === 1 ? ' pago espera' : ' pagos esperan') + ' que confirmes haber recibido el dinero.</b></div><button type="button" class="link" data-act="corte">Ver corte</button></div>';
  h += '<div class="quick"><button type="button" class="main" data-act="pago"><span class="qi">' + ic('dollar') + '</span>Registrar pago</button>' +
    '<button type="button" data-act="solicitud"><span class="qi">' + ic('file') + '</span>Apartado preliminar</button>' +
    '<button type="button" data-act="venta"><span class="qi">' + ic('tag') + '</span>Nueva venta</button>' +
    '<button type="button" data-act="cliNuevo"><span class="qi">' + ic('userplus') + '</span>Registrar cliente</button>' +
    '<button type="button" data-act="go" data-r="lotes"><span class="qi">' + ic('grid') + '</span>Ver lotes</button>' +
    '<button type="button" class="last" data-act="tc"><span class="qi">' + ic('refresh') + '</span>Actualizar dólar</button></div>';
  if (rec.vencidos.length) h += '<section class="sec"><div class="sec-h"><h2>Clientes atrasados <span class="count bad">' + rec.vencidos.length + '</span></h2><button type="button" class="link" data-act="go" data-r="cobranza">Ver todos</button></div>' + rec.vencidos.slice(0, 4).map(r => reminderCard(r, true)).join('') + '</section>';
  if (rec.hoy.length) h += '<section class="sec"><div class="sec-h"><h2>Pagan hoy <span class="count warn">' + rec.hoy.length + '</span></h2></div>' + rec.hoy.slice(0, 6).map(r => reminderCard(r, true)).join('') + '</section>';
  h += '<section class="sec"><div class="sec-h"><h2>Próximos pagos <span class="count">' + rec.proximos.length + '</span></h2>' + (rec.proximos.length > 5 ? '<button type="button" class="link" data-act="go" data-r="cobranza">Ver todos</button>' : '') + '</div>' +
    (rec.proximos.length ? rec.proximos.slice(0, 5).map(r => reminderCard(r, true)).join('') : '<div class="card">' + emptyBox('Sin pagos en los próximos 30 días', 'Cuando registres ventas a mensualidades, aquí verás quién paga el día 1 y quién el día 15.') + '</div>') + '</section>';
  h += '<section class="sec"><div class="sec-h"><h2>Lotes</h2><button type="button" class="link" data-act="go" data-r="lotes">Ver inventario</button></div>' +
    '<div class="bar" role="img" aria-label="Distribución de lotes por estado">' + ['disponible', 'apartado', 'vendido', 'liquidado', 'bloqueado'].map(k => '<i class="' + k + '" style="width:' + pct(k) + '%"></i>').join('') + '</div>' +
    '<div class="stats"><div class="stat"><b>' + st.total + '</b><span>Total de lotes</span></div>' +
    '<div class="stat"><b>' + st.disponible + '</b><span><i class="sw disponible"></i>Disponibles</span></div>' +
    '<div class="stat"><b>' + st.apartado + '</b><span><i class="sw apartado"></i>Apartados</span></div>' +
    '<div class="stat"><b>' + st.vendido + '</b><span><i class="sw vendido"></i>Vendidos</span></div>' +
    '<div class="stat"><b>' + st.liquidado + '</b><span><i class="sw liquidado"></i>Liquidados</span></div>' +
    '<div class="stat"><b>' + S.clientes.length + '</b><span>Clientes</span></div></div></section>';
  return h;
};

/* ---------- LOTES ---------- */
function lotTile(l) {
  const cl = l.clienteId ? cliente(l.clienteId) : null;
  let who = '';
  if (cl) who = fullName(cl);
  else if (l.estado === 'apartado' && l.apartado && l.apartado.nombre) who = l.apartado.nombre;
  else if (l.estado === 'disponible') who = l.precioTotal > 0 ? money(l.precioTotal, l.moneda) : (l.superficie > 0 ? l.superficie + ' m²' : 'Disponible');
  else who = ESTADOS[l.estado].t;
  return '<button type="button" class="lot ' + l.estado + '" data-act="lote" data-id="' + l.id + '" aria-label="Lote ' + l.numero + ', ' + esc(l.mzNombre) + ', ' + ESTADOS[l.estado].t + '"><span class="n"><small>Lote</small>' + L.p2(l.numero) + '</span><span class="who">' + esc(who) + '</span></button>';
}
VIEWS.lotes = function () {
  const all = lots(), sel = S.ui.mz, st = lotStats();
  let h = '<div class="top"><div><h1>Lotes</h1><div class="sub">' + st.total + ' lotes · ' + st.disponible + ' disponibles</div></div></div>';
  h += '<div class="seg" role="group" aria-label="Manzana"><button type="button" data-act="mz" data-m="todas" aria-pressed="' + (sel === 'todas') + '">Todas</button>' +
    S.cfg.manzanas.map(m => '<button type="button" data-act="mz" data-m="' + esc(m.id) + '" aria-pressed="' + (sel === m.id) + '">' + esc(m.nombre) + '</button>').join('') + '</div>';
  h += '<div class="legend">' + Object.keys(ESTADOS).map(k => '<span><i class="sw ' + k + '"></i>' + ESTADOS[k].t + '</span>').join('') + '</div>';
  S.cfg.manzanas.filter(m => sel === 'todas' || sel === m.id).forEach(m => {
    const ls = all.filter(l => l.mz === m.id), disp = ls.filter(l => l.estado === 'disponible').length;
    h += '<section class="sec"><div class="mz-h"><h3>' + esc(m.nombre) + '</h3><span class="small muted">' + ls.length + ' lotes · ' + disp + ' disponibles</span></div>' +
      (ls.length ? '<div class="lots">' + ls.map(lotTile).join('') + '</div>' : emptyBox('Sin lotes', 'Indica cuántos lotes tiene esta manzana en Configuración.')) + '</section>';
  });
  if (!S.cfgExists && isAdmin()) h += '<div class="banner">' + ic('settings') + '<div class="grow">Se muestran 9 lotes por manzana como punto de partida. Ajusta la distribución real.</div><button type="button" class="link" data-act="config">Configurar</button></div>';
  return h;
};
A.mz = d => { S.ui.mz = d.m; paint(); };

/* ---------- CLIENTES ---------- */
function clientHay(c) {
  const parts = [fullName(c), c.telefono, c.whatsapp, c.correo, c.curp];
  // Para permitir buscar también por datos que vienen en documentos (ej. "clave catastral").
  (c.docs || []).forEach(d => { if (!d) return; parts.push(d.nombre || d.name || '', d.cat || ''); });
  contratosDe(c.id).concat(solVigentes(c.id)).forEach(k => { const l = lot(k.loteId); if (l) parts.push(l.mzNombre, 'manzana ' + l.mzNum, 'mz ' + l.mzNum, 'lote ' + l.numero, 'lote ' + L.p2(l.numero), 'm' + l.mzNum + ' l' + l.numero, catKey(l), catNorm(catKey(l))); });
  return parts.join(' ').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
}

/* ---------- BÚSQUEDA POR CLAVE CATASTRAL ---------- */
/* Acepta "clave catastral: 4-AE001001" y también la clave sola: "4-AE001001". */
function catBusca(rawQ) {
  const txt = String(rawQ || '').trim();
  const out = { on: false, key: '', lotes: [] };
  if (!txt) return out;
  const habla = /catastr/.test(txt.toLowerCase());
  let key = '';
  const m = /catastr\w*\s*[:\-]?\s*([A-Za-z0-9][A-Za-z0-9\-\/_\.]{2,})/i.exec(txt);
  if (m) key = m[1].trim();
  else if (!habla && /^[A-Za-z0-9][A-Za-z0-9\-\/_\.]{2,}$/.test(txt) && /\d/.test(txt)) key = txt;
  const conClave = lots().filter(l => catKey(l));
  if (habla) { out.on = true; out.key = key; out.lotes = key ? conClave.filter(l => catMatch(l, key)) : conClave; }
  else if (key) { const hits = conClave.filter(l => catMatch(l, key)); if (hits.length) { out.on = true; out.key = key; out.lotes = hits; } }
  return out;
}
function catCard(l) {
  const e = ESTADOS[l.estado] || ESTADOS.disponible;
  const cl = l.clienteId ? cliente(l.clienteId) : null;
  const ap = l.apartado && l.apartado.nombre ? l.apartado.nombre : '';
  const mz = l.catastroManzana || '', lt = l.catastroLote || '';
  const mismo = (a, b) => { const x = String(a || '').replace(/\D/g, ''), y = String(b || '').replace(/\D/g, ''); if (x && y) return String(parseInt(x, 10)) === String(parseInt(y, 10)); return String(a || '').trim().toLowerCase() === String(b || '').trim().toLowerCase(); };
  const dif = (mz && !mismo(mz, mzShort(l.mzNombre).replace(/^Mz\s*/i, ''))) || (lt && !mismo(lt, L.p2(l.numero)));
  return '<div class="card tap cat-card"><div class="row between top"><div class="grow">' +
    '<div class="tiny muted">Manzana · Lote</div><h3>' + esc(mzShort(l.mzNombre)) + ' · Lote ' + esc(L.p2(l.numero)) + '</h3>' +
    '<div class="tiny muted">Clave catastral</div><div class="cat-key">' + esc(catKey(l)) + '</div>' +
    (dif ? '<div class="tiny muted">En la notificación: Mz ' + esc(mz || '?') + ' · Lote ' + esc(lt || '?') + '</div>' : '') +
    '</div><div class="right">' + chip(e.t, e.c) + '</div></div>' +
    '<div class="row between"><span class="tiny muted">' + (cl ? 'Comprador: ' + esc(fullName(cl)) : ap ? 'Apartado: ' + esc(ap) : 'Sin comprador asignado') + '</span>' +
    '<span class="row"><button type="button" class="btn sm ghost" data-act="lote" data-id="' + esc(l.id) + '">Ver lote</button>' +
    (cl ? '<button type="button" class="btn sm ghost" data-act="exp" data-id="' + esc(cl.id) + '">Expediente</button>' : '') + '</span></div></div>';
}
function catHtml(res) {
  if (!res.on) return '';
  let h = '<section class="sec"><div class="sec-h"><h2>Clave catastral' + (res.key ? ' <span class="count ok">' + esc(res.key) + '</span>' : '') + '</h2></div>';
  if (!res.lotes.length) {
    h += '<div class="card">' + emptyBox('Sin resultados', 'Ninguna clave catastral capturada coincide con "' + esc(res.key || 'la búsqueda') + '".') +
      (canW() && res.key ? '<button type="button" class="btn" data-act="cataNuevo" data-key="' + esc(res.key) + '">' + ic('plus', 's') + 'Registrar esta clave en un lote</button>' : '') + '</div>';
  } else h += res.lotes.map(catCard).join('');
  return h + '</section>';
}
function clientListHtml() {
  const rawQ = String(S.ui.q || '');
  const q = rawQ.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').trim();
  const terms = q.split(/\s+/).map(t => t.replace(/[^a-z0-9\-]/g, '')).filter(Boolean);
  const digits = q.replace(/\D/g, '');
  const cat = catBusca(rawQ);
  let list = S.clientes.slice().sort((a, b) => fullName(a).localeCompare(fullName(b), 'es'));
  if (cat.on) {
    // Búsqueda por clave catastral: primero sale el lote con su manzana y su clave.
    const cids = new Set(cat.lotes.map(l => l.clienteId).filter(Boolean));
    list = list.filter(c => cids.has(c.id));
  } else if (terms.length) list = list.filter(c => {
    const h = clientHay(c);
    const matchTerms = terms.every(t => h.includes(t));
    const matchPhone = digits.length >= 4 && String(c.telefono || '').replace(/\D/g, '').includes(digits);
    return matchTerms || matchPhone;
  });
  const catSec = catHtml(cat);
  if (!S.clientes.length) return '<div class="card">' + emptyBox('Todavía no hay clientes', 'Registra a tu primer comprador con su nombre y teléfono. El resto del expediente se puede completar después.', canW() ? '<button type="button" class="btn" data-act="cliNuevo">' + ic('userplus') + 'Registrar cliente</button>' : '') + '</div>';
  if (!list.length) return catSec + '<div class="card">' + emptyBox('Sin resultados', cat.on ? 'Ninguna clave catastral coincide con la búsqueda.' : 'Prueba con el nombre, el teléfono, la manzana o el número de lote.') + '</div>';
  return catSec + list.map(c => {
    const st = clientStatus(c.id), cs = contratosDe(c.id);
    const aps = solVigentes(c.id);
    let where = cs.length ? cs.map(k => lotLabel(lot(k.loteId))).join(' · ') : aps.length ? aps.map(k => lotLabel(lot(k.loteId))).join(' · ') + ' · apartado' : (c.telefono || 'Sin lote asignado');
    // La clave catastral del lote va junto al lote y la manzana del cliente.
    const cataDe = cs.concat(aps).map(k => lot(k.loteId)).filter(l => l && catKey(l));
    if (cataDe.length) where += ' · Clave catastral ' + cataDe.map(l => catKey(l)).join(', ');
    const saldo = cs.length === 1 && S.acc[cs[0].id] ? '<div class="right"><div class="amt">' + money(S.acc[cs[0].id].saldo, cs[0].moneda) + '</div><div class="tiny muted">saldo</div></div>' : '';
    return '<button type="button" class="card tap" data-act="exp" data-id="' + esc(c.id) + '"><div class="row"><span class="avatar">' + esc(initials(c)) + '</span><div class="grow"><h3>' + esc(fullName(c)) + '</h3><div class="muted small">' + esc(where) + '</div></div>' + saldo + '</div><div class="row between">' + chip(st.t, st.c) + ic('chev', 's') + '</div></button>';
  }).join('');
}
VIEWS.clientes = function () {
  return '<div class="top"><div><h1>Clientes</h1><div class="sub">' + S.clientes.length + (S.clientes.length === 1 ? ' registrado' : ' registrados') + '</div></div>' + (canW() ? '<button type="button" class="btn sm" data-act="cliNuevo">' + ic('plus', 's') + 'Cliente</button>' : '') + '</div>' +
    '<label class="search" for="cliQ">' + ic('search') + '<input id="cliQ" type="search" placeholder="Nombre, teléfono, manzana, lote o clave catastral" value="' + esc(S.ui.q) + '" autocomplete="off" data-in="cliQ"></label>' +
    '<div class="stack" id="cliList">' + clientListHtml() + '</div>';
};
document.addEventListener('input', e => {
  if (e.target.dataset && e.target.dataset.in === 'cliQ') { S.ui.q = e.target.value; const b = document.getElementById('cliList'); if (b) b.innerHTML = clientListHtml(); }
});

/* ---------- COBRANZA ---------- */
function pagoRow(p) {
  const c = contrato(p.contratoId), cl = cliente(p.clienteId), l = c ? lot(c.loteId) : null;
  const st = p.estado === 'confirmado' ? chip('Confirmado', 'ok') : p.estado === 'pendiente' ? chip('Por validar', 'warn') : chip('Anulado', 'bad');
  return '<button type="button" class="card tap" data-act="verPago" data-id="' + esc(p.id) + '"><div class="row top between"><div class="grow"><h3>' + esc(fullName(cl)) + '</h3><div class="muted small">' + esc(p.concepto || 'Pago') + ' · ' + esc(lotLabel(l)) + '</div></div><div class="right"><div class="amt"' + (p.estado === 'anulado' ? ' style="text-decoration:line-through"' : '') + '>' + money(p.montoRecibido, p.monedaRecibida) + '</div><div class="tiny muted">' + L.fdate(p.fecha, true) + '</div></div></div><div class="row between">' + st + '<span class="tiny muted">Folio ' + esc(p.folio || '') + '</span></div></button>';
}
VIEWS.cobranza = function () {
  const ms = monthStats(), tab = S.ui.cobTab, dia = S.ui.cobDia;
  let h = '<div class="top"><div><h1>Cobranza</h1><div class="sub">' + L.fmonth(L.ym(L.today())) + '</div></div>' + (canW() ? '<button type="button" class="btn sm" data-act="pago">' + ic('plus', 's') + 'Pago</button>' : '') + '</div>';
  h += '<button type="button" class="btn soft" data-act="corte">' + ic('wallet') + 'Corte del día: mi tabla de dinero recibido</button>';
  h += '<section class="hero" style="padding:14px"><div class="tri"><div><span class="lab">Debo cobrar</span><span class="val">' + dual(ms.esperado) + '</span></div><div class="ya"><span class="lab">Ya cobré</span><span class="val">' + dual(ms.cobrado) + '</span></div><div class="falta"><span class="lab">Falta</span><span class="val">' + dual(ms.falta) + '</span></div></div></section>';
  h += '<div class="seg fill" role="group" aria-label="Vista"><button type="button" data-act="cobtab" data-t="rec" aria-pressed="' + (tab === 'rec') + '">Recordatorios</button><button type="button" data-act="cobtab" data-t="pagos" aria-pressed="' + (tab === 'pagos') + '">Pagos recibidos</button></div>';
  if (tab === 'pagos') {
    const pend = S.pagos.filter(p => p.estado === 'pendiente'), rest = S.pagos.filter(p => p.estado !== 'pendiente').slice(0, 80);
    if (pend.length) h += '<section class="sec"><div class="sec-h"><h2>Por validar <span class="count warn">' + pend.length + '</span></h2></div>' + pend.map(pagoRow).join('') + '</section>';
    h += '<section class="sec"><div class="sec-h"><h2>Pagos recibidos</h2></div>' + (rest.length ? rest.map(pagoRow).join('') : '<div class="card">' + emptyBox('Aún no hay pagos', 'Cada pago que registres queda aquí con su recibo.') + '</div>') + '</section>';
    return h;
  }
  const rec = recordatorios(dia);
  h += '<div class="seg" role="group" aria-label="Día de pago"><button type="button" data-act="cobdia" data-d="todos" aria-pressed="' + (dia === 'todos') + '">Todos</button><button type="button" data-act="cobdia" data-d="1" aria-pressed="' + (dia === '1') + '">' + ic('calendar', 's') + 'Pagan el día 1</button><button type="button" data-act="cobdia" data-d="15" aria-pressed="' + (dia === '15') + '">' + ic('calendar', 's') + 'Pagan el día 15</button></div>';
  const sec = (t, cls, arr, emptyT) => '<section class="sec"><div class="sec-h"><h2>' + t + ' <span class="count ' + (arr.length ? cls : '') + '">' + arr.length + '</span></h2></div>' + (arr.length ? arr.map(r => reminderCard(r)).join('') : '<div class="card"><div class="muted center">' + emptyT + '</div></div>') + '</section>';
  h += sec('Pagos vencidos', 'bad', rec.vencidos, 'Nadie está atrasado.');
  h += sec('Pagan hoy', 'warn', rec.hoy, 'No hay vencimientos hoy.');
  h += sec('Próximos a pagar', '', rec.proximos, 'Sin vencimientos en los próximos 30 días.');
  h += sec('Pagos completados del mes', '', rec.completados, 'Todavía no hay vencimientos de este mes cubiertos.');
  const adel = vigentes().map(k => ({ k: k, a: S.acc[k.id] })).filter(x => x.a && x.a.montoAdelantado > 0 && !x.a.liquidado);
  h += '<section class="sec"><div class="sec-h"><h2>Con pagos adelantados <span class="count">' + adel.length + '</span></h2></div>' + (adel.length ? adel.map(x => {
    const cl = cliente(x.k.clienteId), nx = x.a.next;
    return '<button type="button" class="card tap ok" data-act="exp" data-id="' + esc(x.k.clienteId) + '" data-tab="cuenta"><div class="row top between"><div class="grow"><h3>' + esc(fullName(cl)) + '</h3><div class="muted small">' + esc(lotLabel(lot(x.k.loteId))) + '</div></div><div class="right"><div class="amt">' + money(x.a.montoAdelantado, x.k.moneda) + '</div><div class="tiny muted">adelantado</div></div></div><div class="small">' + (x.a.adelantadas ? '<b>' + x.a.adelantadas + (x.a.adelantadas === 1 ? ' pago cubierto' : ' pagos cubiertos') + ' por adelantado.</b> ' : '') + (nx ? 'No hay que cobrarle hasta el ' + L.fdate(nx.due, true) + ' (' + money(nx.pendiente, x.k.moneda) + ').' : '') + '</div></button>';
  }).join('') : '<div class="card"><div class="muted center">Nadie lleva pagos adelantados.</div></div>') + '</section>';
  h += '<div class="muted small center">Se puede recibir un pago cualquier día. Los días 1 y 15 son la fecha límite; pagar antes no tiene penalización.</div>';
  return h;
};
A.cobtab = d => { S.ui.cobTab = d.t; closeAll(); go('cobranza'); };
A.cobdia = d => { S.ui.cobDia = d.d; paint(); };

/* ---------- MÁS ---------- */
VIEWS.mas = function () {
  const it = (act, icn, t, d) => '<button type="button" data-act="' + act + '"><span class="mi">' + ic(icn) + '</span><span class="grow"><b>' + t + '</b><span class="d">' + d + '</span></span>' + ic('chev', 's') + '</button>';
  const tc = tcHoy();
  return '<div class="top"><div><h1>Más</h1><div class="sub">' + esc(S.me.name || 'Sesión iniciada') + ' · ' + esc(roleLabel()) + '</div></div></div><div class="menu">' +
    it('solicitudes', 'file', 'Apartados preliminares', solVigentes().length + ' vigentes · el primer paso de cada venta') +
    it('venta', 'tag', 'Nueva venta', 'Asigna un lote y genera su calendario de pagos') +
    it('prospectos', 'flag', 'Prospectos', S.prospectos.length + ' en seguimiento') +
    (isAdmin() ? it('reportes', 'chart', 'Reportes y finanzas', 'Ingresos, egresos, cobranza y saldos en Excel o PDF') + it('egresos', 'wallet', 'Egresos', 'Anota cada gasto por fecha, concepto y comentario') : '') +
    (isAdmin() || isAsesor() ? it('comisiones', 'users', 'Comisiones y asesores', isAsesor() ? 'Tus comisiones y recibos' : (S.asesores.length + ' asesores · pago de comisiones con recibo')) : '') +
    it('tc', 'dollar', 'Tipo de cambio del día', tc ? '1 USD = ' + money(tc.valor, 'MXN') : 'Sin registrar') +
    it('config', 'settings', 'Configuración', 'Desarrollo, manzanas, recibos y usuarios') +
    (isAdmin() ? it('cobradores', 'wallet', 'Quién puede recibir pagos', (cobradores().length ? cobradores().length + (cobradores().length === 1 ? ' persona' : ' personas') : 'Sin nombres') + ' · aparecen al capturar pagos') + it('cuentas', 'users', 'Cuentas y roles', 'Aprobar registros y asignar administrador, colaborador o asesor') + it('respaldo', 'download', 'Respaldo completo', 'ZIP con datos, fotos y documentos de Supabase. Pide tu contraseña') + it('datos', 'download', 'Importar y exportar', 'JSON, Excel, XML y CSV, sin las fotos') : '') +
    it('corte', 'wallet', 'Corte del día', 'Tabla del dinero recibido por cada cuenta y cierre diario') +
    it('historial', 'history', 'Historial de cambios', 'Quién registró o corrigió cada movimiento') + '</div>';
};

A.cuentas = async () => {
  if (!isAdmin()) { toast('Solo el administrador aprueba cuentas.', 'bad'); return; }
  if (!window.claude || !window.claude.listProfiles) { toast('Falta la conexión a Supabase.', 'bad'); return; }
  let rows = [];
  try { rows = await window.claude.listProfiles(); } catch (e) { toast(errMsg(e), 'bad'); return; }
  const rolDe = p => {
    const r = String(p.rol || '').toLowerCase();
    if (r === 'administrador' || r === 'owner' || r === 'editor') return 'admin';
    if (r === 'asesor' || r === 'vendedor') return 'asesor';
    if (r === 'pendiente' || r === 'pending') return 'pendiente';
    return r === 'admin' || r === 'colaborador' ? r : 'colaborador';
  };
  openSheet({
    wide: true, title: 'Cuentas y roles',
    body: () => rows.length ? rows.map(p => {
      const rol = rolDe(p);
      const nombre = [p.nombre || p.name || '', p.apellidos || ''].filter(Boolean).join(' ') || p.email || 'Sin nombre';
      return '<form class="card stack" data-form="cuenta"><input type="hidden" name="id" value="' + esc(p.id) + '"><div><b>' + esc(nombre) + '</b><div class="small muted">' + esc(p.email || 'Sin correo en el perfil') + '</div></div>' +
        fsel('Rol', 'rol', rol, [['pendiente', 'Pendiente de aprobación'], ['admin', 'Administrador'], ['colaborador', 'Colaborador'], ['asesor', 'Asesor']], { pre: 'cu' + String(p.id).replace(/-/g, '') }) +
        '<label class="row"><input type="checkbox" name="activo"' + (p.activo !== false && rol !== 'pendiente' ? ' checked' : '') + '><span>Aprobada: puede iniciar sesión</span></label>' +
        '<button type="submit" class="btn sm ok">Guardar</button></form>';
    }).join('') : '<div class="card">' + emptyBox('Sin cuentas', 'Cuando alguien cree su cuenta aparecerá aquí.') + '</div>'
  });
};
F.cuenta = async f => {
  if (!isAdmin()) return;
  const rol = ['admin', 'colaborador', 'asesor', 'pendiente'].indexOf(f.rol) >= 0 ? f.rol : 'colaborador';
  const activo = rol === 'pendiente' ? false : !!f.activo;
  await window.claude.saveProfile(f.id, { rol: rol, activo: activo });
  toast(activo ? 'Cuenta aprobada' : 'Cuenta actualizada', 'ok');
  closeSheet();
  A.cuentas();
};
