/* VILLA LAS FLORES — corte del día: la tabla de dinero recibido por cada cuenta, correcciones del colaborador y cierre con archivo. */
'use strict';
const dayOf = ts => L.iso(new Date(ts || 0));
const corteId = (uid, fecha) => (uid || 'sin-cuenta') + '_' + fecha;
const corteDe = (uid, fecha) => S.cortes.find(c => c.id === corteId(uid, fecha)) || null;
const pagoCerrado = p => !!corteDe(p.uid, dayOf(p.ts)); // ya entró en un corte cerrado: el colaborador no lo puede cambiar
const pagoEditable = p => !!p && p.estado === 'pendiente' && canW() && (isAdmin() || (p.uid === S.me.id && !pagoCerrado(p)));

/* Todo el dinero capturado por una cuenta en un día: pagos y apartados. */
function corteItems(uid, fecha) {
  const out = [];
  S.pagos.forEach(p => {
    if (p.auto || dayOf(p.ts) !== fecha || (uid && p.uid !== uid)) return;
    const k = contrato(p.contratoId);
    out.push({ tipo: 'pago', id: p.id, ts: p.ts, uid: p.uid, folio: p.folio, cliente: fullName(cliente(p.clienteId)), lote: lotLabel(k ? lot(k.loteId) : lot(p.loteId)), concepto: p.concepto || 'Pago', monto: p.montoRecibido, moneda: p.monedaRecibida, metodo: p.metodo || 'Efectivo', estado: p.estado, recibio: p.recibio || '', cambios: (p.cambios || []).length });
  });
  S.solicitudes.forEach(s => {
    const ap = s.apartado || {};
    if (dayOf(s.ts) !== fecha || (uid && s.uid !== uid) || !(ap.monto > 0)) return;
    out.push({ tipo: 'apartado', id: 'ap-' + s.id, ts: s.ts, uid: s.uid, folio: s.id, cliente: fullName(cliente(s.clienteId)), lote: lotLabel(lot(s.loteId)), concepto: 'Apartado preliminar' + (ap.destino === 'gastos' ? ' (gastos adm.)' : ''), monto: ap.monto, moneda: ap.moneda, metodo: 'Efectivo', estado: s.estado === 'cancelada' ? 'anulado' : 'apartado', recibio: ap.recibio || '', cambios: 0 });
  });
  return out.sort((a, b) => (a.ts || 0) - (b.ts || 0));
}
function corteTotales(items) {
  const t = { USD: 0, MXN: 0, det: {}, n: 0, anulados: 0 };
  items.forEach(x => {
    if (x.estado === 'anulado') { t.anulados++; return; }
    const cur = x.moneda === 'MXN' ? 'MXN' : 'USD', k = x.metodo + ' · ' + cur;
    t[cur] = L.r2(t[cur] + x.monto); t.det[k] = L.r2((t.det[k] || 0) + x.monto); t.n++;
  });
  return t;
}
const CORTE_ST = { pendiente: ['Por confirmar', 'warn'], confirmado: ['Confirmado', 'ok'], anulado: ['Anulado', 'bad'], apartado: ['Apartado', 'info'] };
const hhmm = ts => { const d = new Date(ts || 0); return L.p2(d.getHours()) + ':' + L.p2(d.getMinutes()); };
function corteDiff(c, items) { // compara lo entregado al cierre contra lo que hoy dice el sistema
  const now = {}, out = [];
  items.forEach(x => { now[x.id] = x; });
  (c.items || []).forEach(o => {
    const x = now[o.id];
    if (!x) out.push(o.folio + ': ya no aparece');
    else if (x.estado === 'anulado') out.push(o.folio + ': fue anulado después del cierre');
    else if (x.monto !== o.monto || x.moneda !== o.moneda) out.push(o.folio + ': al cierre ' + money(o.monto, o.moneda) + ', hoy ' + money(x.monto, x.moneda));
  });
  items.forEach(x => { if (x.estado !== 'anulado' && !(c.items || []).some(o => o.id === x.id)) out.push(x.folio + ': se capturó después del cierre (' + money(x.monto, x.moneda) + ')'); });
  return out;
}

