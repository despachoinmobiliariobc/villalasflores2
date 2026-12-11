/* VILLA LAS FLORES — solicitud de apartado preliminar: mismos datos y mismo orden que el formato en papel. */
'use strict';
const SOL_CLI = ['nombre', 'apPaterno', 'apMaterno', 'nacimiento', 'lugarNacimiento', 'nacionalidad', 'estadoCivil', 'domicilio', 'colonia', 'ciudad', 'cp', 'telefono', 'correo', 'empresa', 'puesto', 'ingresoMensual', 'tiempoTrabajo', 'ocupacion', 'idNumero', 'lada'];
const MEDIOS = ['Facebook', 'Instagram', 'WhatsApp', 'Recomendación', 'Letrero en el terreno', 'Volante', 'Radio', 'Otro'];
const SOL_INE = [['ine_f', 'INE del cliente, frente'], ['ine_r', 'INE del cliente, reverso'], ['b_ine_f', 'INE del cotitular, frente'], ['b_ine_r', 'INE del cotitular, reverso']];
const SOL_CLAUSULAS = [
  'La mensualidad deberá ser pagada a la persona que designe el propietario y/o a quien éste autorice para recibir o recoger el pago.',
  'Ha sido plenamente informado en lo referente al terreno que adquiere.',
  'La omisión de pago de dos o más mensualidades será causa para la cancelación de esta operación y la pérdida de cualquier enganche, apartado y/o pago hecho a la misma, por concepto de gastos administrativos y comisiones pagadas.',
  'Los enganches, apartados y mensualidades no son reembolsables.',
  'Declaro haber leído, comprendido, entendido y firmo de conformidad para este acuerdo.',
  'Los servicios y prestaciones que ofrece el fraccionador no son responsabilidad del vendedor.',
  'La cotización que se presente para firma de contrato, tiene vigencia de 7 días.'
];
const SOL_RECORDATORIO = '<div class="banner warn" style="font-size:14.5px">' + ic('alert') + '<div><b>Antes de apartar, ten a la mano:</b><br>1. El preliminar físico.<br>2. El deslinde del terreno.<br>3. Credenciales del titular, cotitular, beneficiario y testigo.</div></div>';
function solEstado(s) {
  if (s.estado === 'convertida') return ['Venta registrada', 'ok'];
  if (s.estado === 'cancelada') return ['Cancelado', ''];
  return s.apartado && s.apartado.vigencia && s.apartado.vigencia < L.today() ? ['Vigencia vencida', 'bad'] : ['Vigente', 'warn'];
}
function solCard(s) {
  const e = solEstado(s), c = cliente(s.clienteId), ap = s.apartado || {};
  return '<button type="button" class="card tap ' + (s.estado === 'vigente' ? 'warn' : '') + '" data-act="verSolicitud" data-id="' + esc(s.id) + '"><div class="row top between"><div class="grow"><div class="tiny muted">Apartado preliminar · Folio ' + esc(s.id) + '</div><h3>' + esc(fullName(c)) + '</h3><div class="muted small">' + esc(lotLabel(lot(s.loteId))) + ' · ' + L.fdate(s.fecha, true) + '</div></div><div class="right"><div class="amt">' + money(ap.monto, ap.moneda) + '</div></div></div><div class="row between">' + chip(e[0], e[1]) + (s.estado === 'vigente' && ap.vigencia ? '<span class="small muted">' + solVenceTxt(L.diffDays(ap.vigencia, L.today())) + ' · ' + L.fdate(ap.vigencia, true) + '</span>' : ic('chev', 's')) + '</div></button>';
}

/* ---------- lista ---------- */
A.solicitudes = () => openSheet({
  live: true, wide: true, title: 'Apartados preliminares',
  body: () => (canW() ? '<button type="button" class="btn" data-act="solicitud">' + ic('plus') + 'Nuevo apartado preliminar</button>' : '') +
    (S.solicitudes.length ? S.solicitudes.map(solCard).join('') : '<div class="card">' + emptyBox('Sin apartados todavía', 'Aquí empieza cada venta: datos del cliente, fotos de INE, apartado y cotización del lote.') + '</div>')
});

/* Datos completos del cliente, cotitular o beneficiario y referencias: los mismos en el apartado y en una venta directa. */
function solClienteHtml(v, bs, rs) {
  const o = { pre: 'sp' };
  const ben = i => { const b = bs[i] || {}; return '<div class="card"><b>Persona ' + (i + 1) + '</b>' + fseg('Es', 'b' + i + 'k', b.tipo === 'cotitular' ? 'cotitular' : 'beneficiario', [['beneficiario', 'Beneficiario'], ['cotitular', 'Cotitular']], o) + fld('Nombre completo', 'b' + i + 'n', [b.nombre, b.apPaterno, b.apMaterno].filter(Boolean).join(' '), o) +
    '<div class="grid2 wrap">' + fld('Teléfono', 'b' + i + 't', b.telefono, { type: 'tel', mode: 'tel', pre: 'sp' }) + fld('Parentesco', 'b' + i + 'p', b.parentesco, o) + '</div>' + fld('Correo electrónico', 'b' + i + 'c', b.correo, { type: 'email', pre: 'sp' }) +
    '<div class="grid2 wrap">' + fld('Número de INE', 'b' + i + 'i', b.identificacion, { pre: 'sp', mode: 'numeric' }) + fld('Ocupación', 'b' + i + 'o', b.ocupacion, o) + '</div>' + fsel('Estado civil', 'b' + i + 'e', b.estadoCivil, ['', 'Soltero(a)', 'Casado(a)', 'Unión libre', 'Divorciado(a)', 'Viudo(a)'], o) + '</div>'; };
  const ref = i => { const r = rs[i] || {}; return '<div class="grid2">' + fld('Nombre(s)', 'r' + i + 'n', r.nombre, o) + fld('Tel.', 'r' + i + 't', r.telefono, { type: 'tel', mode: 'tel', pre: 'sp' }) + '</div>'; };
  return fld('Nombre', 'nombre', v.nombre, { pre: 'sp', max: 60 }) + '<div class="grid2 wrap">' + fld('Apellido paterno', 'apPaterno', v.apPaterno, o) + fld('Apellido materno', 'apMaterno', v.apMaterno, o) + '</div>' +
      '<div class="grid2 wrap">' + fld('Fecha de nacimiento', 'nacimiento', v.nacimiento, { type: 'date', pre: 'sp' }) + fld('Lugar de nacimiento', 'lugarNacimiento', v.lugarNacimiento, o) + '</div>' +
      '<div class="grid2 wrap">' + fld('Nacionalidad', 'nacionalidad', v.nacionalidad, o) + fsel('Estado civil', 'estadoCivil', v.estadoCivil, ['', 'Soltero(a)', 'Casado(a)', 'Unión libre', 'Divorciado(a)', 'Viudo(a)'], o) + '</div>' +
      fld('Calle y No.', 'domicilio', v.domicilio, o) + '<div class="grid2 wrap">' + fld('Fracc. o colonia', 'colonia', v.colonia, o) + fld('Ciudad', 'ciudad', v.ciudad, o) + '</div>' +
      fld('C.P.', 'cp', v.cp, { mode: 'numeric', pre: 'sp', max: 10 }) +
      fLada('sp', v.lada) + '<div class="grid2 wrap">' + fld('Cel.', 'telefono', v.telefono, { type: 'tel', mode: 'tel', pre: 'sp' }) + fld('Correo electrónico', 'correo', v.correo, { type: 'email', pre: 'sp' }) + '</div>' +
      fld('Nombre empresa donde trabaja', 'empresa', v.empresa, o) + '<div class="grid2 wrap">' + fld('Puesto', 'puesto', v.puesto, o) + fld('Ingreso mensual', 'ingresoMensual', v.ingresoMensual, { pre: 'sp', mode: 'decimal' }) + '</div>' + fld('Tiempo', 'tiempoTrabajo', v.tiempoTrabajo, { pre: 'sp', ph: 'Antigüedad en el trabajo, ej. 3 años' }) +
      '<div class="grid2 wrap">' + fld('Ocupación (para el contrato)', 'ocupacion', v.ocupacion, { pre: 'sp', ph: 'Empleado, comerciante…' }) + fld('Número de INE (para el contrato)', 'idNumero', v.idNumero, { pre: 'sp', mode: 'numeric', hint: 'Número de la credencial para votar.' }) + '</div></fieldset>' +
      '<fieldset><legend>Cotitular y/o beneficiario</legend>' + ben(0) + ben(1) + '</fieldset>' +
      '<fieldset><legend>Referencias</legend>' + ref(0) + ref(1) + '</fieldset>';
}
function solClienteData(f) {
  const cd = {}; SOL_CLI.forEach(k => { cd[k] = f[k] || ''; });
  cd.lada = cd.lada === '1' ? '1' : '52';
  cd.referencias = [0, 1].map(i => ({ nombre: f['r' + i + 'n'] || '', telefono: f['r' + i + 't'] || '' })).filter(r => r.nombre);
  const nuevos = [0, 1].map(i => ({ tipo: f['b' + i + 'k'] === 'cotitular' ? 'cotitular' : 'beneficiario', nombre: f['b' + i + 'n'] || '', telefono: f['b' + i + 't'] || '', parentesco: f['b' + i + 'p'] || '', correo: f['b' + i + 'c'] || '', identificacion: f['b' + i + 'i'] || '', ocupacion: f['b' + i + 'o'] || '', estadoCivil: f['b' + i + 'e'] || '' })).filter(b => b.nombre);
  return { cd: cd, nuevos: nuevos };
}

