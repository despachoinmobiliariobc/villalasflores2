/* VILLA LAS FLORES — fichas: lote, expediente del cliente, documentos, pago, dólar, prospectos, configuración. */
'use strict';
const DOC_C = [['catastral', 'Notificación catastral'], ['ine_f', 'INE (frente)'], ['ine_r', 'INE (reverso)'], ['curp', 'CURP'], ['rfc', 'RFC'], ['domicilio', 'Comprobante de domicilio'],
  ['contrato_fotos', 'Contrato firmado (fotografías)'], ['contrato_pdf', 'Contrato firmado escaneado (PDF)'], ['acta_firmada', 'Acta de entrega firmada'], ['rescision_firmada', 'Convenio de rescisión firmado'], ['anexos', 'Anexos del contrato'], ['enganche', 'Comprobante de enganche'],
  ['recibos', 'Fotografías de recibos'], ['transferencias', 'Comprobantes de transferencia'], ['otros', 'Convenios y otros documentos']];
const DOC_B = [['b_ine_f', 'INE del beneficiario (frente)'], ['b_ine_r', 'INE del beneficiario (reverso)'], ['b_curp', 'CURP del beneficiario'], ['b_domicilio', 'Comprobante de domicilio del beneficiario'], ['b_otros', 'Otros documentos del beneficiario']];
const LOT_DOCS = [['catastral', 'Notificación catastral'], ['deslinde', 'Deslinde del lote'], ['plano', 'Plano / croquis'], ['titulo', 'Título o escritura'], ['fotos_lote', 'Fotos del terreno'], ['otros_lote', 'Otros del lote']];
const DOC_INFO = {
  ine_f: ['Frente de la INE del comprador.', 'Foto nítida de todo el frente, sin recortar nombre ni fotografía. También sirve PDF o HEIC.'],
  ine_r: ['Reverso de la INE del comprador.', 'Que se lean el código y la tira. Se necesitan frente y reverso.'],
  curp: ['Constancia CURP del comprador.', 'Foto o PDF descargado de gob.mx, con la clave completa.'],
  rfc: ['RFC o constancia de situación fiscal.', 'Foto o PDF del SAT. Que se lea RFC, nombre y domicilio fiscal.'],
  domicilio: ['Comprobante de domicilio reciente.', 'Luz, agua, predial, estado de cuenta o contrato de arrendamiento. Nombre y dirección visibles.'],
  contrato_fotos: ['Fotos del contrato ya firmado.', 'Una foto por hoja, de frente y con buena luz. Si tienes un PDF, súbelo como contrato escaneado.'],
  contrato_pdf: ['Contrato firmado en un solo PDF.', 'Escaneo o PDF con todas las firmas. Si solo tienes fotos del celular, usa “Contrato firmado (fotografías)”.'],
  acta_firmada: ['Acta de entrega ya firmada.', 'Foto o PDF del acta con las firmas de entrega del lote.'],
  rescision_firmada: ['Convenio de rescisión firmado.', 'Foto o PDF del convenio con las firmas.'],
  anexos: ['Anexos que van con el contrato.', 'Planos, listas de pagos, convenios o cualquier hoja extra.'],
  enganche: ['Comprobante del enganche.', 'Transferencia, depósito o recibo. Fecha, monto y referencia visibles.'],
  recibos: ['Fotos de recibos de pago.', 'Puedes subir varios de una vez. Sirven de respaldo aunque el pago ya esté capturado.'],
  transferencias: ['Comprobantes de transferencia.', 'Captura o PDF del banco, con fecha, monto y cuenta destino.'],
  otros: ['Convenios y otros documentos del comprador.', 'Lo que no encaje arriba: cartas, poderes, identificaciones extras.'],
  b_ine_f: ['Frente de la INE del beneficiario o cotitular.', 'Misma calidad que la INE del comprador: todo el frente, datos legibles.'],
  b_ine_r: ['Reverso de la INE del beneficiario o cotitular.', 'Se necesitan frente y reverso.'],
  b_curp: ['CURP del beneficiario.', 'Foto o PDF de la constancia.'],
  b_domicilio: ['Comprobante de domicilio del beneficiario.', 'Recibo o estado de cuenta a su nombre, si aplica.'],
  b_otros: ['Otros documentos del beneficiario.', 'Identificación adicional, poderes o cartas.']
};
const docLabel = k => (k === 'rescision_gen' ? 'Convenio de rescisión generado' : k === 'rescision_firmada' ? 'Convenio de rescisión firmado' : k === 'acta_gen' ? 'Acta de entrega generada' : k === 'acta_firmada' ? 'Acta de entrega firmada' : k === 'pagares_gen' ? 'Pagarés generados' : k === 'contrato_gen' ? 'Contrato generado, sin firma' : (DOC_C.concat(DOC_B).concat(LOT_DOCS).find(x => x[0] === k) || [0, 'Documento'])[1]);
const docInfo = k => DOC_INFO[k] || ['Documento del expediente.', 'Foto, PDF, Word o escaneo. Hasta 20 MB. Queda guardado en este cliente.'];
function docMissBtn(cid, cat, label, extra) {
  return '<button type="button" class="doc-miss" data-act="docUp" data-cid="' + esc(cid) + '" data-cat="' + esc(cat) + '"' + (extra || '') + ' aria-label="Subir ' + esc(label) + '"><span>' + esc(label) + '</span><span class="doc-miss-cta">' + chip('Falta', 'miss') + ic('chev', 's') + '</span></button>';
}
const kv = rows => '<dl class="kv">' + rows.filter(r => r && r[1] !== '' && r[1] != null).map(r => '<dt>' + esc(r[0]) + '</dt><dd>' + (r[2] ? r[1] : esc(r[1])) + '</dd>').join('') + '</dl>';
const DIA_TXT = { '1': 'Día 1 de cada mes', '15': 'Día 15 de cada mes', ambos: 'Días 1 y 15 (quincenal)' };

function pickFiles(o) {
  o = o || {};
  return new Promise(res => {
    document.querySelectorAll('input.ta-pick').forEach(n => n.remove());
    const inp = document.createElement('input');
    inp.type = 'file'; inp.className = 'ta-pick'; inp.id = 'pick' + Date.now(); inp.style.display = 'none';
    inp.accept = o.accept || 'image/*,application/pdf,.heic,.HEIC,.doc,.docx,.xls,.xlsx';
    if (o.capture) inp.setAttribute('capture', 'environment');
    if (o.multiple) inp.multiple = true;
    inp.addEventListener('change', () => { const fs = [...inp.files]; inp.remove(); res(fs); });
    document.body.appendChild(inp); inp.click();
  });
}
function thumb(d, act, extra) {
  const lab = d.tipo === 'pdf' ? 'PDF' : d.tipo === 'doc' ? 'DOC' : d.tipo === 'xls' ? 'XLS' : (d.tipo === 'file' ? 'ARCHIVO' : '');
  const inner = (!lab && d.tipo !== 'pdf') ? '<img alt="" loading="lazy" src="' + blobUrl(esc(d.asset)) + '">' : '<span class="stack s" style="align-items:center">' + ic('file') + lab + '</span>';
  return '<button type="button" class="thumb" data-act="' + act + '" ' + (extra || '') + ' aria-label="Abrir ' + esc(d.nombre || 'documento') + '">' + inner + '</button>';
}

