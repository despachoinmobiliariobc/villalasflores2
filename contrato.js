/* VILLA LAS FLORES — genera el contrato (a plazos o de contado) con la redacción del formato intacta.
   Solo se llenan los datos que en el formato vienen marcados en amarillo. */
'use strict';
const CT_SIDES = [['n', 'NORTE'], ['s', 'SUR'], ['e', 'ESTE'], ['o', 'OESTE']];
function colExtraRow(pre, i, x) {
  x = x || {};
  return '<div class="card" data-xrow="1" style="padding:10px"><div class="row between"><b class="small">Colindancia extra</b><button type="button" class="btn sm danger" data-act="colDel">' + ic('trash', 's') + 'Quitar</button></div><div class="grid2">' + fld('Lado (ej. NOROESTE)', 'xcol_' + i + '_lado', x.lado || '', { pre: pre }) + fld('Metros', 'xcol_' + i + '_m', x.m || '', { pre: pre, mode: 'decimal', ph: '8.246' }) + fld('Colinda con', 'xcol_' + i + '_c', x.c || '', { pre: pre, ph: 'Calle, lote…' }) + '</div></div>';
}
function colFieldsHtml(pre, col) {
  col = col || {};
  const extra = Array.isArray(col.extra) ? col.extra : [];
  return CT_SIDES.map(s => { const x = col[s[0]] || {}; return '<div class="grid2">' + fld(s[1] + ': metros', 'col_' + s[0] + '_m', x.m || '', { pre: pre, mode: 'decimal', ph: '8.246' }) + fld('Colinda con', 'col_' + s[0] + '_c', x.c || '', { pre: pre, ph: 'Calle Dos, Lote 5…' }) + '</div>'; }).join('') +
    '<div data-colbox class="stack">' + extra.map((x, i) => colExtraRow(pre, i, x)).join('') + '</div>' +
    '<button type="button" class="btn sm ghost" data-act="colAdd" data-pre="' + pre + '">' + ic('plus', 's') + 'Agregar colindancia</button>';
}
function colFromForm(f) {
  const colin = {};
  CT_SIDES.forEach(s => { colin[s[0]] = { m: f['col_' + s[0] + '_m'] || '', c: f['col_' + s[0] + '_c'] || '' }; });
  const extra = [];
  Object.keys(f).forEach(k => {
    const m = /^xcol_(\d+)_lado$/.exec(k);
    if (!m) return;
    const row = { lado: f['xcol_' + m[1] + '_lado'] || '', m: f['xcol_' + m[1] + '_m'] || '', c: f['xcol_' + m[1] + '_c'] || '' };
    if (row.lado || row.m || row.c) extra.push(row);
  });
  if (extra.length) colin.extra = extra;
  return colin;
}
function colLines(col) {
  col = col || {};
  const lines = CT_SIDES.map(s => { const x = col[s[0]] || {}; return { lado: s[1], m: x.m || '', c: x.c || '' }; });
  (Array.isArray(col.extra) ? col.extra : []).forEach(x => { if (x && (x.lado || x.m || x.c)) lines.push({ lado: x.lado || 'OTRO', m: x.m || '', c: x.c || '' }); });
  return lines;
}
function testigoFieldsHtml(pre, t) {
  t = t || {}; const o = { pre: pre };
  return '<fieldset><legend>Testigo</legend>' + fld('Nombre completo', 't_nombre', t.nombre, o) + '<div class="grid2 wrap">' + fld('Estado donde nació', 't_estado', t.estado, o) + fld('Fecha de nacimiento', 't_nacimiento', t.nacimiento, { type: 'date', pre: pre }) + '</div><div class="grid2 wrap">' + fld('Ocupación', 't_ocupacion', t.ocupacion, o) + fld('Estado civil', 't_civil', t.civil, o) + '</div>' + fld('Domicilio completo, con ciudad y estado', 't_domicilio', t.domicilio, o) + fld('Número de credencial para votar', 't_ine', t.ine, o) + '<div class="muted small">Queda guardado con el apartado o el contrato. Si lo dejas vacío, el documento sale con líneas en blanco.</div></fieldset>';
}
function testigoFromForm(f) {
  return { nombre: f.t_nombre || '', estado: f.t_estado || '', nacimiento: f.t_nacimiento || '', ocupacion: f.t_ocupacion || '', civil: f.t_civil || '', domicilio: f.t_domicilio || '', ine: f.t_ine || '' };
}
A.colAdd = (d, el) => {
  const form = el.closest('form');
  const box = form && form.querySelector('[data-colbox]');
  if (!box) return;
  let i = 0;
  while (box.querySelector('[name="xcol_' + i + '_lado"]')) i++;
  box.insertAdjacentHTML('beforeend', colExtraRow(d.pre || 'lt', i, {}));
};
A.colDel = (d, el) => {
  const row = el.closest('[data-xrow]');
  if (row) row.remove();
};
const ctUp = s => String(s == null ? '' : s).toUpperCase().replace(/[<>{}]/g, '').replace(/\s+/g, ' ').trim();
const ctBl = n => '_'.repeat(n);
const ctFecha = iso => (L.valid(iso) ? ctUp(L.fdate(iso)) : '');
function ctMonto(n, cur) { // $5,000.00 DÓLARES (CINCO MIL DÓLARES 00/100 MONEDA AMERICANA)
  const mx = cur === 'MXN';
  if (!(n > 0)) return '$' + ctBl(13) + (mx ? ' PESOS (' : ' DÓLARES (') + ctBl(20) + (mx ? ' PESOS 00/100 MONEDA NACIONAL)' : ' DÓLARES 00/100 MONEDA AMERICANA)');
  const p = L.r2(n).toFixed(2).split('.'); p[0] = p[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return '$' + p[0] + '.' + p[1] + (mx ? ' PESOS (' : ' DÓLARES (') + L.letras(n, cur).replace(/ USD$/, ' MONEDA AMERICANA').replace(/ M\.N\.$/, ' MONEDA NACIONAL') + ')';
}
function ctNumL(n) { // 60 → SESENTA
  if (!(n > 0)) return '';
  return L.letras(n, 'MXN').replace(/ PESOS? .*$/, '').replace(/VEINTIÚN$/, 'VEINTIUNO').replace(/\bUN$/, 'UNO');
}
function ctCivil(v, fem) {
  const s = String(v || ''); if (!s) return '';
  return ctUp(/\(a\)/.test(s) ? (fem ? s.replace(/o\(a\)/, 'a') : s.replace(/\(a\)/, '')) : s);
}

/* De dónde salen los datos: de la venta registrada o, antes de eso, del apartado preliminar. */
function ctSource(d) {
  if (d.k) { const k = contrato(d.k); return k ? { k: k, cl: cliente(k.clienteId), l: lot(k.loteId), path: 'contratos/' + k.id, saved: k.docContrato || {}, from: 'la venta registrada' } : null; }
  const s = solicitud(d.sid); if (!s) return null;
  const q = s.cot || {};
  const tipo = detectTipoPago({ tipoPago: q.tipoPago, plazo: q.plazo, pagoMensual: q.pagoMensual, tipo: (q.plazo > 0 && q.saldo > 0 ? 'financiado' : '') });
  const k = { tipo: tipo, precio: q.costoTotal, moneda: q.moneda || 'USD', fechaCompra: s.fecha, enganche: q.enganche, fechaEnganche: s.fecha, numMensualidades: q.pagos, montoMensual: q.pagoMensual, diaPago: q.diaPago || '1', fechaPrimerPago: q.fechaPrimera, extras: L.anualidades(q.anMonto, q.anN, q.anFecha) };
  return { k: k, cl: cliente(s.clienteId), l: lot(s.loteId), path: 'solicitudes/' + s.id, saved: s.docContrato || {}, from: 'el apartado preliminar folio ' + s.id };
}
function ctValues(src, o) {
  const k = src.k, c = src.cl || {}, l = src.l || {}, cur = k.moneda === 'MXN' ? 'MXN' : 'USD', fem = o.trat === 'LA', t = o.testigo || {}, miss = [];
  const need = (v, label, n) => { if (v) return v; miss.push(label); return ctBl(n); };
  const v = { trat: fem ? 'LA' : 'EL', fecha: ctFecha(o.fecha) || ctBl(30), flags: {} };
  const f = L.parse(o.fecha);
  v.fechaLos = f ? f.getDate() + (f.getDate() === 1 ? ' DÍA' : ' DÍAS') + ' DEL MES DE ' + L.MES[f.getMonth()].toUpperCase() + ' DE ' + f.getFullYear() : ctBl(26);
  v.comprador = need(ctUp(fullName(src.cl)).replace(/^SIN NOMBRE$/, ''), 'Nombre del comprador', 26);
  v.compradorC = /^_+$/.test(v.comprador) ? v.comprador : 'C. ' + v.comprador;
  v.lote = l.numero ? String(l.numero) : ctBl(5);
  v.manzana = l.mzNombre ? ctUp(String(l.mzNombre).replace(/^manzana\s+/i, '')) : ctBl(7);
  v.superficie = l.superficie > 0 ? Number(l.superficie).toLocaleString('en-US', { maximumFractionDigits: 3 }) : need('', 'Superficie del lote', 12);
  const cols = l.col || {}; let colOk = true;
  const lines = colLines(cols);
  lines.forEach((x, i) => {
    if (i < 4 && (!x.m || !x.c)) colOk = false;
    const txt = ctUp(x.lado) + ': ' + (ctUp(x.m) || ctBl(8)) + ' METROS CON ' + (ctUp(x.c) || ctBl(16)) + '.';
    if (i < 4) v['col' + i] = txt; else v.col3 = (v.col3 || '') + ' ' + txt;
  });
  if (!colOk) miss.push('Medidas y colindancias del lote');
  v.precio = ctMonto(k.precio, cur); if (!(k.precio > 0)) miss.push('Precio total');
  if (k.tipo !== 'contado') {
    const sch = L.schedule(k), mens = sch.filter(x => x.tipo === 'mensualidad'), ext = sch.filter(x => x.tipo === 'extra'), eng = L.r2(k.enganche || 0);
    v.enganche = eng > 0 ? ctMonto(eng, cur) : ctMonto(0, cur); if (!(eng > 0)) miss.push('Enganche');
    v.resto = ctMonto(L.r2(k.precio - eng), cur);
    const last = mens[mens.length - 1], dif = mens.length > 1 && Math.abs(last.monto - mens[0].monto) > 0.005, n = dif ? mens.length - 1 : mens.length;
    v.nMens = n > 0 ? String(n) : ctBl(9); v.nMensL = ctNumL(n) || ctBl(15);
    v.mens = ctMonto(mens.length ? mens[0].monto : 0, cur);
    v.dia = k.diaPago === 'ambos' ? '1 Y 15' : String(k.diaPago || ctBl(9));
    v.primer = mens.length ? ctFecha(mens[0].due) : ctBl(25);
    if (!mens.length) miss.push('Plazo y mensualidades');
    v.flags.ultimo = dif; v.ultimo = dif ? ctMonto(last.monto, cur) : '';
    const same = ext.length > 0 && ext.every(x => Math.abs(x.monto - ext[0].monto) < 0.005);
    v.flags.anual = same;
    if (same) { const d0 = L.parse(ext[0].due); v.nAnual = String(ext.length); v.nAnualL = ctNumL(ext.length); v.anual = ctMonto(ext[0].monto, cur); v.diaAnual = String(d0.getDate()); v.mesAnual = L.MES[d0.getMonth()].toUpperCase(); v.primerAnual = ctFecha(ext[0].due); }
    else if (ext.length) miss.push('Las anualidades tienen montos distintos: revisa a mano el inciso II');
    const bl = c.beneficiarios || [], b = bl.find(x => x.tipo !== 'cotitular') || null; // la cláusula décima nombra al beneficiario, no al cotitular
    v.beneficiario = need(b ? ctUp([b.nombre, b.apPaterno, b.apMaterno].filter(Boolean).join(' ')) : '', 'Beneficiario', 21);
  }
  v.cNac = ctUp(c.nacionalidad) || 'MEXICANA';
  v.cEdo = need(ctUp(c.lugarNacimiento), 'Estado de nacimiento del comprador', 11);
  v.cFnac = need(ctFecha(c.nacimiento), 'Fecha de nacimiento del comprador', 13);
  v.cOcup = need(ctUp(c.ocupacion || c.puesto), 'Ocupación del comprador', 13);
  v.cCivil = need(ctCivil(c.estadoCivil, fem), 'Estado civil del comprador', 16);
  const dom = [c.domicilio, c.colonia, c.cp].filter(Boolean).join(', ');
  v.cDom = (dom ? ctUp(dom) : need('', 'Domicilio del comprador', 25)) + ', ' + (ctUp(c.ciudad) || 'TIJUANA') + ', ' + (ctUp(c.estadoDom) || 'BAJA CALIFORNIA');
  v.cIne = need(ctUp(c.idNumero), 'Número de credencial para votar (INE) del comprador', 19);
  const tn = ctUp(t.nombre);
  v.tNombre = tn || ctBl(26); v.tPre = tn ? '<b>C. ' + tn + ',</b> ' : '';
  v.tNac = ctUp(t.nacionalidad) || 'MEXICANA'; v.tEdo = ctUp(t.estado) || ctBl(11); v.tFnac = ctFecha(t.nacimiento) || ctBl(13); v.tOcup = ctUp(t.ocupacion) || ctBl(13); v.tCivil = ctUp(t.civil) || ctBl(16);
  v.tDom = ctUp(t.domicilio) ? ctUp(t.domicilio) : ctBl(25) + ', TIJUANA, BAJA CALIFORNIA'; v.tIne = ctUp(t.ine) || ctBl(19);
  if (!tn) miss.push('Datos del primer testigo (se pueden llenar a mano)');
  v.miss = miss;
  return v;
}

/* ---------- composición: mismo tamaño de hoja (oficio), mismos márgenes, sangrías y negritas del formato ---------- */
function ctWords(text) {
  const words = []; let bold = false, cur = [];
  let und = false;
  text.split(/(<b>|<\/b>|<u>|<\/u>|\s+)/).forEach(p => {
    if (!p) return;
    if (p === '<b>') bold = true; else if (p === '</b>') bold = false; else if (p === '<u>') und = true; else if (p === '</u>') und = false;
    else if (/^\s+$/.test(p)) { if (cur.length) { words.push(cur); cur = []; } } else cur.push({ t: p, b: bold, u: und });
  });
  if (cur.length) words.push(cur);
  return words;
}
function ctRender(doc, tpl, v) {
  const FS = 7.4, LH = 12.07, TOP = 82, BOT = 937, MID = 306;
  let y = TOP, first = true;
  doc.setFontSize(FS); doc.setTextColor(0, 0, 0);
  const font = b => doc.setFont('helvetica', b ? 'bold' : 'normal');
  font(false); const SP = doc.getTextWidth(' ');
  const wWord = w => { let s = 0; w.forEach(g => { font(g.b); g.w = doc.getTextWidth(g.t); s += g.w; }); return s; };
  const fill = t => t.replace(/\{(\w+)\}/g, (m, k) => (v[k] == null ? '' : v[k]));
  const step = gap => { const g = first ? 0 : gap; if (y + g > BOT) { doc.addPage(); y = TOP; } else y += g; first = false; };
  const drawWords = (ws, x, extra) => { ws.forEach(w => { w.segs.forEach(g => { font(g.b); doc.text(g.t, x, y); x += g.w; }); x += SP + extra; }); };
  tpl.b.forEach(b => {
    if (b.if && !v.flags[b.if]) return;
    const text = fill(b.t);
    if (b.k === 'c' || b.k === 'sig') {
      if (!first && y + b.g + (b.k === 'sig' ? LH : LH * 5) > BOT) { doc.addPage(); y = TOP; first = true; }
      step(b.g); font(true);
      if (b.k === 'sig') { doc.setLineWidth(0.7); doc.setDrawColor(0, 0, 0); doc.line(220, y, 392, y); y += LH; }
      doc.text(text, MID, y, { align: 'center' }); return;
    }
    if (b.k === 'col') { step(b.g); font(true); doc.text(text, b.x, y); return; }
    let ws = ctWords(text).map(segs => ({ segs: segs, w: wWord(segs) }));
    const right = b.r > 400 ? b.r : tpl.R; let label = null;
    if (b.k === 'li' && ws.length > 1) label = ws.shift();
    const lines = []; let cur = [], cw = 0, x0 = b.k === 'li' ? b.c : b.x;
    ws.forEach(w => {
      const lim = right - (lines.length ? b.c : x0);
      if (cur.length && cw + SP + w.w > lim) { lines.push({ ws: cur, w: cw }); cur = []; cw = 0; }
      cw += (cur.length ? SP : 0) + w.w; cur.push(w);
    });
    if (cur.length) lines.push({ ws: cur, w: cw });
    lines.forEach((ln, i) => {
      step(i ? LH : b.g);
      const x = i ? b.c : x0;
      if (!i && label) drawWords([label], b.x, 0);
      const lastLine = i === lines.length - 1, gaps = ln.ws.length - 1;
      let extra = !lastLine && gaps > 0 ? (right - x - ln.w) / gaps : 0;
      if (extra > SP * 4 || extra < 0) extra = 0;
      drawWords(ln.ws, x, extra);
    });
  });
  const n = doc.getNumberOfPages();
  for (let i = 1; i <= n; i++) { doc.setPage(i); font(false); doc.setFontSize(8.5); doc.text(String(i), MID, 970, { align: 'center' }); doc.setFontSize(FS); }
  return n;
}

/* ---------- pantalla ---------- */
A.contratoDoc = d => {
  const src = ctSource(d); if (!src) { toast('No se encontraron los datos del contrato', 'bad'); return; }
  const sv = src.saved, t = sv.testigo || {}, o = { pre: 'ct' }, // cada contrato lleva su propio testigo; el de otro contrato no se arrastra
     plazos = src.k.tipo !== 'contado';
  const st = { d: d };
  openSheet({
    wide: true, title: 'Generar contrato', st: st,
    body: () => '<div class="card ' + (plazos ? 'info' : 'ok') + '"><div class="tiny muted">Formato que se usará</div><h3>' + (plazos ? 'Compraventa a plazos con reserva de dominio' : 'Compraventa de contado') + '</h3><div class="small muted">' + esc(fullName(src.cl)) + ' · ' + esc(lotLabel(src.l)) + ' · datos de ' + esc(src.from) + '</div></div>' +
      '<form id="ctForm" data-form="contratoDoc" class="stack l">' + fld('Fecha del contrato', 'fecha', sv.fecha || L.today(), { type: 'date', pre: 'ct', hint: 'Viene la de hoy. Cámbiala por la fecha en que van a firmar.' }) +
      fseg('La parte compradora es', 'trat', sv.trat || 'EL', [['EL', 'EL C. (hombre)'], ['LA', 'LA C. (mujer)']], o) + fseg('Formato del archivo', 'fmt', 'pdf', [['pdf', 'PDF (para imprimir)'], ['word', 'Word (para editar)']], o) +
      testigoFieldsHtml('ct', t) +
      '<div id="ctMiss"></div></form>' +
      (plazos ? '<div class="banner">' + ic('file') + '<div><b>Pagarés:</b> ' + (() => { const k = src.k, sc = L.schedule(k); return sc.filter(x => x.tipo === 'mensualidad').length + ' de mensualidades y ' + sc.filter(x => x.tipo === 'extra').length + ' de anualidades'; })() + ', uno por hoja carta, con la misma fecha de firma del contrato.</div></div>' : '') +
      '<div class="banner">' + ic('shield') + '<div>La redacción del contrato no se toca: solo se llenan los datos marcados en amarillo en tu formato. Hoja tamaño oficio.</div></div>',
    foot: () => (S.downloads ? (plazos ? '<button type="submit" form="ctForm" class="btn ghost" value="pagares">' + ic('file', 's') + 'PAGARÉS</button>' : '') + '<button type="submit" form="ctForm" class="btn">' + ic('download', 's') + 'CONTRATO</button>' : ''),
    mount: (el, first) => {
      const show = () => {
        const s2 = ctSource(d), v = ctValues(s2, { fecha: val(el, 'fecha'), trat: rad(el, 'trat'), testigo: { nombre: val(el, 't_nombre') } });
        $('#ctMiss', el).innerHTML = v.miss.length ? '<div class="banner warn">' + ic('alert') + '<div><b>Saldrán en blanco (línea para llenar a mano):</b><br>' + v.miss.map(esc).join('<br>') + '<br><span class="small">Complétalos en el expediente del cliente o en el lote y vuelve a generar.</span></div></div>' : '<div class="banner" style="background:var(--ok-bg);color:var(--ok)">' + ic('check') + '<div><b>Todos los datos del contrato están completos.</b></div></div>';
      };
      if (first) { el.addEventListener('input', show); el.addEventListener('change', show); }
      show();
    }
  });
};
/* Una copia de lo generado queda en los documentos del cliente; la anterior del mismo lote se reemplaza. */
async function ctGuardarCopia(src, cat, nombre, blob, fecha) {
  if (!src.cl || !canW()) return;
  try {
    const prev = (src.cl.docs || []).filter(x => x.cat === cat && x.ref === src.path), reg = { id: 'd' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), cat: cat, cid: src.cl.id, ref: src.path, tipo: 'pdf', nombre: nombre, fecha: fecha, ts: Date.now(), uid: S.me.id || '' };
    if (S.assets) {
      const f = new File([blob], (nombre || cat) + '.pdf', { type: 'application/pdf' });
      const u = await uploadFile(f, { cid: src.cl.id, cat: cat, label: fullName(src.cl) });
      reg.asset = u.asset; reg.tag = u.tag;
    }
    const docs = (cliente(src.cl.id).docs || []).filter(x => !(x.cat === cat && x.ref === src.path)).concat([reg]);
    await saveClienteDocs(src.cl.id, docs);
    if (S.assets) prev.forEach(x => { if (x.asset) S.assets.delete(x.asset).catch(() => {}); });
  } catch (e) { console.error(e); toast('Se generó el archivo, pero no se pudo guardar la copia en documentos.', 'bad'); }
}