A.corte = () => {
  const st = { fecha: L.today(), uid: null };
  openSheet({
    wide: true, live: true, title: 'Corte del día', st: st,
    body: () => {
      const all = corteItems('', st.fecha), uids = [...new Set(all.map(x => x.uid).filter(Boolean))];
      if (S.me.id && uids.indexOf(S.me.id) < 0) uids.push(S.me.id);
      if (st.uid === null) st.uid = isAdmin() ? (uids.find(u => u !== S.me.id) || S.me.id || '') : (S.me.id || '');
      if (!isAdmin()) st.uid = S.me.id || '';
      const items = corteItems(st.uid, st.fecha), t = corteTotales(items), c = corteDe(st.uid, st.fecha), mio = st.uid === S.me.id, pend = items.filter(x => x.tipo === 'pago' && x.estado === 'pendiente');
      let h = '<div class="grid2 wrap">' + fld('Día', 'fecha', st.fecha, { type: 'date', pre: 'co' }) + (isAdmin() ? fsel('Cuenta', 'uid', st.uid, uids.map(u => [u, userName(u) + (u === S.me.id ? ' (yo)' : '')]), { pre: 'co' }) : '<div class="f"><span>Cuenta</span><div style="min-height:52px;display:flex;align-items:center"><b>' + esc(S.me.name || 'Mi cuenta') + '</b></div></div>') + '</div>';
      h += '<section class="hero" style="padding:14px"><div class="sub">Dinero recibido · ' + L.fdate(st.fecha) + '</div><div class="tri"><div><span class="lab">Dólares</span><span class="val">' + money(t.USD, 'USD') + '</span></div><div><span class="lab">Pesos</span><span class="val">' + money(t.MXN, 'MXN') + '</span></div><div><span class="lab">Movimientos</span><span class="val">' + t.n + '</span></div></div>' +
        (Object.keys(t.det).length ? '<div class="sub tiny">' + Object.keys(t.det).sort().map(k => esc(k) + ': ' + money(t.det[k])).join(' &nbsp;|&nbsp; ') + '</div>' : '') + '</section>';
      if (c) {
        const dif = corteDiff(c, items);
        h += '<div class="banner" style="background:var(--ok-bg);color:var(--ok)">' + ic('lock') + '<div><b>Día cerrado a las ' + hhmm(c.ts) + '.</b> Se entregan ' + money(c.usd, 'USD') + ' y ' + money(c.mxn, 'MXN') + '.' + (isAdmin() ? '' : ' Ya no se pueden cambiar estos pagos; cualquier corrección la hace el administrador.') + '</div></div>';
        h += dif.length ? '<div class="banner bad">' + ic('alert') + '<div><b>No coincide con lo entregado al cierre:</b><br>' + dif.map(esc).join('<br>') + '</div></div>' : '<div class="banner">' + ic('check') + '<div>El sistema coincide con el archivo del cierre.</div></div>';
      } else if (items.length) h += '<div class="banner warn">' + ic('alert') + '<div>Día abierto. ' + (mio ? 'Revisa la tabla, corrige lo que esté mal y cierra el día para generar tu archivo.' : 'Esta cuenta todavía no cierra su día.') + '</div></div>';
      h += items.length ? items.map(x => {
        const s = CORTE_ST[x.estado] || CORTE_ST.pendiente, p = x.tipo === 'pago' ? S.pagos.find(k => k.id === x.id) : null;
        return '<div class="card ' + s[1] + '"><div class="row top between"><button type="button" class="grow" style="background:none;border:0;padding:0;text-align:left" data-act="' + (x.tipo === 'pago' ? 'verPago' : 'verSolicitud') + '" data-id="' + esc(x.tipo === 'pago' ? x.id : x.folio) + '"><h3>' + esc(x.cliente) + '</h3><div class="muted small">' + hhmm(x.ts) + ' · ' + esc(x.concepto) + ' · ' + esc(x.lote) + '</div><div class="tiny muted">Folio ' + esc(x.folio) + ' · ' + esc(x.metodo) + (x.recibio ? ' · recibió ' + esc(x.recibio) : '') + '</div></button><div class="right"><div class="amt"' + (x.estado === 'anulado' ? ' style="text-decoration:line-through"' : '') + '>' + money(x.monto, x.moneda) + '</div></div></div>' +
          '<div class="row wrap between">' + chip(s[0], s[1]) + (x.cambios ? '<span class="tiny muted">Corregido ' + x.cambios + (x.cambios === 1 ? ' vez' : ' veces') + '</span>' : '') + (pagoEditable(p) ? '<button type="button" class="btn sm ghost" data-act="pagoEditar" data-id="' + esc(x.id) + '">' + ic('edit', 's') + 'Corregir</button>' : '') + '</div></div>';
      }).join('') : '<div class="card">' + emptyBox('Sin dinero recibido este día', 'Aquí aparece cada pago y apartado que capture esta cuenta.') + '</div>';
      if (mio && !c && items.length) h += '<button type="button" class="btn" data-act="corteCerrar">' + ic('lock') + 'CERRAR EL DÍA Y DESCARGAR MI ARCHIVO</button>';
      if (c || items.length) h += '<button type="button" class="btn ghost" data-act="cortePdf">' + ic('download') + (c ? 'Descargar archivo del corte' : 'Descargar la tabla como está ahora') + '</button>';
      if (isAdmin() && pend.length) h += '<button type="button" class="btn ok" data-act="corteConfirmar">' + ic('check') + 'Recibí el dinero: confirmar ' + pend.length + (pend.length === 1 ? ' pago' : ' pagos') + '</button>';
      if (isAdmin() && c) h += '<button type="button" class="link" style="align-self:center;color:var(--bad)" data-act="corteReabrir">Reabrir este día</button>';
      h += '<div class="muted small center">Los pagos de un colaborador no cambian saldos ni finanzas hasta que el administrador los confirma.</div>';
      return h;
    },
    mount: el => {
      const sh = sheets.find(x => x.el === el), f = $('#fco-fecha', el), u = $('#fco-uid', el);
      if (f) f.addEventListener('change', () => { if (L.valid(f.value)) { st.fecha = f.value; st.uid = null; f.blur(); paintSheet(sh); } });
      if (u) u.addEventListener('change', () => { st.uid = u.value; u.blur(); paintSheet(sh); });
    }
  });
};
A.corteCerrar = async () => {
  const st = topSheet().st, items = corteItems(S.me.id, st.fecha).filter(x => x.estado !== 'anulado'), t = corteTotales(items);
  if (!S.me.id) throw fail('No se pudo identificar tu cuenta.');
  if (!await confirmBox('Cerrar el día', 'Vas a entregar ' + money(t.USD, 'USD') + ' y ' + money(t.MXN, 'MXN') + ' en ' + t.n + (t.n === 1 ? ' movimiento' : ' movimientos') + '. Después de cerrar ya no podrás corregirlos.', 'Cerrar y descargar')) return;
  const c = { uid: S.me.id, fecha: st.fecha, ts: Date.now(), usd: t.USD, mxn: t.MXN, det: t.det, n: t.n, items: items.map(x => ({ id: x.id, folio: x.folio, tipo: x.tipo, cliente: x.cliente, lote: x.lote, concepto: x.concepto, monto: x.monto, moneda: x.moneda, metodo: x.metodo, recibio: x.recibio, hora: hhmm(x.ts) })) };
  await col('cortes').doc(corteId(S.me.id, st.fecha)).set(clean(c)); localAdd('cortes', Object.assign({ id: corteId(S.me.id, st.fecha) }, c));
  audit('Corte del día cerrado', L.fdate(st.fecha, true) + ' · ' + money(t.USD, 'USD') + ' y ' + money(t.MXN, 'MXN') + ' · ' + t.n + ' movimientos');
  toast('Día cerrado', 'ok'); await cortePdf(S.me.id, st.fecha);
};
A.cortePdf = () => { const st = topSheet().st; return cortePdf(st.uid, st.fecha); };
A.corteReabrir = async () => {
  const st = topSheet().st, c = corteDe(st.uid, st.fecha); if (!c) return;
  if (!await confirmBox('Reabrir el día', 'El colaborador podrá volver a corregir sus pagos sin confirmar y tendrá que cerrar de nuevo.', 'Reabrir', true)) return;
  await col('cortes').doc(c.id).delete(); audit('Corte del día reabierto', userName(st.uid) + ' · ' + L.fdate(st.fecha, true));
};
A.corteConfirmar = async () => {
  const st = topSheet().st, pend = corteItems(st.uid, st.fecha).filter(x => x.tipo === 'pago' && x.estado === 'pendiente');
  if (!await confirmBox('Confirmar pagos', 'Confirmas que recibiste el dinero de ' + pend.length + (pend.length === 1 ? ' pago' : ' pagos') + '. Se aplicarán a los saldos de los clientes.', 'Confirmar')) return;
  for (const x of pend) await A.pagoValidar({ id: x.id, quiet: 1 });
  toast('Pagos confirmados', 'ok');
};
async function cortePdf(uid, fecha) {
  const c = corteDe(uid, fecha), rows = c ? c.items : corteItems(uid, fecha).filter(x => x.estado !== 'anulado').map(x => Object.assign({ hora: hhmm(x.ts) }, x)), t = c ? { USD: c.usd, MXN: c.mxn, det: c.det || {}, n: c.n } : corteTotales(rows);
  toast('Preparando archivo…');
  const p = await pdfStart('CORTE DEL DÍA', L.fdate(fecha, true)), doc = p.doc;
  doc.setFont('helvetica', 'bold'); doc.setFontSize(14); doc.text(pt(userName(uid)), p.M, p.y); p.y += 16;
  doc.setFont('helvetica', 'normal'); doc.setFontSize(10); doc.setTextColor(86, 99, 121); doc.text(pt(c ? 'Día cerrado a las ' + hhmm(c.ts) + '. Este archivo es lo que se entrega.' : 'DÍA SIN CERRAR: tabla provisional, puede cambiar.'), p.M, p.y); doc.setTextColor(19, 32, 58); p.y += 22;
  pdfRows(p, [['Total en dólares', money(t.USD, 'USD')], ['Total en pesos', money(t.MXN, 'MXN')], ['Movimientos', String(t.n)]].concat(Object.keys(t.det).sort().map(k => [k, money(t.det[k])])));
  p.y += 10; pdfH(p, 'Dinero recibido');
  pdfTable(p, [{ t: 'Hora', w: 0.6 }, { t: 'Folio', w: 1.3 }, { t: 'Cliente', w: 2 }, { t: 'Lote', w: 1.2 }, { t: 'Concepto', w: 1.5 }, { t: 'Método', w: 1 }, { t: 'Recibió', w: 1 }, { t: 'Importe', k: 'm' }, { t: 'Mon.', w: 0.6 }], rows.map(x => [x.hora, x.folio, x.cliente, x.lote, x.concepto, x.metodo, x.recibio, x.monto, x.moneda]));
  pdfBreak(p, 90); p.y += 50; const w = (p.W - 2 * p.M - 40) / 2;
  doc.setDrawColor(86, 99, 121); doc.line(p.M, p.y, p.M + w, p.y); doc.line(p.M + w + 40, p.y, p.W - p.M, p.y);
  doc.setFontSize(9); doc.setTextColor(86, 99, 121); doc.text(pt('Entrega: ' + userName(uid)), p.M + w / 2, p.y + 13, { align: 'center' }); doc.text('Recibe: administrador (nombre y firma)', p.M + w + 40 + w / 2, p.y + 13, { align: 'center' });
  await pdfSave(p, 'Corte_' + fecha + '_' + userName(uid));
}