/* ---------- LOTE ---------- */
A.lote = d => openSheet({ live: true, title: () => lotLabel(lot(d.id)), body: () => lotBody(d.id), foot: () => lotFoot(d.id) });
function lotBody(id) {
  const l = lot(id); if (!l) return emptyBox('Este lote ya no existe', 'Revisa la distribución de manzanas en Configuración.');
  const e = ESTADOS[l.estado], cl = l.clienteId ? cliente(l.clienteId) : null, ap = l.apartado;
  const cols = colLines(l.col || {}), hayCol = cols.some(x => x.m || x.c);
  const memoria = String(l.memoria || '').trim(), coords = String(l.coordenadas || '').trim();
  const fotos = l.fotos || [], ldocs = l.docs || [], catDocs = ldocs.filter(d => d.cat === 'catastral');
  let h = '<div class="row between"><span class="chip ' + e.c + '" style="font-size:16px;padding:6px 14px">' + e.t + '</span>' + (canW() ? '<button type="button" class="btn sm soft" data-act="loteEdit" data-id="' + esc(l.id) + '">' + ic('edit', 's') + 'Editar datos</button>' : '') + '</div>';
  h += '<div class="card cat-card"><h3>Identificación del terreno</h3>' +
    kv([['Número de manzana', l.mzNombre || ('Manzana ' + (l.mzNum || ''))], ['Número de lote', L.p2(l.numero)], ['Superficie', l.superficie > 0 ? l.superficie + ' m²' : 'Sin capturar'], ['Medidas', l.medidas]]) +
    '<div class="tiny muted" style="margin-top:8px">Clave catastral</div>' +
    (catKey(l) ? '<div class="cat-key">' + esc(catKey(l)) + '</div>' + kv([['Manzana (catastro)', l.catastroManzana], ['Lote y fracción (catastro)', l.catastroLote], ['Fecha de la notificación', l.catastroFecha ? L.fdate(l.catastroFecha, true) : '']]) : '<div class="muted small">Sin clave catastral. ' + (canW() ? 'Captúrala con el botón de abajo o en Editar.' : '') + '</div>') +
    (canW() ? '<button type="button" class="btn sm soft" style="margin-top:10px" data-act="lotCatastro" data-id="' + l.id + '">' + ic('plus', 's') + (catKey(l) ? 'Cambiar clave catastral' : 'Capturar clave catastral') + '</button>' : '') +
    (catDocs.length ? '<div class="doc-cat" style="margin-top:10px"><div class="row between"><span>Notificación catastral</span>' + chip(catDocs.length === 1 ? '1 archivo' : catDocs.length + ' archivos', 'ok') + '</div><div class="thumbs">' + catDocs.map((x, i) => thumb(x, 'verLotDoc', 'data-id="' + l.id + '" data-doc="' + esc(x.id || i) + '"')).join('') + '</div></div>' : '') +
    '</div>';
  h += '<div class="card"><h3>Memoria descriptiva</h3>' + (memoria ? '<div class="lot-memo">' + esc(memoria).replace(/\n/g, '<br>') + '</div>' : '<div class="muted small">Sin memoria descriptiva. Se captura al editar el lote.</div>') + '</div>';
  h += '<div class="card"><h3>Coordenadas</h3>' + (coords ? '<div class="lot-memo mono">' + esc(coords).replace(/\n/g, '<br>') + '</div>' : '<div class="muted small">Sin coordenadas. Se capturan al editar el lote (UTM, lat/long o vértices del deslinde).</div>') + '</div>';
  h += '<div class="card"><h3>Colindancias</h3>' +
    (hayCol ? '<div class="small">' + cols.map(x => '<div class="row between top" style="gap:10px;margin:4px 0"><b>' + esc(x.lado) + '</b><span class="grow" style="text-align:right">' + esc((x.m ? x.m + ' m' : '—') + (x.c ? ' con ' + x.c : '')) + '</span></div>').join('') + '</div>' : '<div class="muted small">Faltan colindancias; se necesitan para el contrato. Captúralas en Editar.</div>') +
    '</div>';
  if (cl) h += '<button type="button" class="card tap" data-act="exp" data-id="' + esc(cl.id) + '"><div class="row"><span class="avatar">' + esc(initials(cl)) + '</span><div class="grow"><div class="tiny muted">Comprador</div><h3>' + esc(fullName(cl)) + '</h3></div>' + ic('chev', 's') + '</div></button>';
  if (l.estado === 'apartado' && ap) {
    const venc = ap.vigencia && ap.vigencia < L.today();
    h += '<div class="card warn"><h3>Apartado por ' + esc(ap.nombre || 'prospecto') + '</h3>' + kv([['Folio', ap.solicitudId], ['Monto', money(ap.monto, ap.moneda)], ['Fecha', L.fdate(ap.fecha, true)], ['Vigencia', ap.vigencia ? L.fdate(ap.vigencia, true) + (venc ? ' (vencida)' : '') : ''], ['Observaciones', ap.condiciones]]) +
      (ap.solicitudId && solicitud(ap.solicitudId) ? '<button type="button" class="btn sm ghost" data-act="verSolicitud" data-id="' + esc(ap.solicitudId) + '">' + ic('file', 's') + 'Ver apartado preliminar</button>' : '') + '</div>';
  }
  h += '<div class="card">' + tipoPagoChip(lotTipoPago(l)) + kv([['Tipo de pago', tipoPagoLabel(lotTipoPago(l))], ['Precio total', l.precioTotal > 0 ? money(l.precioTotal, l.moneda) : 'Sin capturar'],
    ['Precio por m²', l.precioM2 > 0 ? money(l.precioM2, l.moneda) : ''], ['Precio de contado', l.precioContado > 0 ? money(l.precioContado, l.moneda) : ''], ['Precio a financiamiento', l.precioFinanciado > 0 ? money(l.precioFinanciado, l.moneda) : ''],
    ['Plazo sugerido', lotTipoPago(l) === 'financiado' && l.plazoMeses > 0 ? (l.plazoMeses + ' meses') : ''], ['Mensualidad sugerida', lotTipoPago(l) === 'financiado' && l.pagoMensual > 0 ? money(l.pagoMensual, l.moneda) : ''],
    ['Moneda', l.moneda], ['Fecha de venta', l.fechaVenta ? L.fdate(l.fechaVenta, true) : ''], ['Observaciones', l.observaciones]]) + '</div>';
  h += '<div class="card"><div class="row between"><h3>Fotografías, plano y deslinde</h3>' + (S.assets && canW() ? '<button type="button" class="btn sm soft" data-act="lotFoto" data-id="' + l.id + '">' + ic('upload', 's') + 'Subir fotos</button>' : '') + '</div>' +
    (fotos.length ? '<div class="thumbs">' + fotos.map((f, i) => thumb(f, 'verLotFoto', 'data-id="' + l.id + '" data-i="' + i + '"')).join('') + '</div>' : '<div class="muted small">Sin fotografías todavía.</div>') +
    (S.assets && canW() ? '<button type="button" class="btn sm ghost" style="margin-top:10px" data-act="lotDoc" data-id="' + l.id + '">' + ic('file', 's') + 'Subir deslinde u otro documento del lote</button>' : '') +
    LOT_DOCS.map(k => {
      const ds = ldocs.filter(d => d.cat === k[0]);
      return ds.length ? '<div class="doc-cat" style="margin-top:10px"><div class="row between"><span>' + k[1] + '</span>' + chip(ds.length === 1 ? '1 archivo' : ds.length + ' archivos', 'ok') + '</div><div class="thumbs">' + ds.map((x, i) => thumb(x, 'verLotDoc', 'data-id="' + l.id + '" data-doc="' + esc(x.id || i) + '"')).join('') + '</div></div>' : '';
    }).join('') + '</div>';
  if (canW()) {
    h += '<div class="row wrap">';
    if (l.estado === 'disponible') h += '<button type="button" class="btn sm soft grow" data-act="solicitud" data-lote="' + l.id + '">' + ic('file', 's') + 'Apartar</button>';
    h += '</div>';
  }
  if (isAdmin()) {
    h += '<div class="row wrap">';
    if (l.estado === 'disponible') h += '<button type="button" class="btn sm ghost grow" data-act="lotBloq" data-id="' + l.id + '" data-v="1">' + ic('lock', 's') + 'Bloquear</button>';
    if (l.estado === 'bloqueado') h += '<button type="button" class="btn sm ghost grow" data-act="lotBloq" data-id="' + l.id + '" data-v="0">Desbloquear</button>';
    if (l.estado === 'apartado') h += '<button type="button" class="btn sm danger grow" data-act="liberar" data-id="' + l.id + '">Liberar apartado</button>';
    h += '</div>';
  }
  return h;
}
function lotFoot(id) {
  const l = lot(id); if (!l) return '';
  let h = '';
  if (canW()) h += '<button type="button" class="btn ghost" data-act="loteEdit" data-id="' + id + '">' + ic('edit', 's') + 'Editar</button>';
  if (canW() && (l.estado === 'disponible' || l.estado === 'apartado')) h += '<button type="button" class="btn" data-act="venta" data-lote="' + id + '"' + (l.apartado && l.apartado.prospectoId ? ' data-pid="' + esc(l.apartado.prospectoId) + '"' : '') + (l.apartado && l.apartado.solicitudId ? ' data-sid="' + esc(l.apartado.solicitudId) + '"' : '') + '>' + ic('tag', 's') + 'Vender este lote</button>';
  return h;
}
A.lotBloq = async d => {
  if (!isAdmin()) { toast('Solo el administrador bloquea o desbloquea lotes.', 'bad'); return; }
  await saveLot(d.id, { estado: d.v === '1' ? 'bloqueado' : 'disponible' });
  audit(d.v === '1' ? 'Lote bloqueado' : 'Lote desbloqueado', lotLabel(lot(d.id)));
};
A.liberar = async d => {
  if (!isAdmin()) { toast('Solo el administrador libera lotes apartados.', 'bad'); return; }
  const l = lot(d.id); if (!l) return;
  if (!await confirmBox('Liberar apartado', 'El ' + lotLabel(l) + ' volverá a estar disponible.', 'Liberar', true)) return;
  const pid = l.apartado && l.apartado.prospectoId, sid = l.apartado && l.apartado.solicitudId;
  await saveLot(d.id, { estado: 'disponible', apartado: null });
  if (sid && solicitud(sid)) await col('solicitudes').doc(sid).update({ estado: 'cancelada', canceladaTs: Date.now(), canceladaPor: S.me.id || '' });
  if (pid && S.prospectos.some(p => p.id === pid)) await col('prospectos').doc(pid).update({ estado: 'interesado', apartado: null });
  audit('Apartado liberado', lotLabel(l)); toast('Lote disponible otra vez', 'ok');
};
A.lotFoto = async d => {
  const files = await pickFiles({ multiple: true, accept: 'image/*,application/pdf,.heic,.HEIC' }); if (!files.length) return;
  toast('Subiendo…');
  try {
    const add = []; for (const f of files) add.push(await uploadFile(f, { loteId: d.id, cat: 'fotos_lote', label: lotLabel(lot(d.id)) }));
    await saveLot(d.id, { fotos: ((S.lotDocs[d.id] || {}).fotos || []).concat(add) });
    toast((add.length === 1 ? 'Archivo guardado' : add.length + ' archivos guardados') + ' en el lote', 'ok');
  } catch (e) { toast(errMsg(e), 'bad'); }
};
A.verLotFoto = d => {
  const l = lot(d.id), f = l && (l.fotos || [])[+d.i]; if (!f) return;
  openViewer(f, lotLabel(l), canW() ? async () => { await saveLot(d.id, { fotos: (S.lotDocs[d.id].fotos || []).filter(x => x.asset !== f.asset) }); } : null);
};
A.lotDoc = d => {
  const st = { cat: 'deslinde' };
  openSheet({
    title: 'Documento del lote',
    body: () => '<div class="stack l">' + fsel('Tipo', 'cat', st.cat, LOT_DOCS, { pre: 'ld' }) +
      '<button type="button" class="btn" style="min-height:72px" data-act="lotDocPick">' + ic('upload', 'l') + 'ELEGIR ARCHIVO</button>' +
      '<div class="muted small center">Deslinde, plano, título, fotos o PDF. Hasta 20 MB.</div></div>',
    mount: el => { const sel = $('#fld-cat', el); if (sel) sel.addEventListener('change', e => { st.cat = e.target.value; }); },
    pick: async () => {
      const files = await pickFiles({ multiple: true }); if (!files.length) return;
      toast('Subiendo…');
      try {
        const add = [];
        for (const f of files) { const u = await uploadFile(f, { loteId: d.id, cat: st.cat, label: lotLabel(lot(d.id)) }); u.cat = st.cat; u.id = 'ld' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); add.push(u); }
        await saveLot(d.id, { docs: ((S.lotDocs[d.id] || {}).docs || []).concat(add) });
        audit('Documento del lote', lotLabel(lot(d.id)) + ' · ' + docLabel(st.cat));
        toast('Guardado en el lote', 'ok'); closeSheet();
      } catch (e) { toast(errMsg(e), 'bad'); }
    }
  });
};
A.lotDocPick = () => topSheet().pick();
A.verLotDoc = d => {
  const l = lot(d.id), x = l && (l.docs || []).find(k => String(k.id) === String(d.doc)); if (!x) return;
  openViewer(x, docLabel(x.cat) + ' · ' + lotLabel(l), canW() ? async () => { await saveLot(d.id, { docs: (S.lotDocs[d.id].docs || []).filter(k => k.id !== x.id) }); } : null);
};