/* ---------- formulario ---------- */
A.solicitud = d => {
  if (!canW()) return A.ro();
  d = d || {};
  const edit = d.sid ? solicitud(d.sid) : null, p = d.pid ? S.prospectos.find(x => x.id === d.pid) : null;
  const c0 = edit ? cliente(edit.clienteId) : d.cid ? cliente(d.cid) : (p && p.clienteId ? cliente(p.clienteId) : null);
  const v = c0 || (p ? { nombre: p.nombre, telefono: p.telefono } : {}), q = edit ? edit.cot || {} : {}, ap = edit ? edit.apartado || {} : {};
  const today = L.today(), loteId = edit ? edit.loteId : (d.lote || (p && p.loteId) || ''), o = { pre: 'sp' };
  const bs = (c0 && c0.beneficiarios) || [], rs = (c0 && c0.referencias) || [];
  const tipo0 = (q.tipoPago === 'contado' || q.tipoPago === 'financiado') ? q.tipoPago : (loteId ? lotTipoPago(lot(loteId)) : (q.plazo > 0 ? 'financiado' : 'financiado'));
  const st = { sid: edit ? edit.id : '', cid: c0 ? c0.id : '', pid: p ? p.id : (edit && edit.prospectoId) || '', files: {}, autoT: !(q.costoTotal > 0), autoM: !(q.pagoMensual > 0), byMonto: !!q.porMonto, autoA: !L.valid(q.anFecha), autoF: !L.valid(q.fechaPrimera), autoV: !ap.vigencia, tipoPago: tipo0 };
  const clis = S.clientes.slice().sort((a, b) => fullName(a).localeCompare(fullName(b), 'es')).map(c => [c.id, fullName(c)]);
  const has = k => c0 && (c0.docs || []).some(x => x.cat === k);
  openSheet({
    wide: true, title: edit ? 'Editar apartado ' + edit.id : 'Apartado preliminar', st: st,
    body: () => SOL_RECORDATORIO + '<form id="solForm" data-form="solicitud" class="stack l">' +
      '<fieldset><legend>Solicitud de apartado preliminar</legend><div class="grid2">' + fld('Fecha', 'fecha', edit ? edit.fecha : today, { type: 'date', pre: 'sp' }) + fld('Folio', 'folio', edit ? edit.id : nextFolio(), { pre: 'sp', ro: !!edit, max: 20 }) + '</div>' +
      '<label class="f" for="fsp-medio"><span>Medio publicitario</span><input id="fsp-medio" name="medio" list="spMedios" value="' + esc(edit ? edit.medio : (c0 && c0.medio) || '') + '" autocomplete="off" placeholder="¿Cómo se enteró?"><datalist id="spMedios">' + MEDIOS.map(m => '<option value="' + m + '">').join('') + '</datalist></label></fieldset>' +
      '<fieldset><legend>Datos del cliente</legend>' + (!edit && !c0 && clis.length ? fsel('¿Ya está registrado?', 'clienteId', '', [['', 'Cliente nuevo']].concat(clis), o) : '') +
      solClienteHtml(v, bs, rs) +
      '<fieldset><legend>Fotos de INE</legend>' + (S.assets ? '<div class="grid2 wrap">' + SOL_INE.map(k => '<button type="button" class="btn sm ' + (has(k[0]) ? 'soft' : 'ghost') + '" style="min-height:58px" data-act="solFile" data-k="' + k[0] + '">' + ic('camera', 's') + '<span id="spf-' + k[0] + '">' + k[1] + (has(k[0]) ? ' · ya guardada' : '') + '</span></button>').join('') + '</div><div class="muted small">Toma la foto o elígela de tu galería. Se guardan en el expediente del cliente.</div>' : '<div class="banner">' + ic('lock') + '<div>Las fotos de INE las sube el administrador desde el expediente del cliente.</div></div>') + '</fieldset>' +
      '<fieldset><legend>Apartado</legend>' + fseg('Recibido en', 'apMoneda', ap.moneda || S.cfg.monedaPrincipal, [['USD', 'Dólares (DLLS)'], ['MXN', 'Pesos']], o) + fnum('Por la cantidad de', 'apMonto', ap.monto, { pre: 'sp', cls: 'big', ph: '0.00' }) +
      '<div class="calc" id="spLetra"></div>' + fseg('¿A dónde va el apartado?', 'apDestino', ap.destino === 'gastos' ? 'gastos' : 'inicial', [['inicial', 'Es el pago inicial'], ['gastos', 'Gastos administrativos']], o) + '<div class="muted small" id="spDest"></div>' + fRecibio('sp', edit ? ap.recibio || '' : null) + fld('Vigencia hasta', 'vigencia', ap.vigencia || L.addDays(today, 7), { type: 'date', pre: 'sp', hint: 'La cotización tiene vigencia de 7 días.' }) + farea('Observaciones', 'observaciones', ap.observaciones, o) + '</fieldset>' +
      '<fieldset><legend>Cotización</legend>' + kv([['Fraccionamiento', S.cfg.nombre], ['Localización', S.cfg.ubicacion || 'Captúrala en Configuración']]) +
      '<label class="f" for="fsp-loteId"><span>Manzana y lote *</span><select id="fsp-loteId" name="loteId"' + (edit ? ' disabled' : '') + '>' + lotOptions(loteId, l => l.estado === 'disponible') + '</select></label>' +
      '<div id="spTipoLot" class="banner info" style="margin-bottom:8px"></div>' +
      fseg('Tipo de pago de esta preliminar', 'tipoPago', tipo0, [['financiado', 'A plazos / mensualidades'], ['contado', 'De contado']], o) +
      fseg('Moneda de la cotización', 'moneda', q.moneda || S.cfg.monedaPrincipal, [['USD', 'Dólares (USD)'], ['MXN', 'Pesos (MXN)']], o) +
      '<div class="grid2">' + fnum('Superficie (m²)', 'superficie', q.superficie, o) + fnum('Costo por m²', 'costoM2', q.costoM2, o) + '</div>' + fnum('Costo total', 'costoTotal', q.costoTotal, { pre: 'sp', cls: 'big' }) +
      '<div id="spFin">' + fnum('Enganche', 'enganche', q.enganche, o) + '<div class="card"><b>Anualidades (opcional)</b><div class="grid2">' + fnum('Monto de cada anualidad', 'anMonto', q.anMonto || '', { pre: 'sp' }) + fnum('¿Cuántos años?', 'anN', q.anN || '', { pre: 'sp', mode: 'numeric' }) + '</div>' + fld('Fecha de la primera anualidad', 'anFecha', q.anFecha || '', { type: 'date', pre: 'sp', hint: 'Se paga cada año, junto con la mensualidad de ese mes. Se resta del saldo a financiar.' }) + '</div>' +
      fseg('Día de pago', 'diaPago', q.diaPago || '1', [['1', 'Día 1'], ['15', 'Día 15'], ['ambos', 'Días 1 y 15']], o) +
      '<div class="grid2">' + fnum('Plazo (meses)', 'plazo', q.plazo, { pre: 'sp', mode: 'numeric', ph: '12, 24, 60…' }) + fnum('Pagos mensuales de', 'pagoMensual', q.pagoMensual, o) + '</div>' +
      fld('Fecha primera mensualidad', 'fechaPrimera', q.fechaPrimera, { type: 'date', pre: 'sp' }) + '</div><div class="calc" id="spCalc"></div></fieldset>' +
      '<fieldset><legend>Medidas y colindancias (para el contrato)</legend>' + colFieldsHtml('sp', (lot(loteId) || {}).col) + '</fieldset>' +
      testigoFieldsHtml('sp', (edit && edit.docContrato && edit.docContrato.testigo) || {}) +
      '<fieldset><legend>Asesor</legend>' + fsel('Asesor que atendió (opcional)', 'asesorId', (edit ? edit.asesorId || '' : ''), [['', 'Sin asesor']].concat(S.asesores.filter(a => a.activo !== false || a.id === ((edit ? edit.asesorId || '' : ''))).map(a => [a.id, a.nombre])), { pre: 'sp' }) + (isAdmin() ? fnum('Comisión pactada (% del precio total)', 'comisionPct', (edit && edit.comisionPct ? edit.comisionPct : ''), { pre: 'sp', hint: 'Se llena sola con el porcentaje del asesor. Pasa a comisiones pendientes al registrar la venta.' }) : '') + fld('Vendedor (nombre que firma la solicitud)', 'vendedor', edit ? edit.vendedor : (S.me.name || ''), o) + '</fieldset></form>',
    foot: () => '<button type="submit" form="solForm" class="btn">' + (edit ? 'Guardar cambios' : 'Guardar apartado') + '</button>',
    mount: (el, first) => {
      if (!first) return;
      const sh = topSheet();
      const on = e => {
        const n = e.target.name, empty = e.target.value === '';
        if (n === 'costoTotal') st.autoT = empty;
        if (n === 'pagoMensual') { st.autoM = empty; st.byMonto = !empty; }
        if (n === 'plazo' && e.isTrusted) { st.byMonto = false; st.autoM = true; }
        if (n === 'anFecha' && e.type === 'input') st.autoA = empty;
        if (n === 'fechaPrimera' && e.type === 'input') st.autoF = empty;
        if (n === 'vigencia' && e.type === 'input') st.autoV = empty;
        if (n === 'loteId') solPrefill(sh);
        if (n === 'tipoPago') { st.tipoPago = rad(el, 'tipoPago') || 'financiado'; }
        if (n === 'clienteId' && e.type === 'change') solFillCliente(sh);
        if (n === 'asesorId' && e.type === 'change') { const a = asesor(e.target.value); if (a) setVal(el, 'vendedor', a.nombre); setVal(el, 'comisionPct', a && a.porcentaje ? a.porcentaje : ''); }
        solCalc(sh);
      };
      el.addEventListener('input', on); el.addEventListener('change', on);
      if (!edit) solPrefill(sh);
      solCalc(sh);
    }
  });
};
function solPrefill(sh) { // al elegir el lote se traen su superficie, tipo de pago y precios
  const el = sh.el, l = lot(val(el, 'loteId')); if (!l) return;
  if (l.superficie > 0) setVal(el, 'superficie', l.superficie);
  if (l.precioM2 > 0) setVal(el, 'costoM2', l.precioM2);
  const tipo = lotTipoPago(l);
  sh.st.tipoPago = tipo;
  const rt = el.querySelector('[name="tipoPago"][value="' + tipo + '"]'); if (rt) rt.checked = true;
  const tot = lotPrecioPorTipo(l, tipo);
  if (tot > 0) { setVal(el, 'costoTotal', tot); sh.st.autoT = false; }
  if (tipo === 'financiado') {
    if (l.plazoMeses > 0) setVal(el, 'plazo', l.plazoMeses);
    if (l.pagoMensual > 0) { setVal(el, 'pagoMensual', l.pagoMensual); sh.st.autoM = false; sh.st.byMonto = true; }
  }
  const r = el.querySelector('[name="moneda"][value="' + (l.moneda === 'MXN' ? 'MXN' : 'USD') + '"]'); if (r) r.checked = true;
  const tip = $('#spTipoLot', el);
  if (tip) tip.innerHTML = ic('tag') + '<div><b>Lote marcado como ' + esc(tipoPagoLabel(tipo)) + '.</b> La preliminar hereda esa modalidad; puedes cambiarla solo si corresponde a esta venta.</div>';
  CT_SIDES.forEach(s => { const x = (l.col || {})[s[0]] || {}; setVal(el, 'col_' + s[0] + '_m', x.m || ''); setVal(el, 'col_' + s[0] + '_c', x.c || ''); });
  const box = el.querySelector('[data-colbox]');
  if (box) { box.innerHTML = ''; ((l.col && l.col.extra) || []).forEach((x, i) => box.insertAdjacentHTML('beforeend', colExtraRow('sp', i, x))); }
}
function solFillCliente(sh) {
  const el = sh.el, c = cliente(val(el, 'clienteId')) || {};
  SOL_CLI.forEach(k => { if (k !== 'lada') setVal(el, k, c[k] || ''); });
  { const r = el.querySelector('[name="lada"][value="' + (c.lada === '1' ? '1' : c.lada === '52' ? '52' : (S.cfg.lada === '1' ? '1' : '52')) + '"]'); if (r) r.checked = true; }
  [0, 1].forEach(i => { const b = (c.beneficiarios || [])[i] || {}, r = (c.referencias || [])[i] || {}; setVal(el, 'b' + i + 'n', [b.nombre, b.apPaterno, b.apMaterno].filter(Boolean).join(' ')); setVal(el, 'b' + i + 't', b.telefono || ''); setVal(el, 'b' + i + 'p', b.parentesco || ''); setVal(el, 'b' + i + 'c', b.correo || ''); setVal(el, 'b' + i + 'i', b.identificacion || ''); setVal(el, 'b' + i + 'o', b.ocupacion || ''); setVal(el, 'b' + i + 'e', b.estadoCivil || ''); { const r = el.querySelector('[name="b' + i + 'k"][value="' + (b.tipo === 'cotitular' ? 'cotitular' : 'beneficiario') + '"]'); if (r) r.checked = true; } setVal(el, 'r' + i + 'n', r.nombre || ''); setVal(el, 'r' + i + 't', r.telefono || ''); });
  if (c.medio) setVal(el, 'medio', c.medio);
}
function solInicial(monto, monAp, monCot, tc) { // el apartado expresado en la moneda de la cotización
  if (!(monto > 0)) return 0; if (monAp === monCot) return L.r2(monto);
  const v = L.convert(monto, monAp, monCot, tc); return v > 0 ? v : 0;
}
function solRead(el) {
  const g = n => L.r2(L.num(val(el, n))), tipoPago = detectTipoPago({ tipoPago: rad(el, 'tipoPago'), plazo: val(el, 'plazo'), pagoMensual: val(el, 'pagoMensual') });
  const dia = rad(el, 'diaPago') || '1', plazo = tipoPago === 'contado' ? 0 : (parseInt(val(el, 'plazo'), 10) || 0), total = g('costoTotal'), eng = tipoPago === 'contado' ? 0 : g('enganche');
  const anMonto = tipoPago === 'contado' ? 0 : g('anMonto'), anN = tipoPago === 'contado' ? 0 : (parseInt(val(el, 'anN'), 10) || 0), anFecha = tipoPago === 'contado' ? '' : val(el, 'anFecha'), anTotal = anMonto > 0 && anN > 0 ? L.r2(anMonto * anN) : 0, saldo = L.r2(total - eng);
  return { tipoPago: tipoPago, moneda: rad(el, 'moneda') === 'MXN' ? 'MXN' : 'USD', superficie: L.num(val(el, 'superficie')), costoM2: g('costoM2'), costoTotal: total, pagoInicial: 0, enganche: eng, saldo: saldo, anMonto: anTotal ? anMonto : 0, anN: anTotal ? anN : 0, anFecha: anTotal ? anFecha : '', anTotal: anTotal, financiar: L.r2(saldo - anTotal),
    diaPago: dia, plazo: plazo, pagos: plazo * (dia === 'ambos' ? 2 : 1), pagoMensual: tipoPago === 'contado' ? 0 : g('pagoMensual'), fechaPrimera: tipoPago === 'contado' ? '' : val(el, 'fechaPrimera') };
}
function solCalc(sh) {
  const el = sh.el, st = sh.st, fecha = val(el, 'fecha');
  const tipo = rad(el, 'tipoPago') || st.tipoPago || 'financiado';
  const fin = $('#spFin', el); if (fin) fin.classList.toggle('hide', tipo === 'contado');
  const tip = $('#spTipoLot', el);
  if (tip && !val(el, 'loteId')) tip.innerHTML = ic('tag') + '<div>Elige un lote para heredar si es <b>contado</b> o <b>a plazos</b>.</div>';
  const sup = L.num(val(el, 'superficie')), m2 = L.num(val(el, 'costoM2'));
  if (st.autoT && sup > 0 && m2 > 0) setVal(el, 'costoTotal', L.r2(sup * m2));
  let q = solRead(el);
  if (q.tipoPago !== 'contado') {
    if (st.autoF && L.valid(fecha)) setVal(el, 'fechaPrimera', L.nextPayDate(fecha, q.diaPago));
    if (st.autoA && L.valid(val(el, 'fechaPrimera'))) setVal(el, 'anFecha', L.addYear(val(el, 'fechaPrimera')));
  }
  if (st.autoV && L.valid(fecha)) setVal(el, 'vigencia', L.addDays(fecha, 7));
  q = solRead(el);
  if (q.tipoPago !== 'contado') {
    if (st.byMonto && q.pagoMensual > 0 && q.financiar > 0) { setVal(el, 'plazo', Math.ceil(L.pagosPorMonto(q.financiar, q.pagoMensual) / (q.diaPago === 'ambos' ? 2 : 1))); q = solRead(el); }
    if (st.autoM) setVal(el, 'pagoMensual', q.pagos > 0 && q.financiar > 0 ? L.r2(q.financiar / q.pagos) : '');
    q = solRead(el);
  }
  q.porMonto = !!st.byMonto;
  const plan = q.tipoPago !== 'contado' && q.pagos > 0 && q.pagoMensual > 0 && q.financiar > 0 ? L.schedule({ tipo: 'financiado', precio: q.financiar, enganche: 0, numMensualidades: q.pagos, montoMensual: q.pagoMensual, diaPago: q.diaPago, fechaPrimerPago: q.fechaPrimera, fechaCompra: fecha }).filter(x => x.tipo === 'mensualidad') : [];
  const am = L.r2(L.num(val(el, 'apMonto'))), ac = rad(el, 'apMoneda') === 'MXN' ? 'MXN' : 'USD', t = tcHoy();
  $('#spLetra', el).innerHTML = am > 0 ? 'Cantidad con letra:<br><b>' + esc(L.letras(am, ac)) + '</b>' + (ac === 'MXN' ? (t ? '<br>DLLS: ' + money(am / t.valor, 'USD') + ' al tipo de cambio ' + money(t.valor) : '<br>Registra el dólar de hoy para ver su equivalente en DLLS.') : '') : 'La cantidad con letra se escribe sola.';
  const gastos = rad(el, 'apDestino') === 'gastos', ini = gastos ? 0 : solInicial(am, ac, q.moneda, t ? t.valor : 0);
  $('#spDest', el).innerHTML = gastos ? 'El apartado se queda como gastos administrativos: <b>no hubo pago inicial</b> y no se abona al precio del lote.' : 'El apartado cuenta como <b>pago inicial' + (ini > 0 ? ' de ' + money(ini, q.moneda) : '') + '</b> y se abona al enganche al registrar la venta.';
  const box = $('#spCalc', el), cur = q.moneda;
  if (!(q.costoTotal > 0)) box.innerHTML = 'Elige el lote y escribe la superficie y el costo por m².';
  else if (q.tipoPago === 'contado') box.innerHTML = '<b>' + tipoPagoLabel('contado') + '</b>: pago único por <b>' + money(q.costoTotal, cur) + '</b>. No se generan mensualidades.';
  else if (q.saldo < 0) box.innerHTML = '<b style="color:var(--bad)">El enganche es mayor que el costo total.</b>';
  else if (q.financiar < 0) box.innerHTML = '<b style="color:var(--bad)">El enganche y las anualidades superan el costo total.</b>';
  else {
    const last = plan[plan.length - 1], same = plan.length && Math.abs(last.monto - plan[0].monto) < 0.005, word = q.diaPago === 'ambos' ? 'pagos quincenales' : 'mensualidades';
    box.innerHTML = '<b>' + tipoPagoLabel('financiado') + '</b><br>Saldo a pagar: <b>' + money(q.saldo, cur) + '</b>' + (q.anTotal ? '<br>Anualidades: <b>' + q.anN + '</b> de <b>' + money(q.anMonto, cur) + '</b> = ' + money(q.anTotal, cur) + (L.valid(q.anFecha) ? ', la primera el ' + L.fdate(q.anFecha, true) : '') + '<br>A financiar en mensualidades: <b>' + money(q.financiar, cur) + '</b>' : '') +
      (plan.length ? '<br><b>' + plan.length + '</b> ' + word + ': ' + (same ? 'de <b>' + money(plan[0].monto, cur) + '</b>' : '<b>' + (plan.length - 1) + '</b> de <b>' + money(plan[0].monto, cur) + '</b> y la última de <b>' + money(last.monto, cur) + '</b>') + (L.valid(q.fechaPrimera) ? ', la primera el ' + L.fdate(q.fechaPrimera, true) : '') + '.' : '<br>Escribe el plazo o la mensualidad para calcular el plan.') + '<br><span class="small">Sin intereses ni recargos.</span>';
  }
}
A.solFile = async d => {
  const sh = topSheet(), fs = await pickFiles({ accept: 'image/*,application/pdf,.heic,.HEIC' }); if (!fs.length) return;
  sh.st.files[d.k] = fs[0];
  const s = document.getElementById('spf-' + d.k); if (s) { s.textContent = (SOL_INE.find(k => k[0] === d.k) || [0, 'Foto'])[1] + ' · lista'; s.parentNode.className = 'btn sm ok'; }
};
F.solicitud = async f => {
  const sh = topSheet(), st = sh.st, edit = st.sid ? solicitud(st.sid) : null, q = solRead(sh.el), t = tcHoy(); q.porMonto = !!st.byMonto;
  if (!f.nombre) throw fail('Escribe el nombre del cliente.');
  const loteId = edit ? edit.loteId : f.loteId; if (!loteId || !lot(loteId)) throw fail('Elige la manzana y el lote.');
  if (!L.valid(f.fecha)) throw fail('Indica la fecha de la solicitud.');
  q.tipoPago = detectTipoPago(q);
  if (q.tipoPago === 'financiado' && !(q.plazo > 0) && !(q.pagoMensual > 0)) throw fail('Esta preliminar es a plazos: indica el plazo en meses o la mensualidad.');
  if (q.tipoPago === 'contado') { q.plazo = 0; q.pagos = 0; q.pagoMensual = 0; q.enganche = 0; q.saldo = q.costoTotal; q.financiar = 0; q.anMonto = 0; q.anN = 0; q.anTotal = 0; q.anFecha = ''; q.fechaPrimera = ''; }
  const monto = L.r2(L.num(f.apMonto)), apMon = f.apMoneda === 'MXN' ? 'MXN' : 'USD';
  if (!(monto > 0)) throw fail('Escribe la cantidad del apartado.');
  if (q.tipoPago !== 'contado' && (q.saldo < 0 || q.financiar < 0)) throw fail('El enganche y las anualidades no pueden ser mayores que el costo total.');
  if (cobradores().length && !f.recibio) throw fail('Elige quién recibió el dinero del apartado.');
  const folio = edit ? edit.id : String(f.folio || '').toUpperCase().replace(/[^A-Z0-9-]/g, '').slice(0, 20);
  if (!folio) throw fail('Escribe el folio.');
  let base = null;
  if (!edit) {
    if (solicitud(folio) || (await col('solicitudes').doc(folio).get()).exists) throw fail('El folio ' + folio + ' ya existe. Usa el siguiente número.');
    base = await leaseLot(loteId);
    if (base.estado === 'apartado') throw fail('Este lote ya está apartado.');
  }
  /* cliente: se crea o se completa su expediente con los mismos datos de la solicitud */
  const dat = solClienteData(f), cd = dat.cd, nuevos = dat.nuevos;
  cd.medio = f.medio || '';
  let cid = edit ? edit.clienteId : (st.cid || f.clienteId || ''), c = cid ? cliente(cid) : null, docs = c ? clean(c.docs || []) : [];
  if (!cid) cid = col('clientes').doc().id;
  const add = [];
  const label = fullName(cd) || (c ? fullName(c) : '');
  for (const k of Object.keys(st.files)) { const u = await uploadFile(st.files[k], { cid: cid, cat: k, label: label }); u.cat = k; u.cid = cid; u.id = 'd' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); add.push(u); }
  if (c) {
    const bens = clean(c.beneficiarios || []), key = b => [b.nombre, b.apPaterno, b.apMaterno].filter(Boolean).join(' ').toLowerCase().trim();
    nuevos.forEach(b => { const i = bens.findIndex(x => key(x) === key(b)); if (i >= 0) { ['telefono', 'parentesco', 'correo', 'identificacion', 'ocupacion', 'estadoCivil'].forEach(k => { bens[i][k] = b[k] || bens[i][k] || ''; }); bens[i].tipo = b.tipo; } else bens.push(Object.assign({ ts: Date.now() }, b)); });
    const patch = clean(Object.assign({}, cd, { beneficiarios: bens, docs: docs.concat(add) }));
    await col('clientes').doc(cid).update(patch);
    applyCliente(cid, patch);
  } else {
    const dupTel = digits(cd.telefono), dup = S.clientes.find(x => (dupTel.length >= 8 && digits(x.telefono) === dupTel) || fullName(x).toLowerCase() === fullName(cd).toLowerCase());
    if (dup && !await confirmBox('Posible cliente repetido', 'Ya existe ' + fullName(dup) + ' con ese nombre o celular. Para usar su expediente, elígelo en "¿Ya está registrado?". ¿Crear uno nuevo de todos modos?', 'Crear nuevo')) return;
    const ref = col('clientes').doc(cid);
    const nc = Object.assign({ whatsapp: '', beneficiarios: nuevos.map(b => Object.assign({ ts: Date.now() }, b)), docs: add, ts: Date.now(), uid: S.me.id || '' }, cd);
    await ref.set(clean(nc)); localAdd('clientes', Object.assign({ id: cid }, nc)); audit('Cliente registrado', fullName(cd));
  }
  const old = edit ? edit.apartado || {} : {};
  const ap = { monto: monto, moneda: apMon, letra: L.letras(monto, apMon), vigencia: f.vigencia || '', observaciones: f.observaciones || '', destino: f.apDestino === 'gastos' ? 'gastos' : 'inicial', recibio: f.recibio || '', tc: old.tc && old.moneda === apMon ? old.tc : (t && (apMon === 'MXN' || apMon !== q.moneda) ? t.valor : null) };
  q.pagoInicial = ap.destino === 'gastos' ? 0 : solInicial(monto, apMon, q.moneda, ap.tc || (t ? t.valor : 0));
  const testigo = testigoFromForm(f);
  const docContrato = Object.assign({}, (edit && edit.docContrato) || {}, { testigo: testigo, ts: Date.now(), uid: S.me.id || '' });
  const s = Object.assign({}, edit || {}, { folio: folio, fecha: f.fecha, medio: f.medio || '', clienteId: cid, loteId: loteId, vendedor: f.vendedor || '', asesorId: f.asesorId || '', asesorNombre: (asesor(f.asesorId) || {}).nombre || '', comisionPct: f.asesorId ? (isAdmin() && f.comisionPct !== undefined && f.comisionPct !== '' ? L.num(f.comisionPct) : ((edit && edit.asesorId === f.asesorId && edit.comisionPct) || (asesor(f.asesorId) || {}).porcentaje || 0)) : 0, prospectoId: st.pid || '', estado: edit ? edit.estado : 'vigente', apartado: ap, cot: q, docContrato: docContrato, ts: edit ? edit.ts : Date.now(), uid: edit ? edit.uid : (S.me.id || '') });
  delete s.id;
  await col('solicitudes').doc(folio).set(clean(s)); localAdd('solicitudes', Object.assign({ id: folio }, s));
  const l0 = lot(loteId), patch = { estado: 'apartado', apartado: { solicitudId: folio, clienteId: cid, prospectoId: st.pid || '', nombre: fullName(cd), monto: monto, moneda: apMon, fecha: f.fecha, vigencia: ap.vigencia, condiciones: ap.observaciones } };
  if (!(l0.superficie > 0) && q.superficie > 0) patch.superficie = q.superficie;
  if (!(l0.precioM2 > 0) && q.costoM2 > 0) patch.precioM2 = q.costoM2;
  if (!(l0.precioTotal > 0) && q.costoTotal > 0) { patch.precioTotal = q.costoTotal; patch.moneda = q.moneda; }
  const colin = colFromForm(f);
  const hayCol = CT_SIDES.some(x => colin[x[0]].m || colin[x[0]].c) || (colin.extra && colin.extra.length);
  if (hayCol) patch.col = colin;
  if (cd.idNumero && !(c && c.idTipo)) await col('clientes').doc(cid).update({ idTipo: 'INE' });
  if (!edit || l0.estado === 'apartado') await saveLot(loteId, patch, base || undefined);
  if (st.pid && S.prospectos.some(x => x.id === st.pid)) await col('prospectos').doc(st.pid).update(clean({ estado: 'apartado', loteId: loteId, clienteId: cid, solicitudId: folio, apartado: { monto: monto, moneda: apMon, fecha: f.fecha, vigencia: ap.vigencia, condiciones: ap.observaciones } }));
  audit(edit ? 'Apartado preliminar actualizado' : 'Apartado preliminar registrado', 'Folio ' + folio + ' · ' + fullName(cd) + ' · ' + lotLabel(l0) + ' · ' + money(monto, apMon));
  closeSheet();
  if (edit) { toast('Apartado actualizado', 'ok'); return; }
  openSheet({
    title: 'Apartado registrado',
    body: () => '<div class="card center" style="align-items:center;padding:22px"><span class="avatar" style="background:var(--warn-bg);color:var(--warn);width:64px;height:64px">' + ic('check', 'l') + '</span><h3>' + esc(lotLabel(lot(loteId))) + ' apartado</h3><div class="muted">' + esc(fullName(cd)) + ' · ' + money(monto, apMon) + '</div><div class="small muted">Folio ' + esc(folio) + '</div></div>' +
      SOL_RECORDATORIO.replace('Antes de apartar, ten a la mano:', 'Recuerda reunir:') +
      '<button type="button" class="btn" data-act="solPdf" data-id="' + esc(folio) + '">' + ic('download') + 'DESCARGAR SOLICITUD PARA FIRMA</button>' +
      '<button type="button" class="btn soft" data-act="contratoDoc" data-sid="' + esc(folio) + '">' + ic('file') + 'GENERAR CONTRATO</button>' +
      '<button type="button" class="btn ghost" data-act="ventaExp" data-id="' + esc(cid) + '">' + ic('camera') + 'Abrir expediente y subir más documentos</button><button type="button" class="btn ghost" data-act="close">Listo</button>'
  });
};

