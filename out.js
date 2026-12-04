/* VILLA LAS FLORES — salidas: WhatsApp, recibos y estados de cuenta en PDF, reportes en Excel y PDF. */
'use strict';
const LIBS = {
  pdf: 'https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js',
  xlsx: 'https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js',
  pdfjs: 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js',
  pdfjsw: 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js',
  zip: 'https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js'
};
const _libs = {};
function loadScript(url) {
  return _libs[url] || (_libs[url] = new Promise((res, rej) => {
    const s = document.createElement('script'); s.src = url; s.onload = res;
    s.onerror = () => { delete _libs[url]; rej(fail('No se pudo cargar la herramienta. Revisa tu conexión e inténtalo de nuevo.')); };
    document.head.appendChild(s);
  }));
}

/* ---------- WhatsApp: abre el mensaje listo; nunca se envía solo ---------- */
function waNumber(c) { let n = String((c && (c.whatsapp || c.telefono)) || '').replace(/\D/g, ''); if (!n) return ''; if (n.length === 10) n = ((c && c.lada) || S.cfg.lada || '52') + n; return n; }
function waBtn(c, text, label, cls) {
  const n = waNumber(c);
  return n ? '<a class="btn wa ' + (cls || '') + '" href="https://wa.me/' + n + '?text=' + encodeURIComponent(text) + '" target="_blank" rel="noopener">' + ic('chat', 's') + label + '</a>'
    : '<button type="button" class="btn ghost ' + (cls || '') + '" data-act="nowa">' + ic('chat', 's') + label + '</button>';
}
function msgRecordatorio(r) {
  const n = firstName(r.cl), lote = lotLong(r.lt), m = money(r.monto, r.c.moneda), w = cargoWord(r.x, r.c), firma = ' ' + S.cfg.nombre + '.';
  if (r.tipo === 'vencido') return 'Hola, ' + n + '. Le informamos que ' + (r.n > 1 ? 'tiene ' + r.n + ' pagos vencidos' : w + ' está vencido') + ' del ' + lote + ', desde el ' + L.fdayMonth(r.due) + ', con un importe pendiente de ' + m + '. Le agradeceremos ponerse al corriente o comunicarse con nosotros.' + firma;
  if (r.tipo === 'hoy') return 'Hola, ' + n + '. Le recordamos que hoy vence ' + w + ' correspondiente al ' + lote + ', por un importe de ' + m + '. Muchas gracias por su puntualidad.' + firma;
  return 'Hola, ' + n + '. Le recordamos que ' + w + ' correspondiente al ' + lote + ', tiene vencimiento el próximo ' + L.fdayMonth(r.due) + ', por un importe de ' + m + '. Muchas gracias por su puntualidad.' + firma;
}
function msgPago(p) {
  const k = contrato(p.contratoId), cl = cliente(p.clienteId), cur = k ? k.moneda : p.monedaContrato;
  return 'Hola, ' + firstName(cl) + '. Confirmamos que recibimos su pago de ' + money(p.montoRecibido, p.monedaRecibida) + (p.tipoCambio ? ' (equivalente a ' + money(p.montoAplicado, cur) + ' al tipo de cambio ' + money(p.tipoCambio) + ')' : '') + ' el ' + L.fdate(p.fecha) + ', por concepto de ' + String(p.concepto || 'pago').toLowerCase() + ' del ' + lotLong(k ? lot(k.loteId) : null) + '. Folio ' + p.folio + '. Saldo pendiente: ' + money(p.saldoNuevo, cur) + '. Muchas gracias. ' + S.cfg.nombre + '.';
}

/* ---------- descargas ---------- */
const slug = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^A-Za-z0-9]+/g, '_').replace(/^_|_$/g, '').slice(0, 60) || 'archivo';
async function saveFile(filename, data) {
  if (!S.downloads) { toast('Las descargas no están disponibles en esta vista.', 'bad'); return false; }
  try { await S.downloads.save({ filename: filename, data: data }); return true; }
  catch (e) { if (e && e.code === 'declined') return false; toast(e && e.code === 'rate_limited' ? 'Espera un momento e inténtalo de nuevo.' : 'No se pudo descargar el archivo.', 'bad'); return false; }
}
async function downloadAsset(f, name) {
  const r = await fetch(blobUrl(f.asset)); if (!r.ok) throw fail('No se encontró el archivo.');
  const fromName = /\.([a-z0-9]+)$/i.exec(String(f.nombre || ''));
  const ext = f.tipo === 'pdf' ? '.pdf' : f.tipo === 'doc' ? '.docx' : f.tipo === 'xls' ? '.xlsx' : f.tipo === 'img' ? '.jpg' : (fromName ? '.' + fromName[1].toLowerCase() : '');
  await saveFile(slug(name) + ext, await r.blob());
}
async function renderPdf(f, box) {
  try {
    await loadScript(LIBS.pdfjs);
    const lib = window.pdfjsLib; lib.GlobalWorkerOptions.workerSrc = LIBS.pdfjsw;
    const buf = await (await fetch(blobUrl(f.asset))).arrayBuffer();
    const pdf = await lib.getDocument({ data: buf }).promise;
    box.innerHTML = '';
    for (let i = 1; i <= Math.min(pdf.numPages, 40); i++) {
      const page = await pdf.getPage(i), vp = page.getViewport({ scale: 1.7 }), cv = document.createElement('canvas');
      cv.width = vp.width; cv.height = vp.height; cv.style.width = '100%'; cv.style.marginBottom = '8px';
      box.appendChild(cv); await page.render({ canvasContext: cv.getContext('2d'), viewport: vp }).promise;
    }
  } catch (e) { console.error(e); box.textContent = 'No se pudo mostrar el PDF aquí. Usa el botón Descargar para abrirlo.'; }
}