/* ---------- CLAVE CATASTRAL ---------- */
/* Solo se guarda lo útil del aviso: clave, manzana, lote y la fecha. El resto del documento no se captura. */
const CAT_ST = { clave: '', mz: '', lote: '', fecha: '', file: null };
A.lotCatastro = d => {
  const l = lot(d.id); if (!l) return;
  const sug = catSugiere(catKey(l));
  CAT_ST.clave = catKey(l) || '';
  CAT_ST.mz = l.catastroManzana || sug.mz || mzShort(l.mzNombre).replace(/^Mz\s*/i, '');
  CAT_ST.lote = l.catastroLote || sug.lote || L.p2(l.numero);
  CAT_ST.fecha = l.catastroFecha || '';
  CAT_ST.file = null;
  openSheet({
    title: 'Clave catastral · ' + lotLabel(l),
    body: () => '<form id="catForm" data-form="catastro" class="stack l">' +
      '<input type="hidden" name="loteId" value="' + esc(l.id) + '">' +
      fld('Clave catastral', 'clave', CAT_ST.clave, { pre: 'ct', ph: '4-AE001001', hint: 'Tal como viene en la notificación catastral.' }) +
      '<div class="grid2 wrap">' +
        fld('Manzana (catastro)', 'mz', CAT_ST.mz, { pre: 'ct' }) +
        fld('Lote y fracción (catastro)', 'lote', CAT_ST.lote, { pre: 'ct' }) +
      '</div>' +
      fld('Fecha de la notificación', 'fecha', CAT_ST.fecha, { pre: 'ct', type: 'date' }) +
      '<div class="card"><h3>Notificación catastral</h3>' +
        (CAT_ST.file ? '<div class="row between"><span>' + esc(CAT_ST.file.name) + '</span>' + chip('Listo para subir', 'ok') + '</div>' : '<div class="muted small">Sin archivo. Puedes adjuntar el PDF o la foto de la notificación.</div>') +
        (S.assets && canW() ? '<button type="button" class="btn sm ghost" style="margin-top:10px" data-act="catPick">' + ic('upload', 's') + 'ELEGIR ARCHIVO</button>' : '') +
      '</div>' +
      '<div class="muted small center">La clave se guarda en el lote. El archivo se guarda en el lote y, si el lote ya tiene comprador, también en la documentación de su expediente.</div>' +
      '</form>',
    foot: () => '<button type="submit" form="catForm" class="btn ok">Guardar clave catastral</button>',
    mount: el => {
      if (el._catSync) return;
      el._catSync = true;
      el.addEventListener('input', () => {
        const f = el.querySelector('#catForm'); if (!f) return;
        const d = formData(f);
        CAT_ST.clave = d.clave || ''; CAT_ST.mz = d.mz || ''; CAT_ST.lote = d.lote || ''; CAT_ST.fecha = d.fecha || '';
      });
    }
  });
};
A.catPick = async () => {
  const files = await pickFiles({ accept: 'image/*,application/pdf,.heic,.HEIC' });
  if (!files.length) return;
  CAT_ST.file = files[0];
  const sh = topSheet(); if (sh) paintSheet(sh);
};
F.catastro = async f => {
  if (!canW()) throw fail('Tu usuario no puede capturar la clave catastral.');
  const l = lot(f.loteId); if (!l) throw fail('Ese lote ya no existe.');
  const clave = String(f.clave || '').trim();
  if (!clave) throw fail('Escribe la clave catastral.');
  const patch = {
    claveCatastral: clave,
    catastroManzana: String(f.mz || '').trim(),
    catastroLote: String(f.lote || '').trim(),
    catastroFecha: String(f.fecha || '').trim()
  };
  const file = CAT_ST.file; CAT_ST.file = null;
  if (file) {
    const u = await uploadFile(file, { loteId: l.id, cat: 'catastral', label: lotLabel(l) });
    u.cat = 'catastral'; u.id = 'cd' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    patch.docs = ((S.lotDocs[l.id] || {}).docs || []).concat([u]);
    const cid = l.clienteId;
    if (cid && cliente(cid)) {
      const c = cliente(cid);
      const copia = { asset: u.asset, tipo: u.tipo, nombre: u.nombre, ts: Date.now(), uid: S.me.id || '', tag: u.tag, cid: cid, cat: 'catastral', id: 'cd' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), ref: l.id, clave: clave };
      await saveClienteDocs(cid, (c.docs || []).concat([copia]));
    }
  }
  await saveLot(l.id, patch);
  audit('Clave catastral capturada', lotLabel(l) + ' · ' + clave);
  closeSheet();
  toast('Clave catastral guardada', 'ok');
};
/* Registrar una clave nueva desde la búsqueda, eligiendo manzana y lote. */
A.cataNuevo = d => {
  const key = String(d.key || '').trim();
  const mz0 = S.cfg.manzanas[0] ? S.cfg.manzanas[0].id : '';
  openSheet({
    title: 'Registrar clave catastral',
    body: () => '<form id="cataForm" data-form="cataNuevo" class="stack l">' +
      fld('Clave catastral', 'clave', key, { pre: 'cn', ph: '4-AE001001' }) +
      fsel('Manzana', 'mz', mz0, S.cfg.manzanas.map(m => [m.id, m.nombre]), { pre: 'cn' }) +
      fnum('Lote', 'lote', '', { pre: 'cn', hint: 'Número de lote dentro de la manzana.' }) +
      '<div class="muted small center">La clave se guarda en ese lote y ya se puede buscar desde el buscador.</div>' +
      '</form>',
    foot: () => '<button type="submit" form="cataForm" class="btn ok">Guardar en el lote</button>'
  });
};
F.cataNuevo = async f => {
  if (!canW()) throw fail('Tu usuario no puede capturar la clave catastral.');
  const clave = String(f.clave || '').trim();
  if (!clave) throw fail('Escribe la clave catastral.');
  const m = S.cfg.manzanas.find(x => x.id === f.mz);
  if (!m) throw fail('Elige la manzana.');
  const n = parseInt(f.lote, 10);
  if (!(n > 0)) throw fail('Escribe el número de lote.');
  if (n > m.lotes) throw fail(m.nombre + ' solo tiene ' + m.lotes + ' lotes.');
  const id = m.id + '-' + L.p2(n), sug = catSugiere(clave);
  await saveLot(id, {
    claveCatastral: clave,
    catastroManzana: sug.mz || String(m.nombre).replace(/^manzana\s*/i, ''),
    catastroLote: sug.lote || L.p2(n)
  });
  audit('Clave catastral capturada', lotLabel(lot(id)) + ' · ' + clave);
  closeSheet();
  toast('Clave catastral guardada en ' + lotLabel(lot(id)), 'ok');
};

