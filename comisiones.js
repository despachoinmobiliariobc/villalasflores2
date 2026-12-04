/* VILLA LAS FLORES — asesores y comisiones: alta de asesores, pago de comisiones, recibo para imprimir y recibo firmado adjunto. */
'use strict';
const asesor = id => S.asesores.find(a => a.id === id) || null;
const comDelMes = ym => S.comisiones.filter(c => L.ym(c.fecha) === ym).sort((a, b) => (a.fecha < b.fecha ? 1 : a.fecha > b.fecha ? -1 : (b.ts || 0) - (a.ts || 0)));
const comFirmada = c => !!(c.firmado && c.firmado.asset);
/* Comisión pactada de cada venta con asesor (porcentaje del precio total) menos lo ya pagado por esa venta. */
function comPendientes() {
  return vigentes().filter(k => k.asesorId && k.comisionPct > 0).map(k => {
    const pact = L.r2(k.precio * k.comisionPct / 100), pagos = S.comisiones.filter(c => c.contratoId === k.id), pag = L.r2(pagos.filter(c => c.moneda === k.moneda).reduce((s, c) => s + L.num(c.monto), 0));
    return { k: k, asesor: (asesor(k.asesorId) || {}).nombre || k.asesorNombre || 'Asesor', venta: fullName(cliente(k.clienteId)) + ' · ' + lotLabel(lot(k.loteId)), pct: k.comisionPct, pactada: pact, pagada: pag, pendiente: L.r2(Math.max(0, pact - pag)), otraMoneda: pagos.some(c => c.moneda !== k.moneda) };
  }).sort((a, b) => b.pendiente - a.pendiente);
}
function comPorConcretar() { // apartados vigentes con asesor: todavía no son venta
  return solVigentes().filter(s => s.asesorId && s.comisionPct > 0 && (s.cot || {}).costoTotal > 0).map(s => ({ s: s, asesor: (asesor(s.asesorId) || {}).nombre || s.asesorNombre, venta: fullName(cliente(s.clienteId)) + ' · ' + lotLabel(lot(s.loteId)), monto: L.r2(s.cot.costoTotal * s.comisionPct / 100), moneda: s.cot.moneda }));
}
A.comisiones = () => {
  if (!isAdmin()) { toast('Las comisiones son solo para el administrador.', 'bad'); return; }
  const st = { tab: 'pen', ym: L.ym(L.today()) };
  openSheet({
    wide: true, live: true, title: 'Comisiones y asesores', st: st,
    body: () => {
      let h = '<div class="seg fill" role="group" aria-label="Vista"><button type="button" data-act="comTab" data-t="pen" aria-pressed="' + (st.tab === 'pen') + '">Pendientes</button><button type="button" data-act="comTab" data-t="com" aria-pressed="' + (st.tab === 'com') + '">Pagadas</button><button type="button" data-act="comTab" data-t="ase" aria-pressed="' + (st.tab === 'ase') + '">Asesores (' + S.asesores.length + ')</button></div>';
      if (st.tab === 'pen') {
        const all = comPendientes(), pen = all.filter(x => x.pendiente > 0), t = { USD: 0, MXN: 0 }, pc = comPorConcretar();
        pen.forEach(x => { const c = x.k.moneda === 'MXN' ? 'MXN' : 'USD'; t[c] = L.r2(t[c] + x.pendiente); });
        h += '<section class="hero" style="padding:14px"><div class="sub">Comisiones pactadas que faltan por pagar</div><div class="tri"><div class="falta"><span class="lab">Dólares</span><span class="val">' + money(t.USD, 'USD') + '</span></div><div class="falta"><span class="lab">Pesos</span><span class="val">' + money(t.MXN, 'MXN') + '</span></div><div><span class="lab">Ventas</span><span class="val">' + pen.length + '</span></div></div></section>';
        h += pen.length ? pen.map(x => '<div class="card warn"><div class="row top between"><div class="grow"><h3>' + esc(x.asesor) + '</h3><div class="muted small">' + esc(x.venta) + '</div></div><div class="right"><div class="amt">' + money(x.pendiente, x.k.moneda) + '</div><div class="tiny muted">pendiente</div></div></div><div class="small muted">Pactado ' + x.pct + '% de ' + money(x.k.precio, x.k.moneda) + ' = ' + money(x.pactada, x.k.moneda) + (x.pagada > 0 ? ' · pagado ' + money(x.pagada, x.k.moneda) : '') + (x.otraMoneda ? ' · hay pagos en otra moneda que no se restan' : '') + '</div><button type="button" class="btn sm soft" data-act="comForm" data-k="' + esc(x.k.id) + '" data-a="' + esc(x.k.asesorId) + '" data-m="' + x.pendiente + '">' + ic('dollar', 's') + 'Pagar esta comisión</button></div>').join('') : '<div class="card">' + emptyBox('Sin comisiones pendientes', 'Aparecen aquí cuando una venta tiene asesor y comisión pactada.') + '</div>';
        const liq = all.filter(x => x.pendiente === 0); if (liq.length) h += '<div class="small muted center">' + liq.length + (liq.length === 1 ? ' venta ya tiene' : ' ventas ya tienen') + ' su comisión pagada completa.</div>';
        if (pc.length) h += '<section class="sec"><div class="sec-h"><h2>Por concretar <span class="count">' + pc.length + '</span></h2></div><div class="small muted" style="padding:0 4px">Apartados con asesor. La comisión se vuelve pendiente cuando se registra la venta.</div>' + pc.map(x => '<button type="button" class="card tap" data-act="verSolicitud" data-id="' + esc(x.s.id) + '"><div class="row top between"><div class="grow"><h3>' + esc(x.asesor) + '</h3><div class="muted small">' + esc(x.venta) + ' · apartado ' + esc(x.s.id) + '</div></div><div class="right"><div class="amt">' + money(x.monto, x.moneda) + '</div></div></div></button>').join('') + '</section>';
        return h;
      }
      if (st.tab === 'ase') {
        h += '<button type="button" class="btn" data-act="aseForm">' + ic('userplus') + 'Agregar asesor</button>';
        return h + (S.asesores.length ? S.asesores.slice().sort((a, b) => String(a.nombre).localeCompare(b.nombre, 'es')).map(a => {
          const t = egTotal(S.comisiones.filter(c => c.asesorId === a.id)), n = S.comisiones.filter(c => c.asesorId === a.id).length;
          return '<button type="button" class="card tap" data-act="aseForm" data-id="' + esc(a.id) + '"><div class="row"><span class="avatar">' + esc(String(a.nombre || '?').slice(0, 2).toUpperCase()) + '</span><div class="grow"><h3>' + esc(a.nombre) + '</h3><div class="muted small">' + esc([a.telefono, a.porcentaje ? 'comisión ' + a.porcentaje + '%' : ''].filter(Boolean).join(' · ') || 'Sin teléfono') + '</div></div>' + (a.activo === false ? chip('Inactivo', '') : '') + '</div><div class="small muted">' + (n ? n + (n === 1 ? ' comisión pagada: ' : ' comisiones pagadas: ') + dual(t).replace('<small>', ' y ').replace('</small>', '') : 'Sin comisiones pagadas') + '</div></button>';
        }).join('') : '<div class="card">' + emptyBox('Sin asesores', 'Da de alta a cada asesor para poder pagarle comisiones y elegirlo como vendedor en los apartados.') + '</div>');
      }
      const list = comDelMes(st.ym), t = egTotal(list), sin = list.filter(c => !comFirmada(c)).length;
      h += '<label class="f" for="fcm-mes"><span>Mes</span><input id="fcm-mes" type="month" value="' + st.ym + '"></label>';
      h += '<section class="hero" style="padding:14px"><div class="sub">Comisiones pagadas · ' + L.fmonth(st.ym) + '</div><div class="tri"><div><span class="lab">Dólares</span><span class="val">' + money(t.USD, 'USD') + '</span></div><div><span class="lab">Pesos</span><span class="val">' + money(t.MXN, 'MXN') + '</span></div><div class="falta"><span class="lab">Recibos sin firma</span><span class="val">' + sin + '</span></div></div></section>';
      h += S.asesores.length ? '<button type="button" class="btn" data-act="comForm">' + ic('plus') + 'Pagar comisión</button>' : '<div class="banner warn">' + ic('alert') + '<div class="grow">Primero da de alta a un asesor.</div><button type="button" class="link" data-act="comTab" data-t="ase">Asesores</button></div>';
      h += list.length ? list.map(c => '<button type="button" class="card tap ' + (comFirmada(c) ? 'ok' : 'warn') + '" data-act="comVer" data-id="' + esc(c.id) + '"><div class="row top between"><div class="grow"><h3>' + esc(c.asesorNombre || 'Asesor') + '</h3><div class="muted small">' + L.fdate(c.fecha, true) + (c.venta ? ' · ' + esc(c.venta) : '') + '</div></div><div class="right"><div class="amt">' + money(c.monto, c.moneda) + '</div></div></div><div class="row between">' + (comFirmada(c) ? chip('Recibo firmado', 'ok') : chip('Falta recibo firmado', 'warn')) + '<span class="tiny muted">Folio ' + esc(c.folio || '') + '</span></div></button>').join('') : '<div class="card">' + emptyBox('Sin comisiones en ' + L.fmonth(st.ym), 'Cada comisión que pagues queda aquí con su recibo.') + '</div>';
      return h;
    },
    mount: el => { const sh = sheets.find(x => x.el === el), m = $('#fcm-mes', el); if (m) m.addEventListener('change', () => { if (/^\d{4}-\d{2}$/.test(m.value)) { st.ym = m.value; m.blur(); paintSheet(sh); } }); }
  });
};
A.comTab = d => { const sh = topSheet(); sh.st.tab = d.t; paintSheet(sh, true); };

