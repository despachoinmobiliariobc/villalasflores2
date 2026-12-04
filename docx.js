/* VILLA LAS FLORES — archivos Word (.docx) hechos en el navegador, sin librerías.
   Misma redacción y datos que los PDF; sirven para editar a mano después. */
'use strict';
const DX_MIME = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
const dxEsc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const dxTw = pt => Math.round(pt * 20);
function dxRuns(text, base) { // <b> y <u> como en los PDF; \t es tabulador
  let b = false, u = false, out = '';
  String(text).split(/(<b>|<\/b>|<u>|<\/u>|\t)/).forEach(p => {
    if (!p) return;
    if (p === '<b>') b = true; else if (p === '</b>') b = false; else if (p === '<u>') u = true; else if (p === '</u>') u = false;
    else {
      const bold = b || (base && base.b), und = u || (base && base.u), pr = (bold ? '<w:b/><w:bCs/>' : '') + (und ? '<w:u w:val="single"/>' : '') + (base && base.sz ? '<w:sz w:val="' + Math.round(base.sz * 2) + '"/><w:szCs w:val="' + Math.round(base.sz * 2) + '"/>' : '');
      out += '<w:r>' + (pr ? '<w:rPr>' + pr + '</w:rPr>' : '') + (p === '\t' ? '<w:tab/>' : '<w:t xml:space="preserve">' + dxEsc(p) + '</w:t>') + '</w:r>';
    }
  });
  return out;
}
function dxPara(p, line) {
  let pr = (p.keep ? '<w:keepLines/>' : '') + (p.next ? '<w:keepNext/>' : '') + (p.brk ? '<w:pageBreakBefore/>' : '');
  if (p.tabs) pr += '<w:tabs>' + p.tabs.map(t => '<w:tab w:val="center" w:pos="' + dxTw(t) + '"/>').join('') + '</w:tabs>';
  pr += '<w:spacing w:before="' + dxTw(Math.max(0, p.before || 0)) + '" w:after="0" w:line="' + dxTw(line) + '" w:lineRule="exact"/>';
  if (p.left || p.right || p.first) pr += '<w:ind w:left="' + dxTw(p.left || 0) + '" w:right="' + dxTw(p.right || 0) + '"' + (p.first > 0 ? ' w:firstLine="' + dxTw(p.first) + '"' : p.first < 0 ? ' w:hanging="' + dxTw(-p.first) + '"' : '') + '/>';
  pr += '<w:jc w:val="' + (p.align || 'both') + '"/>';
  return '<w:p><w:pPr>' + pr + '</w:pPr>' + dxRuns(p.t, p) + '</w:p>';
}
const dxCrcT = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
function dxCrc(u8) { let c = 0xFFFFFFFF; for (let i = 0; i < u8.length; i++) c = dxCrcT[(c ^ u8[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }
function dxZip(files) { // ZIP sin compresión
  const enc = new TextEncoder(), parts = [], cen = []; let off = 0;
  files.forEach(f => {
    const name = enc.encode(f[0]), data = enc.encode(f[1]), crc = dxCrc(data), h = new DataView(new ArrayBuffer(30));
    h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, 0x0800, true); h.setUint16(8, 0, true); h.setUint16(10, 0, true); h.setUint16(12, 0x21, true);
    h.setUint32(14, crc, true); h.setUint32(18, data.length, true); h.setUint32(22, data.length, true); h.setUint16(26, name.length, true); h.setUint16(28, 0, true);
    const c = new DataView(new ArrayBuffer(46));
    c.setUint32(0, 0x02014b50, true); c.setUint16(4, 20, true); c.setUint16(6, 20, true); c.setUint16(8, 0x0800, true); c.setUint16(10, 0, true); c.setUint16(12, 0, true); c.setUint16(14, 0x21, true);
    c.setUint32(16, crc, true); c.setUint32(20, data.length, true); c.setUint32(24, data.length, true); c.setUint16(28, name.length, true); c.setUint32(42, off, true);
    parts.push(new Uint8Array(h.buffer), name, data); cen.push(new Uint8Array(c.buffer), name); off += 30 + name.length + data.length;
  });
  const cs = cen.reduce((s, x) => s + x.length, 0), e = new DataView(new ArrayBuffer(22));
  e.setUint32(0, 0x06054b50, true); e.setUint16(8, files.length, true); e.setUint16(10, files.length, true); e.setUint32(12, cs, true); e.setUint32(16, off, true);
  return new Blob(parts.concat(cen, [new Uint8Array(e.buffer)]), { type: DX_MIME });
}
function docxBlob(o) { // o: { w, h, ml, mr, mt, mb, font, sz, line, paras, numera, marco }
  const X = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>', W = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"', R = 'xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"';
  const sect = '<w:sectPr>' + (o.numera ? '<w:footerReference w:type="default" r:id="rId2"/>' : '') + '<w:pgSz w:w="' + dxTw(o.w) + '" w:h="' + dxTw(o.h) + '"/><w:pgMar w:top="' + dxTw(o.mt) + '" w:right="' + dxTw(o.mr) + '" w:bottom="' + dxTw(o.mb) + '" w:left="' + dxTw(o.ml) + '" w:header="560" w:footer="640" w:gutter="0"/>' +
    (o.marco ? '<w:pgBorders w:offsetFrom="page">' + ['top', 'left', 'bottom', 'right'].map(s => '<w:' + s + ' w:val="single" w:sz="4" w:space="24" w:color="auto"/>').join('') + '</w:pgBorders>' : '') + '</w:sectPr>';
  const files = [
    ['[Content_Types].xml', X + '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/>' + (o.numera ? '<Override PartName="/word/footer1.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.footer+xml"/>' : '') + '</Types>'],
    ['_rels/.rels', X + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>'],
    ['word/_rels/document.xml.rels', X + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>' + (o.numera ? '<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/footer" Target="footer1.xml"/>' : '') + '</Relationships>'],
    ['word/styles.xml', X + '<w:styles ' + W + '><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="' + o.font + '" w:hAnsi="' + o.font + '" w:cs="' + o.font + '" w:eastAsia="' + o.font + '"/><w:sz w:val="' + Math.round(o.sz * 2) + '"/><w:szCs w:val="' + Math.round(o.sz * 2) + '"/><w:lang w:val="es-MX"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="0"/></w:pPr></w:pPrDefault></w:docDefaults><w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/></w:style></w:styles>'],
    ['word/document.xml', X + '<w:document ' + W + ' ' + R + '><w:body>' + o.paras.map(p => dxPara(p, p.line || o.line)).join('') + sect + '</w:body></w:document>']
  ];
  if (o.numera) files.push(['word/footer1.xml', X + '<w:ftr ' + W + ' ' + R + '><w:p><w:pPr><w:jc w:val="center"/></w:pPr><w:r><w:fldChar w:fldCharType="begin"/></w:r><w:r><w:instrText xml:space="preserve"> PAGE </w:instrText></w:r><w:r><w:fldChar w:fldCharType="separate"/></w:r><w:r><w:t>1</w:t></w:r><w:r><w:fldChar w:fldCharType="end"/></w:r></w:p></w:ftr>']);
  return dxZip(files);
}
const dxRaya = n => new Array(n + 1).join('_');

function contratoDocx(tpl, v) { // mismos bloques que ctRender
  const LH = 12.07, fill = t => t.replace(/\{(\w+)\}/g, (m, k) => (v[k] == null ? '' : v[k])), ps = []; let first = true;
  tpl.b.forEach(b => {
    if (b.if && !v.flags[b.if]) return;
    const t = fill(b.t), before = first ? 0 : b.g - LH; first = false;
    if (b.k === 'c') ps.push({ t: t, align: 'center', b: true, before: before, next: true });
    else if (b.k === 'sig') { ps.push({ t: dxRaya(41), align: 'center', b: true, before: before, next: true }); ps.push({ t: t, align: 'center', b: true }); }
    else if (b.k === 'col') ps.push({ t: t, align: 'left', b: true, left: b.x - tpl.L, before: before });
    else if (b.k === 'li') { const i = t.search(/\s/); ps.push({ t: i > 0 ? t.slice(0, i) + '\t' + t.slice(i + 1) : t, left: b.c - tpl.L, first: b.x - b.c, before: before }); }
    else ps.push({ t: t, left: b.c - tpl.L, first: b.x - b.c, right: b.r > 400 ? Math.max(0, tpl.R - b.r) : 0, before: before });
  });
  return docxBlob({ w: 612, h: 1008, ml: tpl.L, mr: 612 - tpl.R, mt: 72, mb: 68, font: 'Arial', sz: 7.5, line: LH, paras: ps, numera: true });
}
function actaDocx(d) {
  const T = actaTextos(d), LH = 14.4, ps = [{ t: 'ACTA DE ENTREGA DE INMUEBLE', align: 'center', b: true, sz: 11.5 }];
  ps.push({ t: T[0], align: 'center', before: 32.6 }, { t: T[1], align: 'center', before: 25.6 });
  d.cols.forEach((c, i) => ps.push({ t: c, align: 'center', before: i ? 0 : 16 }));
  ps.push({ t: T[2], align: 'center', before: 28.6 }, { t: T[3], align: 'center', before: 12.6 }, { t: T[4], align: 'center', before: 12.6 }, { t: T[5], align: 'center', before: 12.6 });
  ps.push({ t: dxRaya(27), align: 'center', b: true, before: 86 }, { t: 'C. OSMAR URQUIDEZ GAMEZ.', align: 'center', b: true, before: 3.6 });
  ps.push({ t: dxRaya(29), align: 'center', b: true, before: 55.6 }, { t: 'C. ' + d.nombre, align: 'center', b: true, before: 3.6 });
  ps.push({ t: '\t' + dxRaya(34) + '\t' + dxRaya(34), align: 'left', b: true, before: 63.6, tabs: [133, 403] }, { t: '\tTESTIGO\tTESTIGO', align: 'left', b: true, before: 3.6, tabs: [133, 403] });
  return docxBlob({ w: 612, h: 1008, ml: 38, mr: 38, mt: 32, mb: 40, font: 'Arial', sz: 10, line: LH, paras: ps });
}
function rescDocx(v) {
  const LH = 10.7, fill = t => t.replace(/\{(\w+)\}/g, (m, k) => v[k]), ps = [{ t: 'C O N V E N I O   D E   R E S C I S I Ó N   C O N T R A C T U A L.', align: 'center', b: true, u: true }];
  RESC_TPL.forEach((b, i) => ps.push(b.k === 'h' ? { t: b.t, align: 'center', b: true, before: 24.3, next: true } : { t: fill(b.t), first: b.ind || 0, before: i ? 24.3 : 20.3, keep: true }));
  const c = (t, before) => ps.push({ t: t, align: 'center', b: true, before: before, next: true });
  c('PARTES', 35.3); c(dxRaya(40), 39.3); c('C. OSMAR URQUIDEZ GAMEZ', 0); c(dxRaya(40), 35.3); c('C. ' + v.nombre, 0);
  c('T E S T I G O S', 22.3); c(dxRaya(40), 37.3); c('C. ______________________________.', 0); c(dxRaya(40), 35.3); ps.push({ t: 'C. FRANCISCO ALFREDO FIERROS VALENZUELA.', align: 'center', b: true });
  return docxBlob({ w: 612, h: 1008, ml: 72, mr: 72, mt: 70, mb: 76, font: 'Arial', sz: 8, line: LH, paras: ps, numera: true, marco: true });
}
function pagaresDocx(list) {
  const LH = 17.4, ps = [];
  list.forEach((d, i) => {
    const T = pagTextos(d);
    ps.push({ t: 'PAGARE ' + d.i + '/' + d.n, align: 'right', b: true, brk: i > 0 }, { t: 'TIJUANA, BAJA CALIFORNIA A ' + d.fecha + '.', align: 'right', b: true, before: 17.6 });
    ps.push({ t: T[0], first: 35, before: 17.6 }, { t: T[1], first: 35, before: LH });
    ps.push({ t: 'SE EXTIENDE EL PRESENTE PARA LOS EFECTOS LEGALES CORRESPONDIENTES.', align: 'left', left: 44, before: 34.6 }, { t: '"ACEPTO QUE DEBO Y PAGARÉ"', align: 'center', b: true, before: 17.6 });
    ps.push({ t: dxRaya(39), align: 'center', b: true, before: 53 }, { t: 'C. ' + d.nombre + '.', align: 'center', b: true });
  });
  return docxBlob({ w: 612, h: 792, ml: 72, mr: 72, mt: 66, mb: 60, font: 'Times New Roman', sz: 10, line: LH, paras: ps });
}