/* ---------- PDF ---------- */
const pt = s => String(s == null ? '' : s).replace(/[^\x09\x20-\xFF]/g, '');
let _logo = null;
async function logoData() {
  if (!S.cfg.logo) return null;
  if (_logo && _logo.id === S.cfg.logo) return _logo.data;
  try {
    const b = await (await fetch(blobUrl(S.cfg.logo))).blob();
    const data = await new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsDataURL(b); });
    _logo = { id: S.cfg.logo, data: data }; return data;
  } catch (e) { return null; }
}
async function pdfStart(title, sub, landscape) {
  await loadScript(LIBS.pdf);
  const doc = new window.jspdf.jsPDF({ unit: 'pt', format: 'letter', orientation: landscape ? 'landscape' : 'portrait' });
  const W = landscape ? 792 : 612, H = landscape ? 612 : 792, M = 40;
  doc.setFillColor(15, 39, 72); doc.rect(0, 0, W, 84, 'F');
  let x = M; const logo = await logoData();
  if (logo) { try { doc.addImage(logo, 'JPEG', M, 17, 50, 50); x = M + 62; } catch (e) { /* sin logotipo */ } }
  doc.setTextColor(255, 255, 255); doc.setFont('helvetica', 'bold'); doc.setFontSize(17); doc.text(pt(S.cfg.nombre), x, 40);
  doc.setFont('helvetica', 'normal'); doc.setFontSize(9.5); doc.text(pt([S.cfg.ubicacion, S.cfg.telefono, S.cfg.correo].filter(Boolean).join('   ')), x, 57);
  doc.setFont('helvetica', 'bold'); doc.setFontSize(13); doc.text(pt(title), W - M, 40, { align: 'right' });
  if (sub) { doc.setFont('helvetica', 'normal'); doc.setFontSize(10); doc.text(pt(sub), W - M, 57, { align: 'right' }); }
  doc.setTextColor(19, 32, 58);
  return { doc: doc, y: 112, W: W, H: H, M: M };
}
function pdfBreak(c, need) { if (c.y + need > c.H - 46) { c.doc.addPage(); c.y = 50; return true; } return false; }
function pdfH(c, t) { pdfBreak(c, 40); c.doc.setFont('helvetica', 'bold'); c.doc.setFontSize(11.5); c.doc.setTextColor(15, 39, 72); c.doc.text(pt(t), c.M, c.y); c.doc.setTextColor(19, 32, 58); c.y += 14; }
function pdfRows(c, rows, x, w) { // lista etiqueta → valor
  x = x || c.M; w = w || (c.W - 2 * c.M); const d = c.doc;
  rows.filter(r => r && r[1] !== '' && r[1] != null).forEach(r => {
    d.setFont('helvetica', 'normal'); d.setFontSize(10); d.setTextColor(86, 99, 121); d.text(pt(r[0]), x, c.y);
    d.setFont('helvetica', 'bold'); d.setTextColor(19, 32, 58);
    const lines = d.splitTextToSize(pt(r[1]), w * 0.62);
    d.text(lines, x + w, c.y, { align: 'right' });
    c.y += 6 + lines.length * 11; d.setDrawColor(223, 228, 236); d.line(x, c.y - 9, x + w, c.y - 9);
  });
}
const cell = (v, col) => v == null || v === '' ? '' : col.k === 'm' ? money(v) : col.k === 'd' ? L.fdate(v, true) : String(v);
function pdfTable(c, cols, rows) {
  const d = c.doc, tw = c.W - 2 * c.M, sum = cols.reduce((s, k) => s + (k.w || ({ m: 1.1, d: 1.15, n: 0.7 }[k.k] || 1.7)), 0);
  const ws = cols.map(k => tw * (k.w || ({ m: 1.1, d: 1.15, n: 0.7 }[k.k] || 1.7)) / sum);
  const head = () => {
    d.setFillColor(232, 238, 247); d.rect(c.M, c.y - 11, tw, 17, 'F'); d.setFont('helvetica', 'bold'); d.setFontSize(8.5); d.setTextColor(15, 39, 72);
    let x = c.M; cols.forEach((k, i) => { const r = k.k === 'm' || k.k === 'n'; d.text(pt(k.t), r ? x + ws[i] - 4 : x + 4, c.y, r ? { align: 'right' } : undefined); x += ws[i]; });
    c.y += 17; d.setFont('helvetica', 'normal'); d.setTextColor(19, 32, 58);
  };
  pdfBreak(c, 50); head();
  if (!rows.length) { d.setFontSize(9.5); d.text('Sin registros.', c.M + 4, c.y); c.y += 16; }
  rows.forEach(row => {
    if (pdfBreak(c, 16)) head();
    let x = c.M; d.setFontSize(8.5);
    cols.forEach((k, i) => {
      let t = pt(cell(row[i], k)); const r = k.k === 'm' || k.k === 'n', max = ws[i] - 8;
      while (t.length > 1 && d.getTextWidth(t) > max) t = t.slice(0, -2) + '.';
      d.text(t, r ? x + ws[i] - 4 : x + 4, c.y, r ? { align: 'right' } : undefined); x += ws[i];
    });
    d.setDrawColor(232, 236, 242); d.line(c.M, c.y + 4.5, c.M + tw, c.y + 4.5); c.y += 15;
  });
  c.y += 10;
}
async function pdfSave(c, name) {
  const d = c.doc, n = d.getNumberOfPages(), now = new Date();
  for (let i = 1; i <= n; i++) {
    d.setPage(i); d.setFont('helvetica', 'normal'); d.setFontSize(8); d.setTextColor(120, 130, 148);
    d.text(pt('Generado el ' + L.fdate(L.iso(now), true) + ' a las ' + L.p2(now.getHours()) + ':' + L.p2(now.getMinutes()) + (S.me.name ? ' por ' + S.me.name : '')), c.M, c.H - 24);
    d.text('Página ' + i + ' de ' + n, c.W - c.M, c.H - 24, { align: 'right' });
  }
  return saveFile(slug(name) + '.pdf', d.output('blob'));
}
A.reciboPdf = async d => {
  const p = S.pagos.find(x => x.id === d.id); if (!p) return;
  const k = contrato(p.contratoId), cl = cliente(p.clienteId), l = k ? lot(k.loteId) : null, cur = k ? k.moneda : p.monedaContrato;
  toast('Preparando recibo…');
  const c = await pdfStart('RECIBO DE PAGO', 'Folio ' + p.folio), doc = c.doc, w = c.W - 2 * c.M;
  doc.setFillColor(243, 245, 248); doc.roundedRect(c.M, c.y - 8, w, 88, 8, 8, 'F');
  doc.setFont('helvetica', 'normal'); doc.setFontSize(10); doc.setTextColor(86, 99, 121); doc.text('Recibimos de', c.M + 16, c.y + 12);
  doc.setFont('helvetica', 'bold'); doc.setFontSize(15); doc.setTextColor(19, 32, 58); doc.text(pt(fullName(cl)), c.M + 16, c.y + 32);
  doc.setFont('helvetica', 'normal'); doc.setFontSize(10); doc.setTextColor(86, 99, 121); doc.text(pt('la cantidad de'), c.M + 16, c.y + 52);
  doc.setFont('helvetica', 'bold'); doc.setFontSize(24); doc.setTextColor(15, 39, 72); doc.text(pt(money(p.montoRecibido, p.monedaRecibida)), c.W - c.M - 16, c.y + 40, { align: 'right' });
  doc.setFontSize(10); doc.setFont('helvetica', 'normal'); doc.setTextColor(86, 99, 121); doc.text(pt(L.fdate(p.fecha)), c.W - c.M - 16, c.y + 60, { align: 'right' });
  doc.setTextColor(19, 32, 58); c.y += 106;
  pdfRows(c, [['Concepto', p.concepto], ['Manzana', l ? l.mzNombre : ''], ['Lote', l ? L.p2(l.numero) : ''], ['Importe recibido', money(p.montoRecibido, p.monedaRecibida)], ['Moneda del contrato', cur],
    p.tipoCambio ? ['Tipo de cambio utilizado', '1 USD = ' + money(p.tipoCambio, 'MXN')] : null, p.tipoCambio ? ['Monto equivalente aplicado', money(p.montoAplicado, cur)] : null,
    ['Método de pago', p.metodo], ['Referencia', p.referencia], ['Recibió el dinero', p.recibio], ['Saldo anterior', money(p.saldoAnterior, cur)], ['Saldo actualizado', money(p.saldoNuevo, cur)], ['Observaciones', p.observaciones]]);
  if (p.estado === 'pendiente') { c.y += 6; doc.setFont('helvetica', 'bold'); doc.setTextColor(138, 93, 0); doc.text('PAGO PENDIENTE DE VALIDACIÓN POR EL ADMINISTRADOR', c.M, c.y); doc.setTextColor(19, 32, 58); c.y += 16; }
  if (S.cfg.leyendaRecibo) { c.y += 8; doc.setFont('helvetica', 'normal'); doc.setFontSize(9.5); const ls = doc.splitTextToSize(pt(S.cfg.leyendaRecibo), w); doc.text(ls, c.M, c.y); c.y += ls.length * 12; }
  c.y = Math.max(c.y + 60, 560); doc.setDrawColor(86, 99, 121); doc.line(c.M + 120, c.y, c.W - c.M - 120, c.y);
  doc.setFontSize(10.5); doc.setTextColor(19, 32, 58); doc.setFont('helvetica', 'bold'); doc.text(pt(p.recibio || ''), c.W / 2, c.y + 14, { align: 'center' });
  doc.setFont('helvetica', 'normal'); doc.setFontSize(9); doc.setTextColor(86, 99, 121); doc.text('Nombre y firma de quien recibió el pago', c.W / 2, c.y + 27, { align: 'center' });
  await pdfSave(c, 'Recibo_' + p.folio + '_' + fullName(cl));
};
A.edoPdf = async d => {
  const k = contrato(d.id); if (!k) return;
  const a = S.acc[k.id], cl = cliente(k.clienteId), l = lot(k.loteId), cur = k.moneda, nx = a.next;
  toast('Preparando estado de cuenta…');
  const c = await pdfStart('ESTADO DE CUENTA', L.fdate(L.today(), true)), doc = c.doc, w = c.W - 2 * c.M, half = (w - 24) / 2, y0 = c.y;
  doc.setFont('helvetica', 'bold'); doc.setFontSize(15); doc.text(pt(fullName(cl)), c.M, c.y); c.y += 16;
  doc.setFont('helvetica', 'normal'); doc.setFontSize(10.5); doc.setTextColor(86, 99, 121); doc.text(pt((l ? l.mzNombre + ', lote ' + L.p2(l.numero) : '') + (cl && cl.telefono ? '   Tel. ' + cl.telefono : '')), c.M, c.y); doc.setTextColor(19, 32, 58); c.y += 22;
  doc.setFillColor(236, 239, 243); doc.roundedRect(c.M, c.y, w, 12, 6, 6, 'F'); if (a.pct > 0) { doc.setFillColor(29, 154, 91); doc.roundedRect(c.M, c.y, Math.max(12, w * a.pct / 100), 12, 6, 6, 'F'); }
  doc.setFont('helvetica', 'bold'); doc.setFontSize(11); doc.text('Avance: ' + a.pct + '%', c.W - c.M, y0, { align: 'right' }); c.y += 34;
  const yy = c.y;
  pdfRows(c, [['Precio total del lote', money(a.precio, cur)], ['− Enganche pagado', a.pagadoEng > 0 ? money(a.pagadoEng, cur) : ''], ['− Mensualidades pagadas', a.pagadoMens > 0 ? money(a.pagadoMens, cur) : ''], ['− Anualidades y extras', a.pagadoExtra > 0 ? money(a.pagadoExtra, cur) : ''], ['Total abonado', money(a.pagado, cur)], ['Saldo pendiente del lote', money(a.saldoLote != null ? a.saldoLote : a.saldo, cur)], ['Intereses por atraso', a.interes > 0 ? money(a.interes, cur) : ''], ['Día asignado', k.tipo !== 'contado' ? DIA_TXT[k.diaPago] : 'Contado']], c.M, half);
  const y1 = c.y; c.y = yy;
  pdfRows(c, [['Mensualidades pagadas', a.nMens ? a.pagadas + ' de ' + a.nMens : '—'], ['Mensualidades pendientes', a.nMens ? String(a.pendientes) : '—'], ['Mensualidades vencidas', a.nMens ? String(a.vencidas) + (a.vencidas ? ' (' + money(a.montoVencido, cur) + ')' : '') : '—'], ['Próximo pago', nx ? money(nx.pendiente, cur) : 'Liquidado'], ['Fecha de vencimiento', nx ? L.fdate(nx.due, true) : '—']], c.M + half + 24, half);
  c.y = Math.max(y1, c.y) + 14;
  pdfH(c, 'Historial de pagos');
  const ps = (S.pagosBy[k.id] || []).filter(p => p.estado === 'confirmado').sort((x, y) => (x.fecha < y.fecha ? -1 : 1));
  pdfTable(c, [{ t: 'Fecha', k: 'd' }, { t: 'Folio', w: 1.4 }, { t: 'Concepto' }, { t: 'Recibido', w: 1.5 }, { t: 'T. cambio', k: 'n', w: 0.9 }, { t: 'Abonado ' + cur, k: 'm' }], ps.map(p => [p.fecha, p.folio, p.concepto, money(p.montoRecibido, p.monedaRecibida), p.tipoCambio || '', p.montoAplicado]));
  pdfH(c, 'Calendario de pagos');
  pdfTable(c, [{ t: 'Vence', k: 'd' }, { t: 'Concepto', w: 2 }, { t: 'Importe', k: 'm' }, { t: 'Pagado', k: 'm' }, { t: 'Saldo lote', k: 'm' }, { t: 'Estado', w: 1.1 }], a.charges.map(x => [x.due, x.label, x.monto, x.pagado, x.saldoLote, CH_ST[x.estado][0]]));
  doc.setFontSize(8.5); doc.setTextColor(86, 99, 121); pdfBreak(c, 20); doc.text(pt('Importes en ' + cur + '. Financiamiento sin intereses ni recargos. Los pagos en otra moneda se convierten con el tipo de cambio registrado en cada pago.'), c.M, c.y);
  await pdfSave(c, 'Estado_de_cuenta_' + fullName(cl));
};