/* ---------- asesores ---------- */
A.aseForm = d => {
  const a = d.id ? asesor(d.id) : null, v = a || {}, o = { pre: 'as' };
  openSheet({
    title: a ? 'Editar asesor' : 'Agregar asesor',
    body: () => '<form id="aseForm" data-form="asesor" class="stack l"><input type="hidden" name="aid" value="' + esc(v.id || '') + '">' + fld('Nombre completo', 'nombre', v.nombre, { req: 1, pre: 'as', max: 60 }) + '<div class="grid2 wrap">' + fld('Teléfono', 'telefono', v.telefono, { type: 'tel', mode: 'tel', pre: 'as' }) + fnum('Comisión acordada (%)', 'porcentaje', v.porcentaje, { pre: 'as', hint: 'Opcional. Sirve para sugerir el monto.' }) + '</div>' + farea('Notas', 'notas', v.notas, o) +
      (a ? '<label class="sw-toggle" for="fas-activo"><input type="checkbox" id="fas-activo" name="activo"' + (a.activo === false ? '' : ' checked') + '><span><b>Asesor activo</b><br><span class="small muted">Los inactivos ya no aparecen al pagar comisiones ni como vendedor.</span></span></label>' : '') + '</form>',
    foot: () => '<button type="submit" form="aseForm" class="btn">Guardar asesor</button>'
  });
};
F.asesor = async f => {
  if (!f.nombre) throw fail('Escribe el nombre del asesor.');
  const data = { nombre: f.nombre, telefono: f.telefono || '', porcentaje: L.num(f.porcentaje) || 0, notas: f.notas || '' };
  if (f.aid) { data.activo = !!f.activo; await col('asesores').doc(f.aid).update(clean(data)); }
  else {
    if (S.asesores.some(a => String(a.nombre).toLowerCase() === f.nombre.toLowerCase())) throw fail('Ya existe un asesor con ese nombre.');
    data.activo = true; data.ts = Date.now(); const ref = col('asesores').doc(); await ref.set(clean(data)); localAdd('asesores', Object.assign({ id: ref.id }, data)); audit('Asesor agregado', f.nombre);
  }
  closeSheet(); toast('Asesor guardado', 'ok');
};