/* ---------- PAGARÉS: uno por hoja carta, con la redacción del formato; solo cambia lo marcado en amarillo ---------- */
const PAG_LUGAR = 'CANON DEL TECOLOTE DE ESTA CIUDAD DE TIJUANA, BAJA CALIFORNIA';
function pagParrafo(doc, text, x0, xc, right, y, LH) { // párrafo justificado con negritas y subrayado; devuelve la línea final
  const font = b => doc.setFont('times', b ? 'bold' : 'normal'); font(false); const SP = doc.getTextWidth(' ');
  const ws = ctWords(text).map(segs => { let w = 0; segs.forEach(g => { font(g.b); g.w = doc.getTextWidth(g.t); w += g.w; }); return { segs: segs, w: w }; });
  const lines = []; let cur = [], cw = 0;
  ws.forEach(w => { const lim = right - (lines.length ? xc : x0); if (cur.length && cw + SP + w.w > lim) { lines.push({ ws: cur, w: cw }); cur = []; cw = 0; } cw += (cur.length ? SP : 0) + w.w; cur.push(w); });
  if (cur.length) lines.push({ ws: cur, w: cw });
  lines.forEach((ln, i) => {
    if (i) y += LH;
    let x = i ? xc : x0; const gaps = ln.ws.length - 1; let extra = i < lines.length - 1 && gaps > 0 ? (right - x - ln.w) / gaps : 0; if (extra > SP * 4 || extra < 0) extra = 0;
    ln.ws.forEach((w, k) => { w.segs.forEach(g => { font(g.b); doc.text(g.t, x, y); if (g.u) { doc.setLineWidth(0.5); doc.line(x, y + 1.2, x + g.w + (k < gaps && ln.ws[k + 1].segs[0].u ? SP + extra : 0), y + 1.2); } x += g.w; }); x += SP + extra; });
  });
  return y;
}
function pagDatos(src, o) {
  const k = src.k, cur = k.moneda === 'MXN' ? 'MXN' : 'USD', sch = L.schedule(k), l = src.l || {}, fem = o.trat === 'LA';
  const base = { fecha: ctFecha(o.fecha), nombre: ctUp(fullName(src.cl)), lote: l.numero ? String(l.numero) : ctBl(3), manzana: l.mzNombre ? ctUp(String(l.mzNombre).replace(/^manzana\s+/i, '')) : ctBl(5), fem: fem };
  const serie = list => list.map((x, i) => Object.assign({ i: i + 1, n: list.length, monto: ctMonto(x.monto, cur), due: ctFecha(x.due) }, base));
  return serie(sch.filter(x => x.tipo === 'mensualidad')).concat(serie(sch.filter(x => x.tipo === 'extra')));
}
function pagTextos(d) { // redacción del pagaré (la usan el PDF y el Word)
  const deu = d.fem ? 'LA <b>DEUDORA</b>' : 'EL <b>DEUDOR</b>', deuB = d.fem ? '<b>LA DEUDORA</b>' : '<b>EL DEUDOR</b>';
  return ['EL QUE SUSCRIBE, <b>C. ' + d.nombre + ',</b> EN MI CARÁCTER DE <b>DEUDOR,</b> ACEPTO QUE DEBO Y PAGARÉ INCONDICIONALMENTE, EN EFECTIVO Y EN UNA SOLA EXHIBICIÓN A FAVOR DEL <b>ACREEDOR</b>, EL <b>C. ____________________,</b> LA CANTIDAD DE <b>' + d.monto + '</b> EL DÍA <b><u>' + d.due + '</u>,</b> SEÑALANDO COMO LUGAR DE PAGO EL BIEN INMUEBLE OBJETO DE LA COMPRAVENTA CELEBRADA ENTRE LAS PARTES EN FECHA <b>' + d.fecha + ',</b> SIENDO ESTE EL IDENTIFICADO COMO <b>LOTE ' + d.lote + ', MANZANA ' + d.manzana + ', ' + PAG_LUGAR + '.</b>',
    'CONCEDIENDO <b>EL ACREEDOR</b> A ' + deu + ' UN TÉRMINO DE GRACIA DE <b>2 (DOS) DÍAS NATURALES,</b> CONTADOS A PARTIR DEL VENCIMIENTO DE ESTE TÍTULO DE CRÉDITO, PARA QUE ' + deu + ' CUMPLA CON EL PAGO TOTAL DE LA CANTIDAD EN EL PRESENTE TÍTULO DE CRÉDITO SIN QUE ESTO CAUSE UN INTERÉS LEGAL. SIN EMBARGO, SI ' + deuB + ' LLEGARA A INCURRIR EN MORA RESPECTO DEL PAGO DE DOS O MAS PAGARES CONSECUTIVOS, <b>LA ACREEDORA</b> PODRÁ, SI ASÍ LO QUISIERE, REQUERIR EL CUMPLIMIENTO DEL PAGO DE LOS PAGARES VENCIDOS Y DE LOS PRÓXIMOS A VENCER, ASÍ COMO A REQUERIR EL INTERÉS A RAZÓN DEL <b>2% (DOS POR CIENTO)</b> MENSUAL CORRESPONDIENTE POR CADA UNO DE LOS TÍTULOS DE CRÉDITO SIGNADOS POR ' + deuB + '<b>.</b>'];
}
function pagDibuja(doc, d) {
  const L0 = 72, R = 540, LH = 17.4;
  doc.setFontSize(10); doc.setTextColor(0, 0, 0); doc.setDrawColor(0, 0, 0); doc.setFont('times', 'bold');
  doc.text('PAGARE ' + d.i + '/' + d.n, R, 77, { align: 'right' });
  doc.text('TIJUANA, BAJA CALIFORNIA A ' + d.fecha + '.', R, 112, { align: 'right' });
  const T = pagTextos(d); let y = pagParrafo(doc, T[0], L0 + 35, L0, R, 147, LH);
  y = pagParrafo(doc, T[1], L0 + 35, L0, R, y + LH * 2, LH);
  y += 52; doc.setFont('times', 'normal'); doc.text('SE EXTIENDE EL PRESENTE PARA LOS EFECTOS LEGALES CORRESPONDIENTES.', L0 + 44, y);
  y += 35; doc.setFont('times', 'bold'); doc.text('"ACEPTO QUE DEBO Y PAGARÉ"', 306, y, { align: 'center' });
  y += 73; doc.setLineWidth(0.7); doc.line(209, y, 403, y);
  doc.text('C. ' + d.nombre + '.', 306, y + 13, { align: 'center' });
}
async function pagaresWord(src, opt) {
  const list = pagDatos(src, opt); if (!list.length) throw fail('Esta venta no tiene mensualidades ni anualidades para hacer pagarés.');
  toast('Preparando ' + list.length + ' pagarés…'); audit('Pagarés generados en Word', list.length + ' pagarés · ' + fullName(src.cl) + ' · ' + lotLabel(src.l));
  await saveFile(slug('Pagares_' + fullName(src.cl)) + '.docx', pagaresDocx(list));
}
async function pagaresPdf(src, opt) {
  const list = pagDatos(src, opt); if (!list.length) throw fail('Esta venta no tiene mensualidades ni anualidades para hacer pagarés.');
  toast('Preparando ' + list.length + ' pagarés…');
  await loadScript(LIBS.pdf);
  const doc = new window.jspdf.jsPDF({ unit: 'pt', format: 'letter' });
  list.forEach((d, i) => { if (i) doc.addPage(); pagDibuja(doc, d); });
  const blob = doc.output('blob'), nombre = slug('Pagares_' + fullName(src.cl)) + '.pdf';
  await ctGuardarCopia(src, 'pagares_gen', nombre, blob, opt.fecha);
  audit('Pagarés generados', list.length + ' pagarés · ' + fullName(src.cl) + ' · ' + lotLabel(src.l));
  await saveFile(nombre, blob);
}

