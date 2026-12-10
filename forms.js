/* VILLA LAS FLORES — formularios: cliente, beneficiario, lote, venta, pago, prospecto y apartado. */
'use strict';
const val = (el, n) => { const i = el.querySelector('[name="' + n + '"]'); return i ? i.value.trim() : ''; };
const rad = (el, n) => { const i = el.querySelector('[name="' + n + '"]:checked'); return i ? i.value : ''; };
const setVal = (el, n, v) => { const i = el.querySelector('[name="' + n + '"]'); if (i) i.value = v; };

/* ---------- CLIENTE ---------- */
const CLI_FIELDS = ['lada', 'lugarNacimiento', 'empresa', 'puesto', 'ingresoMensual', 'tiempoTrabajo', 'medio', 'nombre', 'apPaterno', 'apMaterno', 'telefono', 'whatsapp', 'nacimiento', 'curp', 'rfc', 'nacionalidad', 'estadoCivil', 'ocupacion', 'correo', 'domicilio', 'colonia', 'ciudad', 'estadoDom', 'cp', 'idTipo', 'idNumero', 'observaciones'];
A.cliNuevo = () => { if (!canW()) return A.ro(); openCliForm(null); };
A.cliEdit = d => openCliForm(cliente(d.id));
function openCliForm(c) {
  const v = c || {}, o = { pre: 'cl' };
  openSheet({
    title: c ? 'Editar cliente' : 'Registrar cliente',
    body: () => '<form id="cliForm" data-form="cliente" class="stack l"><input type="hidden" name="id" value="' + esc(v.id || '') + '">' +
      '<fieldset><legend>Lo esencial</legend>' + fld('Nombre(s)', 'nombre', v.nombre, { req: 1, pre: 'cl', ac: 'off', max: 60 }) + '<div class="grid2 wrap">' + fld('Apellido paterno', 'apPaterno', v.apPaterno, o) + fld('Apellido materno', 'apMaterno', v.apMaterno, o) + '</div>' +
      fLada('cl', v.lada) + '<div class="grid2 wrap">' + fld('Celular', 'telefono', v.telefono, { type: 'tel', mode: 'tel', pre: 'cl' }) + fld('WhatsApp', 'whatsapp', v.whatsapp, { type: 'tel', mode: 'tel', pre: 'cl', hint: 'Solo si es distinto al celular' }) + '</div></fieldset>' +
      (c ? '' : '<div class="muted small">Con esto basta para guardar. Lo demás se puede completar después.</div>') +
      '<details class="more"><summary>Datos personales</summary><div class="in"><div class="grid2 wrap">' + fld('Fecha de nacimiento', 'nacimiento', v.nacimiento, { type: 'date', pre: 'cl' }) + fld('Lugar de nacimiento', 'lugarNacimiento', v.lugarNacimiento, o) + '</div>' + '<div class="grid2 wrap">' + fld('CURP', 'curp', v.curp, { pre: 'cl', max: 18 }) + fld('RFC (si corresponde)', 'rfc', v.rfc, { pre: 'cl', max: 13 }) + '</div>' +
      '<div class="grid2 wrap">' + fld('Nacionalidad', 'nacionalidad', v.nacionalidad, o) + fsel('Estado civil', 'estadoCivil', v.estadoCivil, ['', 'Soltero(a)', 'Casado(a)', 'Unión libre', 'Divorciado(a)', 'Viudo(a)'], o) + '</div>' + fld('Ocupación', 'ocupacion', v.ocupacion, o) + fld('Correo electrónico', 'correo', v.correo, { type: 'email', pre: 'cl' }) + '</div></details>' +
      '<details class="more"><summary>Domicilio</summary><div class="in">' + fld('Calle y número', 'domicilio', v.domicilio, o) + fld('Colonia', 'colonia', v.colonia, o) + '<div class="grid2 wrap">' + fld('Ciudad', 'ciudad', v.ciudad, o) + fld('Estado', 'estadoDom', v.estadoDom, o) + '</div>' + fld('Código postal', 'cp', v.cp, { mode: 'numeric', pre: 'cl', max: 10 }) + '</div></details>' +
      '<details class="more"><summary>Trabajo y referencias</summary><div class="in">' + fld('Empresa donde trabaja', 'empresa', v.empresa, o) + '<div class="grid2 wrap">' + fld('Puesto', 'puesto', v.puesto, o) + fld('Ingreso mensual', 'ingresoMensual', v.ingresoMensual, o) + '</div>' + fld('Tiempo en el trabajo', 'tiempoTrabajo', v.tiempoTrabajo, o) +
      [0, 1].map(i => { const r = (v.referencias || [])[i] || {}; return '<div class="grid2 wrap">' + fld('Referencia ' + (i + 1), 'r' + i + 'n', r.nombre, o) + fld('Tel.', 'r' + i + 't', r.telefono, { type: 'tel', mode: 'tel', pre: 'cl' }) + '</div>'; }).join('') + fld('Medio publicitario', 'medio', v.medio, o) + '</div></details>' +
      '<details class="more"><summary>Identificación y observaciones</summary><div class="in"><div class="grid2 wrap">' + fsel('Tipo de identificación', 'idTipo', v.idTipo, ['', 'INE', 'Pasaporte', 'Licencia', 'Otra'], o) + fld('Número', 'idNumero', v.idNumero, o) + '</div>' + farea('Observaciones', 'observaciones', v.observaciones, o) + '</div></details></form>',
    foot: () => c ? '<button type="submit" form="cliForm" class="btn">Guardar</button>' : '<button type="submit" form="cliForm" class="btn ghost" value="venta">Guardar y vender lote</button><button type="submit" form="cliForm" class="btn">Guardar</button>'
  });
}
const digits = s => String(s || '').replace(/\D/g, '');
F.cliente = async (f, form, sub) => {
  if (!f.nombre) throw fail('Escribe el nombre del cliente.');
  const data = {}; CLI_FIELDS.forEach(k => { data[k] = f[k] || ''; });
  data.curp = data.curp.toUpperCase(); data.rfc = data.rfc.toUpperCase();
  data.referencias = [0, 1].map(i => ({ nombre: f['r' + i + 'n'] || '', telefono: f['r' + i + 't'] || '' })).filter(r => r.nombre);
  if (f.id) {
    await col('clientes').doc(f.id).update(clean(data));
    audit('Cliente actualizado', fullName(data)); closeSheet(); toast('Datos guardados', 'ok'); return;
  }
  const tel = digits(data.telefono), dup = S.clientes.find(c => (tel.length >= 8 && digits(c.telefono) === tel) || fullName(c).toLowerCase() === fullName(data).toLowerCase());
  if (dup && !await confirmBox('Posible cliente repetido', 'Ya existe ' + fullName(dup) + ' con ese nombre o teléfono. ¿Registrar de todos modos?', 'Registrar')) return;
  const ref = col('clientes').doc();
  Object.assign(data, { beneficiarios: [], docs: [], ts: Date.now(), uid: S.me.id || '' });
  await ref.set(clean(data)); localAdd('clientes', Object.assign({ id: ref.id }, data));
  audit('Cliente registrado', fullName(data)); closeSheet(); toast('Cliente registrado', 'ok');
  if (sub && sub.value === 'venta') A.venta({ cid: ref.id }); else A.exp({ id: ref.id });
};
A.cliDel = async d => {
  const c = cliente(d.id); if (!c || contratosDe(c.id).length || solVigentes(c.id).length) return;
  if (!await confirmBox('Eliminar cliente', 'Se borrará el expediente de ' + fullName(c) + '.', 'Eliminar', true)) return;
  await col('clientes').doc(c.id).delete(); audit('Cliente eliminado', fullName(c)); closeAll(); toast('Cliente eliminado', 'ok');
};