/* ---------- EXPEDIENTE DEL CLIENTE ---------- */
const EXP_TABS = [['datos', 'Datos generales'], ['benef', 'Beneficiario'], ['contrato', 'Lote y contrato'], ['docs', 'Documentos'], ['pagos', 'Pagos'], ['cuenta', 'Estado de cuenta']];
A.exp = d => {
  if (!cliente(d.id)) { toast('No se encontró el expediente', 'bad'); return; }
  S.ui.expTab = d.tab || 'datos'; S.ui.schedAll = false;
  openSheet({
    wide: true, live: true, key: 'exp', cid: d.id, title: () => fullName(cliente(d.id)),
    tabs: () => EXP_TABS.map(t => '<button type="button" role="tab" data-act="expTab" data-t="' + t[0] + '" aria-selected="' + (S.ui.expTab === t[0]) + '">' + t[1] + '</button>').join(''),
    body: () => { const c = cliente(d.id); return c ? EXP[S.ui.expTab](c) : emptyBox('Expediente eliminado', ''); }
  });
};
A.expTab = d => { S.ui.expTab = d.t; const sh = topSheet(); if (sh) { paintSheet(sh, true); const b = sh.el.querySelector('[aria-selected="true"]'); if (b && b.scrollIntoView) b.scrollIntoView({ block: 'nearest', inline: 'center' }); } };
const EXP = {};
EXP.datos = c => {
  const st = clientStatus(c.id), cs = contratosDe(c.id);
  const dom = [c.domicilio, c.colonia, c.ciudad, c.estadoDom, c.cp].filter(Boolean).join(', ');
  let h = '<div class="card"><div class="row"><span class="avatar">' + esc(initials(c)) + '</span><div class="grow"><h3>' + esc(fullName(c)) + '</h3><div class="muted small">' + esc(cs.map(k => lotLabel(lot(k.loteId))).join(' · ') || 'Sin lote asignado') + '</div></div>' + chip(st.t, st.c) + '</div>' +
    '<div class="row wrap">' + (canW() && cs.length ? '<button type="button" class="btn sm grow" data-act="pago" data-c="' + cs[0].id + '">' + ic('dollar', 's') + 'Registrar pago</button>' : '') +
    (canW() && !cs.length && !solVigentes(c.id).length ? '<button type="button" class="btn sm grow" data-act="solicitud" data-cid="' + esc(c.id) + '">' + ic('file', 's') + 'Apartar lote</button>' : '') +
    (canW() && !cs.length && solVigentes(c.id).length ? '<button type="button" class="btn sm grow" data-act="verSolicitud" data-id="' + esc(solVigentes(c.id)[0].id) + '">' + ic('file', 's') + 'Ver apartado</button>' : '') +
    waBtn(c, 'Hola, ' + firstName(c) + '.', 'WhatsApp', 'sm grow') + '</div></div>';
  h += '<div class="card"><div class="row between"><h3>Datos generales</h3>' + (canW() ? '<button type="button" class="btn sm soft" data-act="cliEdit" data-id="' + esc(c.id) + '">' + ic('edit', 's') + 'Editar</button>' : '') + '</div>' +
    kv([['Celular', c.telefono ? (c.lada === '1' ? '+1 ' : c.lada === '52' ? '+52 ' : '') + c.telefono : ''], ['WhatsApp', c.whatsapp], ['Correo', c.correo], ['Fecha de nacimiento', c.nacimiento ? L.fdate(c.nacimiento, true) : ''], ['Lugar de nacimiento', c.lugarNacimiento], ['CURP', c.curp], ['RFC', c.rfc], ['Nacionalidad', c.nacionalidad], ['Estado civil', c.estadoCivil], ['Domicilio', dom],
      ['Empresa donde trabaja', c.empresa], ['Puesto', c.puesto], ['Ocupación', c.ocupacion], ['Ingreso mensual', c.ingresoMensual], ['Tiempo en el trabajo', c.tiempoTrabajo], ['Referencias', (c.referencias || []).filter(r => r && r.nombre).map(r => r.nombre + (r.telefono ? ' · ' + r.telefono : '')).join('; ')], ['Medio publicitario', c.medio],
      ['Identificación', [c.idTipo, c.idNumero].filter(Boolean).join(' ')], ['Observaciones', c.observaciones]]) +
    (!c.curp && !dom ? '<div class="muted small">El expediente se puede completar después, a tu ritmo.</div>' : '') + '</div>';
  if (isAdmin() && !cs.length && !solVigentes(c.id).length) h += '<button type="button" class="btn danger" data-act="cliDel" data-id="' + esc(c.id) + '">' + ic('trash', 's') + 'Eliminar cliente</button>';
  return h;
};
EXP.benef = c => {
  const bs = c.beneficiarios || [];
  let h = '<div class="row between"><h3 style="color:var(--navy)">BENEFICIARIO O COTITULAR</h3>' + (canW() ? '<button type="button" class="btn sm soft" data-act="benForm" data-cid="' + esc(c.id) + '">' + ic('plus', 's') + 'Agregar</button>' : '') + '</div>';
  if (!bs.length) h += '<div class="card">' + emptyBox('Sin beneficiario registrado', 'Agrega a la persona que el comprador designe.') + '</div>';
  bs.forEach((b, i) => {
    h += '<div class="card"><div class="row between"><div><h3>' + esc([b.nombre, b.apPaterno, b.apMaterno].filter(Boolean).join(' ') || 'Sin nombre') + '</h3><div class="muted small">' + esc(b.parentesco || 'Parentesco sin capturar') + '</div>' + chip(b.tipo === 'cotitular' ? 'Cotitular' : 'Beneficiario', b.tipo === 'cotitular' ? 'info' : 'ok') + '</div>' + (canW() ? '<button type="button" class="btn sm ghost" data-act="benForm" data-cid="' + esc(c.id) + '" data-i="' + i + '">Editar</button>' : '') + '</div>' +
      kv([['Teléfono', b.telefono], ['Correo', b.correo], ['Número de INE', b.identificacion], ['Ocupación', b.ocupacion], ['Estado civil', b.estadoCivil], ['Fecha de nacimiento', b.nacimiento ? L.fdate(b.nacimiento, true) : ''], ['CURP', b.curp], ['RFC', b.rfc], ['Nacionalidad', b.nacionalidad], ['Domicilio', [b.domicilio, b.ciudad, b.estadoDom, b.cp].filter(Boolean).join(', ')], ['Observaciones', b.observaciones]]) + '</div>';
  });
  const cs = contratosDe(c.id);
  h += '<div class="banner">' + ic('shield') + '<div>' + (cs.length ? 'Relacionado con el contrato de ' + esc(cs.map(k => lotLabel(lot(k.loteId))).join(' y ')) + '. ' : '') + 'Esta designación es un registro administrativo; por sí sola no transmite la propiedad.</div></div>';
  h += '<button type="button" class="btn ghost" data-act="expTab" data-t="docs">' + ic('file', 's') + 'Ver documentos del beneficiario</button>';
  return h;
};
EXP.contrato = c => {
  const cs = S.contratos.filter(k => k.clienteId === c.id), sols = S.solicitudes.filter(s => s.clienteId === c.id);
  const solH = sols.map(solCard).join('');
  if (!cs.length && sols.length) return solH;
  if (!cs.length) return '<div class="card">' + emptyBox('Sin lote asignado', 'Empieza con el apartado preliminar o registra la venta directamente.', canW() ? '<button type="button" class="btn" data-act="solicitud" data-cid="' + esc(c.id) + '">' + ic('file') + 'Apartado preliminar</button><button type="button" class="btn ghost" data-act="venta" data-cid="' + esc(c.id) + '">' + ic('tag') + 'Nueva venta</button>' : '') + '</div>';
  return solH + cs.map(k => {
    const l = lot(k.loteId), a = S.acc[k.id], est = k.estado === 'cancelado' ? chip('Cancelado', '') : a.liquidado ? chip('Liquidado', 'info') : a.cargosVencidos ? chip('Con atraso', 'bad') : chip('Vigente', 'ok');
    const mens = a.charges.filter(x => x.tipo === 'mensualidad');
    return '<div class="card"><div class="row between"><h3>' + esc(lotLabel(l)) + '</h3>' + est + '</div>' +
      kv([['Superficie', l && l.superficie > 0 ? l.superficie + ' m²' : ''], ['Clave catastral', l ? catKey(l) : ''], ['Precio de compra', money(k.precio, k.moneda)], ['Moneda del contrato', k.moneda], ['Forma de pago', k.tipo === 'contado' ? 'Contado' : 'Financiamiento sin intereses'], ['Fecha de compra', L.fdate(k.fechaCompra, true)],
        ['Enganche', k.tipo !== 'contado' && k.enganche > 0 ? money(k.enganche, k.moneda) : ''], ['Mensualidades', mens.length ? mens.length + ' de ' + money(mens[0].monto, k.moneda) : ''], ['Día de pago', k.tipo !== 'contado' ? DIA_TXT[k.diaPago] || '' : ''],
        ['Primer pago', mens.length ? L.fdate(mens[0].due, true) : ''], ['Último pago', mens.length ? L.fdate(mens[mens.length - 1].due, true) : ''], ['Pagos extraordinarios', (k.extras || []).length ? (k.extras || []).map(x => money(x.monto) + ' el ' + L.fdate(x.fecha, true)).join('; ') : ''],
        ['Saldo pendiente del lote', money(a.saldoLote != null ? a.saldoLote : a.saldo, k.moneda)], ['Asesor', k.asesorNombre || (asesor(k.asesorId) || {}).nombre || ''], ['Observaciones', k.observaciones]]) +
      (k.estado !== 'cancelado' ? '<div class="row between"><span class="small muted">Contrato</span>' + firmaChip(k) + '</div><button type="button" class="btn" data-act="contratoDoc" data-k="' + esc(k.id) + '">' + ic('file') + 'GENERAR CONTRATO PDF</button><button type="button" class="btn ghost" data-act="actaDoc" data-k="' + esc(k.id) + '">' + ic('file') + 'ACTA DE ENTREGA PDF</button>' : '') +
      '<div class="row wrap"><button type="button" class="btn sm ghost grow" data-act="lote" data-id="' + esc(k.loteId) + '">Ver lote</button><button type="button" class="btn sm ghost grow" data-act="expTab" data-t="cuenta">Estado de cuenta</button></div>' +
      (isAdmin() && k.estado !== 'cancelado' ? '<button type="button" class="link" style="color:var(--bad);align-self:flex-start" data-act="contratoCancel" data-id="' + esc(k.id) + '">Cancelar contrato y liberar lote</button>' : isAdmin() ? '<button type="button" class="btn sm ghost" data-act="contratoCancel" data-id="' + esc(k.id) + '">' + ic('file', 's') + 'Convenio de rescisión PDF</button>' : '') + '</div>';
  }).join('') + (canW() ? '<button type="button" class="btn ghost" data-act="venta" data-cid="' + esc(c.id) + '">' + ic('plus', 's') + 'Vender otro lote a este cliente</button>' : '');
};
function docState(c) {
  const has = k => ownDocs(c).some(d => d.cat === k), nb = (c.beneficiarios || []).length;
  const ineF = has('ine_f'), ineR = has('ine_r');
  const bF = has('b_ine_f'), bR = has('b_ine_r');
  return [
    ['INE', ineF && ineR, ineF ? 'ine_r' : 'ine_f', ineF && !ineR ? 'Falta reverso' : !ineF && ineR ? 'Falta frente' : ''],
    ['Contrato', has('contrato_fotos') || has('contrato_pdf'), 'contrato_pdf', ''],
    ['Comprobante de domicilio', has('domicilio'), 'domicilio', ''],
    ['Beneficiario', nb > 0 && bF && bR, bF ? 'b_ine_r' : 'b_ine_f', nb > 0 && bF && !bR ? 'Falta reverso' : nb > 0 && !bF && bR ? 'Falta frente' : '']
  ];
}
EXP.docs = c => {
  const docs = ownDocs(c);
  let h = '<div class="card"><div class="stack s">' + docState(c).map(s => s[1]
    ? '<div class="row between"><b>' + s[0] + '</b>' + chip('Completado', 'ok') + '</div>'
    : '<button type="button" class="doc-pend" data-act="docUp" data-cid="' + esc(c.id) + '" data-cat="' + esc(s[2]) + '"><b>' + s[0] + '</b>' + chip(s[3] || 'Pendiente', 'warn') + ic('chev', 's') + '</button>'
  ).join('') + '</div></div>';
  h += contratoDocsHtml(c);
  h += S.assets && canW() ? '<button type="button" class="btn" data-act="docUp" data-cid="' + esc(c.id) + '">' + ic('upload') + 'SUBIR DOCUMENTO</button>' : (S.assets ? '' : '<div class="banner">' + ic('lock') + '<div>Recarga la página para poder subir INE, contratos firmados y actas.</div></div>');
  const group = (title, cats) => '<div class="card"><h3>' + title + '</h3>' + cats.map(k => {
    const ds = docs.filter(d => d.cat === k[0]);
    if (!ds.length) return '<div class="doc-cat">' + docMissBtn(c.id, k[0], k[1]) + '</div>';
    return '<div class="doc-cat"><div class="row between"><span>' + k[1] + '</span><div class="row">' + chip(ds.length === 1 ? '1 archivo' : ds.length + ' archivos', 'ok') + (S.assets && canW() ? '<button type="button" class="link" data-act="docUp" data-cid="' + esc(c.id) + '" data-cat="' + esc(k[0]) + '">Agregar</button>' : '') + '</div></div><div class="thumbs">' + ds.map(x => thumb(x, 'verDoc', 'data-cid="' + esc(c.id) + '" data-doc="' + esc(x.id) + '"')).join('') + '</div></div>';
  }).join('') + '</div>';
  const resc = docs.filter(d => d.cat === 'rescision_gen' || d.cat === 'rescision_firmada');
  if (resc.length) h += '<div class="card"><div class="row between"><h3>Convenio de rescisión</h3>' + (resc.some(d => d.cat === 'rescision_firmada') ? chip('Firmado', 'ok') : chip('Falta firmado', 'warn')) + '</div>' + (resc.some(d => d.asset) ? '<div class="thumbs">' + resc.filter(d => d.asset).map(x => thumb(x, 'verDoc', 'data-cid="' + esc(c.id) + '" data-doc="' + esc(x.id) + '"')).join('') + '</div>' : '') +
    (S.assets && canW() ? '<button type="button" class="btn sm soft" data-act="docUp" data-cid="' + esc(c.id) + '" data-cat="rescision_firmada">' + ic('upload', 's') + 'Adjuntar rescisión firmada</button>' : '') + '</div>';
  h += group('Documentos del comprador', DOC_C.filter(k => !/^(acta|rescision)_/.test(k[0]))) + group('Documentos del beneficiario', DOC_B);
  const comp = S.pagos.filter(p => p.clienteId === c.id && p.comprobante);
  if (comp.length) h += '<div class="card"><h3>Comprobantes de pago</h3><div class="thumbs">' + comp.map(p => thumb(p.comprobante, 'verComp', 'data-id="' + esc(p.id) + '"')).join('') + '</div></div>';
  h += '<div class="muted tiny center">Cada archivo queda etiquetado con el id de este cliente. No se mezclan con otros expedientes. Solo los ven las personas con acceso a esta aplicación.</div>';
  return h;
};
/* Control del contrato de cada lote: archivo generado, si ya está firmado y el escaneado con firmas. */
const firmaChip = x => (x.firma && x.firma.estado === 'firmado' ? chip('Firmado', 'ok') : chip('Falta firma', 'warn'));
function contratoDocsHtml(c) {
  const fuentes = S.contratos.filter(k => k.clienteId === c.id && k.estado !== 'cancelado').map(k => ({ path: 'contratos/' + k.id, x: k, arg: 'data-k="' + esc(k.id) + '"', lote: k.loteId, tipo: k.tipo === 'contado' ? 'De contado' : 'A plazos' }))
    .concat(solVigentes(c.id).map(s => ({ path: 'solicitudes/' + s.id, x: s, arg: 'data-sid="' + esc(s.id) + '"', lote: s.loteId, tipo: 'Desde el apartado ' + s.id })));
  if (!fuentes.length) return '';
  const docs = ownDocs(c), firmados = docs.filter(d => d.cat === 'contrato_fotos' || d.cat === 'contrato_pdf');
  return fuentes.map(f => {
    const gen = docs.filter(d => d.cat === 'contrato_gen' && d.ref === f.path), pag = docs.filter(d => d.cat === 'pagares_gen' && d.ref === f.path && d.asset), act = docs.filter(d => d.cat === 'acta_gen' && d.ref === f.path), actF = docs.filter(d => d.cat === 'acta_firmada'), ok = f.x.firma && f.x.firma.estado === 'firmado';
    return '<div class="card ' + (ok ? 'ok' : 'warn') + '"><div class="row between"><div><div class="tiny muted">Contrato · ' + esc(f.tipo) + '</div><h3>' + esc(lotLabel(lot(f.lote))) + '</h3></div>' + firmaChip(f.x) + '</div>' +
      (canW() ? '<div class="seg fill" role="group" aria-label="Estado de la firma"><button type="button" data-act="firmaSet" data-path="' + esc(f.path) + '" data-v="pendiente" aria-pressed="' + !ok + '">Falta firma</button><button type="button" data-act="firmaSet" data-path="' + esc(f.path) + '" data-v="firmado" aria-pressed="' + !!ok + '">Ya está firmado</button></div>' : '') +
      (f.x.docContrato && f.x.docContrato.testigo && f.x.docContrato.testigo.nombre ? (t => '<div class="small"><b>Testigo:</b> ' + esc(t.nombre) + '<div class="tiny muted">' + esc([t.ocupacion, t.civil, t.estado ? 'nació en ' + t.estado : '', t.nacimiento ? L.fdate(t.nacimiento, true) : '', t.domicilio, t.ine ? 'INE ' + t.ine : ''].filter(Boolean).join(' · ')) + '</div></div>')(f.x.docContrato.testigo) : '') +
      (ok && f.x.firma.ts ? '<div class="tiny muted">Marcado como firmado el ' + L.fdate(dayOf(f.x.firma.ts), true) + ' por ' + esc(userName(f.x.firma.uid)) + '</div>' : '') +
      '<div class="doc-cat"><div class="row between"><span>Contrato generado</span>' + (gen.length ? '<span class="tiny muted">' + L.fdate(dayOf(gen[0].ts), true) + '</span>' : '<span class="tiny muted">Aún no se genera</span>') + '</div>' +
      (gen.length ? '<div class="thumbs">' + gen.map(g => (g.asset ? thumb(g, 'verDoc', 'data-cid="' + esc(c.id) + '" data-doc="' + esc(g.id) + '"') : '')).join('') + '</div>' + (gen.some(g => !g.asset) ? '<div class="tiny muted">Se generó sin guardar copia; vuelve a generarlo para verlo.</div>' : '') : '') +
      '<button type="button" class="btn sm ghost" data-act="contratoDoc" ' + f.arg + '>' + ic('file', 's') + (gen.length ? 'Generar de nuevo' : 'Generar contrato') + '</button></div>' +
      (pag.length ? '<div class="doc-cat"><div class="row between"><span>Pagarés generados</span><span class="tiny muted">' + L.fdate(dayOf(pag[0].ts), true) + '</span></div><div class="thumbs">' + pag.map(g => thumb(g, 'verDoc', 'data-cid="' + esc(c.id) + '" data-doc="' + esc(g.id) + '"')).join('') + '</div></div>' : '') +
      '<div class="doc-cat">' + (firmados.length
        ? '<div class="row between"><span>Contrato firmado (escaneado o fotos)</span>' + chip(firmados.length === 1 ? '1 archivo' : firmados.length + ' archivos', 'ok') + '</div><div class="thumbs">' + firmados.map(x => thumb(x, 'verDoc', 'data-cid="' + esc(c.id) + '" data-doc="' + esc(x.id) + '"')).join('') + '</div>'
        : docMissBtn(c.id, 'contrato_pdf', 'Contrato firmado (escaneado o fotos)', ' data-firma="' + esc(f.path) + '"')) +
      (S.assets && canW() ? '<button type="button" class="btn sm soft" data-act="docUp" data-cid="' + esc(c.id) + '" data-cat="contrato_pdf" data-firma="' + esc(f.path) + '">' + ic('upload', 's') + (firmados.length ? 'Agregar otra copia firmada' : 'Adjuntar contrato firmado') + '</button>' : '') + '</div>' +
      '<div class="doc-cat"><div class="row between"><span>Acta de entrega</span>' + (actF.length ? chip('Firmada', 'ok') : act.length ? '<span class="tiny muted">Generada el ' + L.fdate(dayOf(act[0].ts), true) + '</span>' : '<span class="tiny muted">Aún no se genera</span>') + '</div>' +
      (act.concat(actF).some(g => g.asset) ? '<div class="thumbs">' + act.concat(actF).filter(g => g.asset).map(g => thumb(g, 'verDoc', 'data-cid="' + esc(c.id) + '" data-doc="' + esc(g.id) + '"')).join('') + '</div>' : '') +
      '<div class="row wrap acts"><button type="button" class="btn sm ghost" data-act="actaDoc" ' + f.arg + '>' + ic('file', 's') + (act.length ? 'Generar acta de nuevo' : 'Generar acta de entrega') + '</button>' + (S.assets && canW() ? '<button type="button" class="btn sm soft" data-act="docUp" data-cid="' + esc(c.id) + '" data-cat="acta_firmada">' + ic('upload', 's') + 'Adjuntar acta firmada</button>' : '') + '</div></div></div>';
  }).join('');
}
A.firmaSet = async d => {
  await S.db.doc(d.path).update({ firma: { estado: d.v === 'firmado' ? 'firmado' : 'pendiente', ts: Date.now(), uid: S.me.id || '' } });
  audit(d.v === 'firmado' ? 'Contrato marcado como firmado' : 'Contrato marcado como falta firma', d.path.replace('/', ' '));
};
const DOC_NEXT = { ine_f: 'ine_r', ine_r: 'ine_f', b_ine_f: 'b_ine_r', b_ine_r: 'b_ine_f' };
A.docUp = d => {
  const locked = !!d.cat;
  const st = { cat: d.cat || 'ine_f', phase: 'idle', last: [], err: '' };
  openSheet({
    st: st,
    title: () => locked || st.phase !== 'idle' ? docLabel(st.cat) : (d.firma ? 'Adjuntar contrato firmado' : 'Subir documento'),
    body: () => {
      const cl = cliente(d.cid);
      const inf = docInfo(st.cat);
      const tiene = cl ? ownDocs(cl).filter(x => x.cat === st.cat) : [];
      const nxt = DOC_NEXT[st.cat];
      const faltaNxt = nxt && cl && !ownDocs(cl).some(x => x.cat === nxt);
      let h = '<div class="stack l">';
      if (st.phase === 'uploading' || st.phase === 'saving') {
        h += '<div class="card doc-prog"><div class="spinner" role="status" aria-label="Subiendo"></div><h3>' + (st.phase === 'uploading' ? 'Subiendo a Supabase…' : 'Confirmando en el expediente…') + '</h3><p class="small muted">No cierres esta ventana. En cuanto la nube confirme, deja de aparecer como pendiente.</p></div></div>';
        return h;
      }
      if (st.phase === 'ok') {
        h += '<div class="card ok doc-prog">' + ic('check', 'l') + '<h3>Documento subido con éxito</h3><p>Ya está en el expediente de ' + esc(cl ? fullName(cl) : 'este cliente') + '. Supabase confirmó el archivo.</p></div>' +
          (st.last.length ? '<div class="thumbs">' + st.last.map(x => thumb(x, 'verDoc', 'data-cid="' + esc(d.cid) + '" data-doc="' + esc(x.id) + '"')).join('') + '</div>' : '') +
          (faltaNxt ? '<button type="button" class="btn" data-act="docUpNext">' + ic('camera') + 'SUBIR ' + esc(docLabel(nxt).toUpperCase()) + '</button>' : '') +
          '<button type="button" class="btn ghost" data-act="docUpMore">' + ic('upload') + 'Agregar otro archivo</button>' +
          '<button type="button" class="btn ok" data-act="close">' + ic('check') + 'Listo</button></div>';
        return h;
      }
      if (st.phase === 'err') {
        h += '<div class="card bad doc-prog">' + ic('alert', 'l') + '<h3>No se pudo confirmar</h3><p>' + esc(st.err || 'Inténtalo otra vez.') + '</p></div>' +
          '<button type="button" class="btn" data-act="docUpMore">Intentar de nuevo</button></div>';
        return h;
      }
      return h +
        (locked ? '' : fsel('Tipo de documento', 'cat', st.cat, DOC_C.concat(DOC_B), { pre: 'du' })) +
        '<div class="card ' + (tiene.length ? 'ok' : 'warn') + ' doc-need"><div class="row between">' + (tiene.length ? chip(tiene.length === 1 ? '1 archivo' : tiene.length + ' archivos', 'ok') : chip('Falta', 'miss')) +
        '<span class="tiny muted">' + esc(cl ? fullName(cl) : 'Expediente') + '</span></div><h3>' + esc(docLabel(st.cat)) + '</h3><p>' + esc(inf[0]) + '</p><p class="small muted">' + esc(inf[1]) + '</p></div>' +
        (tiene.length ? '<div class="thumbs">' + tiene.map(x => thumb(x, 'verDoc', 'data-cid="' + esc(d.cid) + '" data-doc="' + esc(x.id) + '"')).join('') + '</div>' : '') +
        (S.assets && canW()
          ? '<button type="button" class="btn" style="min-height:72px;font-size:19px" data-act="docPick" data-cap="1">' + ic('camera', 'l') + 'TOMAR FOTOGRAFÍA</button>' +
            '<button type="button" class="btn ghost" style="min-height:72px;font-size:19px" data-act="docPick">' + ic('file', 'l') + 'SELECCIONAR ARCHIVO</button>' +
            '<div class="muted small center">La foto se sube a Supabase y solo entonces se marca como lista. Hasta 20 MB. Queda en el expediente de ' + esc(cl ? fullName(cl) : 'este cliente') + '.</div>'
          : (S.assets ? '<div class="banner">' + ic('lock') + '<div>Tu usuario es de solo consulta. Un administrador o colaborador puede subir este documento.</div></div>'
            : '<div class="banner">' + ic('lock') + '<div>Recarga la página para poder subir archivos.</div></div>')) +
        '</div>';
    },
    mount: el => {
      const sel = $('#fdu-cat', el);
      if (sel) sel.addEventListener('change', e => { st.cat = e.target.value; paintSheet(topSheet()); });
    },
    pick: async cap => {
      if (st.phase === 'uploading' || st.phase === 'saving') return;
      const files = await pickFiles({ capture: cap, multiple: !cap }); if (!files.length) return;
      st.phase = 'uploading'; st.err = ''; paintSheet(topSheet());
      try {
        const c = cliente(d.cid);
        const add = [];
        for (const f of files) {
          const u = await uploadFile(f, { cid: d.cid, cat: st.cat, label: fullName(c) });
          u.cat = st.cat; u.cid = d.cid; u.id = 'd' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
          add.push(u);
        }
        st.phase = 'saving'; paintSheet(topSheet());
        const fresh = cliente(d.cid);
        await saveClienteDocs(d.cid, (fresh.docs || []).concat(add));
        audit('Documento agregado', fullName(c) + ' · ' + docLabel(st.cat));
        if (d.firma && /^contrato_/.test(st.cat)) { await S.db.doc(d.firma).update({ firma: { estado: 'firmado', ts: Date.now(), uid: S.me.id || '' } }); audit('Contrato marcado como firmado', fullName(c)); }
        st.last = add; st.phase = 'ok';
        toast('Documento subido con éxito', 'ok');
        paintSheet(topSheet());
      } catch (e) {
        st.phase = 'err'; st.err = errMsg(e); paintSheet(topSheet());
        toast(st.err, 'bad');
      }
    }
  });
};
A.docPick = d => { const sh = topSheet(); if (sh && sh.pick) sh.pick(d.cap === '1'); };
A.docUpMore = () => { const sh = topSheet(); if (!sh || !sh.st) return; sh.st.phase = 'idle'; sh.st.last = []; sh.st.err = ''; paintSheet(sh); };
A.docUpNext = () => { const sh = topSheet(); if (!sh || !sh.st) return; const n = DOC_NEXT[sh.st.cat]; if (n) sh.st.cat = n; sh.st.phase = 'idle'; sh.st.last = []; sh.st.err = ''; paintSheet(sh); };
A.verDoc = d => {
  const c = cliente(d.cid), x = c && ownDocs(c).find(k => k.id === d.doc); if (!x) return;
  if (x.cid && x.cid !== c.id) { toast('Ese archivo no pertenece a este cliente.', 'bad'); return; }
  openViewer(x, docLabel(x.cat) + ' · ' + fullName(c), canW() ? async () => {
    await saveClienteDocs(c.id, (cliente(c.id).docs || []).filter(k => k.id !== x.id));
    audit('Documento eliminado', fullName(c) + ' · ' + docLabel(x.cat));
  } : null);
};
A.verComp = d => { const p = S.pagos.find(x => x.id === d.id); if (p && p.comprobante) openViewer(p.comprobante, 'Comprobante ' + (p.folio || '')); };