/* ---------- detalle ---------- */
A.verSolicitud = d => openSheet({
  live: true, wide: true, title: () => 'Apartado ' + d.id,
  body: () => {
    const s = solicitud(d.id); if (!s) return emptyBox('Apartado no encontrado', '');
    const e = solEstado(s), c = cliente(s.clienteId), l = lot(s.loteId), q = s.cot || {}, ap = s.apartado || {}, cur = q.moneda || 'USD', ds = c ? docState(c) : [];
    let h = '<div class="card center" style="align-items:center"><div class="muted small">Solicitud de apartado preliminar · Folio ' + esc(s.id) + '</div><div class="num" style="font-size:30px;color:var(--navy)">' + money(ap.monto, ap.moneda) + '</div><div class="small muted">' + esc(ap.letra || '') + '</div>' + chip(e[0], e[1]) + '</div>';
    if (c) h += '<button type="button" class="card tap" data-act="exp" data-id="' + esc(c.id) + '"><div class="row"><span class="avatar">' + esc(initials(c)) + '</span><div class="grow"><div class="tiny muted">Cliente</div><h3>' + esc(fullName(c)) + '</h3><div class="small muted">' + esc(c.telefono || '') + '</div></div>' + (ds.length ? chip(ds[0][1] ? 'INE completa' : 'Falta INE', ds[0][1] ? 'ok' : 'warn') : '') + '</div></button>';
    h += '<div class="card"><h3>Apartado</h3>' + kv([['Fecha', L.fdate(s.fecha, true)], ['Vigencia', ap.vigencia ? L.fdate(ap.vigencia, true) : ''], ['Tipo de cambio', ap.tc ? '1 USD = ' + money(ap.tc, 'MXN') : ''], ['Destino del apartado', ap.destino === 'gastos' ? 'Gastos administrativos (no hubo pago inicial)' : 'Pago inicial, se abona al enganche'], ['Recibió el dinero', ap.recibio], ['Medio publicitario', s.medio], ['Asesor', s.asesorNombre ? s.asesorNombre + (isAdmin() && s.comisionPct ? ' · comisión pactada ' + s.comisionPct + '% = ' + money(q.costoTotal * s.comisionPct / 100, cur) : '') : ''], ['Vendedor', s.vendedor], ['Observaciones', ap.observaciones]]) + '</div>';
    const tg = (s.docContrato && s.docContrato.testigo) || {};
    if (tg.nombre || tg.ine || tg.domicilio) h += '<div class="card"><h3>Testigo</h3>' + kv([['Nombre', tg.nombre], ['Nació en', tg.estado], ['Fecha de nacimiento', tg.nacimiento ? L.fdate(tg.nacimiento, true) : ''], ['Ocupación', tg.ocupacion], ['Estado civil', tg.civil], ['Domicilio', tg.domicilio], ['INE', tg.ine]]) + '</div>';
    const tipoQ = detectTipoPago(q);
    h += '<div class="card"><h3>Cotización</h3>' + tipoPagoChip(tipoQ) + kv([['Tipo de pago', tipoPagoLabel(tipoQ)], ['Fraccionamiento', S.cfg.nombre], ['Manzana y lote', lotLabel(l)], ['Superficie', q.superficie > 0 ? q.superficie + ' m²' : ''], ['Costo por m²', q.costoM2 > 0 ? money(q.costoM2, cur) : ''], ['Costo total', q.costoTotal > 0 ? money(q.costoTotal, cur) : ''], ['Pago inicial', q.pagoInicial > 0 ? money(q.pagoInicial, cur) + ' (el apartado)' : 'No hubo'], ['Enganche', tipoQ !== 'contado' && q.enganche > 0 ? money(q.enganche, cur) : ''], ['Saldo a pagar', q.costoTotal > 0 ? money(q.saldo, cur) : ''], ['Anualidades', tipoQ !== 'contado' && q.anTotal > 0 ? q.anN + ' de ' + money(q.anMonto, cur) + ' = ' + money(q.anTotal, cur) + (L.valid(q.anFecha) ? ', desde ' + L.fdate(q.anFecha, true) : '') : ''], ['A financiar en mensualidades', tipoQ !== 'contado' && q.anTotal > 0 ? money(q.financiar, cur) : ''],
      ['Pagos mensuales de', tipoQ !== 'contado' && q.pagoMensual > 0 ? money(q.pagoMensual, cur) : ''], ['Plazo', tipoQ !== 'contado' && q.plazo > 0 ? q.plazo + ' meses' : (tipoQ === 'contado' ? 'Contado (sin mensualidades)' : '')], ['Día de pago', tipoQ !== 'contado' && q.plazo > 0 ? DIA_TXT[q.diaPago] : ''], ['Fecha primera mensualidad', tipoQ !== 'contado' && L.valid(q.fechaPrimera) ? L.fdate(q.fechaPrimera, true) : '']]) + '</div>';
    h += '<button type="button" class="btn" data-act="solPdf" data-id="' + esc(s.id) + '">' + ic('download') + 'DESCARGAR SOLICITUD PARA FIRMA</button>';
    if (s.estado === 'vigente') h += '<button type="button" class="btn soft" data-act="contratoDoc" data-sid="' + esc(s.id) + '">' + ic('file') + 'GENERAR CONTRATO</button><button type="button" class="btn ghost" data-act="actaDoc" data-sid="' + esc(s.id) + '">' + ic('file') + 'ACTA DE ENTREGA</button>';
    else if (s.estado === 'convertida' && s.contratoId) h += '<button type="button" class="btn soft" data-act="contratoDoc" data-k="' + esc(s.contratoId) + '">' + ic('file') + 'GENERAR CONTRATO</button>';
    if (s.estado === 'vigente' && canW()) h += '<button type="button" class="btn ok" data-act="solVenta" data-id="' + esc(s.id) + '">' + ic('tag') + 'Pasar a contrato: registrar venta</button><button type="button" class="btn ghost" data-act="solEdit" data-id="' + esc(s.id) + '">' + ic('edit', 's') + 'Editar datos</button>';
    if (s.estado === 'vigente') h += '<div class="banner">' + ic('calendar') + '<div>Vigente hasta el <b>' + (ap.vigencia ? L.fdate(ap.vigencia, true) : 'sin fecha') + '</b>' + ((ap.prorrogas || []).length ? ' (pospuesto ' + ap.prorrogas.length + (ap.prorrogas.length === 1 ? ' vez' : ' veces') + ')' : '') + '. Si no se concreta, se cancela solo el <b>' + L.fdate(solLimite(s), true) + '</b>, a los 30 días del apartado.</div></div>';
    else if (s.motivoCancel) h += '<div class="banner warn">' + ic('alert') + '<div>' + esc(s.motivoCancel) + '</div></div>';
    if (s.estado === 'vigente' && canW() && ap.vigencia && ap.vigencia < solLimite(s)) h += '<button type="button" class="btn ghost" data-act="solPosponer" data-id="' + esc(s.id) + '">' + ic('calendar', 's') + 'Posponer 3 días</button>';
    if (s.estado === 'vigente' && isAdmin()) h += '<button type="button" class="btn danger" data-act="solCancel" data-id="' + esc(s.id) + '">Cancelar apartado y liberar lote</button>';
    return h;
  }
});
A.solVenta = d => A.venta({ sid: d.id });