/* ---------- BENEFICIARIO ---------- */
const BEN_FIELDS = ['tipo', 'ocupacion', 'estadoCivil', 'nombre', 'apPaterno', 'apMaterno', 'parentesco', 'nacimiento', 'telefono', 'correo', 'curp', 'rfc', 'nacionalidad', 'domicilio', 'ciudad', 'estadoDom', 'cp', 'identificacion', 'observaciones'];
A.benForm = d => {
  const c = cliente(d.cid), i = d.i === undefined ? -1 : +d.i, v = (i >= 0 && (c.beneficiarios || [])[i]) || {}, o = { pre: 'bn' };
  openSheet({
    title: i >= 0 ? 'Editar beneficiario' : 'Agregar beneficiario',
    body: () => '<form id="benForm" data-form="benef" class="stack l"><input type="hidden" name="cid" value="' + esc(c.id) + '"><input type="hidden" name="i" value="' + i + '">' +
      '<fieldset><legend>Designado por ' + esc(fullName(c)) + '</legend>' + fseg('Es', 'tipo', v.tipo === 'cotitular' ? 'cotitular' : 'beneficiario', [['beneficiario', 'Beneficiario'], ['cotitular', 'Cotitular']], o) + fld('Nombre(s)', 'nombre', v.nombre, { req: 1, pre: 'bn' }) + '<div class="grid2 wrap">' + fld('Apellido paterno', 'apPaterno', v.apPaterno, o) + fld('Apellido materno', 'apMaterno', v.apMaterno, o) + '</div>' +
      '<div class="grid2 wrap">' + fld('Parentesco con el comprador', 'parentesco', v.parentesco, { pre: 'bn', ph: 'Esposa, hijo, hermana…' }) + fld('Teléfono', 'telefono', v.telefono, { type: 'tel', mode: 'tel', pre: 'bn' }) + '</div></fieldset>' +
      '<div class="grid2 wrap">' + fld('Ocupación', 'ocupacion', v.ocupacion, o) + fsel('Estado civil', 'estadoCivil', v.estadoCivil, ['', 'Soltero(a)', 'Casado(a)', 'Unión libre', 'Divorciado(a)', 'Viudo(a)'], o) + '</div>' + fld('Número de INE', 'identificacion', v.identificacion, { pre: 'bn' }) +
      '<details class="more"><summary>Más datos</summary><div class="in">' + fld('Fecha de nacimiento', 'nacimiento', v.nacimiento, { type: 'date', pre: 'bn' }) + fld('Correo electrónico', 'correo', v.correo, { type: 'email', pre: 'bn' }) + '<div class="grid2 wrap">' + fld('CURP', 'curp', v.curp, { pre: 'bn', max: 18 }) + fld('RFC (si corresponde)', 'rfc', v.rfc, { pre: 'bn', max: 13 }) + '</div>' + fld('Nacionalidad', 'nacionalidad', v.nacionalidad, o) + fld('Domicilio', 'domicilio', v.domicilio, o) +
      '<div class="grid2 wrap">' + fld('Ciudad', 'ciudad', v.ciudad, o) + fld('Estado', 'estadoDom', v.estadoDom, o) + '</div><div class="grid2 wrap">' + fld('Código postal', 'cp', v.cp, { mode: 'numeric', pre: 'bn' }) + '</div>' + farea('Observaciones', 'observaciones', v.observaciones, o) + '</div></details></form>' +
      (i >= 0 && isAdmin() ? '<button type="button" class="btn danger" data-act="benDel" data-cid="' + esc(c.id) + '" data-i="' + i + '">Quitar beneficiario</button>' : ''),
    foot: () => '<button type="submit" form="benForm" class="btn">Guardar beneficiario</button>'
  });
};
F.benef = async f => {
  if (!f.nombre) throw fail('Escribe el nombre del beneficiario.');
  const c = cliente(f.cid), list = clean(c.beneficiarios || []), b = {}, i = +f.i;
  BEN_FIELDS.forEach(k => { b[k] = f[k] || ''; }); b.tipo = b.tipo === 'cotitular' ? 'cotitular' : 'beneficiario'; b.curp = b.curp.toUpperCase(); b.rfc = b.rfc.toUpperCase();
  if (i >= 0) list[i] = Object.assign({}, list[i], b); else { b.ts = Date.now(); list.push(b); }
  await col('clientes').doc(c.id).update({ beneficiarios: list });
  audit(i >= 0 ? 'Beneficiario actualizado' : 'Beneficiario agregado', fullName(c) + ' → ' + fullName(b)); closeSheet(); toast('Beneficiario guardado', 'ok');
};
A.benDel = async d => {
  const c = cliente(d.cid); if (!await confirmBox('Quitar beneficiario', 'Se quitará del expediente de ' + fullName(c) + '.', 'Quitar', true)) return;
  const list = clean(c.beneficiarios || []); list.splice(+d.i, 1);
  await col('clientes').doc(c.id).update({ beneficiarios: list }); audit('Beneficiario eliminado', fullName(c)); closeSheet();
};

/* ---------- LOTE ---------- */
A.loteEdit = d => {
  const l = lot(d.id), o = { pre: 'lt' }, tipo0 = lotTipoPago(l);
  openSheet({
    title: 'Editar ' + lotLabel(l),
    body: () => '<form id="lotForm" data-form="lote" class="stack l"><input type="hidden" name="id" value="' + l.id + '"><fieldset><legend>Terreno</legend>' +
      '<div class="banner info">' + ic('grid') + '<div><b>' + esc(l.mzNombre) + ' · Lote ' + esc(L.p2(l.numero)) + '</b><br><span class="small">El número de manzana y de lote salen del inventario; aquí capturas clave, memoria, coordenadas y colindancias.</span></div></div>' +
      '<div class="grid2">' + fnum('Superficie (m²)', 'superficie', l.superficie, o) + fld('Medidas', 'medidas', l.medidas, { pre: 'lt', ph: '10 × 20 m' }) + '</div>' +
      fld('Clave catastral', 'claveCatastral', l.claveCatastral || '', { pre: 'lt', ph: '4-AE001001', hint: 'Tal como viene en la notificación catastral.' }) +
      farea('Memoria descriptiva', 'memoria', l.memoria || '', { pre: 'lt', rows: 5, hint: 'Texto del deslinde o memoria: superficie, forma y descripción del terreno.' }) +
      farea('Coordenadas', 'coordenadas', l.coordenadas || '', { pre: 'lt', rows: 4, hint: 'UTM, latitud/longitud o vértices del plano. Puedes pegar varias líneas.' }) +
      '</fieldset><fieldset><legend>Colindancias (para el contrato)</legend>' + colFieldsHtml('lt', l.col) + '</fieldset>' +
      '<fieldset><legend>Tipo de pago del lote</legend>' + fseg('Modalidad', 'tipoPago', tipo0, [['financiado', 'A plazos / mensualidades'], ['contado', 'De contado']], o) +
      '<div class="banner info" id="ltTipoHint"></div>' +
      '<div id="ltFin" class="grid2 wrap">' + fnum('Plazo sugerido (meses)', 'plazoMeses', l.plazoMeses || '', { pre: 'lt', mode: 'numeric', hint: 'Si hay plazo o mensualidad, el lote queda como a plazos.' }) + fnum('Mensualidad sugerida', 'pagoMensual', l.pagoMensual || '', { pre: 'lt' }) + '</div></fieldset>' +
      '<fieldset><legend>Precios</legend>' + fseg('Moneda', 'moneda', l.moneda, [['USD', 'Dólares (USD)'], ['MXN', 'Pesos (MXN)']], o) + fnum('Precio total', 'precioTotal', l.precioTotal, { pre: 'lt', cls: 'big' }) +
      '<div class="grid2 wrap">' + fnum('Precio de contado', 'precioContado', l.precioContado, o) + fnum('Precio a financiamiento', 'precioFinanciado', l.precioFinanciado, o) + '</div>' + fnum('Precio por m²', 'precioM2', l.precioM2, { pre: 'lt', hint: 'Si lo dejas vacío se calcula con el precio total y la superficie.' }) + '</fieldset>' + farea('Observaciones', 'observaciones', l.observaciones, o) + '</form>',
    foot: () => '<button type="submit" form="lotForm" class="btn ok">Guardar lote</button>',
    mount: (el, first) => {
      if (!first) return;
      const sync = () => {
        const tipo = rad(el, 'tipoPago') || 'financiado';
        const plazo = L.num(val(el, 'plazoMeses')), mens = L.num(val(el, 'pagoMensual'));
        const auto = detectTipoPago({ tipoPago: tipo, plazoMeses: plazo, pagoMensual: mens, precioContado: val(el, 'precioContado'), precioFinanciado: val(el, 'precioFinanciado') });
        $('#ltFin', el).classList.toggle('hide', tipo === 'contado' && !(plazo > 0 || mens > 0));
        const hint = $('#ltTipoHint', el);
        if (hint) hint.innerHTML = ic('tag') + '<div><b>Quedará como: ' + esc(tipoPagoLabel(auto)) + '.</b> ' + (auto === 'financiado' ? 'Los preliminares y la venta usarán mensualidades.' : 'Los preliminares y la venta se tratarán como pago único de contado.') + '</div>';
      };
      el.addEventListener('input', sync); el.addEventListener('change', sync); sync();
    }
  });
};
F.lote = async f => {
  if (!canW()) throw fail('Tu usuario no puede editar lotes.');
  const sup = L.num(f.superficie), tot = L.num(f.precioTotal); let m2 = L.num(f.precioM2);
  if (!(m2 > 0) && sup > 0 && tot > 0) m2 = L.r2(tot / sup);
  const plazoMeses = Math.max(0, parseInt(f.plazoMeses, 10) || 0), pagoMensual = L.num(f.pagoMensual);
  const tipoPago = detectTipoPago({ tipoPago: f.tipoPago, plazoMeses: plazoMeses, pagoMensual: pagoMensual, precioContado: f.precioContado, precioFinanciado: f.precioFinanciado });
  await saveLot(f.id, {
    col: colFromForm(f), superficie: sup, medidas: f.medidas, claveCatastral: String(f.claveCatastral || '').trim(),
    memoria: String(f.memoria || '').trim(), coordenadas: String(f.coordenadas || '').trim(),
    moneda: f.moneda === 'MXN' ? 'MXN' : 'USD',
    precioTotal: tot, precioContado: L.num(f.precioContado), precioFinanciado: L.num(f.precioFinanciado), precioM2: m2,
    tipoPago: tipoPago, plazoMeses: tipoPago === 'financiado' ? plazoMeses : 0, pagoMensual: tipoPago === 'financiado' ? pagoMensual : 0,
    observaciones: f.observaciones
  });
  audit('Lote actualizado', lotLabel(lot(f.id)) + ' · ' + tipoPagoLabel(tipoPago) + (tot > 0 ? ' · ' + money(tot, f.moneda) : ''));
  closeSheet();
  toast('Lote guardado · ' + tipoPagoLabel(tipoPago), 'ok');
};