F.contratoDoc = async (f, form, sub) => {
  const sh = topSheet(), d = sh.st.d, src = ctSource(d); if (!src) throw fail('No se encontraron los datos.');
  if (!L.valid(f.fecha)) throw fail('Indica la fecha del contrato.');
  const testigo = testigoFromForm(f);
  const opt = { fecha: f.fecha, trat: f.trat === 'LA' ? 'LA' : 'EL', testigo: testigo }, v = ctValues(src, opt), plazos = src.k.tipo !== 'contado';
  if (sub && sub.value === 'pagares') { if (canW()) S.db.doc(src.path).update(clean({ docContrato: { ts: Date.now(), uid: S.me.id || '', fecha: opt.fecha, trat: opt.trat, testigo: opt.testigo } })).catch(() => {}); return f.fmt === 'word' ? pagaresWord(src, opt) : pagaresPdf(src, opt); }
  toast('Preparando contrato…');
  if (f.fmt === 'word') {
    if (canW()) S.db.doc(src.path).update(clean({ docContrato: { ts: Date.now(), uid: S.me.id || '', fecha: opt.fecha, trat: opt.trat, testigo: opt.testigo } })).catch(() => {});
    audit('Contrato generado en Word', (plazos ? 'A plazos' : 'De contado') + ' · ' + fullName(src.cl) + ' · ' + lotLabel(src.l) + ' · fecha ' + L.fdate(f.fecha, true));
    return saveFile(slug('Contrato_' + (plazos ? 'a_plazos_' : 'de_contado_') + fullName(src.cl)) + '.docx', contratoDocx(CONTRATO_TPL[plazos ? 'plazos' : 'contado'], v));
  }
  await loadScript(LIBS.pdf);
  const doc = new window.jspdf.jsPDF({ unit: 'pt', format: [612, 1008] });
  ctRender(doc, CONTRATO_TPL[plazos ? 'plazos' : 'contado'], v);
  if (canW()) S.db.doc(src.path).update(clean({ docContrato: { ts: Date.now(), uid: S.me.id || '', fecha: opt.fecha, trat: opt.trat, testigo: opt.testigo } })).catch(() => {});
  audit('Contrato generado', (plazos ? 'A plazos' : 'De contado') + ' · ' + fullName(src.cl) + ' · ' + lotLabel(src.l) + ' · fecha ' + L.fdate(f.fecha, true));
  const blob = doc.output('blob'), nombre = slug('Contrato_' + (plazos ? 'a_plazos_' : 'de_contado_') + fullName(src.cl)) + '.pdf';
  await ctGuardarCopia(src, 'contrato_gen', nombre, blob, f.fecha);
  await saveFile(nombre, blob);
};