function openViewer(f, title, onDelete) {
  const st = { z: 1 };
  openSheet({
    wide: true, title: title, bodyCls: 'viewer',
    body: () => f.tipo === 'pdf' ? '<div id="pdfBox" style="padding:12px;color:#fff;text-align:center">Abriendo PDF…</div>' : (f.tipo === 'img' || !f.tipo ? '<img id="vImg" alt="' + esc(title) + '" src="' + blobUrl(esc(f.asset)) + '" style="width:100%">' : '<div class="empty" style="color:#fff;padding:40px 20px"><b>' + esc(f.nombre || title) + '</b><span>Descárgalo para abrirlo en el teléfono o la computadora.</span></div>'),
    foot: () => (f.tipo === 'pdf' || (f.tipo && f.tipo !== 'img') ? '' : '<button type="button" class="btn ghost" data-act="vz" data-d="-1" aria-label="Alejar">' + ic('zout') + '</button><button type="button" class="btn ghost" data-act="vz" data-d="1" aria-label="Acercar">' + ic('zin') + '</button>') +
      (S.downloads ? '<button type="button" class="btn ghost" data-act="vDown">' + ic('download', 's') + 'Descargar</button>' : '') + (onDelete ? '<button type="button" class="btn danger" data-act="vDel" aria-label="Eliminar">' + ic('trash', 's') + '</button>' : ''),
    mount: (el, first) => {
      if (!first) return;
      if (f.tipo === 'pdf') renderPdf(f, $('#pdfBox', el));
      else $('#vImg', el).addEventListener('dblclick', () => topSheet().zoom(st.z > 1 ? -9 : 2));
    },
    zoom: dlt => { st.z = Math.max(1, Math.min(5, dlt === -9 ? 1 : st.z + dlt * 0.75)); const im = $('#vImg', topSheet().el); if (im) im.style.width = (st.z * 100) + '%'; },
    down: () => downloadAsset(f, (title || 'documento').replace(/[^\wáéíóúñ]+/gi, '_')),
    del: async () => { if (!await confirmBox('Eliminar archivo', 'Se borrará del expediente. No se puede deshacer.', 'Eliminar', true)) return; await onDelete(); if (S.assets) S.assets.delete(f.asset).catch(() => {}); closeSheet(); toast('Archivo eliminado', 'ok'); }
  });
}
A.vz = d => topSheet().zoom(+d.d);
A.vDown = () => topSheet().down();
A.vDel = () => topSheet().del();