/* ---------- NUEVA VENTA ---------- */
function lotOptions(sel, pred) {
  return '<option value="">— Elige un lote —</option>' + S.cfg.manzanas.map(m => {
    const ls = lots().filter(l => l.mz === m.id && (pred(l) || l.id === sel));
    return ls.length ? '<optgroup label="' + esc(m.nombre) + '">' + ls.map(l => '<option value="' + l.id + '"' + (l.id === sel ? ' selected' : '') + '>Lote ' + L.p2(l.numero) + (l.estado === 'apartado' ? ' (apartado)' : '') + (l.precioTotal > 0 ? ' — ' + money(l.precioTotal, l.moneda) : '') + '</option>').join('') + '</optgroup>' : '';
  }).join('');
}
A.venta = d => {
  if (!canW()) return A.ro();
  d = d || {};
  const sol = d.sid ? solicitud(d.sid) : null, q = sol ? sol.cot || {} : {}, pid0 = d.pid || (sol && sol.prospectoId) || '';
  const p = pid0 ? S.prospectos.find(x => x.id === pid0) || null : null, today = L.today();
  const loteId = d.lote || (sol && sol.loteId) || (p && p.loteId) || '', isNew = !sol && p && !p.clienteId && !d.cid;
  const cid = d.cid || (sol && sol.clienteId) || (p && p.clienteId) || (isNew ? '__new' : '');
  const st = { autoM: !(q.pagoMensual > 0), byMonto: !!q.porMonto, autoA: !L.valid(q.anFecha), autoF: !L.valid(q.fechaPrimera), autoP: !(q.costoTotal > 0), extras: [], pid: p ? p.id : '', sid: sol ? sol.id : '' }, o = { pre: 'vt' };
  const tipoIni = (q.tipoPago === 'contado' || q.tipoPago === 'financiado') ? q.tipoPago : (loteId ? lotTipoPago(lot(loteId)) : (q.plazo > 0 ? 'financiado' : 'financiado'));
  const plazoStd = [12, 24, 36, 60, 72, 96, 100, 120].indexOf(q.plazo) >= 0, plazoSel = q.plazo > 0 ? (plazoStd ? q.plazo : 'otro') : (tipoIni === 'financiado' ? '60' : '60'), nPagos = q.plazo > 0 && !plazoStd ? q.plazo * (q.diaPago === 'ambos' ? 2 : 1) : '';
  const clis = S.clientes.slice().sort((a, b) => fullName(a).localeCompare(fullName(b), 'es')).map(c => [c.id, fullName(c)]);
  const apGastos = !!(sol && sol.apartado && sol.apartado.destino === 'gastos');
  const ap = apGastos ? null : sol && sol.apartado && sol.apartado.monto > 0 ? Object.assign({ fecha: sol.fecha }, sol.apartado) : (p && p.apartado && p.apartado.monto > 0 ? p.apartado : null);
  openSheet({
    wide: true, title: 'Nueva venta', st: st,
    body: () => '<form id="ventaForm" data-form="venta" class="stack l">' +
      (sol ? '<div class="banner">' + ic('file') + '<div>Datos tomados del apartado preliminar <b>folio ' + esc(sol.id) + '</b> · modalidad <b>' + esc(tipoPagoLabel(tipoIni)) + '</b>. Revísalos contra el contrato antes de registrar.</div></div>' : '') +
      '<fieldset><legend>1. Cliente</legend>' + fsel('Comprador', 'clienteId', cid, [['', '— Elige un cliente —']].concat(clis, [['__new', '+ Registrar cliente nuevo']]), o) +
      '<div id="vNew" class="stack l hide"><div class="muted small">Captura sus datos completos, igual que en el apartado, para que el expediente y el contrato no queden con campos vacíos. Solo el nombre es obligatorio.</div><fieldset><legend>Datos del cliente nuevo</legend>' + solClienteHtml(isNew ? { nombre: p.nombre, telefono: p.telefono } : {}, [], []) + '</div></fieldset>' +
      '<fieldset><legend>2. Lote</legend><label class="f" for="fvt-loteId"><span>Manzana y lote</span><select id="fvt-loteId" name="loteId">' + lotOptions(loteId, l => l.estado === 'disponible' || l.estado === 'apartado') + '</select></label><div id="vTipoLot" class="banner info" style="margin-top:8px"></div></fieldset>' +
      '<fieldset><legend>3. Precio y forma de pago</legend>' + fseg('Forma de pago', 'tipo', tipoIni, [['financiado', 'A mensualidades'], ['contado', 'De contado']], o) + fseg('Moneda del contrato', 'moneda', q.moneda || S.cfg.monedaPrincipal, [['USD', 'Dólares (USD)'], ['MXN', 'Pesos (MXN)']], o) +
      fnum('Precio total', 'precio', q.costoTotal || '', { pre: 'vt', cls: 'big' }) + fld('Fecha de compra', 'fechaCompra', today, { type: 'date', pre: 'vt' }) + '</fieldset>' +
      '<fieldset id="vFin"><legend>4. Financiamiento sin intereses</legend><div class="grid2 wrap">' + fnum('Enganche', 'enganche', q.enganche || '', o) + fld('Fecha del enganche', 'fechaEnganche', today, { type: 'date', pre: 'vt' }) + '</div>' +
      fseg('DÍA DE PAGO', 'diaPago', q.diaPago || '1', [['1', 'Día 1'], ['15', 'Día 15'], ['ambos', 'Días 1 y 15']], o) +
      '<div class="grid2 wrap">' + fsel('Plazo', 'plazo', plazoSel, [12, 24, 36, 60, 72, 96, 100, 120].map(n => [n, n + ' meses']).concat([['otro', 'Plazo personalizado']]), o) + '<div id="vN" class="hide">' + fnum('Número de pagos', 'numMensualidades', nPagos, { pre: 'vt', mode: 'numeric' }) + '</div></div>' +
      '<div class="grid2 wrap">' + fnum('Monto de cada pago', 'montoMensual', q.pagoMensual || '', { pre: 'vt', hint: 'Se calcula solo; puedes cambiarlo.' }) + fld('Primer vencimiento', 'fechaPrimerPago', q.fechaPrimera || '', { type: 'date', pre: 'vt' }) + '</div>' +
      '<div class="card"><b>Anualidades (opcional)</b><div class="grid2">' + fnum('Monto de cada anualidad', 'anMonto', q.anMonto || '', { pre: 'vt' }) + fnum('¿Cuántos años?', 'anN', q.anN || '', { pre: 'vt', mode: 'numeric' }) + '</div>' + fld('Fecha de la primera anualidad', 'anFecha', q.anFecha || '', { type: 'date', pre: 'vt', hint: 'Se paga cada año, junto con la mensualidad de ese mes. Se resta del saldo a financiar.' }) + '</div>' +
      '<div id="vExtras" class="stack"></div><button type="button" class="btn sm ghost" data-act="ventaExtra">' + ic('plus', 's') + 'Agregar anualidad o pago extraordinario</button></fieldset>' +
      (ap ? '<label class="sw-toggle" for="fvt-apl"><input type="checkbox" id="fvt-apl" name="aplicarApartado" checked><span><b>Aplicar el apartado de ' + money(ap.monto, ap.moneda) + '</b><br><span class="small muted">Se registra como pago recibido el ' + L.fdate(ap.fecha, true) + '.</span></span></label>' : '') +
      (apGastos ? '<div class="banner">' + ic('dollar') + '<div>El apartado de ' + money(sol.apartado.monto, sol.apartado.moneda) + ' se fue a gastos administrativos: no se abona a esta venta.</div></div>' : '') +
      '<fieldset><legend>Asesor</legend>' + fsel('Asesor que atendió (opcional)', 'asesorId', (sol ? sol.asesorId || '' : ''), [['', 'Sin asesor']].concat(S.asesores.filter(a => a.activo !== false || a.id === ((sol ? sol.asesorId || '' : ''))).map(a => [a.id, a.nombre])), { pre: 'vt' }) + (isAdmin() ? fnum('Comisión pactada (% del precio total)', 'comisionPct', (sol && sol.comisionPct ? sol.comisionPct : ''), { pre: 'vt', hint: 'Se llena sola con el porcentaje del asesor. Pasa a comisiones pendientes al registrar la venta.' }) : '') + '</fieldset>' +
      farea('Observaciones', 'observaciones', '', o) + '<div class="calc" id="vCalc"></div></form>',
    foot: () => '<button type="submit" form="ventaForm" class="btn">Registrar venta</button>',
    mount: (el, first) => {
      if (!first) return;
      const sh = topSheet();
      const on = e => {
        const n = e.target.name;
        if (n === 'montoMensual') { st.autoM = e.target.value === ''; st.byMonto = !st.autoM; }
        if ((n === 'plazo' || n === 'numMensualidades') && e.isTrusted) { st.byMonto = false; if (n === 'plazo') st.autoM = true; }
        if (n === 'anFecha' && e.type === 'input') st.autoA = e.target.value === '';
        if (n === 'fechaPrimerPago' && e.type === 'input') st.autoF = e.target.value === '';
        if (n === 'precio') st.autoP = e.target.value === '';
        if (n === 'asesorId' && e.type === 'change') { const a = asesor(e.target.value); setVal(el, 'comisionPct', a && a.porcentaje ? a.porcentaje : ''); }
        if (n === 'tipo' && e.isTrusted) sh.st._tipoLocked = true;
        if (n === 'loteId' || n === 'tipo') ventaPrefill(sh);
        ventaCalc(sh);
      };
      el.addEventListener('input', on); el.addEventListener('change', on);
      ventaPrefill(sh); ventaCalc(sh);
    }
  });
};
function ventaExtrasHtml(st) {
  return st.extras.map((x, i) => '<div class="card" data-x="' + i + '"><div class="row between"><b>Pago extraordinario ' + (i + 1) + '</b><button type="button" class="icon-btn" data-act="ventaExtraDel" data-i="' + i + '" aria-label="Quitar">' + ic('x') + '</button></div><div class="grid2 wrap">' + fld('Fecha', 'xf' + i, x.fecha, { type: 'date', pre: 'vt' }) + fnum('Monto', 'xm' + i, x.monto, { pre: 'vt' }) + '</div>' + fld('Concepto', 'xc' + i, x.concepto, { pre: 'vt' }) + '</div>').join('');
}
function ventaExtrasRead(el) { return [...el.querySelectorAll('[data-x]')].map((r, i) => ({ fecha: val(r, 'xf' + i), monto: L.num(val(r, 'xm' + i)), concepto: val(r, 'xc' + i) || 'Pago extraordinario' })); }
A.ventaExtra = () => { const sh = topSheet(); sh.st.extras = ventaExtrasRead(sh.el); if (sh.st.extras.length >= 12) return; sh.st.extras.push({ fecha: '', monto: '', concepto: 'Anualidad' }); $('#vExtras', sh.el).innerHTML = ventaExtrasHtml(sh.st); ventaCalc(sh); };
A.ventaExtraDel = d => { const sh = topSheet(); sh.st.extras = ventaExtrasRead(sh.el); sh.st.extras.splice(+d.i, 1); $('#vExtras', sh.el).innerHTML = ventaExtrasHtml(sh.st); ventaCalc(sh); };
function ventaRead(el) {
  const dia = rad(el, 'diaPago') || '1', plazo = val(el, 'plazo');
  const nRaw = plazo === 'otro' ? (parseInt(val(el, 'numMensualidades'), 10) || 0) : (parseInt(plazo, 10) || 0) * (dia === 'ambos' ? 2 : 1);
  const tipo = detectTipoPago({ tipoPago: rad(el, 'tipo'), plazo: plazo === 'otro' ? nRaw : plazo, pagoMensual: val(el, 'montoMensual') });
  const n = tipo === 'contado' ? 0 : nRaw;
  return { tipo: tipo, moneda: rad(el, 'moneda') === 'MXN' ? 'MXN' : 'USD', precio: L.r2(L.num(val(el, 'precio'))), fechaCompra: val(el, 'fechaCompra'), enganche: tipo === 'contado' ? 0 : L.r2(L.num(val(el, 'enganche'))), fechaEnganche: val(el, 'fechaEnganche'),
    numMensualidades: n, montoMensual: tipo === 'contado' ? 0 : L.r2(L.num(val(el, 'montoMensual'))), diaPago: dia, fechaPrimerPago: tipo === 'contado' ? '' : val(el, 'fechaPrimerPago'), anMonto: tipo === 'contado' ? 0 : L.r2(L.num(val(el, 'anMonto'))), anN: tipo === 'contado' ? 0 : (parseInt(val(el, 'anN'), 10) || 0), anFecha: tipo === 'contado' ? '' : val(el, 'anFecha'),
    extras: tipo === 'contado' ? [] : L.anualidades(L.num(val(el, 'anMonto')), val(el, 'anN'), val(el, 'anFecha')).concat(ventaExtrasRead(el).filter(x => x.monto > 0 && L.valid(x.fecha))) };
}
function ventaPrefill(sh) {
  const el = sh.el, l = lot(val(el, 'loteId')); if (!l) return;
  const tip = $('#vTipoLot', el);
  const tipoLot = lotTipoPago(l);
  if (tip) tip.innerHTML = ic('tag') + '<div><b>Lote: ' + esc(tipoPagoLabel(tipoLot)) + '.</b> Se preselecciona esa forma de pago; cámbiala solo si esta venta es distinta.</div>';
  if (!sh.st._tipoLocked) {
    const rt = el.querySelector('[name="tipo"][value="' + tipoLot + '"]'); if (rt) rt.checked = true;
  }
  if (!sh.st.autoP) return;
  const tipo = rad(el, 'tipo') || tipoLot;
  const pr = lotPrecioPorTipo(l, tipo);
  setVal(el, 'precio', pr > 0 ? pr : '');
  if (tipo === 'financiado') {
    if (l.plazoMeses > 0) {
      const std = [12, 24, 36, 60, 72, 96, 100, 120].indexOf(l.plazoMeses) >= 0;
      setVal(el, 'plazo', std ? String(l.plazoMeses) : 'otro');
      if (!std) { setVal(el, 'numMensualidades', l.plazoMeses); $('#vN', el).classList.remove('hide'); }
    }
    if (l.pagoMensual > 0) { setVal(el, 'montoMensual', l.pagoMensual); sh.st.autoM = false; sh.st.byMonto = true; }
  }
  const r = el.querySelector('[name="moneda"][value="' + (l.moneda === 'MXN' ? 'MXN' : 'USD') + '"]'); if (r) r.checked = true;
}
function ventaCalc(sh) {
  const el = sh.el, st = sh.st; let v = ventaRead(el); const cur = v.moneda;
  $('#vFin', el).classList.toggle('hide', v.tipo === 'contado');
  $('#vN', el).classList.toggle('hide', val(el, 'plazo') !== 'otro');
  $('#vNew', el).classList.toggle('hide', val(el, 'clienteId') !== '__new');
  const box = $('#vCalc', el);
  if (v.tipo === 'contado') { box.innerHTML = v.precio > 0 ? 'Pago de contado por <b>' + money(v.precio, cur) + '</b> con fecha ' + L.fdate(v.fechaCompra) + '.' : 'Escribe el precio total.'; return; }
  if (st.autoF && L.valid(v.fechaCompra)) { v.fechaPrimerPago = L.nextPayDate(v.fechaCompra, v.diaPago); setVal(el, 'fechaPrimerPago', v.fechaPrimerPago); }
  if (st.autoA && L.valid(v.fechaPrimerPago)) { setVal(el, 'anFecha', L.addYear(v.fechaPrimerPago)); v = ventaRead(el); }
  const sumX = v.extras.reduce((s, x) => s + x.monto, 0), saldo = L.r2(v.precio - v.enganche - sumX), nAn = v.extras.filter(x => x.concepto === 'Anualidad').length;
  if (st.byMonto && v.montoMensual > 0 && saldo > 0) { // el plan se define por la mensualidad: el plazo sale solo
    const np = L.pagosPorMonto(saldo, v.montoMensual); setVal(el, 'plazo', 'otro'); setVal(el, 'numMensualidades', np); $('#vN', el).classList.remove('hide'); v = ventaRead(el);
  }
  if (st.autoM) { v.montoMensual = v.numMensualidades > 0 && saldo > 0 ? L.r2(saldo / v.numMensualidades) : 0; setVal(el, 'montoMensual', v.montoMensual || ''); }
  if (!(v.precio > 0)) { box.innerHTML = 'Escribe el precio total para ver el calendario.'; return; }
  if (saldo < 0) { box.innerHTML = '<b style="color:var(--bad)">El enganche y los pagos extraordinarios superan el precio.</b>'; return; }
  if (!(v.numMensualidades > 0) || !L.valid(v.fechaPrimerPago)) { box.innerHTML = 'Indica el plazo y el primer vencimiento.'; return; }
  const m = L.schedule(v).filter(x => x.tipo === 'mensualidad'), word = v.diaPago === 'ambos' ? 'pagos quincenales' : 'mensualidades';
  if (!m.length) { box.innerHTML = 'El enganche cubre todo el precio. Regístralo como venta de contado.'; return; }
  const last = m[m.length - 1], same = Math.abs(last.monto - m[0].monto) < 0.005;
  box.innerHTML = 'Saldo a financiar: <b>' + money(saldo, cur) + '</b><br><b>' + m.length + '</b> ' + word + ' de <b>' + money(m[0].monto, cur) + '</b>' + (same ? '' : ', la última de <b>' + money(last.monto, cur) + '</b>') +
    '<br>Vencen ' + (v.diaPago === 'ambos' ? 'los días 1 y 15' : 'el día ' + v.diaPago + ' de cada mes') + ': del ' + L.fdate(m[0].due, true) + ' al ' + L.fdate(last.due, true) + '.' + (v.extras.length ? '<br>Más <b>' + v.extras.length + '</b> ' + (nAn === v.extras.length ? (nAn === 1 ? 'anualidad' : 'anualidades') : 'pagos extraordinarios') + ' por <b>' + money(sumX, cur) + '</b>' + (nAn === v.extras.length && nAn > 1 ? ' (' + money(v.extras[0].monto, cur) + ' cada año, del ' + L.fdate(v.extras[0].fecha, true) + ' al ' + L.fdate(v.extras[nAn - 1].fecha, true) + ')' : '') + '.' : '') +
    (m.length !== v.numMensualidades ? '<br>Con ese monto el lote se liquida en ' + m.length + ' pagos.' : '') + (same ? '' : '<br>El último pago se ajusta para cerrar exacto el precio.') + '<br><span class="small">Sin intereses ni recargos.</span>';
}
F.venta = async f => {
  const sh = topSheet(), st = sh.st, v = ventaRead(sh.el);
  let cid = f.clienteId;
  if (!cid) throw fail('Elige al comprador.');
  if (cid === '__new' && !f.nombre) throw fail('Escribe el nombre del cliente nuevo.');
  if (!f.loteId) throw fail('Elige el lote.');
  if (!(v.precio > 0)) throw fail('Escribe el precio total.');
  if (!L.valid(v.fechaCompra)) throw fail('Indica la fecha de compra.');
  if (v.tipo !== 'contado') {
    const sumX = v.extras.reduce((s, x) => s + x.monto, 0);
    if (v.enganche < 0 || v.enganche + sumX > v.precio) throw fail('El enganche y los pagos extraordinarios no pueden superar el precio.');
    if (!(v.numMensualidades > 0) || v.numMensualidades > 600) throw fail('Indica el número de pagos del financiamiento.');
    if (!L.valid(v.fechaPrimerPago)) throw fail('Indica la fecha del primer vencimiento.');
    if (v.enganche > 0 && !L.valid(v.fechaEnganche)) v.fechaEnganche = v.fechaCompra;
  }
  const l = lot(f.loteId); if (!l) throw fail('Ese lote ya no existe.');
  const mio = l.apartado && ((st.sid && l.apartado.solicitudId === st.sid) || (st.pid && l.apartado.prospectoId === st.pid));
  if (l.estado === 'apartado' && l.apartado && !mio && !await confirmBox('Lote apartado', 'Este lote está apartado por ' + (l.apartado.nombre || 'otra persona') + '. ¿Venderlo de todos modos?', 'Vender')) return;
  const base = await leaseLot(f.loteId);
  if (cid === '__new') {
    const dat = solClienteData(f), tel = digits(dat.cd.telefono), dup = S.clientes.find(x => (tel.length >= 8 && digits(x.telefono) === tel) || fullName(x).toLowerCase() === fullName(dat.cd).toLowerCase());
    if (dup && !await confirmBox('Posible cliente repetido', 'Ya existe ' + fullName(dup) + ' con ese nombre o celular. ¿Registrar uno nuevo de todos modos?', 'Registrar nuevo')) return;
    const ref = col('clientes').doc(), c = Object.assign({ whatsapp: '', idTipo: dat.cd.idNumero ? 'INE' : '', beneficiarios: dat.nuevos.map(x => Object.assign({ ts: Date.now() }, x)), docs: [], ts: Date.now(), uid: S.me.id || '' }, dat.cd);
    await ref.set(clean(c)); cid = ref.id; localAdd('clientes', Object.assign({ id: cid }, c)); audit('Cliente registrado', fullName(c));
  }
  const kref = col('contratos').doc();
  delete v.anMonto; delete v.anN; delete v.anFecha;
  const k = Object.assign({}, v, { clienteId: cid, loteId: f.loteId, observaciones: f.observaciones || '', estado: 'activo', prospectoId: st.pid || '', solicitudId: st.sid || '', asesorId: f.asesorId || '', asesorNombre: (asesor(f.asesorId) || {}).nombre || '', comisionPct: f.asesorId ? (isAdmin() && f.comisionPct !== undefined && f.comisionPct !== '' ? L.num(f.comisionPct) : ((st.sid && (solicitud(st.sid) || {}).asesorId === f.asesorId && (solicitud(st.sid) || {}).comisionPct) || (asesor(f.asesorId) || {}).porcentaje || 0)) : 0, ts: Date.now(), uid: S.me.id || '' });
  { const s0 = st.sid ? solicitud(st.sid) : null; if (s0 && s0.docContrato) k.docContrato = clean(s0.docContrato); } // el testigo y la fecha capturados en el apartado pasan a la venta
  if (k.tipo === 'contado') { k.enganche = 0; k.numMensualidades = 0; k.montoMensual = 0; k.extras = []; k.fechaPrimerPago = ''; }
  await kref.set(clean(k)); k.id = kref.id;
  await saveLot(f.loteId, { estado: 'vendido', clienteId: cid, contratoId: k.id, fechaVenta: v.fechaCompra, apartado: null }, base);
  localAdd('contratos', k);
  audit('Venta registrada', fullName(cliente(cid)) + ' · ' + lotLabel(l) + ' · ' + money(k.precio, k.moneda));
  const p = st.pid ? S.prospectos.find(x => x.id === st.pid) : null, sol = st.sid ? solicitud(st.sid) : null;
  if (sol) await col('solicitudes').doc(sol.id).update({ estado: 'convertida', contratoId: k.id, convertidaTs: Date.now() });
  if (p) await col('prospectos').doc(p.id).update({ estado: 'compro', clienteId: cid, loteId: f.loteId });
  const ap = sol && sol.apartado ? (sol.apartado.destino === 'gastos' ? null : Object.assign({ fecha: sol.fecha }, sol.apartado)) : (p ? p.apartado : null);
  if (f.aplicarApartado && ap && ap.monto > 0) { // el apartado cuenta como primer pago, con la tasa del día en que se recibió
    const t = tcHoy(), tcv = ap.tc || (t ? t.valor : 0);
    if (ap.moneda !== k.moneda && !(tcv > 0)) toast('Registra el dólar y captura el apartado como pago.', 'bad');
    else await crearPago(k, { monto: ap.monto, moneda: ap.moneda, tc: tcv, fecha: ap.fecha || L.today(), concepto: 'Apartado', metodo: 'Otro', referencia: sol ? 'Apartado folio ' + sol.id : '', observaciones: 'Apartado aplicado al registrar la venta', recibio: ap.recibio || '', auto: true, prev: [] });
  }
  closeSheet();
  const first = L.schedule(k)[0];
  openSheet({
    title: 'Venta registrada',
    body: () => '<div class="card center" style="align-items:center;padding:22px"><span class="avatar" style="background:var(--ok-bg);color:var(--ok);width:64px;height:64px">' + ic('check', 'l') + '</span><h3>' + esc(lotLabel(lot(k.loteId))) + ' vendido</h3><div class="muted">' + esc(fullName(cliente(cid))) + ' · ' + money(k.precio, k.moneda) + '</div></div>' +
      '<div class="banner">' + ic('calendar') + '<div>El calendario de pagos ya está generado. ' + (first ? 'Primer vencimiento: <b>' + esc(first.label) + '</b> por ' + money(first.monto, k.moneda) + ' el ' + L.fdate(first.due, true) + '.' : '') + '</div></div>' +
      '<button type="button" class="btn" data-act="ventaPago" data-c="' + k.id + '">' + ic('dollar') + (k.tipo === 'contado' ? 'Registrar el pago' : k.enganche > 0 ? 'Registrar el enganche' : 'Registrar un pago') + '</button>' +
      '<button type="button" class="btn ghost" data-act="ventaExp" data-id="' + esc(cid) + '">' + ic('file') + 'Abrir expediente y subir documentos</button><button type="button" class="btn ghost" data-act="close">Listo</button>'
  });
};
A.ventaPago = d => { closeSheet(); A.pago({ c: d.c }); };
A.ventaExp = d => { closeSheet(); A.exp({ id: d.id, tab: 'docs' }); };