/* ---------- pago de comisión ---------- */
function comVentas() { return vigentes().map(k => ({ id: k.id, t: fullName(cliente(k.clienteId)) + ' · ' + lotLabel(lot(k.loteId)), k: k })).sort((a, b) => a.t.localeCompare(b.t, 'es')); }
A.comForm = d => {
  const c = d && d.id ? S.comisiones.find(x => x.id === d.id) : null, k0 = d && d.k ? contrato(d.k) : null, v = c || { fecha: L.today(), moneda: k0 ? k0.moneda : S.cfg.monedaPrincipal, metodo: 'Efectivo', concepto: 'Comisión por venta', asesorId: (d && d.a) || '', contratoId: k0 ? k0.id : '', monto: d && d.m ? L.num(d.m) : '' }, o = { pre: 'cm' };
  const ases = S.asesores.filter(a => a.activo !== false || (c && c.asesorId === a.id)).map(a => [a.id, a.nombre]), ventas = comVentas();
  openSheet({
    title: c ? 'Editar comisión' : 'Pagar comisión',
    body: () => '<form id="comForm" data-form="comision" class="stack l"><input type="hidden" name="cmid" value="' + esc(v.id || '') + '">' + fsel('Asesor', 'asesorId', v.asesorId || '', [['', '— Elige un asesor —']].concat(ases), o) +
      fsel('Venta por la que se paga (opcional)', 'contratoId', v.contratoId || '', [['', 'Sin venta específica']].concat(ventas.map(x => [x.id, x.t])), o) + '<div class="muted small" id="cmSug"></div>' +
      fld('Fecha', 'fecha', v.fecha, { type: 'date', pre: 'cm' }) + fseg('Moneda', 'moneda', v.moneda, [['USD', 'Dólares (USD)'], ['MXN', 'Pesos (MXN)']], o) + fnum('Importe de la comisión', 'monto', v.monto, { pre: 'cm', cls: 'big', ph: '0.00' }) +
      '<div class="grid2 wrap">' + fld('Concepto', 'concepto', v.concepto, o) + fsel('Forma de pago', 'metodo', v.metodo, ['Efectivo', 'Transferencia', 'Depósito', 'Otro'], o) + '</div>' + farea('Comentario', 'comentario', v.comentario, o) + '</form>',
    foot: () => '<button type="submit" form="comForm" class="btn">' + (c ? 'Guardar cambios' : 'Guardar y ver recibo') + '</button>',
    mount: (el, first) => {
      const sug = () => { const a = asesor(val(el, 'asesorId')), k = contrato(val(el, 'contratoId')); $('#cmSug', el).innerHTML = a && k && a.porcentaje > 0 ? 'Sugerido: ' + a.porcentaje + '% de ' + money(k.precio, k.moneda) + ' = <b>' + money(k.precio * a.porcentaje / 100, k.moneda) + '</b> <button type="button" class="link" data-act="comSug" data-m="' + L.r2(k.precio * a.porcentaje / 100) + '" data-c="' + k.moneda + '">Usar</button>' : ''; };
      if (first) el.addEventListener('change', sug); sug();
    }
  });
};
A.comSug = d => { const el = topSheet().el; setVal(el, 'monto', d.m); const r = el.querySelector('[name="moneda"][value="' + d.c + '"]'); if (r) r.checked = true; };
F.comision = async f => {
  const a = asesor(f.asesorId), monto = L.r2(L.num(f.monto)), k = f.contratoId ? contrato(f.contratoId) : null;
  if (!a) throw fail('Elige al asesor.');
  if (!L.valid(f.fecha)) throw fail('Indica la fecha.');
  if (!(monto > 0)) throw fail('Escribe el importe de la comisión.');
  const data = { asesorId: a.id, asesorNombre: a.nombre, contratoId: k ? k.id : '', venta: k ? fullName(cliente(k.clienteId)) + ' · ' + lotLabel(lot(k.loteId)) : '', fecha: f.fecha, moneda: f.moneda === 'MXN' ? 'MXN' : 'USD', monto: monto, concepto: f.concepto || 'Comisión', metodo: f.metodo || '', comentario: f.comentario || '' };
  if (f.cmid) { const old = S.comisiones.find(x => x.id === f.cmid) || {}; await col('comisiones').doc(f.cmid).update(clean(data)); audit('Comisión corregida', a.nombre + ' · antes ' + money(old.monto, old.moneda) + ', ahora ' + money(monto, data.moneda)); closeSheet(); toast('Comisión guardada', 'ok'); return; }
  data.folio = newFolio().replace(/^TT-/, 'CM-'); data.ts = Date.now(); data.uid = S.me.id || '';
  const ref = col('comisiones').doc(); await ref.set(clean(data)); localAdd('comisiones', Object.assign({ id: ref.id }, data));
  audit('Comisión pagada', a.nombre + ' · ' + money(monto, data.moneda) + (data.venta ? ' · ' + data.venta : ''));
  closeSheet(); A.comVer({ id: ref.id });
};
A.comVer = d => openSheet({
  live: true, title: 'Comisión',
  body: () => {
    const c = S.comisiones.find(x => x.id === d.id); if (!c) return emptyBox('Comisión no encontrada', '');
    let h = '<div class="card center" style="align-items:center"><div class="muted small">Folio ' + esc(c.folio || '') + '</div><div class="num" style="font-size:32px;color:var(--navy)">' + money(c.monto, c.moneda) + '</div><div><b>' + esc(c.asesorNombre) + '</b></div>' + (comFirmada(c) ? chip('Recibo firmado', 'ok') : chip('Falta recibo firmado', 'warn')) + '</div>';
    h += '<div class="card">' + kv([['Fecha', L.fdate(c.fecha)], ['Concepto', c.concepto], ['Venta', c.venta], ['Forma de pago', c.metodo], ['Comentario', c.comentario], ['Registró', userName(c.uid)]]) + '</div>';
    h += '<button type="button" class="btn" data-act="comPdf" data-id="' + esc(c.id) + '">' + ic('download') + 'DESCARGAR RECIBO PARA IMPRIMIR</button>';
    if (comFirmada(c)) h += '<div class="card"><h3>Recibo firmado</h3><div class="thumbs">' + thumb(c.firmado, 'comFirmaVer', 'data-id="' + esc(c.id) + '"') + '</div></div>';
    if (S.assets) h += '<button type="button" class="btn ' + (comFirmada(c) ? 'ghost' : 'soft') + '" data-act="comFirma" data-id="' + esc(c.id) + '">' + ic('upload') + (comFirmada(c) ? 'Cambiar recibo firmado' : 'SUBIR RECIBO FIRMADO') + '</button>';
    h += '<div class="row"><button type="button" class="btn sm ghost grow" data-act="comForm" data-id="' + esc(c.id) + '">' + ic('edit', 's') + 'Editar</button><button type="button" class="btn sm danger grow" data-act="comDel" data-id="' + esc(c.id) + '">' + ic('trash', 's') + 'Eliminar</button></div>';
    return h;
  }
});
A.comFirma = async d => {
  const c = S.comisiones.find(x => x.id === d.id), fs = await pickFiles({}); if (!c || !fs.length) return;
  toast('Subiendo recibo firmado…'); const u = await uploadFile(fs[0], { comisionId: c.id, cat: 'recibo', label: c.asesorNombre || c.folio || 'comision' }), old = c.firmado;
  await col('comisiones').doc(c.id).update({ firmado: clean(u) }); if (old && old.asset && S.assets) S.assets.delete(old.asset).catch(() => {});
  audit('Recibo de comisión firmado adjunto', c.asesorNombre + ' · ' + c.folio); toast('Recibo firmado guardado', 'ok');
};
A.comFirmaVer = d => { const c = S.comisiones.find(x => x.id === d.id); if (c && c.firmado) openViewer(c.firmado, 'Recibo firmado ' + (c.folio || ''), async () => { await col('comisiones').doc(c.id).update({ firmado: null }); }); };
A.comDel = async d => {
  const c = S.comisiones.find(x => x.id === d.id); if (!c) return;
  if (!await confirmBox('Eliminar comisión', c.asesorNombre + ' por ' + money(c.monto, c.moneda) + '. Queda anotado en el historial.', 'Eliminar', true)) return;
  await col('comisiones').doc(c.id).delete(); if (c.firmado && c.firmado.asset && S.assets) S.assets.delete(c.firmado.asset).catch(() => {});
  audit('Comisión eliminada', c.asesorNombre + ' · ' + money(c.monto, c.moneda) + ' · ' + c.folio); closeSheet(); toast('Comisión eliminada', 'ok');
};
A.comPdf = async d => {
  const c = S.comisiones.find(x => x.id === d.id); if (!c) return;
  toast('Preparando recibo…');
  const p = await pdfStart('RECIBO DE COMISIÓN', 'Folio ' + (c.folio || '')), doc = p.doc, w = p.W - 2 * p.M;
  doc.setFillColor(243, 245, 248); doc.roundedRect(p.M, p.y - 8, w, 88, 8, 8, 'F');
  doc.setFont('helvetica', 'normal'); doc.setFontSize(10); doc.setTextColor(86, 99, 121); doc.text('Recibí de ' + pt(S.cfg.nombre), p.M + 16, p.y + 12);
  doc.setFont('helvetica', 'bold'); doc.setFontSize(15); doc.setTextColor(19, 32, 58); doc.text(pt(c.asesorNombre), p.M + 16, p.y + 32);
  doc.setFont('helvetica', 'normal'); doc.setFontSize(10); doc.setTextColor(86, 99, 121); doc.text('la cantidad de', p.M + 16, p.y + 52);
  doc.setFont('helvetica', 'bold'); doc.setFontSize(24); doc.setTextColor(15, 39, 72); doc.text(pt(money(c.monto, c.moneda)), p.W - p.M - 16, p.y + 40, { align: 'right' });
  doc.setFontSize(10); doc.setFont('helvetica', 'normal'); doc.setTextColor(86, 99, 121); doc.text(pt(L.fdate(c.fecha)), p.W - p.M - 16, p.y + 60, { align: 'right' });
  doc.setTextColor(19, 32, 58); p.y += 106;
  pdfRows(p, [['Cantidad con letra', L.letras(c.monto, c.moneda)], ['Concepto', c.concepto], ['Venta', c.venta], ['Forma de pago', c.metodo], ['Comentario', c.comentario]]);
  p.y += 14; doc.setFont('helvetica', 'normal'); doc.setFontSize(9.5); const ls = doc.splitTextToSize(pt('Recibí a mi entera satisfacción la cantidad indicada por concepto de comisión, sin que quede adeudo pendiente por este concepto.'), w); doc.text(ls, p.M, p.y); p.y += ls.length * 12;
  p.y = Math.max(p.y + 70, 520); doc.setDrawColor(86, 99, 121); doc.line(p.M + 120, p.y, p.W - p.M - 120, p.y);
  doc.setFontSize(10.5); doc.setFont('helvetica', 'bold'); doc.text(pt(c.asesorNombre), p.W / 2, p.y + 14, { align: 'center' });
  doc.setFont('helvetica', 'normal'); doc.setFontSize(9); doc.setTextColor(86, 99, 121); doc.text('Nombre y firma del asesor que recibe', p.W / 2, p.y + 27, { align: 'center' });
  await pdfSave(p, 'Recibo_comision_' + (c.folio || '') + '_' + c.asesorNombre);
};