/* ---------- PAGOS Y ESTADO DE CUENTA (pestañas) ---------- */
EXP.pagos = c => {
  const ps = S.pagos.filter(p => p.clienteId === c.id), cs = contratosDe(c.id);
  return (canW() && cs.length ? '<button type="button" class="btn" data-act="pago" data-c="' + cs[0].id + '">' + ic('dollar') + 'REGISTRAR PAGO</button>' : '') +
    (ps.length ? ps.map(pagoRow).join('') : '<div class="card">' + emptyBox('Sin pagos registrados', 'Aquí quedará cada pago con su recibo.') + '</div>');
};
const CH_ST = { pagado: ['Pagado', 'ok'], vencido: ['Vencido', 'bad'], hoy: ['Vence hoy', 'warn'], parcial: ['Abono parcial', 'warn'], pendiente: ['Pendiente', ''] };
EXP.cuenta = c => {
  const cs = contratosDe(c.id);
  if (!cs.length) return '<div class="card">' + emptyBox('Sin estado de cuenta', 'Se genera en automático al registrar la venta de un lote.') + '</div>';
  return cs.map(k => {
    const a = S.acc[k.id], cur = k.moneda, nx = a.next;
    let list = a.charges;
    if (!S.ui.schedAll) { const i = Math.max(0, list.findIndex(x => x.pendiente > 0)); list = list.slice(Math.max(0, i - 1), i + 6); }
    return '<div class="card"><div class="row between"><h3>' + esc(lotLabel(lot(k.loteId))) + '</h3><span class="bigpct">' + a.pct + '%</span></div>' +
      '<div class="progress" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + a.pct + '" aria-label="Avance de pago"><i style="width:' + a.pct + '%"></i></div>' +
      kv([['Precio total del lote', money(a.precio, cur)], ['− Enganche pagado', a.pagadoEng > 0 ? money(a.pagadoEng, cur) : ''], ['− Mensualidades pagadas', a.pagadoMens > 0 ? money(a.pagadoMens, cur) : ''], ['− Anualidades y extras pagados', a.pagadoExtra > 0 ? money(a.pagadoExtra, cur) : ''], ['− Otros pagos al lote', a.pagadoOtro > 0 ? money(a.pagadoOtro, cur) : ''], ['Total abonado', money(a.pagado, cur)],
        ['Saldo pendiente del lote', '<span class="nowrap" style="font-size:19px">' + money(a.saldoLote != null ? a.saldoLote : a.saldo, cur) + '</span>', 1],
        ['Intereses por atraso', a.interes > 0 ? '<span style="color:var(--bad)">' + money(a.interes, cur) + '</span>' : '', 1],
        ['Pagos adelantados', a.montoAdelantado > 0 && !a.liquidado ? '<span style="color:var(--ok)">' + (a.adelantadas ? a.adelantadas + (a.adelantadas === 1 ? ' pago · ' : ' pagos · ') : '') + money(a.montoAdelantado, cur) + '</span>' : '', 1],
        ['Mensualidades pagadas', a.nMens ? a.pagadas + ' de ' + a.nMens : ''], ['Mensualidades pendientes', a.nMens ? String(a.pendientes) : ''], ['Mensualidades vencidas', a.nMens ? (a.vencidas ? '<span style="color:var(--bad)">' + a.vencidas + ' · ' + money(a.montoVencido, cur) + '</span>' : '0') : '', 1],
        ['Próximo pago', nx ? money(nx.pendiente, cur) : 'Liquidado'], ['Fecha de vencimiento', nx ? L.fdate(nx.due, true) : ''], ['Día asignado', k.tipo !== 'contado' ? DIA_TXT[k.diaPago] : '']]) +
      '<button type="button" class="btn ghost" data-act="edoPdf" data-id="' + esc(k.id) + '">' + ic('download', 's') + 'DESCARGAR ESTADO DE CUENTA PDF</button></div>' +
      '<div class="card"><div class="row between"><h3>Calendario de pagos</h3><button type="button" class="link" data-act="schedAll">' + (S.ui.schedAll ? 'Ver menos' : 'Ver completo (' + a.charges.length + ')') + '</button></div><div class="muted small" style="margin:0 2px 8px">El saldo del lote se va restando con cada pago: enganche, mensualidades y anualidades.</div><div class="sched">' +
      list.map(x => { const s = CH_ST[x.estado], d = L.parse(x.due); return '<div class="li"><div class="d">' + d.getDate() + '<small>' + L.MES[d.getMonth()].slice(0, 3) + ' ' + String(d.getFullYear()).slice(2) + '</small></div><div class="grow"><div><b>' + esc(x.label) + '</b></div><div class="small muted">' + money(x.monto, cur) + (x.pagado > 0 && x.pendiente > 0 ? ' · faltan ' + money(x.pendiente) : '') + '</div>' + (x.tipo === 'interes' && isAdmin() && k.estado !== 'cancelado' ? '<button type="button" class="link" data-act="moraQuitar" data-k="' + esc(k.id) + '" data-ref="' + esc(x.ref) + '">Quitar interés (acuerdo)</button>' : '') + '</div><div class="saldo"><b>' + money(x.saldoLote, cur) + '</b><small>saldo lote</small></div>' + chip(s[0], s[1]) + '</div>'; }).join('') + '</div>' +
      (a.moraQuitados.length ? '<div class="small muted" style="margin-top:10px"><b>Intereses quitados por acuerdo</b>' + a.moraQuitados.map(x => '<div class="row between"><span>' + esc(x.label) + ' · ' + money(x.monto, cur) + '</span>' + (isAdmin() ? '<button type="button" class="link" data-act="moraPoner" data-k="' + esc(k.id) + '" data-ref="' + esc(x.ref) + '">Volver a cobrar</button>' : '') + '</div>').join('') + '</div>' : '') + '</div>';
  }).join('');
};
A.schedAll = () => { S.ui.schedAll = !S.ui.schedAll; paintSheet(topSheet()); };