/* ---------- REGISTRAR PAGO ---------- */
async function crearPago(k, o) {
  const prev = o.prev || S.pagosBy[k.id] || [], antes = L.account(k, prev);
  const aplicado = L.convert(o.monto, o.moneda, k.moneda, o.tc);
  if (!(aplicado > 0)) throw fail('Captura el tipo de cambio para convertir el pago.');
  if (aplicado > antes.saldo + L.EPS) throw fail('El pago (' + money(aplicado, k.moneda) + ') es mayor que el saldo pendiente (' + money(antes.saldo, k.moneda) + ').');
  const estado = isAdmin() ? 'confirmado' : 'pendiente'; // lo que captura un colaborador no afecta saldos hasta que el administrador lo confirma
  let nuevo = L.r2(antes.saldo - aplicado); if (nuevo <= L.EPS) nuevo = 0;
  const ref = col('pagos').doc();
  const p = { folio: newFolio(), contratoId: k.id, clienteId: k.clienteId, loteId: k.loteId, fecha: o.fecha, concepto: o.concepto || 'Mensualidad', metodo: o.metodo || 'Efectivo', referencia: o.referencia || '', observaciones: o.observaciones || '',
    monedaRecibida: o.moneda, montoRecibido: L.r2(o.monto), tipoCambio: o.moneda === k.moneda ? null : L.num(o.tc), monedaContrato: k.moneda, montoAplicado: aplicado, saldoAnterior: antes.saldo, saldoNuevo: estado === 'confirmado' ? nuevo : antes.saldo,
    estado: estado, comprobante: o.comprobante || null, auto: !!o.auto, recibio: o.recibio || '', ts: Date.now(), uid: S.me.id || '' };
  await ref.set(clean(p)); p.id = ref.id;
  localAdd('pagos', p);
  if (estado === 'confirmado') await syncContrato(k, prev.concat([p]));
  audit('Pago registrado', p.folio + ' · ' + fullName(cliente(k.clienteId)) + ' · ' + money(p.montoRecibido, p.monedaRecibida) + (p.tipoCambio ? ' al ' + p.tipoCambio : ''));
  return p;
}
function pagoPickHtml(st) {
  const q = st.q.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').trim();
  const list = vigentes().filter(k => S.acc[k.id] && !S.acc[k.id].liquidado).map(k => ({ k: k, cl: cliente(k.clienteId), l: lot(k.loteId), a: S.acc[k.id] }))
    .filter(x => !q || q.split(/\s+/).every(t => clientHay(x.cl || {}).includes(t))).sort((a, b) => fullName(a.cl).localeCompare(fullName(b.cl), 'es'));
  if (!vigentes().length) return emptyBox('Aún no hay ventas', 'Registra primero la venta de un lote para poder cobrarlo.', '<button type="button" class="btn" data-act="pagoAVenta">' + ic('tag') + 'Nueva venta</button>');
  return list.length ? list.map(x => '<button type="button" class="card tap" data-act="pagoSel" data-c="' + x.k.id + '"><div class="row"><span class="avatar">' + esc(initials(x.cl)) + '</span><div class="grow"><h3>' + esc(fullName(x.cl)) + '</h3><div class="muted small">' + esc(lotLabel(x.l)) + ' · saldo ' + money(x.a.saldo, x.k.moneda) + '</div></div>' + (x.a.cargosVencidos ? chip('Atrasado', 'bad') : '') + '</div></button>').join('') : emptyBox('Sin resultados', 'Busca por nombre, teléfono, manzana o lote.');
}
A.pagoAVenta = () => { closeSheet(); A.venta({}); };
const CONCEPTOS = ['Mensualidad', 'Apartado', 'Enganche', 'Abono extraordinario', 'Anualidad', 'Liquidación'];
function pagoFormHtml(st) {
  const k = contrato(st.cid), a = S.acc[k.id], cl = cliente(k.clienteId), cur = k.moneda, nx = a.next, t = tcHoy(), o = { pre: 'pg' };
  const def = !nx ? 'Mensualidad' : nx.tipo === 'enganche' ? 'Enganche' : nx.tipo === 'contado' ? 'Liquidación' : nx.tipo === 'extra' ? 'Anualidad' : 'Mensualidad';
  const quick = [];
  if (a.montoVencido > 0) quick.push(['Lo vencido', a.montoVencido]);
  if (nx && nx.pendiente !== a.montoVencido) quick.push([nx.tipo === 'enganche' ? 'Enganche' : 'Próximo pago', nx.pendiente]);
  if (a.saldo > 0 && (!nx || a.saldo !== nx.pendiente)) quick.push(['Liquidar', a.saldo]);
  return '<form id="pagoForm" data-form="pago" class="stack l"><input type="hidden" name="contratoId" value="' + k.id + '">' +
    '<div class="card info"><div class="row between"><div class="grow"><h3>' + esc(fullName(cl)) + '</h3><div class="muted small">' + esc(lotLabel(lot(k.loteId))) + '</div></div>' + (st.fixed ? '' : '<button type="button" class="link" data-act="pagoSel" data-c="">Cambiar</button>') + '</div>' +
    kv([['Saldo pendiente', money(a.saldo, cur)], ['Próximo vencimiento', nx ? nx.label + ' · ' + L.fdate(nx.due, true) : 'Liquidado'], ['Importe', nx ? money(nx.pendiente, cur) : ''], a.montoVencido > 0 ? ['Vencido', '<span style="color:var(--bad)">' + money(a.montoVencido, cur) + '</span>', 1] : null]) + '</div>' +
    fseg('¿Qué recibiste?', 'moneda', cur, [['USD', 'Recibí dólares'], ['MXN', 'Recibí pesos']], o) + fnum('Cantidad recibida', 'monto', '', { pre: 'pg', cls: 'big', ph: '0.00' }) +
    (quick.length ? '<div class="seg" aria-label="Montos sugeridos">' + quick.map(q => '<button type="button" data-act="pagoQuick" data-base="' + q[1] + '">' + q[0] + ' · ' + money(q[1], cur) + '</button>').join('') + '</div>' : '') +
    '<div id="pTc" class="hide">' + fnum('Tipo de cambio de este pago (pesos por 1 USD)', 'tc', t ? t.valor : '', { pre: 'pg', hint: t ? ('Dólar del día: ' + money(t.valor) + ' (' + L.fdate(t.fecha, true) + '). Si pagan en pesos un lote en dólares, se convierte con esta tasa y queda fija en el pago.') : 'Aún no hay dólar del día. Actualízalo en Más → Tipo de cambio, o escribe aquí la tasa de este pago.' }) + '</div>' +
    '<div class="calc" id="pCalc"></div><div class="muted small">Puedes recibirlo cualquier día y por cualquier cantidad. Lo que sobre de un vencimiento se abona solo al siguiente, sin penalización.</div><div class="grid2 wrap">' + fld('Fecha del pago', 'fecha', L.today(), { type: 'date', pre: 'pg' }) + fsel('Concepto', 'concepto', def, CONCEPTOS, o) + '</div>' +
    fRecibio('pg') + '<div class="grid2 wrap">' + fsel('Método de pago', 'metodo', 'Efectivo', ['Efectivo', 'Transferencia', 'Depósito', 'Otro'], o) + fld('Referencia', 'referencia', '', { pre: 'pg', ph: 'Opcional' }) + '</div>' +
    (S.assets ? '<div class="row"><button type="button" class="btn sm ghost" data-act="pagoFile">' + ic('camera', 's') + 'Adjuntar comprobante</button><span class="small muted grow" id="pFile">' + (st.file ? esc(st.file.name || 'Foto lista') : 'Foto o PDF, opcional') + '</span></div>' : '') +
    farea('Observaciones', 'observaciones', '', o) + '</form>';
}
A.pago = d => {
  if (!canW()) return A.ro();
  d = d || {};
  const st = { cid: d.c || '', fixed: !!d.c, q: '', file: null };
  openSheet({
    title: 'Registrar pago', st: st,
    body: () => st.cid && contrato(st.cid) ? pagoFormHtml(st) : '<label class="search" for="pagoQ">' + ic('search') + '<input id="pagoQ" type="search" placeholder="Buscar cliente o lote" autocomplete="off" value="' + esc(st.q) + '"></label><div class="stack" id="pagoPick">' + pagoPickHtml(st) + '</div>',
    foot: () => st.cid ? '<button type="submit" form="pagoForm" class="btn ok">' + ic('check') + 'Confirmar pago</button>' : '',
    mount: el => {
      const sh = sheets.find(s => s.el === el) || topSheet(), q = $('#pagoQ', el);
      if (q) q.addEventListener('input', () => { st.q = q.value; $('#pagoPick', el).innerHTML = pagoPickHtml(st); });
      const form = $('#pagoForm', el);
      if (form) { const on = () => pagoCalc(sh); form.addEventListener('input', on); form.addEventListener('change', on); pagoCalc(sh); }
    }
  });
};
A.pagoSel = d => { const sh = topSheet(); sh.st.cid = d.c; sh.st.fixed = false; paintSheet(sh, true); };
function pagoCalc(sh) {
  const el = sh.el, k = contrato(sh.st.cid); if (!k) return;
  const cur = k.moneda, rec = rad(el, 'moneda') || cur, monto = L.num(val(el, 'monto')), tc = L.num(val(el, 'tc')), a = S.acc[k.id], box = $('#pCalc', el);
  $('#pTc', el).classList.toggle('hide', rec === cur);
  if (!(monto > 0)) { box.innerHTML = 'Escribe la cantidad recibida' + (rec !== cur ? '. Contrato en ' + cur + ': se convierte con el tipo de cambio.' : '.'); return; }
  const ap = L.convert(monto, rec, cur, tc);
  if (!(ap > 0)) { box.innerHTML = '<b style="color:var(--bad)">Captura el tipo de cambio para convertir el pago.</b>'; return; }
  let h = rec === cur ? 'Se abonan <b>' + money(ap, cur) + '</b>.' : (rec === 'MXN' ? money(monto, 'MXN') + ' ÷ ' + tc + ' = <b>' + money(ap, 'USD') + '</b>' : money(monto, 'USD') + ' × ' + tc + ' = <b>' + money(ap, 'MXN') + '</b>') + ' que se abonan al contrato.';
  if (ap > a.saldo + L.EPS) { box.innerHTML = h + '<br><b style="color:var(--bad)">Supera el saldo pendiente de ' + money(a.saldo, cur) + '.</b>'; return; }
  const after = L.account(k, (S.pagosBy[k.id] || []).concat([{ estado: 'confirmado', montoAplicado: ap }]));
  h += '<br>Saldo después del pago: <b>' + money(after.saldo, cur) + '</b>.';
  h += after.next ? '<br>Siguiente vencimiento: ' + esc(after.next.label) + ', ' + L.fdate(after.next.due, true) + ', por ' + money(after.next.pendiente, cur) + '.' : '<br><b style="color:var(--ok)">Con este pago el lote queda liquidado.</b>';
  box.innerHTML = h;
}
A.pagoQuick = d => {
  const sh = topSheet(), el = sh.el, k = contrato(sh.st.cid), rec = rad(el, 'moneda') || k.moneda, tc = L.num(val(el, 'tc')), base = L.num(d.base);
  let m = base;
  if (rec !== k.moneda) { if (!(tc > 0)) { toast('Captura primero el tipo de cambio.', 'bad'); return; } m = rec === 'MXN' ? L.r2(base * tc) : L.r2(base / tc); }
  setVal(el, 'monto', m); pagoCalc(sh);
};
A.pagoFile = async () => { const sh = topSheet(), fs = await pickFiles({}); if (!fs.length) return; sh.st.file = fs[0]; const s = $('#pFile', sh.el); if (s) s.textContent = fs[0].name || 'Foto lista'; };
F.pago = async f => {
  const sh = topSheet(), st = sh.st, k = contrato(f.contratoId); if (!k) throw fail('Elige al cliente.');
  const monto = L.r2(L.num(f.monto)), tc = L.num(f.tc), rec = f.moneda === 'MXN' ? 'MXN' : 'USD';
  if (!(monto > 0)) throw fail('Escribe la cantidad recibida.');
  if (rec !== k.moneda && !(tc > 0)) throw fail('Captura el tipo de cambio para convertir el pago.');
  if (!L.valid(f.fecha)) throw fail('Indica la fecha del pago.');
  if (f.fecha > L.today()) throw fail('La fecha del pago no puede ser futura.');
  if (cobradores().length && !f.recibio) throw fail('Elige quién recibió el dinero.');
  try { localStorage.setItem('ta-recibio', f.recibio || ''); } catch (e) { /* sin memoria local */ }
  const dup = (S.pagosBy[k.id] || []).find(p => p.estado !== 'anulado' && p.fecha === f.fecha && p.montoRecibido === monto && p.monedaRecibida === rec);
  if (dup && !await confirmBox('Posible pago repetido', 'Ya hay un pago de ' + money(monto, rec) + ' con esa fecha (folio ' + dup.folio + '). ¿Registrar otro igual?', 'Registrar otro')) return;
  let comp = null;
  if (st.file) { toast('Subiendo comprobante…'); comp = await uploadFile(st.file, { cid: k.clienteId, cat: 'comprobante', label: fullName(cliente(k.clienteId)) }); }
  const p = await crearPago(k, { monto: monto, moneda: rec, tc: tc, fecha: f.fecha, concepto: f.concepto, metodo: f.metodo, referencia: f.referencia, observaciones: f.observaciones, comprobante: comp, recibio: f.recibio || '' });
  closeSheet();
  const cl = cliente(k.clienteId);
  openSheet({
    title: p.estado === 'confirmado' ? 'Pago registrado' : 'Pago capturado',
    body: () => '<div class="card center" style="align-items:center;padding:22px"><span class="avatar" style="background:var(--ok-bg);color:var(--ok);width:64px;height:64px">' + ic('check', 'l') + '</span><div class="num" style="font-size:30px;color:var(--navy)">' + money(p.montoRecibido, p.monedaRecibida) + '</div><div class="muted">' + esc(fullName(cl)) + ' · ' + esc(lotLabel(lot(k.loteId))) + '</div><div class="small muted">Folio ' + p.folio + '</div></div>' +
      (p.estado === 'confirmado' ? '<div class="card">' + kv([['Saldo anterior', money(p.saldoAnterior, k.moneda)], ['Abono aplicado', money(p.montoAplicado, k.moneda)], ['Saldo actualizado', money(p.saldoNuevo, k.moneda)]]) + '</div>' : '<div class="banner warn">' + ic('shield') + '<div>El pago quedó en tu tabla del día, por confirmar. El saldo del cliente cambia cuando el administrador reciba el dinero y lo confirme.</div></div>') +
      '<button type="button" class="btn" data-act="reciboPdf" data-id="' + p.id + '">' + ic('download') + 'DESCARGAR RECIBO PARA IMPRIMIR Y FIRMAR</button>' + (p.recibio ? '<div class="muted small center">Lo firma ' + esc(p.recibio) + ', que recibió el dinero.</div>' : '') + waBtn(cl, msgPago(p), 'COMPARTIR POR WHATSAPP', '') + '<button type="button" class="btn ghost" data-act="close">Listo</button>'
  });
};