/* ---------- ACTA DE ENTREGA DE INMUEBLE: redacción de la plantilla, solo cambia lo marcado en amarillo ---------- */
function actaParrafo(doc, text, cx, maxW, y, LH) { // párrafo centrado con negritas; devuelve la línea final
  const font = b => doc.setFont('helvetica', b ? 'bold' : 'normal'); font(false); const SP = doc.getTextWidth(' ');
  const ws = ctWords(text).map(segs => { let w = 0; segs.forEach(g => { font(g.b); g.w = doc.getTextWidth(g.t); w += g.w; }); return { segs: segs, w: w }; });
  const lines = []; let cur = [], cw = 0;
  ws.forEach(w => { if (cur.length && cw + SP + w.w > maxW) { lines.push({ ws: cur, w: cw }); cur = []; cw = 0; } cw += (cur.length ? SP : 0) + w.w; cur.push(w); });
  if (cur.length) lines.push({ ws: cur, w: cw });
  lines.forEach((ln, i) => { if (i) y += LH; let x = cx - ln.w / 2; ln.ws.forEach(w => { w.segs.forEach(g => { font(g.b); doc.text(g.t, x, y); x += g.w; }); x += SP; }); });
  return y;
}
function actaDatos(src, o) {
  const l = src.l || {}, mz = l.mzNombre ? String(l.mzNombre).replace(/^manzana\s+/i, '') : '', cols = l.col || {}, miss = [];
  const d = { fechaActa: ctFecha(o.fechaActa) || ctBl(26), fechaContrato: ctFecha(o.fechaContrato) || ctBl(26), nombre: ctUp(fullName(src.cl)).replace(/^SIN NOMBRE$/, '') || ctBl(26),
    lote: l.numero ? L.p2(l.numero) : ctBl(3), manzana: mz ? (/^\d+$/.test(mz) ? ('00' + mz).slice(-3) : ctUp(mz)) : ctBl(4), superficie: l.superficie > 0 ? Number(l.superficie).toLocaleString('en-US', { maximumFractionDigits: 3 }) : ctBl(6) };
  let colOk = true;
  d.cols = colLines(cols).map(x => { if (!x.m || !x.c) colOk = false; return ctUp(x.lado) + ': ' + (ctUp(x.m) || ctBl(8)) + ' METROS CON ' + (ctUp(x.c) || ctBl(16)) + '.'; });
  if (!colOk) miss.push('Medidas y colindancias del lote'); if (!(l.superficie > 0)) miss.push('Superficie del lote'); if (!L.valid(o.fechaContrato)) miss.push('Fecha del contrato');
  d.miss = miss; return d;
}
function actaTextos(d) { // redacción del acta (la usan el PDF y el Word)
  return ['SIENDO EL DÍA ' + d.fechaActa + ', EN LA CIUDAD DE TIJUANA, ESTADO DE BAJA CALIFORNIA, NOS ENCONTRAMOS REUNIDOS FÍSICAMENTE EN EL LUGAR DONDE SE UBICA EL PREDIO QUE MÁS ADELANTE SE DESCRIBE, <b>LOS CC. ____________________ Y ' + d.nombre + '.</b> LO ANTERIOR CON LA FINALIDAD DE DAR CUMPLIMIENTO A LA ENTREGA FÍSICA DEL INMUEBLE QUE A CONTINUACIÓN SE DESCRIBE, ASÍ COMO DE LOS PUNTOS RELACIONADOS CON LAS SUPERFICIES, MEDIDAS Y COLINDANCIAS DEL LOTE DE TERRENO OBJETO DEL CONTRATO DE COMPRAVENTA CELEBRADO ENTRE LAS PARTES EN FECHA <b>' + d.fechaContrato + '</b> PREDIO EL CUAL SE IDENTIFICA EN DICHO INSTRUMENTO JURÍDICO COMO:',
    'LOTE <b>' + d.lote + '</b>, MANZANA <b>' + d.manzana + '</b>, DEL PREDIO AMPLIAMENTE DESCRITO EN LA DECLARACIÓN I.- DE DICHO INSTRUMENTO, UBICADO EN ESTA CIUDAD DE TIJUANA, B.C., EL CUAL CUENTA CON UNA SUPERFICIE DE <b>' + d.superficie + ' M2</b>, CON LAS SIGUIENTES MEDIDAS Y COLINDANCIAS:',
    'RESULTANDO EL MISMO BIEN INMUEBLE, UBICÁNDOLO PLENAMENTE, POR LO QUE A PARTIR DE ESTE MOMENTO ES SU RESPONSABILIDAD CUIDAR QUE NO SE PIERDAN LOS PUNTOS, YA QUE EN CASO DE REQUERIR NUEVAMENTE LA UBICACIÓN DE LOS MISMOS LOS PAGOS QUE SE GENEREN POR DICHO CONCEPTO CORRERÁN POR SU CUENTA.',
    'EN EL MISMO TENOR, EL <b>C. ' + d.nombre + '</b>, RECIBE IMAGEN GRÁFICA DE LA ILUSTRACIÓN DE SU TERRENO, SABIENDO QUE DICHA IMAGEN FORMA PARTE DEL ANTEPROYECTO DE LOTIFICACIÓN DEL FRACCIONAMIENTO, PUDIENDO CAMBIAR EN SU MOMENTO EL PROYECTO DEFINITIVO EL NÚMERO DE LOTIFICACIÓN Y EL NOMBRE DE LAS CALLES UNA VEZ QUE ESTAS SEAN APROBADAS.',
    'UNA VEZ ENTREGADO EL BIEN INMUEBLE A EL <b>C. ' + d.nombre + ',</b> SERÁ SU RESPONSABILIDAD CUIDAR Y MANTENER EN BUEN ESTADO Y LIBRE DE MALEZA DICHO BIEN INMUEBLE.',
    'LEÍDO QUE FUE EL PRESENTE INSTRUMENTO, SABEDORAS LAS PARTES DE SU CONTENIDO Y FUERZA LEGAL, LO FIRMAN POR DUPLICADO ANTE LA PRESENCIA DE LOS TESTIGOS, QUE DAN FE DEL ACTO.'];
}
function actaDibuja(doc, d) {
  const CX = 306, MW = 536, LH = 14.4, T = actaTextos(d); let y = 43;
  doc.setTextColor(0, 0, 0); doc.setDrawColor(0, 0, 0); doc.setFont('helvetica', 'bold'); doc.setFontSize(11.5); doc.text('ACTA DE ENTREGA DE INMUEBLE', CX, y, { align: 'center' });
  doc.setFontSize(9.8);
  y = actaParrafo(doc, T[0], CX, MW, 90, LH);
  y = actaParrafo(doc, T[1], CX, MW, y + 40, LH);
  y += 16; doc.setFont('helvetica', 'normal'); d.cols.forEach(c => { y += LH; doc.text(c, CX, y, { align: 'center' }); });
  y = actaParrafo(doc, T[2], CX, MW, y + 43, LH);
  y = actaParrafo(doc, T[3], CX, MW, y + 27, LH);
  y = actaParrafo(doc, T[4], CX, MW, y + 27, LH);
  y = actaParrafo(doc, T[5], CX, MW, y + 27, LH);
  y += 105; doc.setLineWidth(0.7); doc.line(CX - 76, y, CX + 76, y); doc.setFont('helvetica', 'bold'); doc.text('C. ____________________.', CX, y + 18, { align: 'center' });
  y += 88; doc.line(CX - 82, y, CX + 82, y); doc.text('C. ' + d.nombre, CX, y + 18, { align: 'center' });
  y += 96; [CX - 135, CX + 135].forEach(x => { doc.line(x - 95, y, x + 95, y); doc.text('TESTIGO', x, y + 18, { align: 'center' }); }); // nombre y firma a mano
}
A.actaDoc = d => {
  const src = ctSource(d); if (!src) { toast('No se encontraron los datos', 'bad'); return; }
  const sv = src.saved || {}, ac = (d.k ? (contrato(d.k) || {}).docActa : (solicitud(d.sid) || {}).docActa) || {};
  openSheet({
    wide: true, title: 'Acta de entrega', st: { d: d },
    body: () => '<div class="card info"><div class="tiny muted">Acta de entrega de inmueble</div><h3>' + esc(fullName(src.cl)) + '</h3><div class="small muted">' + esc(lotLabel(src.l)) + ' · datos de ' + esc(src.from) + '</div></div>' +
      '<form id="acForm" data-form="actaDoc" class="stack l">' + fld('Fecha del acta (día de la entrega)', 'fechaActa', ac.fechaActa || L.today(), { type: 'date', pre: 'ac', hint: 'Viene la de hoy. Pon la fecha en que se entregará el terreno; puede ser semanas después del contrato.' }) +
      fld('Fecha del contrato', 'fechaContrato', ac.fechaContrato || sv.fecha || src.k.fechaCompra || '', { type: 'date', pre: 'ac', hint: sv.fecha ? 'Es la fecha con la que se generó el contrato.' : 'Aún no se genera el contrato: se propone la fecha de la venta. Revísala.' }) + fseg('Formato del archivo', 'fmt', 'pdf', [['pdf', 'PDF (para imprimir)'], ['word', 'Word (para editar)']], { pre: 'ac' }) + '<div id="acMiss"></div></form>' +
      '<div class="banner">' + ic('shield') + '<div>La redacción del acta no se toca: solo se llenan los datos marcados en amarillo en tu plantilla. Hoja tamaño oficio.</div></div>',
    foot: () => (S.downloads ? '<button type="submit" form="acForm" class="btn">' + ic('download') + 'DESCARGAR ACTA</button>' : ''),
    mount: (el, first) => {
      const show = () => { const v = actaDatos(ctSource(d), { fechaActa: val(el, 'fechaActa'), fechaContrato: val(el, 'fechaContrato') }); $('#acMiss', el).innerHTML = v.miss.length ? '<div class="banner warn">' + ic('alert') + '<div><b>Saldrán en blanco (línea para llenar a mano):</b><br>' + v.miss.map(esc).join('<br>') + '<br><span class="small">Las medidas y colindancias se capturan al editar el lote.</span></div></div>' : '<div class="banner" style="background:var(--ok-bg);color:var(--ok)">' + ic('check') + '<div><b>Todos los datos del acta están completos.</b></div></div>'; };
      if (first) { el.addEventListener('input', show); el.addEventListener('change', show); } show();
    }
  });
};
F.actaDoc = async f => {
  const d = topSheet().st.d, src = ctSource(d); if (!src) throw fail('No se encontraron los datos.');
  if (!L.valid(f.fechaActa)) throw fail('Indica la fecha del acta.');
  const o = { fechaActa: f.fechaActa, fechaContrato: f.fechaContrato }, v = actaDatos(src, o);
  if (f.fmt === 'word') {
    if (canW()) S.db.doc(src.path).update(clean({ docActa: Object.assign({ ts: Date.now(), uid: S.me.id || '' }, o) })).catch(() => {});
    audit('Acta de entrega generada en Word', fullName(src.cl) + ' · ' + lotLabel(src.l) + ' · fecha ' + L.fdate(f.fechaActa, true));
    return saveFile(slug('Acta_de_entrega_' + fullName(src.cl)) + '.docx', actaDocx(v));
  }
  toast('Preparando acta…'); await loadScript(LIBS.pdf);
  const doc = new window.jspdf.jsPDF({ unit: 'pt', format: [612, 1008] }); actaDibuja(doc, v);
  const blob = doc.output('blob'), nombre = slug('Acta_de_entrega_' + fullName(src.cl)) + '.pdf';
  if (canW()) S.db.doc(src.path).update(clean({ docActa: Object.assign({ ts: Date.now(), uid: S.me.id || '' }, o) })).catch(() => {});
  await ctGuardarCopia(src, 'acta_gen', nombre, blob, f.fechaActa);
  audit('Acta de entrega generada', fullName(src.cl) + ' · ' + lotLabel(src.l) + ' · fecha ' + L.fdate(f.fechaActa, true));
  await saveFile(nombre, blob);
};