/* ---------- DETALLE DE UN PAGO ---------- */
A.verPago = d => openSheet({
  live: true, title: 'Recibo de pago',
  body: () => {
    const p = S.pagos.find(x => x.id === d.id); if (!p) return emptyBox('Pago no encontrado', '');
    const k = contrato(p.contratoId), cl = cliente(p.clienteId), l = k ? lot(k.loteId) : null, cur = k ? k.moneda : '';
    const st = p.estado === 'confirmado' ? chip('Confirmado', 'ok') : p.estado === 'pendiente' ? chip('Por validar', 'warn') : chip('Anulado', 'bad');
    const conv = p.monedaRecibida !== cur;
    let h = '<div class="card center" style="align-items:center"><div class="muted small">Folio ' + esc(p.folio) + '</div><div class="num" style="font-size:32px;color:var(--navy)">' + money(p.montoRecibido, p.monedaRecibida) + '</div>' + (conv ? '<div class="muted">Se aplican ' + money(p.montoAplicado, cur) + ' al tipo de cambio ' + money(p.tipoCambio) + '</div>' : '') + st + '</div>';
    h += '<div class="card">' + kv([['Cliente', fullName(cl)], ['Lote', lotLabel(l)], ['Fecha', L.fdate(p.fecha)], ['Concepto', p.concepto], ['Método de pago', p.metodo], ['Referencia', p.referencia], ['Saldo anterior', money(p.saldoAnterior, cur)], ['Saldo actualizado', money(p.saldoNuevo, cur)], ['Recibió el dinero', p.recibio], ['Capturó en el sistema', userName(p.uid)], ['Observaciones', p.observaciones], ['Motivo de anulación', p.motivoAnulacion]]) + '</div>';
    if (p.comprobante) h += '<div class="card"><h3>Comprobante</h3><div class="thumbs">' + thumb(p.comprobante, 'verComp', 'data-id="' + esc(p.id) + '"') + '</div></div>';
    if (p.estado !== 'anulado') h += '<button type="button" class="btn" data-act="reciboPdf" data-id="' + esc(p.id) + '">' + ic('download') + 'DESCARGAR RECIBO</button>' + waBtn(cl, msgPago(p), 'COMPARTIR POR WHATSAPP', '');
    if ((p.cambios || []).length) h += '<div class="card"><h3>Correcciones</h3><div class="sched">' + p.cambios.map(x => '<div class="li"><div class="grow"><b>Antes: ' + money(x.antes.montoRecibido, x.antes.monedaRecibida) + '</b> · ' + esc(x.antes.concepto || '') + ' · ' + esc(x.antes.metodo || '') + '<div class="small muted">' + esc(x.motivo || 'Sin motivo anotado') + '</div><div class="tiny muted">' + L.fdate(dayOf(x.ts), true) + ' ' + hhmm(x.ts) + ' · ' + esc(userName(x.uid)) + '</div></div></div>').join('') + '</div></div>';
    if (pagoEditable(p)) h += '<button type="button" class="btn ghost" data-act="pagoEditar" data-id="' + esc(p.id) + '">' + ic('edit', 's') + 'Corregir este pago</button>';
    if (isAdmin() && p.estado === 'pendiente') h += '<button type="button" class="btn ok" data-act="pagoValidar" data-id="' + esc(p.id) + '">' + ic('check') + 'Recibí el dinero: confirmar pago</button>';
    if (isAdmin() && p.estado !== 'anulado') h += '<button type="button" class="btn danger" data-act="pagoAnular" data-id="' + esc(p.id) + '">Anular este pago</button><div class="muted tiny center">Para corregir un pago, anúlalo y captúralo de nuevo. Todo queda en el historial.</div>';
    return h;
  }
});
/* Mantiene contrato y lote al día: liquidado cuando el saldo llega a cero, y de regreso si se anula un pago. */
async function syncContrato(k, pagosList) {
  const a = L.account(k, pagosList);
  if (a.liquidado && k.estado !== 'liquidado') { await col('contratos').doc(k.id).update({ estado: 'liquidado', fechaLiquidacion: L.today() }); await saveLot(k.loteId, { estado: 'liquidado' }); }
  else if (!a.liquidado && k.estado === 'liquidado') { await col('contratos').doc(k.id).update({ estado: 'activo', fechaLiquidacion: null }); await saveLot(k.loteId, { estado: 'vendido' }); }
  return a;
}
A.pagoValidar = async d => {
  const p = S.pagos.find(x => x.id === d.id), k = p && contrato(p.contratoId); if (!k) return;
  const antes = S.acc[k.id].saldo, nuevo = L.r2(Math.max(0, antes - p.montoAplicado));
  await col('pagos').doc(p.id).update({ estado: 'confirmado', validadoPor: S.me.id || '', validadoTs: Date.now(), saldoAnterior: antes, saldoNuevo: nuevo });
  await syncContrato(k, (S.pagosBy[k.id] || []).filter(x => x.id !== p.id).concat([Object.assign({}, p, { estado: 'confirmado' })]));
  audit('Pago confirmado', p.folio + ' · ' + money(p.montoRecibido, p.monedaRecibida) + ' · capturó ' + userName(p.uid)); if (!d.quiet) toast('Pago confirmado', 'ok');
};
A.pagoAnular = async d => {
  const p = S.pagos.find(x => x.id === d.id), k = p && contrato(p.contratoId); if (!p) return;
  if (!await confirmBox('Anular pago', 'El saldo del cliente volverá a subir ' + money(p.montoAplicado, k ? k.moneda : '') + '. El movimiento queda en el historial.', 'Anular pago', true)) return;
  await col('pagos').doc(p.id).update({ estado: 'anulado', anuladoPor: S.me.id || '', anuladoTs: Date.now(), motivoAnulacion: 'Anulado por el administrador el ' + L.fdate(L.today(), true) });
  if (k) await syncContrato(k, (S.pagosBy[k.id] || []).filter(x => x.id !== p.id));
  audit('Pago anulado', p.folio + ' · ' + money(p.montoRecibido, p.monedaRecibida) + ' · ' + fullName(cliente(p.clienteId))); toast('Pago anulado', 'ok');
};

/* ---------- TIPO DE CAMBIO ---------- */
A.tc = () => openSheet({
  live: true, title: 'Tipo de cambio del día',
  body: () => {
    const t = tcHoy(), today = L.today();
    let h = '<div class="card center" style="align-items:center">' + (t ? '<div class="muted">1 USD =</div><div class="num" style="font-size:40px;color:var(--navy)">' + money(t.valor, 'MXN') + '</div><div class="muted small">Actualizado el ' + L.fdate(t.fecha, true) + ' por ' + esc(userName(t.uid)) + '</div>' + (t.fecha === today ? chip('Vigente hoy', 'ok') : chip('Sin actualizar hoy', 'warn')) : '<b>Todavía no registras el dólar</b><div class="muted">Captura cuántos pesos vale un dólar hoy.</div>') + '</div>';
    h += '<div class="banner warn">' + ic('dollar') + '<div><b>Actualízalo cada día.</b> Hay días alto y días bajo. Si el cliente paga en pesos un lote en dólares, se convierte con el tipo de cambio del día del pago. Ese valor queda guardado en el pago y no cambia si mañana el dólar sube o baja.</div></div>';
    if (isAdmin()) h += '<form id="tcForm" data-form="tc" class="stack">' + fnum('¿A cuánto está el dólar hoy? (pesos por 1 USD)', 'valor', t ? t.valor : '', { cls: 'big', req: 1, ph: '18.50', pre: 'tc', hint: 'Ejemplo: si el dólar está a 18.50 pesos, escribe 18.50.' }) + '<button type="submit" class="btn ok">' + ic('refresh') + 'ACTUALIZAR DÓLAR DE HOY</button></form>';
    else h += '<div class="banner">' + ic('lock') + '<div>Solo el administrador actualiza el tipo de cambio del día.</div></div>';
    if (S.tcs.length) h += '<div class="card"><h3>Historial</h3><div class="sched">' + S.tcs.slice(0, 40).map(x => '<div class="li"><div class="grow"><b>' + money(x.valor, 'MXN') + '</b><div class="small muted">' + L.fdate(x.fecha, true) + ' · ' + esc(userName(x.uid)) + (x.fecha === today ? ' · hoy' : '') + '</div></div></div>').join('') + '</div></div>';
    return h;
  }
});
F.tc = async (f, form) => {
  if (!isAdmin()) throw fail('Solo el administrador actualiza el dólar.');
  const v = L.num(f.valor); if (!(v > 0) || v > 1000) throw fail('Escribe un tipo de cambio válido, por ejemplo 18.50.');
  const row = { valor: Math.round(v * 10000) / 10000, fecha: L.today(), ts: Date.now(), uid: S.me.id || '' };
  const ref = await col('tc').add(row);
  localAdd('tcs', Object.assign({ id: ref.id }, row));
  S.tcs = [Object.assign({ id: ref.id }, row)].concat(S.tcs.filter(x => x.id !== ref.id)).sort((a, b) => (b.ts || 0) - (a.ts || 0));
  audit('Dólar actualizado', '1 USD = ' + money(v, 'MXN'));
  if (document.activeElement) document.activeElement.blur();
  toast('Dólar del día actualizado: 1 USD = ' + money(v, 'MXN'), 'ok');
  paintSheet(topSheet());
};

/* ---------- PROSPECTOS ---------- */
const PROS = { nuevo: ['Nuevo', 'info'], contactado: ['Contactado', ''], interesado: ['Interesado', 'warn'], visito: ['Visitó el desarrollo', 'warn'], apartado: ['Apartado', 'warn'], compro: ['Compró', 'ok'], no: ['No interesado', 'bad'] };
A.prospectos = () => openSheet({
  live: true, wide: true, title: 'Prospectos y apartados',
  body: () => {
    const today = L.today();
    let h = canW() ? '<button type="button" class="btn" data-act="prosForm">' + ic('plus') + 'Nuevo prospecto</button>' : '';
    if (!S.prospectos.length) return h + '<div class="card">' + emptyBox('Sin prospectos', 'Registra a las personas interesadas que todavía no compran y dales seguimiento.') + '</div>';
    return h + S.prospectos.map(p => {
      const e = PROS[p.estado] || PROS.nuevo, l = p.loteId ? lot(p.loteId) : null, toca = p.seguimiento && p.seguimiento <= today && p.estado !== 'compro' && p.estado !== 'no';
      return '<button type="button" class="card tap ' + (toca ? 'warn' : '') + '" data-act="prosForm" data-id="' + esc(p.id) + '"><div class="row top between"><div class="grow"><h3>' + esc(p.nombre) + '</h3><div class="muted small">' + esc([p.telefono, l ? lotLabel(l) : ''].filter(Boolean).join(' · ') || 'Sin teléfono') + '</div></div>' + chip(e[0], e[1]) + '</div>' + (p.seguimiento ? '<div class="small ' + (toca ? '' : 'muted') + '">' + (toca ? '<b>Toca dar seguimiento</b> · ' : 'Próximo seguimiento: ') + L.fdate(p.seguimiento, true) + '</div>' : '') + '</button>';
    }).join('');
  }
});

/* ---------- HISTORIAL ---------- */
A.historial = () => openSheet({
  live: true, title: 'Historial de cambios',
  body: () => S.audit.length ? '<div class="card"><div class="sched">' + S.audit.map(x => { const d = new Date(x.ts || 0); return '<div class="li"><div class="grow"><b>' + esc(x.accion) + '</b><div class="small muted">' + esc(x.detalle || '') + '</div><div class="tiny muted">' + L.fdate(L.iso(d), true) + ' ' + L.p2(d.getHours()) + ':' + L.p2(d.getMinutes()) + ' · ' + esc(userName(x.uid)) + '</div></div></div>'; }).join('') + '</div></div>' : '<div class="card">' + emptyBox('Sin movimientos', 'Aquí se anota quién registra ventas, pagos, correcciones y cambios de configuración.') + '</div>'
});