/* ---------- REPORTES ---------- */
const REPORTS = [['balance', 'Ingresos y egresos del mes'], ['gastosadm', 'Apartados a gastos administrativos del mes'], ['egresos', 'Egresos del mes'], ['comisiones', 'Comisiones pagadas del mes'], ['compend', 'Comisiones pendientes por pagar'], ['cobranza', 'Cobranza esperada del mes'], ['recibidos', 'Cobranza recibida del mes'], ['atrasados', 'Pagos atrasados'], ['dia1', 'Pagos del día 1'], ['dia15', 'Pagos del día 15'], ['saldos', 'Saldos pendientes por cliente'],
  ['disponibles', 'Lotes disponibles'], ['vendidos', 'Lotes vendidos'], ['manzanas', 'Ventas por manzana'], ['clientes', 'Clientes registrados'], ['liquidados', 'Contratos liquidados'], ['enganches', 'Enganches recibidos']];
function reportData(key) {
  const ym = S.ui.repMes || L.ym(L.today()), T = (REPORTS.find(r => r[0] === key) || REPORTS[0])[1], name = id => fullName(cliente(id)), ll = id => lotLabel(lot(id));
  const each = fn => vigentes().forEach(k => { const a = S.acc[k.id]; if (a) fn(k, a); });
  let cols = [], rows = [];
  if (key === 'balance') {
    const ing = ingresosMes(ym), eg = egTotal(egDelMes(ym)), cm = egTotal(comDelMes(ym)), sal = { USD: L.r2(eg.USD + cm.USD), MXN: L.r2(eg.MXN + cm.MXN) };
    cols = [{ t: 'Concepto', w: 2.4 }, { t: 'Dólares (USD)', k: 'm' }, { t: 'Pesos (MXN)', k: 'm' }];
    rows = [['Ingresos: pagos de clientes confirmados', ing.pagos.USD, ing.pagos.MXN], ['Ingresos: apartados a gastos administrativos', ing.gastosAdm.USD, ing.gastosAdm.MXN], ['Ingresos: apartados pendientes de abonar a una venta', ing.apartados.USD, ing.apartados.MXN], ['TOTAL DE INGRESOS', ing.total.USD, ing.total.MXN], ['Egresos: gastos anotados', eg.USD, eg.MXN], ['Egresos: comisiones a asesores', cm.USD, cm.MXN], ['TOTAL DE EGRESOS', sal.USD, sal.MXN], ['RESULTADO DEL MES (ingresos menos egresos)', L.r2(ing.total.USD - sal.USD), L.r2(ing.total.MXN - sal.MXN)]];
  } else if (key === 'gastosadm') {
    cols = [{ t: 'Fecha', k: 'd' }, { t: 'Folio', w: 0.9 }, { t: 'Cliente' }, { t: 'Lote', w: 1.3 }, { t: 'Importe', k: 'm' }, { t: 'Moneda', w: 0.8 }, { t: 'Recibió', w: 1.1 }, { t: 'Estado del apartado', w: 1.3 }];
    const tot = { USD: 0, MXN: 0 };
    S.solicitudes.filter(s => L.ym(s.fecha) === ym && s.apartado && s.apartado.destino === 'gastos' && s.apartado.monto > 0).sort((a, b) => (a.fecha < b.fecha ? -1 : 1)).forEach(s => { const ap = s.apartado, c = ap.moneda === 'MXN' ? 'MXN' : 'USD'; tot[c] = L.r2(tot[c] + ap.monto); rows.push([s.fecha, s.id, name(s.clienteId), ll(s.loteId), ap.monto, ap.moneda, ap.recibio || '', solEstado(s)[0]]); });
    if (rows.length) { if (tot.USD) rows.push(['', '', 'TOTAL EN DÓLARES', '', tot.USD, 'USD', '', '']); if (tot.MXN) rows.push(['', '', 'TOTAL EN PESOS', '', tot.MXN, 'MXN', '', '']); }
  } else if (key === 'compend') {
    cols = [{ t: 'Asesor' }, { t: 'Venta', w: 2.4 }, { t: 'Precio total', k: 'm' }, { t: '%', k: 'n', w: 0.5 }, { t: 'Pactada', k: 'm' }, { t: 'Pagada', k: 'm' }, { t: 'Pendiente', k: 'm' }, { t: 'Moneda', w: 0.8 }];
    comPendientes().forEach(x => rows.push([x.asesor, x.venta, x.k.precio, x.pct, x.pactada, x.pagada, x.pendiente, x.k.moneda]));
  } else if (key === 'comisiones') {
    cols = [{ t: 'Fecha', k: 'd' }, { t: 'Folio', w: 1.3 }, { t: 'Asesor' }, { t: 'Venta', w: 2.2 }, { t: 'Concepto', w: 1.4 }, { t: 'Importe', k: 'm' }, { t: 'Moneda', w: 0.8 }, { t: 'Recibo firmado', w: 1 }];
    comDelMes(ym).slice().reverse().forEach(c => rows.push([c.fecha, c.folio || '', c.asesorNombre, c.venta || '', c.concepto || '', c.monto, c.moneda, comFirmada(c) ? 'Sí' : 'Falta']));
  } else if (key === 'egresos') {
    cols = [{ t: 'Fecha', k: 'd' }, { t: 'Concepto' }, { t: 'Comentario', w: 2.6 }, { t: 'Forma de pago', w: 1.1 }, { t: 'Importe', k: 'm' }, { t: 'Moneda', w: 0.8 }];
    egDelMes(ym).slice().reverse().forEach(e => rows.push([e.fecha, e.concepto, e.comentario || '', e.metodo || '', e.monto, e.moneda]));
  } else if (key === 'cobranza') {
    cols = [{ t: 'Cliente' }, { t: 'Lote', w: 1.3 }, { t: 'Concepto' }, { t: 'Vence', k: 'd' }, { t: 'Importe', k: 'm' }, { t: 'Pagado', k: 'm' }, { t: 'Pendiente', k: 'm' }, { t: 'Moneda', w: 0.8 }, { t: 'Estado', w: 1 }];
    each((k, a) => a.charges.forEach(x => { if (L.ym(x.due) === ym) rows.push([name(k.clienteId), ll(k.loteId), x.label, x.due, x.monto, x.pagado, x.pendiente, k.moneda, CH_ST[x.estado][0]]); }));
    rows.sort((a, b) => (a[3] < b[3] ? -1 : 1));
  } else if (key === 'recibidos' || key === 'enganches') {
    cols = [{ t: 'Fecha', k: 'd' }, { t: 'Folio', w: 1.4 }, { t: 'Cliente' }, { t: 'Lote', w: 1.3 }, { t: 'Concepto', w: 1.2 }, { t: 'Recibido', k: 'm' }, { t: 'Moneda', w: 0.8 }, { t: 'T. cambio', k: 'n', w: 0.9 }, { t: 'Abonado', k: 'm' }, { t: 'Mon. contrato', w: 1 }, { t: 'Método', w: 1.1 }, { t: 'Recibió', w: 1.1 }];
    S.pagos.filter(p => p.estado === 'confirmado' && (key === 'enganches' ? (p.concepto === 'Enganche' || p.concepto === 'Apartado') : L.ym(p.fecha) === ym)).forEach(p => rows.push([p.fecha, p.folio, name(p.clienteId), ll(p.loteId), p.concepto, p.montoRecibido, p.monedaRecibida, p.tipoCambio || '', p.montoAplicado, p.monedaContrato, p.metodo, p.recibio || '']));
    rows.sort((a, b) => (a[0] < b[0] ? -1 : 1));
  } else if (key === 'atrasados') {
    cols = [{ t: 'Cliente' }, { t: 'Teléfono', w: 1.2 }, { t: 'Lote', w: 1.3 }, { t: 'Pagos vencidos', k: 'n', w: 1 }, { t: 'Monto vencido', k: 'm' }, { t: 'Moneda', w: 0.8 }, { t: 'Atraso desde', k: 'd' }, { t: 'Días', k: 'n' }];
    recordatorios().vencidos.forEach(r => rows.push([fullName(r.cl), (r.cl || {}).telefono || '', lotLabel(r.lt), r.n, r.monto, r.c.moneda, r.due, -r.dias]));
  } else if (key === 'dia1' || key === 'dia15') {
    const dd = key === 'dia1' ? 1 : 15;
    cols = [{ t: 'Cliente' }, { t: 'Teléfono', w: 1.2 }, { t: 'Lote', w: 1.3 }, { t: 'Concepto' }, { t: 'Vence', k: 'd' }, { t: 'Pendiente', k: 'm' }, { t: 'Moneda', w: 0.8 }, { t: 'Estado', w: 1 }];
    each((k, a) => a.charges.forEach(x => { if (x.pendiente > 0 && x.dias <= 31 && +x.due.slice(8, 10) === dd) rows.push([name(k.clienteId), (cliente(k.clienteId) || {}).telefono || '', ll(k.loteId), x.label, x.due, x.pendiente, k.moneda, CH_ST[x.estado][0]]); }));
    rows.sort((a, b) => (a[4] < b[4] ? -1 : 1));
  } else if (key === 'saldos') {
    cols = [{ t: 'Cliente' }, { t: 'Lote', w: 1.3 }, { t: 'Precio', k: 'm' }, { t: 'Pagado', k: 'm' }, { t: 'Saldo', k: 'm' }, { t: 'Moneda', w: 0.8 }, { t: 'Avance %', k: 'n' }, { t: 'Estado', w: 1 }];
    each((k, a) => rows.push([name(k.clienteId), ll(k.loteId), a.precio, a.pagado, a.saldo, k.moneda, a.pct, a.liquidado ? 'Liquidado' : a.cargosVencidos ? 'Atrasado' : 'Al corriente']));
    rows.sort((a, b) => String(a[0]).localeCompare(b[0], 'es'));
  } else if (key === 'disponibles') {
    cols = [{ t: 'Manzana' }, { t: 'Lote', k: 'n' }, { t: 'Superficie m²', k: 'n', w: 1 }, { t: 'Medidas', w: 1.2 }, { t: 'Precio total', k: 'm' }, { t: 'Contado', k: 'm' }, { t: 'Financiado', k: 'm' }, { t: 'Moneda', w: 0.8 }];
    lots().filter(l => l.estado === 'disponible').forEach(l => rows.push([l.mzNombre, l.numero, l.superficie || '', l.medidas || '', l.precioTotal || '', l.precioContado || '', l.precioFinanciado || '', l.moneda]));
  } else if (key === 'vendidos') {
    cols = [{ t: 'Manzana' }, { t: 'Lote', k: 'n' }, { t: 'Estado', w: 1 }, { t: 'Cliente' }, { t: 'Fecha de venta', k: 'd' }, { t: 'Precio', k: 'm' }, { t: 'Moneda', w: 0.8 }];
    lots().filter(l => l.estado === 'vendido' || l.estado === 'liquidado').forEach(l => { const k = contrato(l.contratoId) || {}; rows.push([l.mzNombre, l.numero, ESTADOS[l.estado].t, name(l.clienteId), l.fechaVenta || '', k.precio || '', k.moneda || '']); });
  } else if (key === 'manzanas') {
    cols = [{ t: 'Manzana' }, { t: 'Lotes', k: 'n' }, { t: 'Disponibles', k: 'n', w: 1 }, { t: 'Apartados', k: 'n', w: 1 }, { t: 'Vendidos', k: 'n', w: 1 }, { t: 'Liquidados', k: 'n', w: 1 }, { t: 'Vendido USD', k: 'm' }, { t: 'Vendido MXN', k: 'm' }];
    S.cfg.manzanas.forEach(m => {
      const ls = lots().filter(l => l.mz === m.id), n = e => ls.filter(l => l.estado === e).length, tot = { USD: 0, MXN: 0 };
      ls.forEach(l => { const k = contrato(l.contratoId); if (k && k.estado !== 'cancelado') tot[k.moneda === 'MXN' ? 'MXN' : 'USD'] += k.precio; });
      rows.push([m.nombre, ls.length, n('disponible'), n('apartado'), n('vendido'), n('liquidado'), tot.USD, tot.MXN]);
    });
  } else if (key === 'clientes') {
    cols = [{ t: 'Nombre' }, { t: 'Teléfono', w: 1.2 }, { t: 'Correo' }, { t: 'Lotes' }, { t: 'Beneficiario' }, { t: 'Estado', w: 1 }];
    S.clientes.forEach(c => { const b = (c.beneficiarios || [])[0]; rows.push([fullName(c), c.telefono || '', c.correo || '', contratosDe(c.id).map(k => ll(k.loteId)).join(', '), b ? fullName(b) : '', clientStatus(c.id).t]); });
    rows.sort((a, b) => String(a[0]).localeCompare(b[0], 'es'));
  } else if (key === 'liquidados') {
    cols = [{ t: 'Cliente' }, { t: 'Lote', w: 1.3 }, { t: 'Precio', k: 'm' }, { t: 'Moneda', w: 0.8 }, { t: 'Fecha de compra', k: 'd' }, { t: 'Fecha de liquidación', k: 'd' }];
    each((k, a) => { if (a.liquidado) rows.push([name(k.clienteId), ll(k.loteId), k.precio, k.moneda, k.fechaCompra, k.fechaLiquidacion || '']); });
  }
  return { key: key, title: T, cols: cols, rows: rows };
}
A.reportes = () => { if (!isAdmin()) { toast('Los reportes y las finanzas son solo para el administrador.', 'bad'); return; } return openSheet({
  wide: true, live: true, title: 'Reportes',
  body: () => {
    const mes = S.ui.repMes || L.ym(L.today()), eg0 = egTotal(egDelMes(mes)), cm0 = egTotal(comDelMes(mes)), eg = { USD: L.r2(eg0.USD + cm0.USD), MXN: L.r2(eg0.MXN + cm0.MXN) }, ing = ingresosMes(mes).total;
    const ms = monthStats(), t = tcHoy(), r = reportData(S.ui.rep), conv = o => money(o.MXN + o.USD * (t ? t.valor : 0), 'MXN');
    let h = ''; const heroCob = '<section class="hero" style="padding:14px"><div class="sub">' + L.fmonth(L.ym(L.today())) + '</div><div class="tri"><div><span class="lab">Lo que debo cobrar este mes</span><span class="val">' + dual(ms.esperado) + '</span></div><div class="ya"><span class="lab">Lo que ya cobré</span><span class="val">' + dual(ms.cobrado) + '</span></div><div class="falta"><span class="lab">Lo que falta por cobrar</span><span class="val">' + dual(ms.falta) + '</span></div></div>' +
      (t && (ms.esperado.USD > 0 || ms.cobrado.USD > 0) ? '<div class="sub tiny">Todo en pesos con la tasa de reporte ' + money(t.valor) + ' del ' + L.fdate(t.fecha, true) + ': debo cobrar ' + conv(ms.esperado) + ', ya cobré ' + conv(ms.cobrado) + ', falta ' + conv(ms.falta) + '.</div>' : '') + '</section>';
    h += '<div class="stats" style="grid-template-columns:repeat(3,1fr)"><div class="stat"><span>Entró en ' + L.fmonth(mes).split(' ')[0] + '</span><b style="font-size:18px;color:var(--ok)">' + money(ing.USD, 'USD') + '</b><span>' + money(ing.MXN, 'MXN') + '</span></div><div class="stat"><span>Egresos y comisiones</span><b style="font-size:18px;color:var(--bad)">' + money(eg.USD, 'USD') + '</b><span>' + money(eg.MXN, 'MXN') + '</span></div><div class="stat"><span>Queda</span><b style="font-size:18px">' + money(ing.USD - eg.USD, 'USD') + '</b><span>' + money(ing.MXN - eg.MXN, 'MXN') + '</span></div></div>';
    h += '<div class="grid2 wrap">' + fsel('Reporte', 'rep', S.ui.rep, REPORTS, { pre: 'rp' }) + '<label class="f" for="frp-mes"><span>Mes (reportes mensuales)</span><input id="frp-mes" type="month" value="' + mes + '"></label></div><button type="button" class="btn sm ghost" data-act="egresos">' + ic('plus', 's') + 'Anotar o revisar egresos</button>';
    h += '<div class="row between"><b>' + r.rows.length + (r.rows.length === 1 ? ' registro' : ' registros') + '</b><div class="row">' + (S.downloads ? '<button type="button" class="btn sm ghost" data-act="repXls">' + ic('download', 's') + 'Excel</button><button type="button" class="btn sm ghost" data-act="repPdf">' + ic('download', 's') + 'PDF</button>' : '') + '</div></div>';
    h += r.rows.length ? '<div class="tbl-wrap"><table class="tbl"><thead><tr>' + r.cols.map(k => '<th class="' + (k.k === 'm' || k.k === 'n' ? 'r' : '') + '">' + esc(k.t) + '</th>').join('') + '</tr></thead><tbody>' + r.rows.slice(0, 150).map(row => '<tr>' + row.map((v, i) => '<td class="' + (r.cols[i].k === 'm' || r.cols[i].k === 'n' ? 'r' : '') + '">' + esc(cell(v, r.cols[i])) + '</td>').join('') + '</tr>').join('') + '</tbody></table></div>' : '<div class="card">' + emptyBox('Sin registros', 'Este reporte se llena solo conforme registres ventas y pagos.') + '</div>';
    h += '<div class="sec-h" style="margin-top:6px"><h2>Cobranza de este mes</h2></div>' + heroCob;
    return h;
  },
  mount: el => { const s = $('#frp-rep', el), m = $('#frp-mes', el); if (s) s.addEventListener('change', () => { S.ui.rep = s.value; s.blur(); paintSheet(sheets.find(x => x.el === el)); }); if (m) m.addEventListener('change', () => { if (/^\d{4}-\d{2}$/.test(m.value)) { S.ui.repMes = m.value; m.blur(); paintSheet(sheets.find(x => x.el === el)); } }); }
}); };
A.repPdf = async () => {
  const r = reportData(S.ui.rep); toast('Preparando PDF…');
  const c = await pdfStart(r.title.toUpperCase(), (/del mes/.test(r.title) ? L.fmonth(S.ui.repMes || L.ym(L.today())) + ' · ' : '') + L.fdate(L.today(), true), true);
  pdfTable(c, r.cols, r.rows);
  await pdfSave(c, r.title);
};
A.repXls = async () => {
  const r = reportData(S.ui.rep), head = r.cols.map(k => k.t), body = r.rows.map(row => row.map((v, i) => (r.cols[i].k === 'd' && v ? L.fdate(v, true) : v == null ? '' : v)));
  toast('Preparando Excel…');
  try {
    await loadScript(LIBS.xlsx);
    const X = window.XLSX, ws = X.utils.aoa_to_sheet([[S.cfg.nombre], [r.title], ['Generado el ' + L.fdate(L.today())], [], head].concat(body));
    ws['!cols'] = r.cols.map(k => ({ wch: k.k === 'm' || k.k === 'd' ? 14 : k.k === 'n' ? 9 : 24 }));
    const wb = X.utils.book_new(); X.utils.book_append_sheet(wb, ws, 'Reporte');
    await saveFile(slug(r.title) + '.xlsx', new Blob([X.write(wb, { bookType: 'xlsx', type: 'array' })]));
  } catch (e) { // sin la herramienta de Excel se entrega la misma tabla en CSV, que Excel abre igual
    if (e && e.user) { const q = v => '"' + String(v).replace(/"/g, '""') + '"'; await saveFile(slug(r.title) + '.csv', '﻿' + [head].concat(body).map(row => row.map(q).join(',')).join('\r\n')); } else throw e;
  }
};

/* ---------- respaldo: JSON, Excel, XML, CSV ---------- */
const DUMP_COLS = ['config', 'lotes', 'clientes', 'contratos', 'pagos', 'solicitudes', 'prospectos', 'asesores', 'comisiones', 'egresos', 'cortes', 'tc', 'auditoria'];
async function dumpPack() {
  const collections = {};
  for (const name of DUMP_COLS) {
    const snap = await S.db.collection(name).get();
    collections[name] = snap.docs.map(d => Object.assign({ id: d.id }, d.data()));
  }
  return { exportedAt: new Date().toISOString(), app: 'terrenos-tijuana', collections: collections };
}
function askAdminPass() {
  return new Promise(res => {
    const w = document.createElement('div'); w.className = 'sheet-wrap'; w.style.zIndex = 85;
    w.innerHTML = '<form class="dialog" role="alertdialog" aria-modal="true"><h3>Confirmar respaldo</h3><p>Escribe otra vez la contraseña de esta cuenta de administrador. El ZIP lleva datos personales y documentos de los clientes.</p><label class="f" for="bkPass"><span>Contraseña</span><input id="bkPass" type="password" autocomplete="current-password" required></label><div class="row"><button type="button" class="btn ghost grow" data-k="0">Cancelar</button><button type="submit" class="btn grow">Crear respaldo</button></div></form>';
    const done = v => { w.remove(); res(v); };
    w.addEventListener('submit', e => { e.preventDefault(); e.stopPropagation(); const p = $('#bkPass', w).value; $('#bkPass', w).value = ''; done(p || null); });
    w.addEventListener('click', e => { const b = e.target.closest('[data-k]'); if (!b) return; e.preventDefault(); done(null); });
    document.body.appendChild(w); $('#bkPass', w).focus();
  });
}
const CODE_FILES = ['index.html', 'app.css', 'vercel.json', 'supabase-adapter.js', 'logic.js', 'core.js', 'views.js', 'exp.js', 'forms.js', 'sol.js', 'contrato_tpl.js', 'contrato.js', 'docx.js', 'corte.js', 'egresos.js', 'comisiones.js', 'out.js', 'sql/01_schema.sql', 'sql/02_fix_rol.sql', 'sql/03_fix_enum.sql', 'sql/04_set_admin_osmar.sql', 'sql/05_permisos_registro.sql', 'sql/06_force_admin_write.sql', 'sql/07_fix_is_admin.sql', 'sql/08_storage_archivos.sql'];
let _respaldoBusy = false;
A.respaldo = async () => {
  if (!isAdmin()) { toast('Solo el administrador puede crear el respaldo.', 'bad'); return; }
  if (_respaldoBusy) return;
  const pass = await askAdminPass();
  if (!pass) return;
  if (!window.claude || !window.claude.confirmAdmin || !S.assets || !S.assets.listAll) throw fail('Falta la conexión a Supabase. Recarga la página.');
  await window.claude.confirmAdmin(pass);
  _respaldoBusy = true;
  const st = { msg: 'Leyendo la información de Supabase…', detail: 'No cierres esta ventana.' };
  const sh = openSheet({
    title: 'Respaldo',
    body: () => '<div class="card doc-prog">' + (st.done ? ic('check', 'l') : '<div class="spinner" role="status" aria-label="Creando respaldo"></div>') + '<h3>' + esc(st.msg) + '</h3><p class="small muted">' + esc(st.detail) + '</p></div>'
  });
  const set = (msg, detail) => { st.msg = msg; st.detail = detail || st.detail; paintSheet(sh); };
  try {
    await loadScript(LIBS.zip);
    const zip = new window.JSZip();
    const pack = await dumpPack();
    let cuentas = [];
    try { cuentas = await window.claude.listProfiles(); } catch (e) { cuentas = []; }
    zip.file('datos/backup.json', JSON.stringify(pack, null, 2));
    zip.file('datos/cuentas.json', JSON.stringify(cuentas, null, 2));
    const paths = await S.assets.listAll();
    const faltan = [];
    for (let i = 0; i < paths.length; i++) {
      set('Descargando archivos ' + (i + 1) + ' de ' + paths.length, 'Fotos, INE, contratos y demás documentos de Supabase.');
      try { zip.file('archivos/' + paths[i], await S.assets.download(paths[i]), { compression: 'STORE' }); }
      catch (e) { faltan.push(paths[i]); }
    }
    let codigo = 0;
    for (let i = 0; i < CODE_FILES.length; i++) {
      set('Copiando el código publicado', CODE_FILES[i]);
      try {
        const r = await fetch(CODE_FILES[i], { cache: 'no-store' });
        if (!r.ok) continue;
        const b = await r.blob();
        if (/sql$/.test(CODE_FILES[i]) && /html/i.test(b.type || '')) continue;
        zip.file('codigo/' + CODE_FILES[i], b);
        codigo++;
      } catch (e) { /* el archivo no está publicado */ }
    }
    const cuando = new Date().toISOString();
    zip.file('LEEME.txt', [
      'Respaldo Villa Las Flores',
      'Fecha: ' + cuando,
      'Cuenta: ' + (S.me.name || '') + ' (' + (S.me.id || '') + ')',
      '',
      'datos/backup.json — clientes, lotes, contratos, pagos y el resto de Supabase.',
      'datos/cuentas.json — correos y roles. No incluye contraseñas.',
      'archivos/ — fotos, INE, contratos y documentos guardados en Supabase (' + (paths.length - faltan.length) + ' de ' + paths.length + ').',
      'codigo/ — copia de los archivos publicados en este momento (' + codigo + '). Es el mismo código que está en Vercel. El historial de GitHub no se puede bajar desde la app: la clave de GitHub no está en el programa.',
      faltan.length ? '' : '',
      faltan.length ? 'No se pudieron bajar: ' + faltan.join(', ') : ''
    ].filter(Boolean).join('\n'));
    set('Armando el ZIP…', 'Puede tardar si hay muchas fotos.');
    const blob = await zip.generateAsync({ type: 'blob' });
    const nombre = 'respaldo_villa_las_flores_' + cuando.slice(0, 10) + '.zip';
    await saveFile(nombre, blob);
    st.done = true;
    set('Respaldo listo', (paths.length - faltan.length) + ' archivos y la información de Supabase. Revisa tu carpeta de descargas: ' + nombre);
    audit('Respaldo descargado', nombre + ' · ' + (paths.length - faltan.length) + ' archivos');
    toast('Respaldo descargado', 'ok');
  } catch (e) {
    closeSheet();
    toast(errMsg(e), 'bad');
  } finally {
    _respaldoBusy = false;
  }
};
function packRows(pack) {
  const rows = [];
  const cols = (pack && pack.collections) || {};
  Object.keys(cols).forEach(name => (cols[name] || []).forEach(doc => {
    const data = Object.assign({}, doc); const id = data.id || ''; delete data.id;
    rows.push({ collection: name, id: id, data: data });
  }));
  return rows;
}
async function applyPack(pack) {
  const rows = packRows(pack);
  if (!rows.length) throw fail('El archivo no trae registros reconocibles.');
  let n = 0;
  for (const row of rows) {
    if (!row.collection || !row.id) continue;
    await S.db.collection(row.collection).doc(String(row.id)).set(clean(row.data));
    n++;
  }
  toast(n + (n === 1 ? ' registro importado' : ' registros importados'), 'ok');
}
function xmlEsc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
A.datos = () => {
  if (!isAdmin()) { toast('Solo el administrador importa o exporta la base.', 'bad'); return; }
  openSheet({
    wide: true, title: 'Importar y exportar',
    body: () => '<div class="card stack"><b>Exportar todo</b><div class="small muted">Lotes, clientes, contratos, pagos, apartados y el resto de la información.</div>' +
      '<div class="row wrap"><button type="button" class="btn sm ok" data-act="expJson">JSON</button><button type="button" class="btn sm ok" data-act="expXls">Excel</button><button type="button" class="btn sm ok" data-act="expXml">XML</button><button type="button" class="btn sm ghost" data-act="expCsv">CSV</button></div>' +
      '<div class="small muted">Los reportes de cobranza y finanzas, en PDF o Excel de un solo reporte, siguen en Más → Reportes.</div></div>' +
      '<div class="card stack"><b>Importar</b><div class="small muted">Acepta el JSON, Excel, XML o CSV exportado aquí. Actualiza lo que coincida y agrega lo nuevo. No borra registros que no vengan en el archivo.</div>' +
      '<button type="button" class="btn" data-act="impFile">' + ic('upload') + 'Elegir archivo</button></div>'
  });
};
A.expJson = async () => { toast('Preparando JSON…'); const pack = await dumpPack(); await saveFile('villa_las_flores.json', JSON.stringify(pack, null, 2)); };
A.expXml = async () => {
  toast('Preparando XML…');
  const rows = packRows(await dumpPack());
  const xml = '<?xml version="1.0" encoding="UTF-8"?>\n<backup app="terrenos-tijuana">\n' + rows.map(r => '  <doc collection="' + xmlEsc(r.collection) + '" id="' + xmlEsc(r.id) + '">' + xmlEsc(JSON.stringify(r.data)) + '</doc>').join('\n') + '\n</backup>\n';
  await saveFile('villa_las_flores.xml', xml);
};
A.expCsv = async () => {
  toast('Preparando CSV…');
  const q = v => '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"';
  const rows = packRows(await dumpPack());
  const csv = '﻿collection,id,data\r\n' + rows.map(r => [r.collection, r.id, JSON.stringify(r.data)].map(q).join(',')).join('\r\n');
  await saveFile('villa_las_flores.csv', csv);
};
A.expXls = async () => {
  toast('Preparando Excel…');
  await loadScript(LIBS.xlsx);
  const X = window.XLSX, rows = packRows(await dumpPack()).map(r => ({ collection: r.collection, id: r.id, data: JSON.stringify(r.data) }));
  const wb = X.utils.book_new();
  X.utils.book_append_sheet(wb, X.utils.json_to_sheet(rows), 'datos');
  await saveFile('villa_las_flores.xlsx', new Blob([X.write(wb, { bookType: 'xlsx', type: 'array' })]));
};
A.impFile = async () => {
  if (!isAdmin()) return;
  const input = document.createElement('input');
  input.type = 'file';
  input.accept = '.json,.xlsx,.xls,.csv,.xml,application/json,text/csv,text/xml';
  input.onchange = async () => {
    const file = input.files && input.files[0];
    if (!file) return;
    if (!await confirmBox('Importar ' + file.name, 'Se actualizan los registros que vengan en el archivo y se agregan los nuevos.', 'Importar')) return;
    try {
      toast('Importando…');
      const name = file.name.toLowerCase();
      let pack;
      if (/\.json$/.test(name)) pack = JSON.parse(await file.text());
      else if (/\.xml$/.test(name)) pack = xmlPack(await file.text());
      else if (/\.csv$/.test(name)) pack = csvPack(await file.text());
      else {
        await loadScript(LIBS.xlsx);
        const wb = window.XLSX.read(await file.arrayBuffer(), { type: 'array' });
        const sheet = wb.Sheets[wb.SheetNames[0]];
        pack = rowsPack(window.XLSX.utils.sheet_to_json(sheet));
      }
      await applyPack(pack);
    } catch (e) { toast(errMsg(e), 'bad'); }
  };
  input.click();
};
function rowsPack(list) {
  const collections = {};
  (list || []).forEach(r => {
    const collection = r.collection || r.coleccion;
    const id = r.id;
    if (!collection || id == null || id === '') return;
    let data = r.data;
    if (typeof data === 'string') { try { data = JSON.parse(data); } catch (e) { data = {}; } }
    if (!data || typeof data !== 'object') data = {};
    (collections[collection] = collections[collection] || []).push(Object.assign({ id: String(id) }, data));
  });
  return { collections: collections };
}
function csvPack(text) {
  const lines = String(text || '').replace(/^\uFEFF/, '').split(/\r?\n/).filter(Boolean);
  if (!lines.length) return { collections: {} };
  const head = lines[0].split(',').map(s => s.replace(/^"|"$/g, '').trim().toLowerCase());
  const idx = n => head.indexOf(n);
  if (idx('collection') < 0 || idx('id') < 0) throw fail('El CSV debe traer columnas collection, id y data.');
  const list = lines.slice(1).map(line => {
    const cells = []; let cur = '', q = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') { if (q && line[i + 1] === '"') { cur += '"'; i++; } else q = !q; }
      else if (ch === ',' && !q) { cells.push(cur); cur = ''; }
      else cur += ch;
    }
    cells.push(cur);
    return { collection: cells[idx('collection')], id: cells[idx('id')], data: cells[idx('data')] };
  });
  return rowsPack(list);
}
function xmlPack(text) {
  const doc = new DOMParser().parseFromString(text, 'text/xml');
  if (doc.querySelector('parsererror')) throw fail('El XML no se pudo leer.');
  const list = [...doc.querySelectorAll('doc')].map(el => ({ collection: el.getAttribute('collection'), id: el.getAttribute('id'), data: el.textContent }));
  return rowsPack(list);
}
