/* VILLA LAS FLORES — reglas de negocio puras (sin pantalla ni red).
   Calendarios día 1 / día 15, aplicación de pagos y conversión USD/MXN. */
(function (root) {
  'use strict';
  var L = {};
  var EPS = 0.011; // tolerancia de un centavo por redondeos de conversión

  L.EPS = EPS;
  L.r2 = function (n) { n = Number(n); if (!isFinite(n)) n = 0; return Math.round((n + Number.EPSILON) * 100) / 100; };
  L.num = function (v) {
    if (typeof v === 'number') return isFinite(v) ? v : 0;
    var n = parseFloat(String(v == null ? '' : v).replace(/[^0-9.\-]/g, ''));
    return isFinite(n) ? n : 0;
  };
  function p2(n) { return (n < 10 ? '0' : '') + n; }
  L.p2 = p2;

  /* ---------- fechas (siempre AAAA-MM-DD en hora local) ---------- */
  L.iso = function (d) { return d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate()); };
  L.today = function () { return L.iso(new Date()); };
  L.parse = function (s) {
    var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(s || ''));
    return m ? new Date(+m[1], +m[2] - 1, +m[3]) : null;
  };
  L.valid = function (s) { return !!L.parse(s); };
  L.diffDays = function (a, b) { // a - b en días
    var da = L.parse(a), dbb = L.parse(b);
    if (!da || !dbb) return 0;
    return Math.round((Date.UTC(da.getFullYear(), da.getMonth(), da.getDate()) - Date.UTC(dbb.getFullYear(), dbb.getMonth(), dbb.getDate())) / 86400000);
  };
  L.addDays = function (s, n) { var d = L.parse(s); d.setDate(d.getDate() + n); return L.iso(d); };
  L.ym = function (s) { return String(s || '').slice(0, 7); };

  /* Próxima fecha de pago (día 1, día 15 o ambos) estrictamente después de `from`. */
  L.nextPayDate = function (from, dia) {
    var d = L.parse(from) || new Date();
    var y = d.getFullYear(), m = d.getMonth(), day = d.getDate();
    var c1 = new Date(y, m + 1, 1);                       // siguiente día 1
    var c15 = day < 15 ? new Date(y, m, 15) : new Date(y, m + 1, 15);
    if (dia === '1') return L.iso(c1);
    if (dia === '15') return L.iso(c15);
    return L.iso(c1 < c15 ? c1 : c15);
  };

  /* Lista de vencimientos. dia: '1' | '15' | 'ambos' (quincenal: días 1 y 15). */
  L.dueDates = function (first, dia, n) {
    var d = L.parse(first) || new Date();
    var y = d.getFullYear(), m = d.getMonth(), day = d.getDate(), out = [], i;
    if (dia === 'ambos') {
      var slot; // 0 = día 1, 1 = día 15
      if (day <= 1) slot = 0; else if (day <= 15) slot = 1; else { slot = 0; m += 1; }
      for (i = 0; i < n; i++) {
        out.push(L.iso(new Date(y, m, slot === 0 ? 1 : 15)));
        if (slot === 1) { slot = 0; m += 1; } else slot = 1;
      }
      return out;
    }
    var dd = dia === '15' ? 15 : 1;
    if (day > dd) m += 1; // si la fecha elegida ya pasó ese día, empieza el mes siguiente
    for (i = 0; i < n; i++) out.push(L.iso(new Date(y, m + i, dd)));
    return out;
  };

  /* Anualidades: n pagos del mismo monto, uno cada año desde la fecha de la primera. */
  L.anualidades = function (monto, n, first) {
    var out = [], d = L.parse(first); monto = L.r2(monto); n = parseInt(n, 10) || 0;
    if (!d || !(monto > 0) || n < 1) return out;
    for (var i = 0; i < Math.min(n, 40); i++) out.push({ fecha: L.iso(new Date(d.getFullYear() + i, d.getMonth(), d.getDate())), monto: monto, concepto: 'Anualidad' });
    return out;
  };
  L.addYear = function (s) { var d = L.parse(s); return d ? L.iso(new Date(d.getFullYear() + 1, d.getMonth(), d.getDate())) : ''; };
  /* Número de pagos cuando el plan se define por la mensualidad: 43,500 entre 400 = 109 (108 completos y un último menor). */
  L.pagosPorMonto = function (saldo, cuota) { return cuota > 0 && saldo > 0 ? Math.ceil(L.r2(saldo) / L.r2(cuota) - 1e-9) : 0; };

  /* ---------- calendario de un contrato ----------
     contrato: { tipo:'contado'|'financiado', precio, moneda, fechaCompra, enganche, fechaEnganche,
                 numMensualidades, montoMensual, diaPago, fechaPrimerPago, extras:[{fecha,monto,concepto}] }
     Sin intereses ni recargos: la suma del calendario siempre es el precio pactado. */
  L.schedule = function (c) {
    var r2 = L.r2, out = [], precio = r2(c.precio);
    if (c.tipo === 'contado') {
      out.push({ id: 'C', tipo: 'contado', label: 'Pago de contado', due: c.fechaCompra, monto: precio });
      return out;
    }
    var eng = Math.min(precio, Math.max(0, r2(c.enganche)));
    if (eng > 0) out.push({ id: 'E', tipo: 'enganche', label: 'Enganche', due: c.fechaEnganche || c.fechaCompra, monto: eng, ord: 0 });
    var extras = [], sumX = 0;
    (c.extras || []).forEach(function (x, i) {
      var mx = r2(x && x.monto);
      if (mx > 0 && L.valid(x.fecha)) { extras.push({ id: 'X' + (i + 1), tipo: 'extra', label: x.concepto || 'Pago extraordinario', due: x.fecha, monto: mx, ord: 2 }); sumX = r2(sumX + mx); }
    });
    var rest = r2(precio - eng - sumX);
    if (rest < 0) rest = 0;
    var n = Math.max(1, parseInt(c.numMensualidades, 10) || 1);
    var cuota = r2(c.montoMensual);
    if (!(cuota > 0)) cuota = r2(rest / n);
    var dates = L.dueDates(c.fechaPrimerPago || c.fechaCompra, c.diaPago || '1', n);
    var mens = [];
    for (var i = 0; i < n && rest > EPS; i++) {
      var m = (i === n - 1) ? rest : Math.min(cuota, rest);
      mens.push({ id: 'M' + (i + 1), tipo: 'mensualidad', n: i + 1, due: dates[i], monto: r2(m), ord: 1 });
      rest = r2(rest - m);
    }
    var word = c.diaPago === 'ambos' ? 'Pago quincenal' : 'Mensualidad';
    mens.forEach(function (x) { x.de = mens.length; x.label = word + ' ' + x.n + ' de ' + mens.length; });
    out = out.concat(mens, extras);
    out.sort(function (a, b) { return a.due < b.due ? -1 : a.due > b.due ? 1 : (a.ord - b.ord) || ((a.n || 0) - (b.n || 0)); });
    return out;
  };

  /* Pagos que cuentan para el saldo: solo los confirmados. */
  L.applied = function (pagos) {
    var s = 0;
    (pagos || []).forEach(function (p) { if (p && p.estado === 'confirmado') s += L.num(p.montoAplicado); });
    return L.r2(s);
  };

  /* Estado de cuenta: aplica lo pagado a los vencimientos del más antiguo al más reciente. */
  /* Interés por atraso: pct % de la mensualidad si no quedó cubierta a los `dias` días de su vencimiento.
     Solo vencimientos desde `desde`. Se puede quitar por acuerdo: c.moraQuitada[idDelCargo]. pct 0 = apagado. */
  L.mora = { pct: 0, dias: 7, desde: '' };
  L.moraCargos = function (c, charges, pagos, today) {
    var m = L.mora, r2 = L.r2, out = { cargos: [], quitados: [] };
    if (!(m.pct > 0) || c.tipo === 'contado') return out;
    var ps = (pagos || []).filter(function (p) { return p && p.estado === 'confirmado'; }).map(function (p) { return { f: p.fecha || '', m: L.num(p.montoAplicado) }; });
    ps.sort(function (a, b) { return a.f < b.f ? -1 : a.f > b.f ? 1 : 0; });
    var need = 0, i = 0, acc = 0, q = c.moraQuitada || {};
    charges.forEach(function (x) {
      need = r2(need + x.monto);
      while (i < ps.length && acc < need - EPS) { acc = r2(acc + ps[i].m); i++; }
      var cubierto = acc >= need - EPS ? (i ? ps[i - 1].f : '') : null; // fecha en que quedó cubierto (null = aún no)
      if (x.tipo !== 'mensualidad' || (m.desde && x.due < m.desde)) return;
      var lim = L.addDays(x.due, m.dias);
      if (cubierto === null ? !(today > lim) : !(cubierto > lim)) return;
      var it = { id: 'I' + x.id, tipo: 'interes', ref: x.id, label: 'Interés ' + m.pct + '% por atraso · ' + x.label, due: lim, monto: r2(x.monto * m.pct / 100), ord: 3, n: x.n };
      if (!(it.monto > 0)) return;
      if (q[x.id]) out.quitados.push(it); else out.cargos.push(it);
    });
    return out;
  };

  L.account = function (c, pagos, today) {
    today = today || L.today();
    var r2 = L.r2, charges = L.schedule(c), total = 0;
    var mora = L.moraCargos(c, charges, pagos, today), precio = 0;
    charges.forEach(function (x) { precio = r2(precio + x.monto); });
    if (mora.cargos.length) { charges = charges.concat(mora.cargos); charges.sort(function (a, b) { return a.due < b.due ? -1 : a.due > b.due ? 1 : (a.ord - b.ord) || ((a.n || 0) - (b.n || 0)); }); }
    charges.forEach(function (x) { total = r2(total + x.monto); });
    var pagado = L.applied(pagos), rem = pagado;
    var a = { charges: charges, total: total, precio: precio, interes: r2(total - precio), moraQuitados: mora.quitados, pagado: pagado, pagadas: 0, pendientes: 0, vencidas: 0, montoVencido: 0, next: null, nMens: 0, cargosVencidos: 0 };
    charges.forEach(function (x) {
      var p = Math.min(rem, x.monto);
      x.pagado = r2(p); rem = r2(rem - p);
      x.pendiente = r2(x.monto - x.pagado);
      if (x.pendiente <= EPS) { x.pendiente = 0; x.pagado = x.monto; }
      x.dias = L.diffDays(x.due, today);
      x.estado = x.pendiente === 0 ? 'pagado' : x.dias < 0 ? 'vencido' : x.dias === 0 ? 'hoy' : (x.pagado > 0 ? 'parcial' : 'pendiente');
      if (x.tipo === 'mensualidad') {
        a.nMens++;
        if (x.estado === 'pagado') a.pagadas++; else { a.pendientes++; if (x.estado === 'vencido') a.vencidas++; }
      }
      if (x.estado === 'vencido') { a.montoVencido = r2(a.montoVencido + x.pendiente); a.cargosVencidos++; }
      if (!a.next && x.pendiente > 0) a.next = x;
    });
    a.saldo = r2(Math.max(0, total - pagado));
    if (a.saldo <= EPS) a.saldo = 0;
    a.aFavor = r2(Math.max(0, pagado - total));
    a.pct = total > 0 ? Math.min(100, Math.round((pagado / total) * 1000) / 10) : 0;
    a.liquidado = total > 0 && a.saldo === 0;
    /* Saldo del lote que se va restando: 49,000 − enganche − mensualidades − anualidades. */
    a.pagadoEng = 0; a.pagadoMens = 0; a.pagadoExtra = 0; a.pagadoOtro = 0;
    var run = precio;
    charges.forEach(function (x) {
      if (x.tipo === 'interes') { x.saldoLote = run; return; }
      if (x.tipo === 'enganche') a.pagadoEng = r2(a.pagadoEng + x.pagado);
      else if (x.tipo === 'mensualidad') a.pagadoMens = r2(a.pagadoMens + x.pagado);
      else if (x.tipo === 'extra') a.pagadoExtra = r2(a.pagadoExtra + x.pagado);
      else a.pagadoOtro = r2(a.pagadoOtro + x.pagado);
      run = r2(Math.max(0, run - x.pagado));
      x.saldoLote = run;
    });
    a.saldoLote = run;
    /* Pagos adelantados: vencimientos futuros ya cubiertos. Los días 1 y 15 son fecha límite, no fecha única de pago. */
    a.adelantadas = 0; a.pagadoHasta = null; a.montoAdelantado = 0;
    charges.forEach(function (x) {
      if (x.estado === 'pagado') { a.pagadoHasta = x.due; if (x.dias > 0) { a.adelantadas++; a.montoAdelantado = r2(a.montoAdelantado + x.monto); } }
      else if (x.dias > 0 && x.pagado > 0) a.montoAdelantado = r2(a.montoAdelantado + x.pagado);
    });
    return a;
  };

  /* Conversión documentada: tc = pesos por 1 dólar. Devuelve el monto en la moneda del contrato. */
  L.convert = function (monto, monedaRecibida, monedaContrato, tc) {
    monto = L.num(monto); tc = L.num(tc);
    if (monedaRecibida === monedaContrato) return L.r2(monto);
    if (!(tc > 0)) return NaN;
    if (monedaRecibida === 'MXN' && monedaContrato === 'USD') return L.r2(monto / tc);
    if (monedaRecibida === 'USD' && monedaContrato === 'MXN') return L.r2(monto * tc);
    return NaN;
  };

  /* Cobranza de un mes (ym = 'AAAA-MM'), separada por moneda. Nunca suma USD con MXN.
     items: [{ contrato, cuenta }] solo contratos vigentes. pagos: todos los pagos. */
  L.monthStats = function (items, pagos, ym, monedaDe) {
    var z = function () { return { USD: 0, MXN: 0 }; };
    var s = { esperado: z(), cobrado: z(), falta: z(), atrasado: z(), nAtrasados: 0 };
    items.forEach(function (it) {
      var cur = it.contrato.moneda === 'MXN' ? 'MXN' : 'USD', late = false;
      it.cuenta.charges.forEach(function (x) {
        if (L.ym(x.due) === ym) { s.esperado[cur] = L.r2(s.esperado[cur] + x.monto); s.falta[cur] = L.r2(s.falta[cur] + x.pendiente); }
        if (x.estado === 'vencido') { s.atrasado[cur] = L.r2(s.atrasado[cur] + x.pendiente); late = true; }
      });
      if (late) s.nAtrasados++;
    });
    (pagos || []).forEach(function (p) {
      if (p.estado !== 'confirmado' || L.ym(p.fecha) !== ym) return;
      var cur = monedaDe(p) === 'MXN' ? 'MXN' : 'USD';
      s.cobrado[cur] = L.r2(s.cobrado[cur] + L.num(p.montoAplicado));
    });
    return s;
  };

  /* ---------- formato ---------- */
  L.money = function (n, cur) {
    var v = L.r2(n), neg = v < 0; v = Math.abs(v);
    var parts = v.toFixed(2).split('.');
    parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    var s = (neg ? '-$' : '$') + parts[0] + (parts[1] === '00' ? '' : '.' + parts[1]);
    return cur ? s + ' ' + cur : s;
  };
  var MES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
  L.MES = MES;
  L.fdate = function (s, short) { // 15 de noviembre de 2026 · corto: 15 nov 2026
    var d = L.parse(s); if (!d) return '—';
    return short ? d.getDate() + ' ' + MES[d.getMonth()].slice(0, 3) + ' ' + d.getFullYear()
      : d.getDate() + ' de ' + MES[d.getMonth()] + ' de ' + d.getFullYear();
  };
  L.fdayMonth = function (s) { var d = L.parse(s); return d ? d.getDate() + ' de ' + MES[d.getMonth()] : '—'; };
  L.fmonth = function (ym) { var m = /^(\d{4})-(\d{2})/.exec(ym || ''); return m ? MES[+m[2] - 1] + ' de ' + m[1] : ''; };
  L.diasTxt = function (dias) {
    if (dias === 0) return 'Vence hoy';
    if (dias === 1) return 'Falta 1 día';
    if (dias > 1) return 'Faltan ' + dias + ' días';
    return dias === -1 ? '1 día de atraso' : (-dias) + ' días de atraso';
  };

  /* Cantidad con letra para apartados y recibos: 500 → QUINIENTOS DÓLARES 00/100 USD */
  var UN = ['', 'UN', 'DOS', 'TRES', 'CUATRO', 'CINCO', 'SEIS', 'SIETE', 'OCHO', 'NUEVE', 'DIEZ', 'ONCE', 'DOCE', 'TRECE', 'CATORCE', 'QUINCE', 'DIECISÉIS', 'DIECISIETE', 'DIECIOCHO', 'DIECINUEVE', 'VEINTE', 'VEINTIÚN', 'VEINTIDÓS', 'VEINTITRÉS', 'VEINTICUATRO', 'VEINTICINCO', 'VEINTISÉIS', 'VEINTISIETE', 'VEINTIOCHO', 'VEINTINUEVE'];
  var DEC = ['', '', '', 'TREINTA', 'CUARENTA', 'CINCUENTA', 'SESENTA', 'SETENTA', 'OCHENTA', 'NOVENTA'];
  var CEN = ['', 'CIENTO', 'DOSCIENTOS', 'TRESCIENTOS', 'CUATROCIENTOS', 'QUINIENTOS', 'SEISCIENTOS', 'SETECIENTOS', 'OCHOCIENTOS', 'NOVECIENTOS'];
  function tri(n) { // 0..999
    if (n === 100) return 'CIEN';
    var s = CEN[Math.floor(n / 100)], r = n % 100;
    if (r === 0) return s;
    var t = r < 30 ? UN[r] : DEC[Math.floor(r / 10)] + (r % 10 ? ' Y ' + UN[r % 10] : '');
    return s ? s + ' ' + t : t;
  }
  L.letras = function (n, cur) {
    n = L.r2(n); if (!(n > 0)) return '';
    var ent = Math.floor(n + 1e-9), cents = Math.round((n - ent) * 100), s = '';
    if (cents === 100) { ent += 1; cents = 0; }
    var mill = Math.floor(ent / 1e6), mil = Math.floor((ent % 1e6) / 1000), u = ent % 1000;
    if (mill) s = mill === 1 ? 'UN MILLÓN' : tri(mill) + ' MILLONES';
    if (mil) s += (s ? ' ' : '') + (mil === 1 ? 'MIL' : tri(mil) + ' MIL');
    if (u) s += (s ? ' ' : '') + tri(u);
    if (!s) s = 'CERO';
    var de = mill && !mil && !u ? ' DE' : '';
    var noun = cur === 'MXN' ? (ent === 1 ? 'PESO' : 'PESOS') : (ent === 1 ? 'DÓLAR' : 'DÓLARES');
    return s + de + ' ' + noun + ' ' + p2(cents) + '/100 ' + (cur === 'MXN' ? 'M.N.' : 'USD');
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = L;
  root.TAL = L;
})(typeof window !== 'undefined' ? window : globalThis);