/* ---------- vencimiento de apartados: aviso el día que vencen, posponer 3 días o cancelar; a los 30 días se cancelan solos ---------- */
const SOL_MAX_DIAS = 30, SOL_PRORROGA = 3;
const solLimite = s => L.addDays(s.fecha, SOL_MAX_DIAS);
const solVenceTxt = dias => (dias === 0 ? 'Vence hoy' : dias === 1 ? 'Vence mañana' : dias > 1 ? 'Vence en ' + dias + ' días' : dias === -1 ? 'Venció ayer' : 'Venció hace ' + (-dias) + ' días');
function solPorVencer() { // vigentes que ya vencieron, vencen hoy o vencen en los próximos 7 días
  const lim = L.addDays(L.today(), 7);
  return solVigentes().filter(s => s.apartado && s.apartado.vigencia && s.apartado.vigencia <= lim).sort((a, b) => (a.apartado.vigencia < b.apartado.vigencia ? -1 : 1));
}
function solVenceCard(s) {
  const ap = s.apartado || {}, dias = ap.vigencia ? L.diffDays(ap.vigencia, L.today()) : 99, lim = solLimite(s), puede = ap.vigencia < lim && dias <= 0, np = (ap.prorrogas || []).length;
  return '<div class="card ' + (dias < 0 ? 'bad' : dias === 0 ? 'warn' : 'info') + '"><button type="button" style="background:none;border:0;padding:0;text-align:left" data-act="verSolicitud" data-id="' + esc(s.id) + '"><div class="row top between"><div class="grow"><h3>' + esc(fullName(cliente(s.clienteId))) + '</h3><div class="muted small">' + esc(lotLabel(lot(s.loteId))) + ' · apartado folio ' + esc(s.id) + '</div></div><div class="right"><div class="amt">' + money(ap.monto, ap.moneda) + '</div></div></div></button>' +
    '<div class="row wrap between">' + chip(ap.vigencia ? solVenceTxt(dias) : 'Sin vigencia', dias < 0 ? 'bad' : dias === 0 ? 'warn' : dias <= 7 ? 'info' : '') + '<span class="small muted">' + (ap.vigencia ? L.fdate(ap.vigencia, true) : '') + '</span></div>' +
    '<div class="small muted">' + (np ? 'Pospuesto ' + np + (np === 1 ? ' vez' : ' veces') + '. ' : '') + 'Se cancela solo el ' + L.fdate(lim, true) + '.</div>' +
    (canW() ? '<div class="row wrap acts">' + (puede ? '<button type="button" class="btn sm soft" data-act="solPosponer" data-id="' + esc(s.id) + '">Posponer 3 días</button>' : '') + '<button type="button" class="btn sm ok" data-act="solVenta" data-id="' + esc(s.id) + '">Pasar a contrato</button>' + (dias <= 0 && isAdmin() ? '<button type="button" class="btn sm danger" data-act="solCancel" data-id="' + esc(s.id) + '">Cancelar</button>' : '') + '</div>' : '') + '</div>';
}
A.solPosponer = async d => {
  const s = solicitud(d.id); if (!s || s.estado !== 'vigente') return;
  const ap = s.apartado || {}, today = L.today(), lim = solLimite(s), desde = ap.vigencia && ap.vigencia > today ? ap.vigencia : today;
  let nueva = L.addDays(desde, SOL_PRORROGA); if (nueva > lim) nueva = lim;
  if (!(nueva > (ap.vigencia || ''))) { toast('Ya llegó al límite de 30 días; no se puede posponer más.', 'bad'); return; }
  const pr = clean(ap.prorrogas || []).concat([{ ts: Date.now(), uid: S.me.id || '', de: ap.vigencia || '', a: nueva }]);
  await col('solicitudes').doc(s.id).update({ apartado: { vigencia: nueva, prorrogas: pr } });
  const l = lot(s.loteId);
  if (l && l.estado === 'apartado' && l.apartado && l.apartado.solicitudId === s.id) await saveLot(s.loteId, { apartado: Object.assign({}, l.apartado, { vigencia: nueva }) });
  audit('Apartado pospuesto', 'Folio ' + s.id + ' · nueva vigencia ' + L.fdate(nueva, true)); const dd = L.diffDays(nueva, today); toast('Pospuesto: ahora ' + solVenceTxt(dd).toLowerCase() + ', el ' + L.fdate(nueva, true), 'ok');
};
const _solAuto = {};
function solAutoCancel() { // se ejecuta al abrir la aplicación: libera los apartados que no se concretaron en 30 días
  if (!canW()) return;
  const today = L.today();
  solVigentes().forEach(s => {
    if (_solAuto[s.id] || !L.valid(s.fecha) || L.diffDays(today, s.fecha) < SOL_MAX_DIAS) return;
    _solAuto[s.id] = 1;
    (async () => {
      await col('solicitudes').doc(s.id).update({ estado: 'cancelada', canceladaTs: Date.now(), canceladaPor: 'automático', motivoCancel: 'Cancelado en automático: no se concretó en ' + SOL_MAX_DIAS + ' días.' });
      const l = lot(s.loteId);
      if (l && l.estado === 'apartado' && l.apartado && l.apartado.solicitudId === s.id) await saveLot(s.loteId, { estado: 'disponible', apartado: null });
      if (s.prospectoId && S.prospectos.some(x => x.id === s.prospectoId)) await col('prospectos').doc(s.prospectoId).update({ estado: 'interesado', apartado: null });
      audit('Apartado cancelado en automático', 'Folio ' + s.id + ' · ' + lotLabel(l) + ' · pasaron ' + SOL_MAX_DIAS + ' días sin concretarse');
    })().catch(e => { console.error(e); delete _solAuto[s.id]; });
  });
}
A.solEdit = d => A.solicitud({ sid: d.id });
A.solCancel = async d => {
  if (!isAdmin()) { toast('Solo el administrador cancela apartados y libera lotes.', 'bad'); return; }
  const s = solicitud(d.id); if (!s) return;
  if (!await confirmBox('Cancelar apartado', 'El ' + lotLabel(lot(s.loteId)) + ' volverá a estar disponible. La solicitud queda en el historial como cancelada.', 'Cancelar apartado', true)) return;
  await col('solicitudes').doc(s.id).update({ estado: 'cancelada', canceladaTs: Date.now(), canceladaPor: S.me.id || '' });
  const l = lot(s.loteId);
  if (l && l.estado === 'apartado' && l.apartado && l.apartado.solicitudId === s.id) await saveLot(s.loteId, { estado: 'disponible', apartado: null });
  if (s.prospectoId && S.prospectos.some(x => x.id === s.prospectoId)) await col('prospectos').doc(s.prospectoId).update({ estado: 'interesado', apartado: null });
  audit('Apartado preliminar cancelado', 'Folio ' + s.id + ' · ' + lotLabel(l)); toast('Apartado cancelado', 'ok');
};