/* ---------- corrección de un pago sin confirmar: queda anotado qué decía antes ---------- */
A.pagoEditar = d => {
  const p = S.pagos.find(x => x.id === d.id), k = p && contrato(p.contratoId);
  if (!pagoEditable(p) || !k) { toast(p && pagoCerrado(p) ? 'El día ya está cerrado. Pide la corrección al administrador.' : 'Este pago ya no se puede corregir aquí.', 'bad'); return; }
  const o = { pre: 'pe' }, t = tcHoy();
  openSheet({
    title: 'Corregir pago ' + p.folio,
    body: () => '<div class="card info"><h3>' + esc(fullName(cliente(p.clienteId))) + '</h3><div class="muted small">' + esc(lotLabel(lot(k.loteId))) + ' · contrato en ' + k.moneda + '</div></div>' +
      '<form id="peForm" data-form="pagoEditar" class="stack l"><input type="hidden" name="pid" value="' + esc(p.id) + '">' + fseg('¿Qué recibiste?', 'moneda', p.monedaRecibida, [['USD', 'Recibí dólares'], ['MXN', 'Recibí pesos']], o) + fnum('Cantidad recibida', 'monto', p.montoRecibido, { pre: 'pe', cls: 'big' }) +
      fnum('Tipo de cambio (solo si la moneda es distinta a la del contrato)', 'tc', p.tipoCambio || (t ? t.valor : ''), o) + '<div class="grid2 wrap">' + fld('Fecha del pago', 'fecha', p.fecha, { type: 'date', pre: 'pe' }) + fsel('Concepto', 'concepto', p.concepto, CONCEPTOS, o) + '</div>' +
      fRecibio('pe', p.recibio || '') + '<div class="grid2 wrap">' + fsel('Método de pago', 'metodo', p.metodo, ['Efectivo', 'Transferencia', 'Depósito', 'Otro'], o) + fld('Referencia', 'referencia', p.referencia, o) + '</div>' + fld('¿Qué se corrigió y por qué?', 'motivo', '', { pre: 'pe', ph: 'Ej. capturé 2000 en vez de 200' }) + '</form>' +
      '<div class="banner">' + ic('history') + '<div>La corrección queda anotada en el historial con lo que decía antes.</div></div>',
    foot: () => '<button type="submit" form="peForm" class="btn">Guardar corrección</button>'
  });
};
F.pagoEditar = async f => {
  const p = S.pagos.find(x => x.id === f.pid), k = p && contrato(p.contratoId);
  if (!pagoEditable(p) || !k) throw fail('Este pago ya no se puede corregir.');
  const monto = L.r2(L.num(f.monto)), rec = f.moneda === 'MXN' ? 'MXN' : 'USD', tc = L.num(f.tc);
  if (!(monto > 0)) throw fail('Escribe la cantidad recibida.');
  if (!L.valid(f.fecha) || f.fecha > L.today()) throw fail('Revisa la fecha del pago.');
  const ap = L.convert(monto, rec, k.moneda, tc); if (!(ap > 0)) throw fail('Captura el tipo de cambio para convertir el pago.');
  const saldo = S.acc[k.id].saldo; if (ap > saldo + L.EPS) throw fail('El pago (' + money(ap, k.moneda) + ') es mayor que el saldo pendiente (' + money(saldo, k.moneda) + ').');
  const antes = { montoRecibido: p.montoRecibido, monedaRecibida: p.monedaRecibida, tipoCambio: p.tipoCambio || null, fecha: p.fecha, concepto: p.concepto, metodo: p.metodo, referencia: p.referencia || '', recibio: p.recibio || '' };
  const nuevo = { montoRecibido: monto, monedaRecibida: rec, tipoCambio: rec === k.moneda ? null : tc, fecha: f.fecha, concepto: f.concepto, metodo: f.metodo, referencia: f.referencia || '', recibio: f.recibio || '' };
  if (JSON.stringify(antes) === JSON.stringify(nuevo)) { closeSheet(); return; }
  const cambios = clean(p.cambios || []).concat([{ ts: Date.now(), uid: S.me.id || '', motivo: f.motivo || '', antes: antes }]);
  await col('pagos').doc(p.id).update(clean(Object.assign({}, nuevo, { montoAplicado: ap, cambios: cambios })));
  audit('Pago corregido', p.folio + ' · antes ' + money(antes.montoRecibido, antes.monedaRecibida) + ', ahora ' + money(monto, rec) + (f.motivo ? ' · ' + f.motivo : ''));
  closeSheet(); toast('Corrección guardada', 'ok');
};
