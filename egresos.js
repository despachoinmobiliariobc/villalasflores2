/* VILLA LAS FLORES — egresos: cada gasto con fecha, concepto, importe y comentario. Solo el administrador los ve y los captura. */
'use strict';
const EG_CONCEPTOS = ['Comisiones', 'Publicidad', 'Mantenimiento del terreno', 'Nómina', 'Servicios', 'Trámites y notaría', 'Gasolina y viáticos', 'Papelería', 'Otro'];
const egDelMes = ym => S.egresos.filter(e => L.ym(e.fecha) === ym).sort((a, b) => (a.fecha < b.fecha ? 1 : a.fecha > b.fecha ? -1 : (b.ts || 0) - (a.ts || 0)));
function egTotal(list) { const t = { USD: 0, MXN: 0 }; list.forEach(e => { const c = e.moneda === 'MXN' ? 'MXN' : 'USD'; t[c] = L.r2(t[c] + L.num(e.monto)); }); return t; }
/* Dinero que entró en un mes, por la moneda en que se recibió: pagos confirmados y apartados que no se abonaron a una venta. */
function ingresosMes(ym) {
  const pagos = { USD: 0, MXN: 0 }, aps = { USD: 0, MXN: 0 }, gas = { USD: 0, MXN: 0 }, add = (o, cur, m) => { const c = cur === 'MXN' ? 'MXN' : 'USD'; o[c] = L.r2(o[c] + L.num(m)); };
  const aplicados = {};
  S.pagos.forEach(p => { if (p.estado !== 'confirmado') return; const m = /^Apartado folio (.+)$/.exec(p.referencia || ''); if (m) aplicados[m[1]] = 1; if (L.ym(p.fecha) === ym) add(pagos, p.monedaRecibida, p.montoRecibido); });
  S.solicitudes.forEach(s => { const ap = s.apartado || {}; if (L.ym(s.fecha) === ym && ap.monto > 0 && !aplicados[s.id]) add(ap.destino === 'gastos' ? gas : aps, ap.moneda, ap.monto); });
  return { pagos: pagos, apartados: aps, gastosAdm: gas, total: { USD: L.r2(pagos.USD + aps.USD + gas.USD), MXN: L.r2(pagos.MXN + aps.MXN + gas.MXN) } };
}
A.egresos = () => {
  if (!isAdmin()) { toast('Los egresos y las finanzas son solo para el administrador.', 'bad'); return; }
  const st = { ym: L.ym(L.today()) };
  openSheet({
    wide: true, live: true, title: 'Egresos', st: st,
    body: () => {
      const list = egDelMes(st.ym), t = egTotal(list), ing = ingresosMes(st.ym).total;
      let h = '<label class="f" for="feg-mes"><span>Mes</span><input id="feg-mes" type="month" value="' + st.ym + '"></label>';
      h += '<section class="hero" style="padding:14px"><div class="sub">' + L.fmonth(st.ym) + '</div><div class="tri"><div class="ya"><span class="lab">Entró</span><span class="val">' + dual(ing) + '</span></div><div class="falta"><span class="lab">Egresos</span><span class="val">' + dual(t) + '</span></div><div><span class="lab">Queda</span><span class="val">' + money(ing.USD - t.USD, 'USD') + '<small>' + money(ing.MXN - t.MXN, 'MXN') + '</small></span></div></div></section>';
      h += '<button type="button" class="btn" data-act="egForm">' + ic('plus') + 'Anotar egreso</button>';
      h += list.length ? list.map(e => '<button type="button" class="card tap" data-act="egForm" data-id="' + esc(e.id) + '"><div class="row top between"><div class="grow"><h3>' + esc(e.concepto || 'Egreso') + '</h3><div class="muted small">' + L.fdate(e.fecha, true) + (e.metodo ? ' · ' + esc(e.metodo) : '') + '</div></div><div class="right"><div class="amt" style="color:var(--bad)">-' + money(e.monto, e.moneda) + '</div></div></div>' + (e.comentario ? '<div class="small">' + esc(e.comentario) + '</div>' : '') + '</button>').join('') : '<div class="card">' + emptyBox('Sin egresos en ' + L.fmonth(st.ym), 'Anota cada gasto con su fecha, concepto y comentario. Aparecen en Reportes.') + '</div>';
      return h;
    },
    mount: el => { const sh = sheets.find(x => x.el === el), m = $('#feg-mes', el); if (m) m.addEventListener('change', () => { if (/^\d{4}-\d{2}$/.test(m.value)) { st.ym = m.value; m.blur(); paintSheet(sh); } }); }
  });
};
A.egForm = d => {
  if (!isAdmin()) return;
  const e = d.id ? S.egresos.find(x => x.id === d.id) : null, v = e || { fecha: L.today(), moneda: S.cfg.monedaPrincipal, metodo: 'Efectivo' }, o = { pre: 'eg' };
  openSheet({
    title: e ? 'Editar egreso' : 'Anotar egreso',
    body: () => '<form id="egForm" data-form="egreso" class="stack l"><input type="hidden" name="eid" value="' + esc(v.id || '') + '">' + fld('Fecha', 'fecha', v.fecha, { type: 'date', pre: 'eg' }) +
      '<label class="f" for="feg-concepto"><span>Concepto *</span><input id="feg-concepto" name="concepto" list="egConceptos" value="' + esc(v.concepto || '') + '" autocomplete="off" maxlength="60" placeholder="¿En qué se gastó?"><datalist id="egConceptos">' + EG_CONCEPTOS.map(c => '<option value="' + c + '">').join('') + '</datalist></label>' +
      fseg('Moneda', 'moneda', v.moneda, [['USD', 'Dólares (USD)'], ['MXN', 'Pesos (MXN)']], o) + fnum('Importe', 'monto', v.monto, { pre: 'eg', cls: 'big', ph: '0.00' }) + fsel('Forma de pago', 'metodo', v.metodo, ['Efectivo', 'Transferencia', 'Depósito', 'Otro'], o) + farea('Comentario', 'comentario', v.comentario, o) + '</form>' +
      (e ? '<button type="button" class="btn danger" data-act="egDel" data-id="' + esc(e.id) + '">' + ic('trash', 's') + 'Eliminar egreso</button>' : ''),
    foot: () => '<button type="submit" form="egForm" class="btn">Guardar egreso</button>'
  });
};
F.egreso = async f => {
  const monto = L.r2(L.num(f.monto));
  if (!L.valid(f.fecha)) throw fail('Indica la fecha del egreso.');
  if (!f.concepto) throw fail('Escribe el concepto.');
  if (!(monto > 0)) throw fail('Escribe el importe.');
  const data = { fecha: f.fecha, concepto: f.concepto, monto: monto, moneda: f.moneda === 'MXN' ? 'MXN' : 'USD', metodo: f.metodo || '', comentario: f.comentario || '' };
  if (f.eid) { const old = S.egresos.find(x => x.id === f.eid) || {}; await col('egresos').doc(f.eid).update(clean(data)); audit('Egreso corregido', data.concepto + ' · antes ' + money(old.monto, old.moneda) + ', ahora ' + money(monto, data.moneda)); }
  else { data.ts = Date.now(); data.uid = S.me.id || ''; const ref = col('egresos').doc(); await ref.set(clean(data)); localAdd('egresos', Object.assign({ id: ref.id }, data)); audit('Egreso anotado', data.concepto + ' · ' + money(monto, data.moneda) + ' · ' + L.fdate(f.fecha, true)); }
  closeSheet(); toast('Egreso guardado', 'ok');
};
A.egDel = async d => {
  const e = S.egresos.find(x => x.id === d.id); if (!e) return;
  if (!await confirmBox('Eliminar egreso', e.concepto + ' por ' + money(e.monto, e.moneda) + '. Queda anotado en el historial.', 'Eliminar', true)) return;
  await col('egresos').doc(e.id).delete(); audit('Egreso eliminado', e.concepto + ' · ' + money(e.monto, e.moneda) + ' · ' + L.fdate(e.fecha, true)); closeSheet(); toast('Egreso eliminado', 'ok');
};