/* ---------- PROSPECTOS Y APARTADOS ---------- */
A.prosForm = d => {
  const p = d.id ? S.prospectos.find(x => x.id === d.id) : null, v = p || { estado: 'nuevo', fechaContacto: L.today(), asesor: S.me.name || '' }, o = { pre: 'pr' };
  openSheet({
    title: p ? 'Prospecto' : 'Nuevo prospecto',
    body: () => (p && p.apartado && p.estado === 'apartado' ? '<div class="card warn"><h3>Apartó ' + esc(lotLabel(lot(p.loteId))) + '</h3>' + kv([['Monto', money(p.apartado.monto, p.apartado.moneda)], ['Fecha', L.fdate(p.apartado.fecha, true)], ['Vigencia', p.apartado.vigencia ? L.fdate(p.apartado.vigencia, true) : ''], ['Condiciones', p.apartado.condiciones]]) + '</div>' : '') +
      (p && canW() && p.estado !== 'compro' ? '<div class="row wrap">' + (p.estado !== 'apartado' ? '<button type="button" class="btn sm ghost grow" data-act="apartar" data-pid="' + esc(p.id) + '">Apartar lote</button>' : '') + '<button type="button" class="btn sm grow" data-act="prosVenta" data-pid="' + esc(p.id) + '">' + ic('tag', 's') + 'Ya compró: registrar venta</button>' + waBtn(p, 'Hola, ' + String(p.nombre || '').split(' ')[0] + '.', 'WhatsApp', 'sm grow') + '</div>' : '') +
      '<form id="prosForm" data-form="prospecto" class="stack l"><input type="hidden" name="id" value="' + esc(v.id || '') + '">' + fld('Nombre', 'nombre', v.nombre, { req: 1, pre: 'pr' }) + fld('Teléfono', 'telefono', v.telefono, { type: 'tel', mode: 'tel', pre: 'pr' }) +
      '<label class="f" for="fpr-loteId"><span>Manzana y lote de interés</span><select id="fpr-loteId" name="loteId">' + lotOptions(v.loteId || '', l => l.estado === 'disponible').replace('— Elige un lote —', 'Sin definir') + '</select></label>' +
      '<div class="grid2 wrap">' + fsel('Estado', 'estado', v.estado, Object.keys(PROS).map(k => [k, PROS[k][0]]), o) + fld('Asesor', 'asesor', v.asesor, o) + '</div>' +
      '<div class="grid2 wrap">' + fld('Fecha de contacto', 'fechaContacto', v.fechaContacto, { type: 'date', pre: 'pr' }) + fld('Próxima llamada o seguimiento', 'seguimiento', v.seguimiento, { type: 'date', pre: 'pr' }) + '</div>' + farea('Observaciones', 'observaciones', v.observaciones, o) + '</form>' +
      (p && isAdmin() && p.estado !== 'apartado' ? '<button type="button" class="btn danger" data-act="prosDel" data-id="' + esc(p.id) + '">Eliminar prospecto</button>' : ''),
    foot: () => canW() ? '<button type="submit" form="prosForm" class="btn">Guardar</button>' : ''
  });
};
F.prospecto = async f => {
  if (!f.nombre) throw fail('Escribe el nombre.');
  const data = { nombre: f.nombre, telefono: f.telefono, loteId: f.loteId, estado: PROS[f.estado] ? f.estado : 'nuevo', asesor: f.asesor, fechaContacto: f.fechaContacto, seguimiento: f.seguimiento, observaciones: f.observaciones };
  if (f.id) await col('prospectos').doc(f.id).update(clean(data));
  else { data.ts = Date.now(); data.uid = S.me.id || ''; await col('prospectos').add(clean(data)); }
  closeSheet(); toast('Prospecto guardado', 'ok');
};
A.prosDel = async d => { if (!await confirmBox('Eliminar prospecto', 'Se borrará de la lista de seguimiento.', 'Eliminar', true)) return; await col('prospectos').doc(d.id).delete(); closeSheet(); };
A.prosVenta = d => { const p = S.prospectos.find(x => x.id === d.pid), sol = p && p.solicitudId ? solicitud(p.solicitudId) : null; closeSheet(); A.venta(sol && sol.estado === 'vigente' ? { sid: sol.id } : { pid: d.pid }); };
A.apartar = d => A.solicitud(d); // todo apartado se captura con la solicitud preliminar