/* ---------- CONVENIO DE RESCISIÓN: redacción de la plantilla, solo cambia lo marcado en amarillo (y EL/LA según el comprador) ---------- */
const RESC_TPL = [
  { k: 'p', t: 'EN LA CIUDAD DE TIJUANA, ESTADO DE BAJA CALIFORNIA, A LOS <b>{fechaLos},</b> COMPARECEN POR UNA PARTE EL <b>C. ____________________</b> Y POR OTRA PARTE {trat} <b>C. {nombre},</b> MANIFESTANDO <b>AMBAS PARTES</b> QUE HAN CONVENIDO EN CELEBRAR EL PRESENTE CONVENIO DE RESCISIÓN DE <b>CONTRATO PRIVADO DE COMPRAVENTA,</b> MISMO QUE FUE CELEBRADO EN FECHA <b>{fechaContrato},</b> RESCISIÓN QUE SE REALIZA A TRAVÉS DEL PRESENTE INSTRUMENTO JURÍDICO, POR ASÍ CONVENIR A SUS INTERESES PARTICULARES, AL TENOR DE LAS SIGUIENTES DECLARACIONES Y CLAUSULAS:' },
  { k: 'h', t: 'D E C L A R A C I O N E S:' },
  { k: 'p', ind: 35.4, t: '<b>I.-</b> DECLARAN <b>AMBAS PARTES</b> QUE EN FECHA <b>{fechaContrato}</b> CONVINIERON POR MUTUO ACUERDO LLEVAR A CABO LA CELEBRACIÓN DE UN <b>CONTRATO PRIVADO DE COMPRAVENTA</b>, RESPECTO DE <b>UNA FRACCIÓN</b> DE TERRENO LA CUAL SE ENCUENTRA INMERSA DENTRO DEL POLÍGONO MAYOR EL CUAL SE IDENTIFICA DE ACUERDO AL REGISTRO PÚBLICO DE LA PROPIEDAD Y DE COMERCIO DE LA CIUDAD DE TIJUANA, B.C., COMO: <b>TIPO DE PREDIO: URBANA, LOTE: PORCIÓN DE TERRENO UBICADO EN EL CANON DEL TECOLOTE, MANZANA:, COLONIA DELEGACIÓN DE LA MESA, MUNICIPIO: TIJUANA, CON UNA SUPERFICIE DE 13,922.69 M2, IDENTIFICADO CON CLAVE CATASTRAL: TC-000-005,</b> INSCRITO BAJO PARTIDA <b>5190313</b>, SECCIÓN <b>CIVIL</b>, DE FECHA DE INSCRIPCIÓN <b>02 DE SEPTIEMBRE DE 1999</b>, BAJO FOLIO REAL: <b>1066800,</b> Y QUE LA FRACCION DE TERRENO OBJETO DEL MISMO CORRESPONDE A LA IDENTIFICADA COMO: <b>LOTE {lote}</b>, <b>MANZANA {manzana}</b>, EL CUAL CUENTA CON UNA SUPERFICIE DE <b>{superficie} M2</b>, CON LAS MEDIDAS Y COLINDANCIAS AMPLIAMENTE DESCRITAS EN EL CONTRATO DE REFERENCIA.' },
  { k: 'p', t: '<b>II.-</b> DECLARA EL <b>C. ____________________,</b> QUE ES LEGÍTIMO PROPIETARIO DEL BIEN INMUEBLE IDENTIFICADO COMO POLÍGONO MAYOR, AMPLIAMENTE DESCRITO EN LA DECLARACIÓN INMEDIATA ANTERIOR, EL CUAL ADQUIRIÓ MEDIANTE <b>CONTRATO PRIVADO DE COMPRAVENTA</b> CELEBRADO EN FECHA <b>30 DE SEPTIEMBRE DE 2026</b> CON LA <b>C. MA. ASCENCION CHAVERO SÁNCHEZ, TAMBIÉN CONOCIDA COMO MARIA ASUNCIÓN DE LEOS CHAVERO, ASCENSION CHAVERO SANCHEZ Y COMO ASCENCION CHAVERO,</b> A TRAVÉS DE SU APODERADA LEGAL, LA <b>LIC. MARIA ISABEL CASTELLANOS GONZÁLEZ,</b> DE ACUERDO A ESCRITURA PÚBLICA NÚMERO <b>8,216</b>, VOLUMEN <b>196,</b> DE FECHA <b>23 DE OCTUBRE DE 2025,</b> RELATIVA A PODER ESPECIAL PARA ACTOS DE DOMINIO, CONTRATO DE COMPRAVENTA MEDIANTE EL CUAL, CONFORME A LA <b>CLÁUSULA QUINTA, SEGUNDO PÁRRAFO,</b> SE AUTORIZA LA VENTA DE BIENES INMUEBLES A TERCERAS PERSONAS, ASUMIENDO EL <b>C. ____________________</b> TODAS LAS RESPONSABILIDADES QUE DERIVEN DEL PRESENTE INSTRUMENTO, PARA TODOS LOS EFECTOS A QUE HAYA LUGAR.' },
  { k: 'p', t: '<b>III.-</b> DECLARAN <b>AMBAS PARTES</b> QUE POR ASÍ CONVENIR A SUS INTERESES, HAN DECIDIDO DE MUTUO ACUERDO RESCINDIR EL CONTRATO DE COMPRAVENTA DE FECHA <b>{fechaContrato},</b> CONFORME A LOS TERMINOS Y CONDICIONES QUE MAS ADELANTE SE ESTIPULAN.' },
  { k: 'p', t: 'EXPUESTO LO ANTERIOR, LAS PARTES FORMALIZAN EL PRESENTE CONTRATO BAJO LOS TÉRMINOS DE LAS SIGUIENTES:' },
  { k: 'h', t: 'C L A U S U L A S:' },
  { k: 'p', t: '<b>PRIMERA.-</b> <b>AMBAS PARTES</b> COMPARECEN LIBRE Y ESPONTÁNEAMENTE A CELEBRAR EL PRESENTE CONVENIO DE RESCISIÓN RESPECTO DEL CONTRATO DE COMPRAVENTA REFERIDO EN LA DECLARACIÓN <b>I.-</b> DEL PRESENTE INSTRUMENTO JURÍDICO, CONTRATO QUE A LA FECHA QUEDA SIN EFECTOS.' },
  { k: 'p', t: '<b>SEGUNDA.-</b> AL DAR POR TERMINADA LA RELACIÓN CONTRACTUAL REFERIDA, SE DAN POR TERMINADAS TODAS Y CADA UNA DE LAS OBLIGACIONES DERIVADAS DEL CONTRATO DE COMPRAVENTA AMPLIAMENTE DESCRITO EN LA DECLARACIÓN <b>I.-</b> DEL PRESENTE INSTRUMENTO.' },
  { k: 'p', t: '<b>TERCERA.-</b> <b>AMBAS PARTES</b> ACUERDAN QUE LA CANTIDAD OTORGADA EN FECHA <b>{fechaContrato}</b> POR {trat} <b>C. {nombre}</b> A FAVOR DEL <b>C. ____________________,</b> POR CONCEPTO DE <b>PRECIO DE OPERACIÓN,</b> QUEDA EN BENEFICIO DE ESTE ÚLTIMO EN CALIDAD DE <b>PENA CONVENCIONAL</b> CON MOTIVO DE LA RESCISIÓN DEL CONTRATO DE COMPRAVENTA, POR LO QUE {trat} <b>C. {nombre}</b> MANIFIESTA SU CONFORMIDAD Y RENUNCIA A RECLAMAR SU DEVOLUCIÓN TOTAL O PARCIAL.' },
  { k: 'p', t: '<b>CUARTA.-</b> <b>AMBAS PARTES</b> MANIFIESTAN QUE A LA FECHA DE LA CELEBRACIÓN DEL PRESENTE, NO EXISTEN OBLIGACIONES PARA <b>AMBAS PARTES,</b> LAS CUALES PUDIERAN DERIVARSE DEL CONTRATO DE COMPRAVENTA QUE HOY HA QUEDADO SIN EFECTOS, TAL Y COMO EXPRESAMENTE SE ESTABLECE EN EL PRESENTE CONVENIO DE RESCISIÓN.' },
  { k: 'p', t: '<b>QUINTA.-</b> EN ESTE ACTO {trat} <b>C. {nombre}</b> SE RESERVA EL DERECHO DE INICIAR ACCIÓN ALGUNA EN CONTRA DEL <b>C. ____________________,</b> CON MOTIVO DE LA RESCISIÓN VOLUNTARIA DEL CONTRATO DE COMPRAVENTA DE FECHA <b>{fechaContrato},</b> AMPLIAMENTE DESCRITO EN LA DECLARACIÓN <b>I.-</b> DEL PRESENTE INSTRUMENTO.' },
  { k: 'p', t: '<b>SEXTA.-</b> MANIFIESTAN <b>AMBAS PARTES,</b> QUE EN ESTA OPERACIÓN NO HA HABIDO DOLO, ERROR, MALA FE NI NINGÚN OTRO VICIO DEL CONSENTIMIENTO QUE PUDIERA INVALIDAR ESTE CONVENIO, POR TAL RAZÓN, AMBAS PARTES RENUNCIAN A LA ACCIÓN Y DERECHOS QUE PUDIERA HACER VALER EN CONTRA DE LA OTRA PERSONA, ASÍ COMO TAMBIÉN RENUNCIAN A LA NULIDAD DEL PRESENTE.' },
  { k: 'p', t: 'L E I D O QUE FUE POR LAS PARTES CONTRATANTES Y ENTERADOS DE SU CONTENIDO Y FUERZA LEGAL DE TODAS Y CADA UNA DE LAS CLÁUSULAS, LO FIRMAN Y RATIFICAN POR DUPLICADO EN PRESENCIA DE LOS TESTIGOS.' }
];
function rescDatos(src, o) {
  const l = src.l || {}, mz = l.mzNombre ? String(l.mzNombre).replace(/^manzana\s+/i, '') : '', miss = [], f = L.parse(o.fecha), p3 = x => (/^\d+$/.test(String(x)) ? ('00' + x).slice(-3) : ctUp(x));
  const v = { trat: o.trat === 'LA' ? 'LA' : 'EL', fechaContrato: ctFecha(o.fechaContrato) || ctBl(26), nombre: ctUp(fullName(src.cl)).replace(/^SIN NOMBRE$/, '') || ctBl(26),
    fechaLos: f ? f.getDate() + (f.getDate() === 1 ? ' DÍA' : ' DÍAS') + ' DEL MES DE ' + L.MES[f.getMonth()].toUpperCase() + ' DEL AÑO ' + f.getFullYear() : ctBl(30),
    lote: l.numero ? p3(l.numero) : ctBl(4), manzana: mz ? p3(mz) : ctBl(4), superficie: l.superficie > 0 ? Number(l.superficie).toLocaleString('en-US', { maximumFractionDigits: 3 }) : ctBl(8) };
  if (!(l.superficie > 0)) miss.push('Superficie del lote'); if (!L.valid(o.fechaContrato)) miss.push('Fecha del contrato');
  v.miss = miss; return v;
}
function rescDibuja(doc, v) {
  const FS = 8, LH = 10.7, GAP = 35, X0 = 72, X1 = 540, MID = 306, TOP = 79, BOT = 925; let y = TOP, pg = 1;
  const font = b => doc.setFont('helvetica', b ? 'bold' : 'normal'), fill = t => t.replace(/\{(\w+)\}/g, (m, k) => v[k]);
  const marco = () => { doc.setDrawColor(0, 0, 0); doc.setLineWidth(0.5); doc.rect(24, 24, 564, 960); font(false); doc.setFontSize(FS); doc.text(String(pg), MID, 952, { align: 'center' }); };
  const nueva = () => { doc.addPage(); pg++; marco(); y = TOP; };
  doc.setTextColor(0, 0, 0); marco(); font(true);
  const tit = 'C O N V E N I O   D E   R E S C I S I Ó N   C O N T R A C T U A L.'; doc.text(tit, MID, y, { align: 'center' }); const tw = doc.getTextWidth(tit); doc.setLineWidth(0.6); doc.line(MID - tw / 2, y + 1.6, MID + tw / 2, y + 1.6);
  font(false); const SP = doc.getTextWidth(' ');
  RESC_TPL.forEach((b, bi) => {
    if (b.k === 'h') { if (y + GAP + GAP + LH * 3 > BOT) nueva(); else y += GAP; font(true); doc.text(b.t, MID, y, { align: 'center' }); return; }
    const ws = ctWords(fill(b.t)).map(segs => { let w = 0; segs.forEach(g => { font(g.b); g.w = doc.getTextWidth(g.t); w += g.w; }); return { segs: segs, w: w }; });
    const lines = []; let cur = [], cw = 0;
    ws.forEach(w => { const lim = X1 - X0 - (lines.length ? 0 : (b.ind || 0)); if (cur.length && cw + SP + w.w > lim) { lines.push({ ws: cur, w: cw }); cur = []; cw = 0; } cw += (cur.length ? SP : 0) + w.w; cur.push(w); });
    if (cur.length) lines.push({ ws: cur, w: cw });
    if (y + (bi ? GAP : 31) + LH * (lines.length - 1) > BOT) nueva(); else y += (bi ? GAP : 31); // el párrafo no se parte entre hojas
    lines.forEach((ln, i) => {
      if (i) y += LH; let x = X0 + (i ? 0 : (b.ind || 0));
      const extra = i < lines.length - 1 && ln.ws.length > 1 ? (X1 - x - ln.w) / (ln.ws.length - 1) : 0;
      ln.ws.forEach(w => { w.segs.forEach(g => { font(g.b); doc.text(g.t, x, y); x += g.w; }); x += SP + extra; });
    });
  });
  if (y + 310 > BOT) nueva(); font(true); doc.setLineWidth(0.7);
  const firma = (gap, t) => { y += gap; doc.line(MID - 90, y, MID + 90, y); doc.text(t, MID, y + 8.5, { align: 'center' }); y += 8.5; };
  y += 46; doc.text('PARTES', MID, y, { align: 'center' });
  firma(50, 'C. ____________________'); firma(46, 'C. ' + v.nombre);
  y += 33; doc.text('T E S T I G O S', MID, y, { align: 'center' });
  firma(48, 'C. ______________________________.'); firma(46, 'C. ____________________.');
}
async function contratoCancelar(k) {
  await col('contratos').doc(k.id).update({ estado: 'cancelado', canceladoTs: Date.now(), canceladoPor: S.me.id || '' });
  await saveLot(k.loteId, { estado: 'disponible', clienteId: null, contratoId: null, fechaVenta: null });
  audit('Contrato cancelado', fullName(cliente(k.clienteId)) + ' · ' + lotLabel(lot(k.loteId))); toast('Contrato cancelado', 'ok');
}
A.contratoCancel = d => {
  const k0 = contrato(d.id); if (!k0 || !isAdmin()) return;
  const src0 = ctSource({ k: k0.id }), sv = src0.saved || {}, rs = k0.docRescision || {};
  openSheet({
    wide: true, title: k0.estado === 'cancelado' ? 'Convenio de rescisión' : 'Cancelar contrato', st: { id: k0.id },
    body: () => { const k = contrato(d.id) || k0, viva = k.estado !== 'cancelado'; return '<div class="card info"><div class="tiny muted">Convenio de rescisión contractual</div><h3>' + esc(fullName(src0.cl)) + '</h3><div class="small muted">' + esc(lotLabel(src0.l)) + '</div></div>' +
      '<form id="rsForm" data-form="rescision" class="stack l">' + fld('Fecha de la rescisión', 'fecha', rs.fecha || L.today(), { type: 'date', pre: 'rs' }) +
      fld('Fecha del contrato', 'fechaContrato', rs.fechaContrato || sv.fecha || k.fechaCompra || '', { type: 'date', pre: 'rs', hint: sv.fecha ? 'Es la fecha con la que se generó el contrato.' : 'No hay contrato generado: se propone la fecha de la venta. Revísala.' }) +
      fseg('La parte compradora es', 'trat', rs.trat || sv.trat || 'EL', [['EL', 'EL C. (hombre)'], ['LA', 'LA C. (mujer)']], { pre: 'rs' }) + fseg('Formato del archivo', 'fmt', 'pdf', [['pdf', 'PDF (para imprimir)'], ['word', 'Word (para editar)']], { pre: 'rs' }) + '<div id="rsMiss"></div></form>' +
      '<div class="banner">' + ic('shield') + '<div>La redacción del convenio no se toca: solo se llenan los datos marcados en amarillo en tu plantilla. Hoja tamaño oficio, 2 hojas.</div></div>' +
      (viva ? '<div class="banner warn">' + ic('alert') + '<div>Al cancelar, el lote vuelve a estar disponible. Los pagos registrados se conservan en el historial.</div></div>' : ''); },
    foot: () => { const k = contrato(d.id) || k0; return (S.downloads ? '<button type="submit" form="rsForm" class="btn ' + (k.estado !== 'cancelado' ? 'ghost' : '') + '">' + ic('download') + (k.estado !== 'cancelado' ? 'SOLO DESCARGAR RESCISIÓN' : 'DESCARGAR RESCISIÓN') + '</button>' : '') + (k.estado !== 'cancelado' ? '<button type="submit" form="rsForm" name="go" value="cancelar" class="btn danger">CANCELAR CONTRATO Y GENERAR RESCISIÓN</button>' : ''); },
    mount: (el, first) => {
      const show = () => { const v = rescDatos(ctSource({ k: k0.id }), { fecha: val(el, 'fecha'), fechaContrato: val(el, 'fechaContrato') }); $('#rsMiss', el).innerHTML = v.miss.length ? '<div class="banner warn">' + ic('alert') + '<div><b>Saldrán en blanco (línea para llenar a mano):</b><br>' + v.miss.map(esc).join('<br>') + '</div></div>' : ''; };
      if (first) { el.addEventListener('input', show); el.addEventListener('change', show); } show();
    }
  });
};
F.rescision = async (f, form, sub) => {
  const k = contrato(topSheet().st.id), src = k && ctSource({ k: k.id }); if (!src) throw fail('No se encontraron los datos.');
  if (!L.valid(f.fecha)) throw fail('Indica la fecha de la rescisión.');
  const cancelar = !!(sub && sub.value === 'cancelar') && k.estado !== 'cancelado';
  if (cancelar && !await confirmBox('Cancelar contrato', 'Se generará el convenio de rescisión y el lote volverá a estar disponible. Los pagos registrados se conservan en el historial.', 'Cancelar contrato', true)) return;
  const o = { fecha: f.fecha, fechaContrato: f.fechaContrato, trat: f.trat === 'LA' ? 'LA' : 'EL' }, v = rescDatos(src, o);
  let blob = null; const word = f.fmt === 'word', nombre = slug('Rescision_de_contrato_' + fullName(src.cl)) + (word ? '.docx' : '.pdf');
  if (word) blob = rescDocx(v);
  else if (S.downloads) { toast('Preparando rescisión…'); await loadScript(LIBS.pdf); const doc = new window.jspdf.jsPDF({ unit: 'pt', format: [612, 1008] }); rescDibuja(doc, v); blob = doc.output('blob'); }
  await col('contratos').doc(k.id).update(clean({ docRescision: Object.assign({ ts: Date.now(), uid: S.me.id || '' }, o) })).catch(() => {});
  if (blob && !word) await ctGuardarCopia(src, 'rescision_gen', nombre, blob, f.fecha);
  audit('Convenio de rescisión generado', fullName(src.cl) + ' · ' + lotLabel(src.l) + ' · fecha ' + L.fdate(f.fecha, true));
  if (cancelar) { await contratoCancelar(k); closeSheet(); }
  if (blob) await saveFile(nombre, blob);
};