/* ---------- CONFIGURACIÓN ---------- */
A.config = () => {
  const st = { mz: clean(S.cfg.manzanas) };
  const ro = !isAdmin();
  openSheet({
    wide: true, title: 'Configuración', st: st,
    body: () => {
      const c = S.cfg, total = st.mz.reduce((s, m) => s + (parseInt(m.lotes, 10) || 0), 0);
      let h = ro ? '<div class="banner">' + ic('lock') + '<div>Solo el administrador puede cambiar la configuración.</div></div>' : '';
      if (!ro) h += '<div class="card stack"><h3>Respaldo completo</h3><div class="small muted">Un ZIP con los clientes, contratos, pagos y todas las fotos y documentos que están en Supabase, más el código publicado de la app. Vuelve a pedir tu contraseña de administrador.</div><button type="button" class="btn" data-act="respaldo">' + ic('download') + 'Crear respaldo</button></div>';
      h += '<form id="cfgForm" data-form="config" class="stack l"><fieldset' + (ro ? ' disabled' : '') + '><legend>Desarrollo</legend>' + fld('Nombre del desarrollo', 'nombre', c.nombre, { req: 1, pre: 'cf', max: 60 }) + fld('Ubicación', 'ubicacion', c.ubicacion, { pre: 'cf' }) +
        '<div class="grid2 wrap">' + fld('Teléfono de contacto', 'telefono', c.telefono, { type: 'tel', pre: 'cf' }) + fld('Correo de contacto', 'correo', c.correo, { type: 'email', pre: 'cf' }) + '</div>' +
        '<div class="row"><span class="brand-mark" style="border:1px solid var(--line);width:56px;height:56px">' + (c.logo ? '<img alt="Logotipo" src="' + blobUrl(esc(c.logo)) + '">' : ic('grid')) + '</span>' + (S.assets && !ro ? '<button type="button" class="btn sm soft" data-act="logoUp">' + ic('upload', 's') + (c.logo ? 'Cambiar logotipo' : 'Subir logotipo') + '</button>' : '') + '</div></fieldset>';
      h += '<fieldset' + (ro ? ' disabled' : '') + '><legend>Manzanas y lotes · total <span id="mzTotal">' + total + '</span> lotes</legend>' +
        st.mz.map((m, i) => '<div class="row"><label class="f grow" for="fcf-mzn' + i + '"><span>Nombre</span><input id="fcf-mzn' + i + '" name="mzn' + i + '" value="' + esc(m.nombre) + '" maxlength="30"></label><label class="f" style="width:104px" for="fcf-mzl' + i + '"><span>Lotes</span><input id="fcf-mzl' + i + '" name="mzl' + i + '" type="number" inputmode="numeric" min="0" max="200" value="' + esc(m.lotes) + '" data-mzl="1"></label></div>').join('') +
        (ro ? '' : '<button type="button" class="btn sm ghost" data-act="mzAdd">' + ic('plus', 's') + 'Agregar manzana</button>') + '<div class="muted small">Los precios y medidas de cada lote se editan desde el inventario, tocando el lote.</div></fieldset>';
      h += '<fieldset' + (ro ? ' disabled' : '') + '><legend>Cobranza y recibos</legend>' + fseg('Moneda principal', 'monedaPrincipal', c.monedaPrincipal, [['USD', 'Dólares (USD)'], ['MXN', 'Pesos (MXN)']], { pre: 'cf' }) +
        fld('Lada de país para WhatsApp', 'lada', c.lada, { mode: 'numeric', pre: 'cf', hint: 'México 52, Estados Unidos 1. Se antepone a números de 10 dígitos.', max: 4 }) + farea('Texto al pie de los recibos', 'leyendaRecibo', c.leyendaRecibo, { pre: 'cf' }) +
        '<div class="grid2 wrap">' + fnum('Interés por atraso (% de la mensualidad)', 'moraPct', c.mora.pct, { pre: 'cf', hint: '0 = no cobrar interés.' }) + fnum('Días de atraso para aplicarlo', 'moraDias', c.mora.dias, { pre: 'cf' }) + '</div>' + fld('Aplica a vencimientos desde', 'moraDesde', c.mora.desde, { type: 'date', pre: 'cf', hint: 'Los vencimientos anteriores a esta fecha no generan interés.' }) +
        '<div class="banner">' + ic('shield') + '<div><b>Confirmación de pagos.</b> Todo pago que capture un colaborador queda por confirmar y no cambia saldos ni finanzas hasta que el administrador lo confirme en el corte del día.</div></div>' +
        '<div class="card stack"><h3>Quién puede recibir pagos</h3><div class="small muted">' + (cobradores().length ? cobradores().map(n => esc(n)).join(' · ') : 'Todavía no hay nombres.') + '</div><div class="hint">Esas personas salen en «¿Quién recibió el dinero?» al capturar un pago o apartado, y firman el recibo.</div>' + (ro ? '' : '<button type="button" class="btn sm soft" data-act="cobradores">' + ic('userplus', 's') + 'Agregar o quitar nombres</button>') + '</div>' +
        '<div class="muted small">Financiamientos: sin intereses ni recargos. Vencimientos los días 1 o 15, o ambos si se pacta quincenal.</div></fieldset></form>';
      h += '<div class="card"><h3>Usuarios autorizados</h3><div class="small">Tu sesión: <b>' + esc(S.me.name || 'Sin nombre') + '</b> · ' + esc(roleLabel()) + '</div><div class="small muted">Roles: <b>admin</b> (finanzas, cancelar/liberar lotes y contratos, configuración y cuentas), <b>colaborador</b> (opera clientes, lotes, apartados, ventas y pagos; sin finanzas ni cancelaciones), <b>asesor</b> (solo ve lo suyo).</div>' + (window.claude && window.claude.signOut ? '<button type="button" class="btn sm ghost" data-act="logout" style="margin-top:10px">Cerrar sesión</button>' : '') + '</div>';
      h += '<div class="banner warn">' + ic('shield') + '<div><b>Datos personales.</b> Aquí se guardan identificaciones y contratos. No compartas esta página con enlace público; da acceso solo a quien deba verlos y avisa a tus clientes para qué usas sus datos (aviso de privacidad).</div></div>';
      return h;
    },
    foot: () => ro ? '' : '<button type="submit" form="cfgForm" class="btn">Guardar configuración</button>',
    mount: el => { el.addEventListener('input', e => { if (e.target.dataset.mzl) { let t = 0; el.querySelectorAll('[data-mzl]').forEach(i => { t += parseInt(i.value, 10) || 0; }); $('#mzTotal', el).textContent = t; } }); },
    read: () => { const el = topSheet().el; st.mz.forEach((m, i) => { m.nombre = $('#fcf-mzn' + i, el).value.trim() || m.nombre; m.lotes = parseInt($('#fcf-mzl' + i, el).value, 10) || 0; }); }
  });
};
A.mzAdd = () => {
  const sh = topSheet(); sh.read();
  let n = sh.st.mz.length + 1; while (sh.st.mz.some(m => m.id === 'm' + n)) n++;
  sh.st.mz.push({ id: 'm' + n, nombre: 'Manzana ' + (sh.st.mz.length + 1), lotes: 0 }); paintSheet(sh);
};
A.logoUp = async () => { const fs = await pickFiles({ accept: 'image/*' }); if (!fs.length) return; const u = await uploadFile(fs[0], { scope: 'cfg', cat: 'logo', label: 'logo' }); await saveCfg({ logo: u.asset }); toast('Logotipo guardado', 'ok'); paintSheet(topSheet()); };
F.config = async f => {
  const sh = topSheet(); sh.read();
  const mz = sh.st.mz.map(m => ({ id: m.id, nombre: m.nombre, lotes: Math.max(0, Math.min(200, m.lotes)) }));
  for (const m of mz) {
    let used = 0;
    Object.keys(S.lotDocs).forEach(id => { if (id.lastIndexOf(m.id + '-', 0) !== 0) return; const d = S.lotDocs[id], n = parseInt(id.slice(m.id.length + 1), 10); if ((d.contratoId || (d.estado && d.estado !== 'disponible')) && n > used) used = n; });
    if (m.lotes < used) throw fail(m.nombre + ' tiene ocupado el lote ' + L.p2(used) + '; no puede tener menos de ' + used + ' lotes.');
  }
  if (!f.nombre) throw fail('Escribe el nombre del desarrollo.');
  await saveCfg({ nombre: f.nombre, ubicacion: f.ubicacion, telefono: f.telefono, correo: f.correo, monedaPrincipal: f.monedaPrincipal === 'MXN' ? 'MXN' : 'USD', lada: (f.lada || '52').replace(/\D/g, '') || '52', leyendaRecibo: f.leyendaRecibo, validarPagos: true, manzanas: mz, mora: { pct: Math.max(0, L.num(f.moraPct)), dias: Math.max(0, parseInt(f.moraDias, 10) || 0), desde: f.moraDesde || '' } });
  audit('Configuración actualizada', mz.map(m => m.nombre + ': ' + m.lotes).join(', ')); closeSheet(); toast('Configuración guardada', 'ok');
};

/* Personas que pueden aparecer en «¿Quién recibió el dinero?» (solo admin). */
A.cobradores = () => {
  if (!isAdmin()) { toast('Solo el administrador agrega quién puede recibir pagos.', 'bad'); return; }
  openSheet({
    live: true, title: 'Quién puede recibir pagos',
    body: () => {
      const list = cobradores();
      let h = '<div class="muted small" style="margin-bottom:12px">Agrega los nombres o cuentas que pueden recibir dinero. Al capturar un pago o apartado se elige uno; ese nombre sale en el recibo para firmar. Quién registró el movimiento queda con la sesión que capturó.</div>';
      h += '<form id="cobForm" data-form="cobrador" class="card stack">' + fld('Nombre de quien puede recibir', 'nombre', '', { req: 1, pre: 'cb', max: 40, ph: 'Ej. María López / Caja oficina' }) + '<button type="submit" class="btn sm ok">' + ic('plus', 's') + 'Agregar</button></form>';
      if (list.length) h += '<div class="stack" style="margin-top:12px">' + list.map(n => '<div class="card row between"><b>' + esc(n) + '</b><button type="button" class="btn sm ghost" data-act="cobDel" data-n="' + esc(n) + '" aria-label="Quitar ' + esc(n) + '">' + ic('trash', 's') + '</button></div>').join('') + '</div>';
      else h += '<div class="card" style="margin-top:12px">' + emptyBox('Sin nombres', 'Mientras no agregues ninguno, el pago se puede guardar sin elegir quién recibió.') + '</div>';
      return h;
    }
  });
};
F.cobrador = async f => {
  if (!isAdmin()) throw fail('Solo el administrador agrega quién puede recibir pagos.');
  const nombre = String(f.nombre || '').trim().slice(0, 40);
  if (!nombre) throw fail('Escribe un nombre.');
  const list = cobradores().slice();
  if (list.some(n => n.toLowerCase() === nombre.toLowerCase())) throw fail('Ese nombre ya está en la lista.');
  if (list.length >= 20) throw fail('Ya hay 20 nombres. Quita uno para agregar otro.');
  list.push(nombre);
  await saveCfg({ cobradores: list });
  audit('Cobrador agregado', nombre);
  toast('Agregado: ' + nombre, 'ok');
};
A.cobDel = async d => {
  if (!isAdmin()) throw fail('Solo el administrador quita nombres.');
  const nombre = String(d.n || '').trim();
  if (!nombre) return;
  if (!await confirmBox('Quitar de la lista', '¿Quitar a «' + nombre + '»? Los recibos ya guardados con ese nombre no cambian.', 'Quitar', true)) return;
  const list = cobradores().filter(n => n !== nombre);
  await saveCfg({ cobradores: list });
  audit('Cobrador quitado', nombre);
  toast('Quitado de la lista', 'ok');
};

/* Interés por atraso: el administrador lo puede quitar cuando se llega a un acuerdo (queda en el historial) */
async function moraSet(d, quitar) {
  const k = contrato(d.k); if (!k || !isAdmin()) return;
  const a = S.acc[k.id], x = (quitar ? a.charges : a.moraQuitados).find(c => c.ref === d.ref && c.tipo === 'interes'); if (!x) return;
  if (!await confirmBox(quitar ? 'Quitar interés' : 'Volver a cobrar interés', x.label + ' por ' + money(x.monto, k.moneda) + (quitar ? '. Ya no se cobrará; queda anotado en el historial.' : '. Se sumará de nuevo al saldo.'), quitar ? 'Quitar interés' : 'Volver a cobrar', quitar)) return;
  const q = Object.assign({}, k.moraQuitada || {}); if (quitar) q[d.ref] = { ts: Date.now(), uid: S.me.id || '' }; else delete q[d.ref];
  await col('contratos').doc(k.id).update({ moraQuitada: q });
  audit(quitar ? 'Interés por atraso quitado' : 'Interés por atraso restablecido', fullName(cliente(k.clienteId)) + ' · ' + x.label + ' · ' + money(x.monto, k.moneda)); toast(quitar ? 'Interés quitado' : 'Interés restablecido', 'ok');
}
A.moraQuitar = d => moraSet(d, true);
A.moraPoner = d => moraSet(d, false);