/* ---------- PDF con el mismo acomodo del formato en papel ---------- */
A.solPdf = async d => {
  const s = solicitud(d.id); if (!s) return;
  const c = cliente(s.clienteId) || {}, l = lot(s.loteId), q = s.cot || {}, ap = s.apartado || {}, cur = q.moneda || 'USD';
  toast('Preparando solicitud…');
  await loadScript(LIBS.pdf);
  const doc = new window.jspdf.jsPDF({ unit: 'pt', format: 'letter' }), W = 612, M = 26, IW = W - 2 * M, R = [130, 24, 42];
  let y = 22;
  const bar = (t, h, size, center) => { doc.setFillColor(R[0], R[1], R[2]); doc.roundedRect(M, y, IW, h, 3, 3, 'F'); doc.setTextColor(255, 255, 255); doc.setFont('helvetica', 'bold'); doc.setFontSize(size); doc.text(pt(t), center ? W / 2 : M + 8, y + h - (h - size * 0.72) / 2, center ? { align: 'center' } : undefined); y += h + 3; };
  const row = cells => {
    const gap = 6, sum = cells.reduce((a, k) => a + k[2], 0), avail = IW - 12 - gap * (cells.length - 1); let x = M + 6;
    cells.forEach(k => {
      const w = avail * k[2] / sum;
      doc.setTextColor(25, 25, 25); doc.setFont('helvetica', 'bold'); doc.setFontSize(6.6); doc.text(pt(k[0]), x + 1, y + 7);
      doc.setDrawColor(R[0], R[1], R[2]); doc.setLineWidth(0.9); doc.rect(x, y + 9.5, w, 15);
      doc.setFont('helvetica', 'normal'); doc.setFontSize(9); let t = pt(k[1] == null ? '' : k[1]);
      while (t.length > 1 && doc.getTextWidth(t) > w - 6) t = t.slice(0, -2) + '.';
      doc.text(t, x + 3, y + 20.5); x += w + gap;
    });
    y += 27.5;
  };
  const section = (title, rows, center) => { const y0 = y; bar(title, 15, 10.5, center); rows.forEach(row); doc.setDrawColor(R[0], R[1], R[2]); doc.setLineWidth(0.9); doc.roundedRect(M, y0, IW, y - y0 + 1, 3, 3); y += 6; };
  const m = (v, k) => (v > 0 ? money(v, k) : ''), f = L.parse(s.fecha), bs = c.beneficiarios || [], rs = c.referencias || [];
  const bn = b => (b ? [b.nombre, b.apPaterno, b.apMaterno].filter(Boolean).join(' ') : '');
  bar('SOLICITUD DE APARTADO PRELIMINAR', 24, 15, true);
  row([['MEDIO PUBLICITARIO', s.medio, 5], ['DÍA          MES          AÑO', f ? L.p2(f.getDate()) + '  /  ' + L.p2(f.getMonth() + 1) + '  /  ' + f.getFullYear() : '', 2.6], ['FOLIO', s.id, 2]]); y += 3;
  section('DATOS DEL CLIENTE', [
    [['NOMBRE', c.nombre, 38], ['APELLIDO PATERNO', c.apPaterno, 31], ['APELLIDO MATERNO', c.apMaterno, 27]],
    [['FECHA DE NACIMIENTO', c.nacimiento ? L.fdate(c.nacimiento, true) : '', 27], ['LUGAR DE NACIMIENTO', c.lugarNacimiento, 30], ['NACIONALIDAD', c.nacionalidad, 23], ['ESTADO CIVIL', c.estadoCivil, 16]],
    [['CALLE Y NO.', c.domicilio, 33], ['FRACC. O COLONIA', c.colonia, 32], ['CIUDAD', c.ciudad, 19], ['C.P.', c.cp, 12]],
    [['CEL.', (c.telefono ? (c.lada === '1' ? '+1 ' : '+52 ') : '') + (c.telefono || ''), 40], ['CORREO ELECTRÓNICO', c.correo, 56]],
    [['NOMBRE EMPRESA DONDE TRABAJA', c.empresa, 36], ['PUESTO', c.puesto, 24], ['INGRESO MENSUAL', c.ingresoMensual, 22], ['TIEMPO', c.tiempoTrabajo, 14]]]);
  section('COTITULAR Y/O BENEFICIARIO', [0, 1].map(i => [['NOMBRE', bn(bs[i]), 43], ['TEL.', (bs[i] || {}).telefono, 26], ['PARENTESCO', bs[i] ? [(bs[i].parentesco || ''), (bs[i].tipo === 'cotitular' ? 'COTITULAR' : 'BENEFICIARIO')].filter(Boolean).join(' · ') : '', 28]]), true);
  section('REFERENCIAS', [0, 1].map(i => [['NOMBRE(S)', (rs[i] || {}).nombre, 58], ['TEL.', (rs[i] || {}).telefono, 40]]), true);
  section('APARTADO', [
    [['POR LA CANTIDAD DE', money(ap.monto, ap.moneda), 21], ['CANTIDAD CON LETRA', ap.letra || L.letras(ap.monto, ap.moneda), 54], ['DLLS', ap.moneda === 'USD' ? money(ap.monto) : (ap.tc ? money(ap.monto / ap.tc) + '  (TC ' + ap.tc + ')' : ''), 22]],
    [['OBSERVACIONES', [q.anTotal > 0 ? 'ANUALIDADES: ' + q.anN + ' DE ' + money(q.anMonto, cur) + (L.valid(q.anFecha) ? ' DESDE ' + L.fdate(q.anFecha, true).toUpperCase() : '') + '.' : '', ap.observaciones || ''].filter(Boolean).join(' '), 100]]], true);
  section('COTIZACIÓN', [
    [['FRACCIONAMIENTO', S.cfg.nombre, 28], ['LOCALIZACIÓN', S.cfg.ubicacion, 26], ['MANZANA', l ? String(l.mzNombre).replace(/^manzana\s+/i, '') : '', 21], ['LOTE', l ? L.p2(l.numero) : '', 21]],
    [['SUPERFICIE', q.superficie > 0 ? q.superficie + ' m2' : '', 28], ['COSTO POR m2', m(q.costoM2, cur), 36], ['COSTO TOTAL', m(q.costoTotal, cur), 33]],
    [['PAGO INICIAL', q.pagoInicial > 0 ? money(q.pagoInicial, cur) + ' (APARTADO)' : 'NO HUBO' + (ap.destino === 'gastos' ? ' (APARTADO A GASTOS ADMINISTRATIVOS)' : ''), 35], ['ENGANCHE', m(q.enganche, cur), 30], ['SALDO A PAGAR', q.costoTotal > 0 ? money(q.saldo, cur) : '', 32]],
    [['PAGOS MENSUALES DE', m(q.pagoMensual, cur), 31], ['PLAZO', q.plazo > 0 ? (q.diaPago === 'ambos' ? q.pagos + ' quincenas, días 1 y 15' : q.plazo + ' meses, día ' + q.diaPago) : '', 27], ['FECHA PRIMERA MENSUALIDAD', L.valid(q.fechaPrimera) ? L.fdate(q.fechaPrimera) : '', 39]]], true);
  const yc = y; let lines = []; doc.setFont('helvetica', 'normal'); doc.setFontSize(6.6);
  SOL_CLAUSULAS.forEach((t, i) => { doc.splitTextToSize(pt(t), IW - 44).forEach((ln, j) => lines.push([j ? '' : (i + 1) + '.', ln])); });
  doc.setFillColor(236, 238, 241); doc.roundedRect(M, yc, IW, 20 + lines.length * 8.2, 4, 4, 'F');
  doc.setTextColor(R[0], R[1], R[2]); doc.setFont('helvetica', 'bold'); doc.setFontSize(10.5); doc.text('Leer a detalle', M + 10, yc + 12);
  doc.setTextColor(40, 40, 40); doc.setFont('helvetica', 'normal'); doc.setFontSize(6.6); y = yc + 21;
  lines.forEach(ln => { if (ln[0]) doc.text(ln[0], M + 10, y); doc.text(ln[1], M + 26, y); y += 8.2; });
  y += 12; const half = IW / 2;
  doc.setTextColor(R[0], R[1], R[2]); doc.setFont('helvetica', 'bold'); doc.setFontSize(10.5); doc.text('COMPRADOR', M + half / 2, y, { align: 'center' }); doc.text('VENDEDOR', M + half + half / 2, y, { align: 'center' });
  doc.setDrawColor(40, 55, 80); doc.setLineWidth(0.8); doc.line(W / 2, y - 6, W / 2, y + 46); y += 36;
  doc.line(M + 16, y, M + half - 18, y); doc.line(M + half + 18, y, W - M - 16, y);
  doc.setTextColor(60, 70, 90); doc.setFont('helvetica', 'normal'); doc.setFontSize(7.5);
  doc.text(pt(fullName(c)), M + half / 2, y + 9, { align: 'center' }); doc.text(pt(s.vendedor || ''), M + half + half / 2, y + 9, { align: 'center' });
  doc.text('NOMBRE Y FIRMA', M + half / 2, y + 18, { align: 'center' }); doc.text('NOMBRE Y FIRMA', M + half + half / 2, y + 18, { align: 'center' });
  doc.setFontSize(6.2); doc.text('Documento preliminar para uso interno. No sustituye el contrato definitivo.', W / 2, Math.min(783, y + 30), { align: 'center' });
  await saveFile(slug('Apartado_' + s.id + '_' + fullName(c)) + '.pdf', doc.output('blob'));
};
