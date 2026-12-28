/* Grafici Cuba 2026 – stile Radar (richiede d3 v7 e radar.js) */
(function () {
  var R = Radar, fmt = R.fmt, num = R.num;
  var MESI = ["gennaio","febbraio","marzo","aprile","maggio","giugno","luglio","agosto","settembre","ottobre","novembre","dicembre"];
  var BR = ["gen","feb","mar","apr","mag","giu","lug","ago","set","ott","nov","dic"];
  function nome(m) { return MESI[+m.slice(5, 7) - 1] + " " + m.slice(0, 4); }
  function fade(s, phase, delay) { R.enter(s, phase, function (q) { q.style("opacity", 0); }, function (q) { q.style("opacity", 1); }, delay); }

  function base(host, W, H, m, aria) {
    d3.select(host).select("svg").remove();
    var svg = d3.select(host).insert("svg", ".r-tip").attr("width", W).attr("height", H).attr("role", "img").attr("aria-label", aria);
    return svg.append("g").attr("transform", "translate(" + m.left + "," + m.top + ")");
  }
  function griglia(g, y, ticks, w, left, lab) {
    g.append("g").attr("class", "grid").selectAll("line").data(ticks).join("line").attr("x1", -left).attr("x2", w)
      .attr("y1", function (d) { return Math.round(y(d)) + .5; }).attr("y2", function (d) { return Math.round(y(d)) + .5; })
      .attr("class", function (d) { return d === 0 ? "baseline" : null; });
    g.append("g").selectAll("text").data(ticks).join("text").attr("class", "tick-label").attr("x", -left).attr("y", function (d) { return y(d) - 5; }).text(lab);
  }
  function asseMesi(g, D, cx, h, narrow) {
    g.append("g").selectAll("text").data(D.filter(function (d) { return (+d.k.slice(5, 7) - 1) % (narrow ? 6 : 3) === 0; })).join("text")
      .attr("class", "tick-label").attr("text-anchor", "middle").attr("x", function (d) { return cx(d.k); }).attr("y", h + 18)
      .text(function (d) { return BR[+d.k.slice(5, 7) - 1]; });
    ["2025", "2026"].forEach(function (a) {
      var s = D.filter(function (d) { return d.k.slice(0, 4) === a; });
      if (s.length) g.append("text").attr("class", "series-label").attr("text-anchor", "start").attr("x", cx(s[0].k) - 9).attr("y", h + 37).text(a);
    });
  }
  function evento(g, x, h, testo, larg, lato, y0) {
    var a = g.append("g").attr("class", "anno");
    a.append("line").attr("class", "dash").attr("x1", x).attr("x2", x).attr("y1", y0 || 0).attr("y2", h);
    a.append("text").attr("x", x + (lato < 0 ? -7 : 7)).attr("text-anchor", lato < 0 ? "end" : "start").attr("y", (y0 || 0) + 11).text(testo).call(R.wrap, larg);
    return a;
  }

  // ---- serie mensile a colonne o a linea ----
  function mensile(o) {
    return function (host, rows) {
      var D = rows.map(function (r) { return { k: r.mese, v: num(r[o.col]) * (o.k || 1) }; });
      var tip = R.tooltip(host), last = D[D.length - 1];
      function stato() { d3.select(host).selectAll(".mark").classed("is-dimmed", false); d3.select(host).select(".crosshair").style("opacity", 0); }
      R.dismissOutside(host, function () { tip.hide(); stato(); });
      R.responsive(host, function (W, phase) {
        var narrow = R.isNarrow(W), m = { top: 26, right: o.linea ? 26 : 4, bottom: 46, left: 38 };
        var H = narrow ? 330 : 380, w = W - m.left - m.right, h = H - m.top - m.bottom;
        var x = d3.scaleBand().domain(D.map(function (d) { return d.k; })).range([0, w]).paddingInner(.22);
        var cx = function (k) { return x(k) + x.bandwidth() / 2; };
        var y = d3.scaleLinear().domain([0, o.ticks[o.ticks.length - 1]]).range([h, 0]);
        var g = base(host, W, H, m, o.aria);
        griglia(g, y, o.ticks, w, m.left, function (d) { return fmt(d, 0) + (d && o.suff ? o.suff : ""); });
        asseMesi(g, D, cx, h, narrow);
        var ev = o.evento, ex = cx(ev.dopo) + x.step() / 2;
        fade(evento(g, ex, h, narrow ? ev.corto : ev.testo, narrow ? 96 : ev.larg || 150, ev.lato, 0), phase, R.DUR);
        if (o.linea) {
          var ln = d3.line().curve(d3.curveMonotoneX).x(function (d) { return cx(d.k); }).y(function (d) { return y(d.v); });
          var p = g.append("path").datum(D).attr("d", ln).style("fill", "none").style("stroke", "var(--blue)").style("stroke-width", 2.5);
          var L = p.node().getTotalLength();
          R.enter(p, phase, function (s) { s.attr("stroke-dasharray", L + " " + L).attr("stroke-dashoffset", L); }, function (s) { s.attr("stroke-dashoffset", 0); });
          fade(g.append("g").selectAll("circle").data(D).join("circle").attr("class", "mark").attr("cx", function (d) { return cx(d.k); }).attr("cy", function (d) { return y(d.v); })
            .attr("r", 4).style("fill", "var(--blue)").style("stroke", "var(--bg)").style("stroke-width", 1.5), phase, R.DUR * .6);
        } else {
          var b = g.append("g").selectAll("path").data(D).join("path").attr("class", "mark")
            .style("fill", function (d) { return d.k < "2026" ? "var(--blue-light)" : "var(--blue)"; });
          R.enter(b, phase, function (s) { s.attr("d", function (d) { return R.barPathV(x(d.k), h, x.bandwidth(), .01, 2); }); },
            function (s) { s.attr("d", function (d) { return R.barPathV(x(d.k), y(d.v), x.bandwidth(), h - y(d.v), 2); }); });
        }
        fade(g.append("g").selectAll("text").data(o.etichette.map(function (k) { return D.find(function (d) { return d.k === k; }); })).join("text")
          .attr("class", "val-label").attr("text-anchor", "middle").attr("x", function (d) { return cx(d.k); }).attr("y", function (d) { return y(d.v) - (o.linea ? 11 : 6) + (o.sotto && o.sotto.indexOf(d.k) >= 0 ? 32 : 0); })
          .style("paint-order", "stroke").style("stroke", "var(--bg)").style("stroke-width", 3)
          .text(function (d) { return fmt(d.v, narrow && !o.linea ? 0 : 1) + (o.suff || ""); }), phase, R.DUR);
        g.append("line").attr("class", "crosshair").attr("y1", 0).attr("y2", h).style("opacity", 0);
        g.append("rect").attr("class", "hit").attr("width", w).attr("height", h).on("pointermove pointerdown", function (e) {
          var i = Math.max(0, Math.min(D.length - 1, Math.floor(d3.pointer(e)[0] / x.step()))), d = D[i];
          d3.select(host).selectAll(".mark").classed("is-dimmed", function (q) { return q !== d; });
          if (o.linea) d3.select(host).select(".crosshair").attr("x1", cx(d.k)).attr("x2", cx(d.k)).style("opacity", 1);
          var pr = D.find(function (q) { return q.k === (+d.k.slice(0, 4) - 1) + d.k.slice(4); });
          tip.show(R.tipHTML({ title: nome(d.k), value: fmt(d.v, o.dec) + (o.suff || ""), unit: o.unita, rows: pr ? [["Un anno prima", fmt(pr.v, o.dec) + (o.suff || "")]] : [] }), cx(d.k) + m.left, y(d.v) + m.top);
        }).on("pointerleave", function (e) { if (e.pointerType === "mouse") { tip.hide(); stato(); } });
      });
    };
  }

  // ---- categorie dell'export ----
  function categorie(host, rows) {
    var D = rows.map(function (r) { return { n: r.categoria, a: num(r.anno_2025), b: num(r.gen_ott_2026) }; });
    var tip = R.tooltip(host);
    function via() { tip.hide(); d3.select(host).selectAll(".mark").classed("is-dimmed", false); }
    R.dismissOutside(host, via);
    R.responsive(host, function (W, phase) {
      var rh = 66, H = D.length * rh, bw = W - 52, x = d3.scaleLinear().domain([0, d3.max(D, function (d) { return Math.max(d.a, d.b); })]).range([0, bw]);
      var g = base(host, W, H, { left: 0, top: 0 }, "Barre: il carburante passa da 0,3 milioni di dollari nel 2025 a 337,1 milioni nei primi dieci mesi del 2026; gli alimentari restano la prima voce con 497,8 milioni.");
      var r = g.selectAll("g.riga").data(D).join("g").attr("class", "riga").attr("transform", function (d, i) { return "translate(0," + i * rh + ")"; });
      r.append("text").attr("class", "series-label").attr("y", 13).text(function (d) { return d.n; });
      [["a", 20, "var(--blue-light)"], ["b", 37, "var(--blue)"]].forEach(function (s) {
        var p = r.append("path").attr("class", "mark").style("fill", s[2]);
        R.enter(p, phase, function (q) { q.attr("d", R.barPathH(0, s[1], .01, 15, 2)); }, function (q) { q.attr("d", function (d) { return R.barPathH(0, s[1], Math.max(1.5, x(d[s[0]])), 15, 2); }); });
        fade(r.append("text").attr("class", s[0] === "b" ? "val-label" : "val-label val-label--muted").attr("x", function (d) { return x(d[s[0]]) + 6; }).attr("y", s[1] + 12).text(function (d) { return fmt(d[s[0]], 1); }), phase, R.DUR * .6);
      });
      r.append("rect").attr("class", "hit").attr("width", W).attr("height", rh - 6).on("pointermove pointerdown", function (e, d) {
        g.selectAll(".mark").classed("is-dimmed", function (q) { return q !== d; });
        tip.show(R.tipHTML({ title: d.n, value: fmt(d.b, 1), unit: "milioni di $ nel 2026", rows: [["Tutto il 2025", fmt(d.a, 1)], ["Quota sul 2026", fmt(d.b / d3.sum(D, function (q) { return q.b; }) * 100, 0) + "%"]] }), d3.pointer(e, host)[0], D.indexOf(d) * rh + 20);
      }).on("pointerleave", function (e) { if (e.pointerType === "mouse") via(); });
    });
  }

  // ---- blackout giornalieri, dal giugno 2022 ----
  function blackout(host, rows) {
    var P = d3.timeParse("%Y-%m-%d"), T = R.timeLocale.format("%e %B %Y"), M = R.timeLocale.format("%B %Y"), DA = P("2022-06-01"), A = P("2026-12-31");
    var D = rows.map(function (r) { return { t: P(r.data), v: num(r.mw_registrati) }; }).filter(function (d) { return d.v != null; });
    var E = rows.filter(function (r) { return r.evento; }).map(function (r) { return { t: P(r.data), e: r.evento }; });
    var B = d3.rollups(D, function (s) { return { v: d3.mean(s, function (d) { return d.v; }), n: s.length, x: d3.greatest(s, function (d) { return d.v; }) }; }, function (d) { return +d3.timeMonth(d.t); }).map(function (q) { return { t: new Date(q[0]), v: q[1].v, n: q[1].n, x: q[1].x }; });
    B.forEach(function (b) { b.e = E.filter(function (e) { return +d3.timeMonth(e.t) === +b.t; }); });
    var tip = R.tooltip(host);
    function via() { tip.hide(); d3.select(host).selectAll(".seg").classed("is-dimmed", false); }
    R.dismissOutside(host, via);
    R.responsive(host, function (W, phase) {
      var narrow = R.isNarrow(W), m = { top: 128, right: 8, bottom: 28, left: 42 }, H = narrow ? 460 : 520, w = W - m.left - m.right, h = H - m.top - m.bottom;
      var x = d3.scaleTime().domain([DA, A]).range([0, w]), y = d3.scaleLinear().domain([0, 2500]).range([h, 0]);
      var fin = function (d) { return x(d3.timeMonth.offset(d.t, 1)); }, trova = function (a, k) { return B.find(function (d) { return d.t.getFullYear() === a && d.t.getMonth() === k; }); };
      var g = base(host, W, H, m, "Potenza tagliata ogni giorno da giugno 2022 a dicembre 2026: la media mensile sale da " + fmt(trova(2023, 11).v, 0) + " megawatt a dicembre 2023 a " + fmt(trova(2026, 7).v, 0) + " ad agosto 2026, poi scende a " + fmt(trova(2026, 11).v, 0) + " a dicembre.");
      griglia(g, y, [0, 500, 1000, 1500, 2000, 2500], w, m.left, function (d) { return fmt(d, 0); });
      g.append("g").selectAll("text").data([2023, 2024, 2025, 2026]).join("text").attr("class", "tick-label").attr("text-anchor", "middle").attr("x", function (a) { return x(new Date(a, 6, 1)); }).attr("y", h + 19).text(String);
      g.append("g").selectAll("line").data([2023, 2024, 2025, 2026]).join("line").attr("x1", function (a) { return x(new Date(a, 0, 1)); }).attr("x2", function (a) { return x(new Date(a, 0, 1)); }).attr("y1", h).attr("y2", h + 7).style("stroke", "var(--grey)");
      if (!narrow) g.append("text").attr("class", "tick-label").attr("text-anchor", "middle").attr("x", x(P("2022-09-15"))).attr("y", h + 19).text("2022");
      var pt = g.append("g").selectAll("circle").data(D).join("circle").attr("cx", function (d) { return x(d.t); }).attr("cy", function (d) { return y(d.v); }).attr("r", narrow ? 1.1 : 1.6).style("fill", "var(--blue-light)").style("fill-opacity", .75);
      fade(pt, phase);
      var seg = g.append("g").selectAll("line").data(B).join("line").attr("class", "mark seg").attr("x1", function (d) { return x(d.t); }).attr("x2", fin).attr("y1", function (d) { return y(d.v); }).attr("y2", function (d) { return y(d.v); }).style("stroke", "var(--blue)").style("stroke-width", narrow ? 2.5 : 3);
      fade(seg, phase, R.DUR * .5);
      // fascia alta: un punto per ogni crollo della rete, impilati per mese
      var RR = narrow ? 3.6 : 4.8, Y0 = -62;
      function testa(yy, forte, resto) { var t = g.append("text").attr("x", -m.left).attr("y", yy).style("font-size", narrow ? "13px" : "14px").style("fill", "var(--ink)"); t.append("tspan").style("font-weight", 700).text(forte); t.append("tspan").text(resto); }
      testa(-114, "Blackout nazionali", ": crolla l’intera rete");
      testa(-20, "Tagli quotidiani", narrow ? ": si stacca a turno, MW" : ": manca corrente e si stacca a turno, megawatt");
      g.append("line").attr("x1", -m.left).attr("x2", w).attr("y1", Y0).attr("y2", Y0).style("stroke", "var(--grey)");
      var cr = g.append("g");
      B.forEach(function (b) { b.e.forEach(function (e, i) { e.cx = (x(b.t) + fin(b)) / 2; e.cy = Y0 - RR - 1.5 - i * (RR * 2 + 1); }); });
      var ev = cr.selectAll("circle").data(E).join("circle").attr("cx", function (d) { return d.cx; }).attr("cy", function (d) { return d.cy; }).attr("r", RR).style("fill", "var(--red)");
      cr.selectAll("text").data([2022, 2023, 2024, 2025, 2026]).join("text").attr("class", "tick-label").attr("text-anchor", "middle").attr("x", function (a) { return x(a === 2022 ? P("2022-09-15") : new Date(a, 6, 1)); }).attr("y", Y0 + 16)
        .each(function (a) { var t = d3.select(this); t.append("tspan").text(a + ": "); t.append("tspan").style("font-weight", 700).style("fill", "var(--ink)").text(E.filter(function (e) { return e.t.getFullYear() === a; }).length); });
      fade(cr, phase, R.DUR * .5);
      g.append("rect").attr("class", "hit").attr("x", 0).attr("width", w).attr("y", -106).attr("height", 48).on("pointermove pointerdown", function (e) {
        var q = d3.pointer(e), d = d3.least(E, function (c) { return Math.hypot(c.cx - q[0], c.cy - q[1]); });
        if (Math.hypot(d.cx - q[0], d.cy - q[1]) > 26) { ev.classed("is-dimmed", false); return tip.hide(); }
        ev.classed("is-dimmed", function (c) { return c !== d; }); seg.classed("is-dimmed", false);
        var ca = d.e.split(": ")[1]; tip.show(R.tipHTML({ title: T(d.t).trim(), note: "Blackout nazionale" + (ca ? ". Causa: " + ca : "") }), d.cx + m.left, d.cy + m.top);
      }).on("pointerleave", function (e) { ev.classed("is-dimmed", false); if (e.pointerType === "mouse") via(); });
      var an = g.append("g").attr("class", "anno"), z = trova(2023, 11), top = trova(2026, 7), ul = trova(2026, 11);
      function lab(xx, yy, t, anc, wd) { an.append("text").attr("x", xx).attr("y", yy).attr("text-anchor", anc).style("paint-order", "stroke").style("stroke", "var(--bg)").style("stroke-width", 4).text(t).call(R.wrap, wd || 140); }
      function guida(x1, y1, x2, y2) { an.append("line").attr("x1", x1).attr("y1", y1).attr("x2", x2).attr("y2", y2).style("stroke", "var(--ink)").style("stroke-width", 1); }
      var zx = (x(z.t) + fin(z)) / 2, tx = (x(top.t) + fin(top)) / 2, ux = (x(ul.t) + fin(ul)) / 2;
      guida(zx, y(z.v) - 4, zx, y(1480)); lab(zx + (narrow ? 4 : 0), y(1480) - (narrow ? 36 : 21), "Dicembre 2023: " + fmt(z.v, 0) + " MW in media", narrow ? "middle" : "middle", narrow ? 96 : 130);
      guida(tx, y(top.v) + 4, tx, y(1180)); lab(tx + 4, y(1180) + 14, "Agosto 2026: " + fmt(top.v, 0), "end", narrow ? 82 : 150);
      guida(ux, y(ul.v) + 4, ux, y(760)); lab(ux + 4, y(760) + 14, "Dicembre 2026: " + fmt(ul.v, 0), "end", narrow ? 82 : 170);
      fade(an, phase, R.DUR);
      g.append("rect").attr("class", "hit").attr("width", w).attr("height", h).on("pointermove pointerdown", function (e) {
        var q = +d3.timeMonth(x.invert(d3.pointer(e)[0])), d = d3.least(B, function (b) { return Math.abs(+b.t - q); });
        seg.classed("is-dimmed", function (b) { return b !== d; });
        var rr = [["Giorno peggiore", fmt(d.x.v, 0) + " MW, il " + d.x.t.getDate()], ["Giorni con dato", fmt(d.n, 0)]];
        if (d.e.length) rr.push(["Blackout nazionali", fmt(d.e.length, 0)]);
        tip.show(R.tipHTML({ title: M(d.t), value: fmt(d.v, 0), unit: "MW tagliati, media del mese", rows: rr }), (x(d.t) + fin(d)) / 2 + m.left, y(d.v) + m.top);
      }).on("pointerleave", function (e) { if (e.pointerType === "mouse") via(); });
    });
  }

  // ---- la lunga notte: mappa, lenti e grafico, mese per mese, con il bottone Avvia ----
  function timelapse(host, rows) {
    var img = window.Cuba.img, N = rows.length, U = N - 1, PASSO = 420, quieto = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
    var seg = function (v) { v = Math.round(v); return (v < 0 ? "−" : v > 0 ? "+" : "") + Math.abs(v) + "%"; };
    var D = rows.map(function (r) { return { m: nome(r.notte), k: r.notte, c: num(r.cuba_indice) - 100, d: num(r.rd_indice) - 100 }; });
    var L = [{ id: "avana", col: "avana_indice", n: "L’Avana", lo: -82.366, la: 23.134 }, { id: "santiago", col: "santiago_indice", n: "Santiago", lo: -75.821, la: 20.025 }, { id: "camaguey", col: "camaguey_indice", n: "Camagüey", lo: -77.917, la: 21.381 }, { id: "sd", col: "santo_domingo_indice", n: "Santo Domingo", fuori: true }];
    var box = d3.select(host).classed("m-host", true).classed("z-host", true), p = 0, va = false, t0 = 0, raf = 0, fig = null;

    var cm = box.append("div").attr("class", "t-comandi"), bt = cm.append("button").attr("type", "button").attr("class", "t-avvia");
    var ico = bt.append("svg").attr("viewBox", "0 0 20 20").attr("aria-hidden", "true").append("path"), tx = bt.append("span");
    var tot = cm.append("p").attr("class", "t-tot"); tot.append("span").text("Cuba"); var num1 = tot.append("b"); tot.append("small").text("superficie illuminata da dicembre 2023");
    var tl = box.append("div").attr("class", "t-tempo"), rg = tl.append("input").attr("type", "range").attr("min", 0).attr("max", U).attr("step", 1).attr("value", 0).attr("aria-label", "Linea del tempo, da dicembre 2023 a dicembre 2026"), linea = null;
    var q = box.append("div").attr("class", "z-quadro"), mp = q.append("div").attr("class", "z-mappa"), cv = mp.append("canvas").attr("width", 1560).attr("height", 520).attr("role", "img").attr("aria-label", "Luci notturne di Cuba: tra dicembre 2023 e dicembre 2026 molti punti illuminati si spengono");
    var sg = mp.append("div").attr("class", "t-segni");
    L.filter(function (c) { return !c.fuori; }).forEach(function (c) {
      var z = sg.append("span").attr("class", "t-segno" + (c.id === "santiago" ? " t-sx" : "")).style("left", (c.lo + 85.1) / 11.1 * 100 + "%").style("top", (23.4 - c.la) / 3.7 * 100 + "%"); z.append("i"); z.append("span").text(c.n);
    });
    var fila = q.append("div").attr("class", "z-fila t-fila");
    fila.append("p").attr("class", "t-capo").text("Le prime tre città di Cuba per abitanti"); fila.append("p").attr("class", "t-capo t-conf").text("Il confronto");
    L.forEach(function (c) {
      var e = fila.append("div").attr("class", "z-lente"), v = Math.round(num(rows[U][c.col]) - 100);
      c.cv = e.append("div").attr("class", "z-tondo").append("div").attr("class", "z-vetro").append("canvas").attr("width", 400).attr("height", 400).attr("role", "img").attr("aria-label", "Primo piano di " + c.n);
      var x = e.append("div").attr("class", "z-testo"); x.append("p").attr("class", "z-nome").text(c.n); x.append("p").attr("class", "z-num").text(seg(v)); x.append("p").attr("class", "z-sotto").text("a dicembre 2026"); if (c.fuori) x.append("p").attr("class", "z-sotto t-solo-m").text("per confronto");
    });
    var k = box.append("div").attr("class", "r-key z-key"); [["var(--luce)", "Accesa"], ["var(--spenta)", "Accesa nel 2023, ora spenta"]].forEach(function (o) { var z = k.append("span"); z.append("i").attr("class", "sw").style("background", o[0]).style("border-radius", "50%"); z.append("span").text(o[1]); });
    box.append("p").attr("class", "l-tit").text("Superficie illuminata, variazione da dicembre 2023");
    var gr = box.append("div").attr("class", "t-grafico");
    var V = function (c) { return Math.abs(Math.round(num(rows[U][c]) - 100)); }, nov = D.find(function (d) { return d.k.slice(0, 7) === "2025-11"; });
    box.append("p").attr("class", "l-dato").html("A novembre 2025, prima della stretta americana sul petrolio, Cuba aveva già perso il <b>" + -nov.c + "%</b> della superficie illuminata; a dicembre 2026 il <b>" + -D[U].c + "%</b>. Santiago perde il <b>" + V("santiago_indice") + "%</b>, il centro dell’Avana il <b>" + V("avana_indice") + "%</b>. Nella Repubblica Dominicana non c’è stato nessun calo.");

    // immagini: la prima subito, le altre quando il grafico si avvicina o si preme Avvia
    var F = [], S = {}, tutte = false;
    function foto(u) { var i = new Image(); i.onload = function () { i.ok = true; disegna(); }; i.onerror = function () { i.ko = true; }; i.src = img + u; return i; }
    function mappa(i) { return F[i] || (F[i] = foto("notte-cuba-" + (i < 10 ? "0" : "") + i + ".webp")); }
    function carica() { if (tutte) return; tutte = true; for (var i = 0; i < N; i++) mappa(i); }
    L.forEach(function (c) { S[c.id] = foto("striscia-" + c.id + ".webp"); }); mappa(0);
    if (window.IntersectionObserver) { var io = new IntersectionObserver(function (e) { if (e.some(function (z) { return z.isIntersecting; })) { carica(); io.disconnect(); } }, { rootMargin: "600px" }); io.observe(host); }

    function ritaglio(h, s, i) { h.drawImage(s, i % 8 * 400, Math.floor(i / 8) * 400, 400, 400, 0, 0, 400, 400); } // otto mesi per riga
    function disegna() {
      if (!cv) return;
      var a = Math.floor(p), b = Math.min(U, a + 1), f = p - a, w = quieto ? 0 : Math.max(0, Math.min(1, (f - .35) / .65)), g = cv.node().getContext("2d"), A = mappa(a), B = w ? mappa(b) : null;
      if (A.ok) { g.globalAlpha = 1; g.drawImage(A, 0, 0); if (B && B.ok) { g.globalAlpha = w; g.drawImage(B, 0, 0); } }
      L.forEach(function (c) { var s = S[c.id]; if (!s || !s.ok) return; var h = c.cv.node().getContext("2d"); h.globalAlpha = 1; ritaglio(h, s, a); if (w) { h.globalAlpha = w; ritaglio(h, s, b); } });
      var i = w < .5 ? a : b; num1.text(seg(D[i].c)); rg.property("value", i).attr("aria-valuetext", D[i].m + ", Cuba " + seg(D[i].c)); if (fig) fig(p); if (linea) linea(p);
    }
    function stato() { var fine = p >= U; ico.attr("d", va ? "M4 3h4v14H4zM12 3h4v14h-4z" : fine ? "M10 3a7 7 0 1 0 7 7h-2.4A4.6 4.6 0 1 1 10 5.4V9l5.5-4.4L10 .2z" : "M5 2.5v15l12-7.5z"); tx.text(va ? "Pausa" : fine ? "Rivedi" : p > 0 ? "Riprendi" : "Avvia"); }
    function ferma() { va = false; cancelAnimationFrame(raf); stato(); }
    function passo(t) {
      if (!va) return;
      var d = t0 ? Math.min(80, t - t0) : 0, a = Math.floor(p), z = mappa(Math.min(U, a + 1)); t0 = t;
      if (z.ok || z.ko) p = Math.min(U, p + d / PASSO); // aspetta l'immagine successiva se non e' ancora arrivata
      disegna(); if (p >= U) return ferma(); raf = requestAnimationFrame(passo);
    }
    bt.on("click", function () { if (va) return ferma(); if (p >= U) p = 0; carica(); va = true; t0 = 0; stato(); raf = requestAnimationFrame(passo); });
    function vai(i) { p = Math.max(0, Math.min(U, i)); mappa(p); ferma(); disegna(); }
    rg.on("input", function () { vai(+this.value); });

    R.responsive(gr.node(), function (W) {
      var narrow = R.isNarrow(W), m = { top: 20, right: narrow ? 74 : 122, bottom: 22, left: 40 }, H = narrow ? 190 : 210, w = W - m.left - m.right, h = H - m.top - m.bottom;
      var x = d3.scaleLinear().domain([0, U]).range([8, w]), y = d3.scaleLinear().domain([-65, 40]).range([h, 0]);
      var g = base(gr.node(), W, H, m, "Linee: la superficie illuminata di Cuba scende del 57% tra dicembre 2023 e dicembre 2026, quella della Repubblica Dominicana non cala.");
      griglia(g, y, [-50, -25, 0, 25], W - m.left, m.left, seg);
      ["2024", "2025", "2026"].forEach(function (a) { var i = D.findIndex(function (d) { return d.k.slice(0, 4) === a; }); g.append("line").attr("x1", x(i)).attr("x2", x(i)).attr("y1", h).attr("y2", h + 5).style("stroke", "var(--grey)"); g.append("text").attr("class", "tick-label").attr("x", x(i)).attr("y", h + 18).text(a); });
      var ln = function (c) { return d3.line().curve(d3.curveMonotoneX).x(function (d, i) { return x(i); }).y(function (d) { return y(d[c]); }); }, SE = [["d", "var(--blue-light)", 2, narrow ? "R. Dom." : "Rep. Dominicana"], ["c", "var(--blue)", 3, "Cuba"]], id = "tl" + Math.random().toString(36).slice(2, 7);
      var clip = g.append("clipPath").attr("id", id).append("rect").attr("x", 0).attr("y", -m.top).attr("height", H);
      SE.forEach(function (o) {
        g.append("path").attr("d", ln(o[0])(D)).style("fill", "none").style("stroke", o[1]).style("stroke-width", 1.5).style("opacity", .3);
        g.append("path").attr("d", ln(o[0])(D)).attr("clip-path", "url(#" + id + ")").attr("data-c", o[0]).style("fill", "none").style("stroke", o[1]).style("stroke-width", o[2]);
        g.append("text").attr("class", o[0] === "c" ? "val-label" : "tick-label").attr("x", w + 10).attr("y", y(D[U][o[0]]) + 4).text(o[3]);
      });
      var li = g.append("line").attr("class", "crosshair").attr("y1", 0).attr("y2", h), pt = SE.map(function (o) { return [o[0], g.append("circle").attr("r", 5).style("fill", o[1]).style("stroke", "var(--bg)").style("stroke-width", 2)]; });
      // il pallino segue la curva: cerca sul tracciato il punto che ha quella x
      var sul = function (c, X) { var n = g.select('path[data-c="' + c + '"]').node(), a = 0, b = n.getTotalLength(), i = 0, m, q; for (; i < 18; i++) { m = (a + b) / 2; q = n.getPointAtLength(m); if (q.x < X) a = m; else b = m; } return n.getPointAtLength((a + b) / 2).y; };
      fig = function (p) { var X = x(p); clip.attr("width", X); li.attr("x1", X).attr("x2", X); pt.forEach(function (o) { o[1].attr("cx", X).attr("cy", sul(o[0], X)); }); };
      fig(p);
      g.append("rect").attr("class", "hit").attr("width", w + 6).attr("height", h).style("cursor", "pointer").on("click", function (e) { vai(Math.round(x.invert(d3.pointer(e)[0]))); });
    });
    // linea del tempo: un'etichetta per mese, il cursore sta sulla data della notte
    R.responsive(tl.node(), function (W) {
      var narrow = R.isNarrow(W), T = D.map(function (d) { return new Date(d.k + "T12:00"); }), y = 15, x = d3.scaleTime().domain([new Date(2023, 11, 1), new Date(2027, 0, 1)]).range([2, W - 2]);
      tl.select("svg").remove();
      var g = tl.insert("svg", "input").attr("width", W).attr("height", 76).attr("aria-hidden", "true"), ME = d3.timeMonths(new Date(2023, 11, 1), new Date(2027, 0, 1)), cen = function (d) { return (x(d) + x(d3.timeMonth.offset(d, 1))) / 2; };
      g.append("line").attr("class", "t-base").attr("x1", x(T[0])).attr("x2", x(T[U])).attr("y1", y).attr("y2", y);
      var fatto = g.append("line").attr("class", "t-fatto").attr("x1", x(T[0])).attr("y1", y).attr("y2", y);
      g.append("g").selectAll("circle").data(T).join("circle").attr("class", "t-tacca").attr("cx", function (d) { return x(d); }).attr("cy", y).attr("r", narrow ? 1.2 : 1.8);
      var lt = g.append("g").selectAll("text").data(ME).join("text").attr("class", "t-lettera").attr("text-anchor", "end").attr("dy", ".35em").attr("transform", function (d) { return "translate(" + cen(d) + ",29) rotate(-90)"; }).text(function (d) { return BR[d.getMonth()]; });
      ME.filter(function (d) { return d.getMonth() === 0; }).forEach(function (d) { g.append("line").attr("class", "t-anno").attr("x1", x(d)).attr("x2", x(d)).attr("y1", 29).attr("y2", 74); g.append("text").attr("class", "t-annot").attr("x", x(d) + 5).attr("y", 72).text(d.getFullYear()); });
      if (!narrow) g.append("text").attr("class", "t-annot").attr("x", 1).attr("y", 72).style("font-size", "11.5px").text("’23");
      var man = g.append("circle").attr("class", "t-manico").attr("cy", y).attr("r", 10);
      linea = function (p) { var a = Math.floor(p), b = Math.min(U, a + 1), f = p - a, X = x(T[a]) * (1 - f) + x(T[b]) * f, q = T[Math.round(p)]; man.attr("cx", X); fatto.attr("x2", X); lt.classed("is-ora", function (d) { return d.getFullYear() === q.getFullYear() && d.getMonth() === q.getMonth(); }); };
      linea(p); rg.style("left", x(T[0]) - 14 + "px").style("width", x(T[U]) - x(T[0]) + 28 + "px");
    });
    stato(); disegna();
  }

  // ---- Pil ----
  function pil(host, rows) {
    var D = rows.map(function (r) { return { k: r.anno, v: num(r.variazione_pil), t: r.tipo, g: num(r.governo) }; });
    var tip = R.tooltip(host), id = "tr" + Math.random().toString(36).slice(2, 7);
    function via() { tip.hide(); d3.select(host).selectAll(".mark").classed("is-dimmed", false); }
    R.dismissOutside(host, via);
    var s = function (v) { return (v > 0 ? "+" : "") + fmt(v, 1) + "%"; };
    R.responsive(host, function (W, phase) {
      var narrow = R.isNarrow(W), m = { top: 24, right: 2, bottom: 26, left: 40 }, H = narrow ? 340 : 390, w = W - m.left - m.right, h = H - m.top - m.bottom;
      var x = d3.scaleBand().domain(D.map(function (d) { return d.k; })).range([0, w]).padding(.26), y = d3.scaleLinear().domain([-14, 4]).range([h, 0]);
      var g = base(host, W, H, m, "Colonne: il Pil di Cuba cala del 10,9% nel 2020, dell'1,9% nel 2023, dell'1,1% nel 2024 e del 3,8% nel 2025; Cepal stima meno 11,5% nel 2026 e meno 5,2% nel 2027.");
      var pat = g.append("defs").append("pattern").attr("id", id).attr("width", 6).attr("height", 6).attr("patternUnits", "userSpaceOnUse").attr("patternTransform", "rotate(45)");
      pat.append("rect").attr("width", 6).attr("height", 6).style("fill", "var(--bg)"); pat.append("rect").attr("width", 3).attr("height", 6).style("fill", "var(--blue)");
      griglia(g, y, [-12, -8, -4, 0, 4], w, m.left, function (d) { return d ? s(d).replace(",0", "") : "0"; });
      var b = g.append("g").selectAll("rect").data(D).join("rect").attr("class", "mark").attr("x", function (d) { return x(d.k); }).attr("width", x.bandwidth())
        .style("fill", function (d) { return d.t === "dato" ? "var(--blue)" : "url(#" + id + ")"; }).style("stroke", "var(--blue)").style("stroke-width", function (d) { return d.t === "dato" ? 0 : 1; });
      R.enter(b, phase, function (q) { q.attr("y", y(0)).attr("height", 0); }, function (q) { q.attr("y", function (d) { return y(Math.max(0, d.v)); }).attr("height", function (d) { return Math.abs(y(d.v) - y(0)); }); });
      var c = function (d) { return x(d.k) + x.bandwidth() / 2; };
      var gov = g.append("g").selectAll("circle").data(D.filter(function (d) { return d.g != null; })).join("circle").attr("cx", c).attr("cy", function (d) { return y(d.g); }).attr("r", 5.5).style("fill", "var(--red)").style("stroke", "var(--bg)").style("stroke-width", 2);
      fade(gov, phase, R.DUR);
      fade(g.append("g").selectAll("text").data(D.filter(function (d) { return d.g != null; })).join("text").attr("class", "val-label").attr("text-anchor", "middle").attr("x", c)
        .attr("y", function (d) { return y(d.g) + (d.g > 0 ? -10 : 20); }).style("fill", "var(--red)").text(function (d) { return s(d.g).replace(",0", ""); }), phase, R.DUR);
      fade(g.append("g").selectAll("text").data(D).join("text").attr("class", "val-label").attr("text-anchor", "middle").attr("x", c)
        .attr("y", function (d) { return d.v > 0 ? y(d.v) - 6 : y(d.v) + (d.g != null && d.g < d.v ? -9 : 16); }).style("paint-order", "stroke").style("stroke", "var(--bg)").style("stroke-width", 5).text(function (d) { return s(d.v).replace("%", narrow ? "" : "%"); }), phase, R.DUR);
      g.append("g").selectAll("text").data(D).join("text").attr("class", "tick-label").attr("text-anchor", "middle").attr("x", c).attr("y", h + 19).text(function (d) { return narrow ? "’" + d.k.slice(2) : d.k; });
      g.append("rect").attr("class", "hit").attr("width", w).attr("height", h).on("pointermove pointerdown", function (e) {
        var d = D[Math.max(0, Math.min(D.length - 1, Math.floor(d3.pointer(e)[0] / (w / D.length))))];
        b.classed("is-dimmed", function (q) { return q !== d; });
        tip.show(R.tipHTML({ title: d.k, value: s(d.v), unit: d.t === "dato" ? "" : d.t + " Cepal", rows: d.g != null ? [["Governo cubano", s(d.g)]] : [] }), c(d) + m.left, y(Math.min(0, d.v)) + m.top);
      }).on("pointerleave", function (e) { if (e.pointerType === "mouse") via(); });
    });
  }

  // ---- confronti internazionali: linee, Cuba in evidenza ----
  function linee(o) {
    return function (host, rows) {
      var D = rows.map(function (r) { return { p: r.paese, k: r[o.x], v: num(r[o.col]) }; }).filter(function (d) { return d.v != null; });
      var X = Array.from(new Set(D.map(function (d) { return d.k; }))).sort(), P = d3.groups(D, function (d) { return d.p; });
      var et = function (k) { return o.x === "mese" ? nome(k) : k; };
      var tip = R.tooltip(host);
      function via() { tip.hide(); d3.select(host).select(".crosshair").style("opacity", 0); }
      R.dismissOutside(host, via);
      R.responsive(host, function (W, phase) {
        var narrow = R.isNarrow(W), m = { top: 22, right: narrow ? 122 : 156, bottom: 28, left: 38 }, H = narrow ? 350 : 400, w = W - m.left - m.right, h = H - m.top - m.bottom;
        var x = d3.scalePoint().domain(X).range([6, w]), y = d3.scaleLinear().domain([0, o.ticks[o.ticks.length - 1]]).range([h, 0]);
        var g = base(host, W, H, m, o.aria);
        griglia(g, y, o.ticks, W - m.left, m.left, function (d) { return fmt(d, 0); });
        g.append("g").selectAll("text").data(X.filter(function (k, i) { return (narrow ? o.tn : o.tl).indexOf(k) >= 0; })).join("text").attr("class", "tick-label").attr("text-anchor", "middle").attr("x", function (k) { return x(k); }).attr("y", h + 19)
          .text(function (k) { return o.x === "mese" ? BR[+k.slice(5, 7) - 1] + (k < "2026" ? " ’25" : "") : k; });
        var ln = d3.line().curve(d3.curveMonotoneX).x(function (d) { return x(d.k); }).y(function (d) { return y(d.v); });
        P.slice().reverse().forEach(function (q) {
          var c = q[0] === "Cuba", a = g.append("path").datum(q[1]).attr("d", ln).style("fill", "none").style("stroke", c || o.tratto === q[0] ? "var(--blue)" : "var(--blue-light)").style("stroke-width", c ? 3 : 2), L = a.node().getTotalLength();
          // le linee tratteggiate compaiono in dissolvenza, le altre si disegnano da sinistra
          if (o.tratto === q[0] || o.stime && !c) fade(a.attr("stroke-dasharray", "5 4"), phase);
          else R.enter(a, phase, function (e) { e.attr("stroke-dasharray", L + " " + L).attr("stroke-dashoffset", L); }, function (e) { e.attr("stroke-dashoffset", 0); });
          if (c && !o.senzaPunti) fade(g.append("g").selectAll("circle").data(q[1]).join("circle").attr("cx", function (d) { return x(d.k); }).attr("cy", function (d) { return y(d.v); }).attr("r", 3.5).style("fill", "var(--blue)").style("stroke", "var(--bg)").style("stroke-width", 1.5), phase, R.DUR * .6);
        });
        if (o.rottura) { var rx = x(o.rottura.x); g.append("line").attr("x1", rx).attr("x2", rx).attr("y1", h * .34).attr("y2", h).style("stroke", "var(--ink-2)"); o.rottura.t.forEach(function (t, i) { g.append("text").attr("class", "tick-label").attr("text-anchor", "end").attr("x", rx - 7).attr("y", h * .62 + i * 16).text(t); }); }
        var E = P.map(function (q) { var u = q[1][q[1].length - 1]; return { p: q[0], v: u.v, x: x(u.k), y: y(u.v), t: y(u.v) }; }).sort(function (a, b) { return a.y - b.y; });
        E.forEach(function (e, i) { if (i) e.t = Math.max(e.t, E[i - 1].t + 17); });
        fade(g.append("g").selectAll("line").data(E.filter(function (e) { return e.x < w - 1; })).join("line").attr("x1", function (e) { return e.x + 3; }).attr("y1", function (e) { return e.y; }).attr("x2", w + 5).attr("y2", function (e) { return e.t; }).style("stroke", "var(--blue-light)").style("stroke-dasharray", "2 3"), phase, R.DUR);
        fade(g.append("g").selectAll("text").data(E).join("text").style("paint-order", "stroke").style("stroke", "var(--bg)").style("stroke-width", 4).attr("class", function (e) { return e.p === "Cuba" ? "val-label" : "tick-label"; }).style("font-size", narrow ? "11.5px" : "13px").attr("x", w + 9).attr("y", function (e) { return e.t + 4; }).text(function (e) { return (narrow ? e.p.replace("Rep. ", "R. ").replace("America ", "Am. ") : e.p) + " " + fmt(e.v, o.dec); }), phase, R.DUR);
        g.append("line").attr("class", "crosshair").attr("y1", 0).attr("y2", h).style("opacity", 0);
        g.append("rect").attr("class", "hit").attr("width", w + 6).attr("height", h).on("pointermove pointerdown", function (e) {
          var i = Math.max(0, Math.min(X.length - 1, Math.round((d3.pointer(e)[0] - 6) / x.step()))), k = X[i];
          var V = P.map(function (q) { var d = q[1].find(function (z) { return z.k === k; }); return [q[0], d ? fmt(d.v, o.dec) : "n.d."]; });
          d3.select(host).select(".crosshair").attr("x1", x(k)).attr("x2", x(k)).style("opacity", 1);
          tip.show(R.tipHTML({ title: et(k), value: V[0][1], unit: V[0][1] === "n.d." ? "" : "Cuba, " + o.unita, rows: V.slice(1) }), x(k) + m.left, h * .45 + m.top);
        }).on("pointerleave", function (e) { if (e.pointerType === "mouse") via(); });
      });
    };
  }

  // ---- confronti internazionali: barre, Cuba in evidenza ----
  // ---- diaspora: mappa delle destinazioni, classifica e confronto ----
  var TERRA = "M595.1,120.3L593.5,119.4L594.4,119.2L595.1,118.7L595.6,117.6L592.3,118.7L596.9,107.7L595.9,97.5L594.7,97.9L593.8,94.1L601.6,90.5L604.8,92.2L630.9,92.8L634.5,85.8L634.2,76.9L629.2,74L628.9,71.3L618,68.5L616.1,66.9L618.4,65.5L616,64.1L623.8,62L626.7,64.1L632.8,63.4L630.2,57.3L633.8,57.5L634.6,59.4L640.5,58.9L648.1,54.7L647.8,50.9L659.4,48.2L657.2,47.2L661,47.6L658.2,46.4L664.2,37.8L666.2,36.7L671.7,36.1L671,36.8L676.2,37.9L674.2,35.2L679.5,34.5L677,35.4L682.3,36.9L684.5,32.1L682.8,31.6L684.6,30.7L683.2,28.9L681.3,30L682.9,25.8L680.2,24.9L681.6,22.5L680.7,18.5L683,15.9L693.4,12.5L691.9,16.9L690.2,16.6L691.9,18.5L690,18.8L694.8,20.7L688.5,24L693.3,24.3L693.3,27.7L689.8,27.5L688.1,25.3L687.5,27.6L690.5,28.5L690.9,31.5L695.7,30.4L694.9,33.6L697,33.8L702.6,30.6L704.8,31.2L702.3,31.8L705.9,32.1L706.9,29.5L708.9,31.5L707.8,32.3L711,33.8L730.8,28.6L734.5,31.4L755,32.3L737.8,31L739.8,27.9L746.2,26.9L744.6,20.3L748.4,13.4L753,12.3L756.4,16L760.2,16.5L760.2,107.9L758.8,108.3L760.2,112.3L756.7,112.5L754.5,108.8L753.2,109.5L757,116.5L755.2,116.1L755.6,117.5L760.1,121.1L753.3,118.4L760.2,121.6L760.2,125.1L757,123.5L755.5,124L757.8,125.7L757.6,127.2L754,126L756.1,132.2L753.5,130.3L752.3,132.5L750.7,129L748.3,130.4L748.1,126.7L745.3,123.9L748.6,121.4L743.7,120L744.2,122.8L741.5,122.3L744.2,118.1L739.9,114L739.4,115.4L737.9,113.4L739.4,112.9L736.2,109.8L737.1,101.7L721.6,94.2L724,93.1L721,93.3L716.1,89.5L715.5,90.3L713.9,88.5L717.2,87.9L714.2,84.4L712.5,83.9L712.7,86.1L711,86.3L711.7,82.4L709.4,85.5L707.3,81.2L708.6,80.8L705.8,80L701.1,82.2L702.9,84.1L702.1,88.1L708.2,91.8L713.8,100.1L720.8,101L720.1,103.7L730.2,108.1L732.2,112.9L725,109.6L722.8,113.2L726,115.1L726.1,117.9L718.5,123.7L720.8,118.4L717.9,111.8L695.4,98.8L690.3,89.7L683.8,87.5L671.3,95.5L665.1,92.4L659.8,92.5L655.8,94.8L656.4,101.3L643.7,107.7L638.7,114.7L641.4,119.2L629.4,130.5L618.1,130.6L611.9,134.6L607.8,131L608.6,129.4L603.2,128.1L594.9,128.9ZM556.1,265.8L556.5,260.2L557.9,261.6L560.9,260.5L557,260.1L552.1,253.3L557.4,245.7L559.6,234.4L557.1,227.5L558.7,222.7L555.5,218L554.5,219.7L560.1,202.7L565.3,197.5L567.5,189.2L572,186L575.1,179.4L582.5,177.1L588.6,171.7L591.5,167.2L590.5,160.1L593.5,153.4L605.7,145.2L610.2,135.4L613.7,134.6L618.2,138.8L625.2,137.2L628.6,139.5L646.7,131.1L659.4,129L666.5,130.5L672.1,128L683,128.9L688.8,126.6L691.5,127.6L692,129.9L695.5,128.3L692.7,133.8L696,138.9L690.4,144.6L697.4,150L716,154.3L719,160L735.3,166.2L739.9,163.3L739.5,156.8L745.2,152.2L750.8,151.2L760.2,156.1L760.2,434.1L758.7,438.6L760.2,437.6L760.2,526.9L752.9,526.7L740,531.3L731.4,527.5L732.1,525.5L729,519.8L731.2,518.4L731.1,514.7L722.1,496.2L716.2,489.1L712,471L712.3,462.3L699.9,439.7L698.1,428.8L702.3,411.1L708,404.5L709,398.3L704.7,387L706.6,382.7L701.2,370.2L700.7,363.9L687.8,349.4L683.2,339.3L685.1,339.6L686.6,333.8L689.3,334.8L686.3,333L687.8,333L686.7,329.8L688.8,323L688.5,313.3L686.6,314.3L681.3,308.8L681.5,310.8L675.5,309.7L674.9,311.8L673.6,310.6L670.5,312.3L667.1,309L667.9,305.3L665.8,305.4L661.9,300.7L656.7,299.9L646,302.1L630.1,309.7L624.2,307.3L615.1,307L602.2,311.9L593.5,307.4L577.3,293.6L577.3,294.9L575.1,293.8L576.5,293L573.3,288.4L574.7,286.5L571.4,280.5L566.5,277.5L567.1,275.3L563.7,274.6L562.2,272.3L564.2,271.1L562.2,270L559.7,270.4L560.9,268.9L556.2,267.1L557,265L560,265.4L557.1,264.7ZM757.1,4.4L760.2,3.8L760,9.6L757.3,8.2L758.4,7.2L756.9,7.1ZM752.6,7.5L750.9,6.2L753,4.8L755.5,6.5L753.3,7.5L756.5,8.5L750.1,11.9L749,9.4ZM730.8,17.5L730.4,13.6L735.7,11.1L734.8,14.8ZM666,5.1L666.2,-0.3L734.3,-0.2L735.6,1.4L733.2,3.3L733.8,4.7L731.5,4.1L730.7,5.2L731.7,6.3L728.1,5.5L722.7,7.7L725,8.4L722.7,11.7L723.8,12.9L722.6,18.1L725.7,15L722.3,21.4L721.8,19.1L719.3,22.2L713.7,21.7L710.8,26.1L704.1,26.1L704.9,24.1L703.3,22.3L701.3,27.4L702.9,28.4L699.8,30.7L694.8,29.4L696.2,27.9L699.2,29.3L694.2,23.7L703,21.9L702,20.6L704.2,19.3L699.3,14.8L699.2,9.6L697.8,11.8L693,2.7L691.4,1.9L691.7,5.5L687.8,5.2L677.9,11.4L672.9,11L673.7,9.8L667.2,7.2L668,4.6L668.7,6.1L672.2,5.6L669.1,5.3L671.5,3.1ZM717.8,121.2L715.5,131L701.9,124.4L703.6,121.8L709,123.1ZM680.7,106.7L687.5,104.9L689.4,109L688,117L685.2,116.4L683,118.5ZM686.4,104.4L682.6,99.5L687.3,95L687.7,97.4ZM656,111.9L655.2,116.4L651.5,114.3ZM608.7,20.4L608.6,18.1L612.6,16.1L610.7,12L613.8,11.9L612.5,10.6L615.1,9.7L614.9,7.5L625,7.4L618.9,11.5L621.3,11.9L619.5,13.7L631.1,13.4L627.6,19.3L624.7,20.2L627.3,21.1L622.8,21.8L629.4,22.6L634.1,29.9L639.8,32.8L640.8,36.2L637.5,35.4L641.3,36.7L640.4,39.6L648.9,41.1L648.1,44.5L643.1,47.5L647.4,48.4L644.9,51.1L632.7,51.1L627.7,53.3L622.8,52.5L621.8,55L619,53.7L611.3,55.9L618.7,49.1L624.8,49L627.1,46.7L622.3,48.4L613.2,45.7L620,41.6L619.4,39.9L616,40.6L618.2,38.6L616.4,37.3L624.7,36.5L625.5,32.8L621.6,30.8L623.9,28.6L615.7,30.3L614.1,28.9L616.6,25.2L615.4,23.1L613.3,22.7L613.7,25.6L611.1,26.5L611.7,21.7L608.7,25L607.4,24.4L613.4,19.3ZM588.3,45.7L590.2,44.3L587.5,43.6L593.6,41.6L590.1,41.7L594.8,38.1L591.6,39L588.9,37.1L591.8,34.4L589.3,32L597.3,32.2L598.9,30.2L595.8,29.7L598.5,26.8L605.5,26.5L601.2,29.9L608.6,26.1L613.1,30.9L608.4,34.1L610.3,39.4L608.4,43.9L593.9,48L590.8,48.2L592.3,46.6L589.2,47.4L590.7,45.9ZM609.5,14.4L610.3,13.3L612,15.4L609.9,16.9L605.8,14.2L608.4,12.6ZM0,45.7L0,-0.3L166,-0.3L166.9,3.6L165.5,5.2L174.4,6.9L178.1,14.8L176.3,16.9L187.1,15.2L214.6,26.1L228.9,27.1L228.7,39.3L232.9,43.1L231,43.6L237.2,46.2L237.1,49.2L239.4,48.4L242.6,51L241.3,48L243.4,46.4L244.9,47.4L247.6,43.4L244.8,39.1L244.2,32.5L240.9,29.1L251,26.2L257.1,20.5L255.8,13.2L246.3,7.8L251.3,3.3L251,1.4L253.2,2.1L253.2,-0.1L291.1,-0.3L291.5,3.6L295.2,5.8L293,4.8L292.3,6.9L290.7,5.6L289.2,6.8L290.9,7.6L296.2,5.8L299.1,8.8L300.2,7.8L299.8,9.8L302.2,8.6L301.7,11.1L308,6.2L309.6,8.5L309.9,5.9L312.3,5.3L312,2.7L314.2,3L312.4,0.9L319.2,-0.3L319.9,2.4L321.6,2.6L320.5,3.4L326,7.2L323.6,8.9L327.4,8.4L324.7,10.7L330.5,11.5L329.6,12.5L331.8,14L328.3,14.1L333.5,16.3L330.9,18L331.6,19.4L330.1,19.9L332.7,19L331.5,18.2L333.5,17L333.1,19.2L334.5,20L332.2,20.8L333.4,20.9L332.9,22.2L335.3,23.6L338.5,23.4L339.3,25.7L337.7,27.2L341.2,25.9L340.8,27L344.4,26.4L343.6,27.9L350.9,28.7L354.2,31.2L353,30.7L347.5,32.1L352.7,32.2L356.1,34.6L354.6,35.8L357.6,34.5L361.5,36.6L360.1,37L361.4,41.4L358.6,41.7L362.1,43.7L355.3,48.3L346.7,49.2L339.4,55.1L307.8,54.8L303.2,59.9L297.9,60.8L285.8,72.8L295.5,64.7L312.2,59.8L317.4,60.8L319.3,64.4L313.6,67.4L306.7,67.2L311.8,69L316.2,68L313.7,72L316.2,72.2L317.4,76.9L326.3,80.3L330.4,78.7L333,80.3L332,78.1L338,72.4L338.1,76.8L341.2,77.5L333.5,81.8L335.3,82.7L322.1,85.8L321.9,87.4L318.6,86.7L311.9,93.1L308.9,90.5L309.8,86.3L317.3,82L315.1,82.2L318.2,79.7L316.5,78.4L316.3,80.8L311.3,82.9L304,83.3L305.3,85.2L298.3,87L297.9,89.1L296,86.9L294.2,90.1L291.2,91.2L290.9,89.8L285.1,98.9L288.3,102L289.7,100.2L290.2,103.5L287.1,103.5L287.9,104.6L286,105.3L285.1,103.9L275.5,105L270.4,107.8L281,106L269.5,109.1L269.7,113.5L265.3,118.3L262.9,115.5L265,120.9L260.3,128.4L261.5,123.4L257.9,118.5L260.1,115L257.2,116.3L258.6,123.1L253.9,121.2L259,123.6L257.8,127.4L260.2,129L262.6,135.6L259.3,138.3L256.9,137.8L257.9,138.6L256,140L258.4,140.4L262.7,136.5L262.6,138.7L257.4,142.6L254.3,141.9L257.7,141L253.1,141.6L250.3,146.7L250.1,144.9L243.3,151.4L237,154L233,160.3L233.8,168.5L237.6,176.4L240.1,185.8L239.5,192.3L238.8,192L237.3,196.5L235.6,197.3L237.6,195.3L234.4,195.5L233.1,191.6L231.2,191.2L230.9,186.9L229,187.9L226.1,182L227.5,180L225.5,180.2L226.6,174.3L221.5,168.7L219,167.7L214.7,170.5L212,166.8L194.9,166.7L191.6,170L195.2,172.5L192.9,174.3L190.3,171L189,173.4L187.5,172.1L185.7,173.1L185.6,173.6L180.8,169.3L179.8,170L181.6,170.6L170.8,170L158,177.1L153.9,182.1L154.4,191.4L150.8,209.4L153.7,215.2L154.5,220.2L160.9,231L167.7,234.1L178,231.2L182.5,232.4L187.4,224.3L188.3,218L199.3,214.7L206,215.8L201.7,225.7L203.2,226.4L200.5,234.9L199.7,230.9L198.6,232.3L200,237.8L195.6,247L199.1,247.7L198.1,248.9L202,246.5L215,246.2L224.5,251.8L223.1,253.2L222.8,266.5L222,264.9L220.9,272.8L228.9,285.3L230.7,285.6L230.6,284.3L233.5,286.5L245.2,282.1L250.9,284.8L255.7,290.6L255.1,288L261.6,282.9L261.2,279.2L263.5,275.3L265.8,273.5L267.9,275.3L269.1,272.2L273.5,272.5L279.2,267.1L283.7,266.6L284.5,268.9L280.8,272L282.1,275.2L290.5,271.9L288.2,269.6L289.9,267.4L292,271.5L298.1,273.1L299.5,277L308.7,276.1L314.6,279.4L320.3,277.5L318.4,276.3L319.9,275.4L330.8,275.6L326.3,277.1L326.7,278.5L335.8,282.8L336.6,284.6L335,286.6L340,287.8L347.7,294.5L347.1,299.1L348.6,297.2L354.3,301.7L354.4,304.4L355.2,302.1L360.3,303.8L360.7,302.3L369.9,303L369.4,304.9L370.4,303.6L375.6,305.5L381.7,312.3L382.6,310.9L384.8,314.2L386.3,324.3L390.4,326.2L389.6,328.9L390.8,329.4L383.6,336.6L382.9,338.2L384.4,337.8L382.4,339.3L384.4,339.5L382.8,342.7L385.8,340.8L386,342.9L388,336.4L392.6,335.3L392.9,336.7L398.1,337.4L394.1,345.3L392.3,344.7L389.8,346L391,347.4L393.4,345.4L392.9,348.3L396.6,343.5L397.8,344.8L399.6,339.5L403.6,339L412.6,344.3L413.5,343.1L413.6,345.2L415.3,342.9L417.3,345.7L416.2,348.5L418.4,349L416.9,350.7L416.4,353.7L418.4,349.7L420,349.4L419.5,351.3L421.4,348.5L433.8,352.6L440.1,351.7L454.2,363.2L462.7,364.7L466.1,379.5L463.7,387.6L453.8,397.9L448.6,408.6L446.9,408.2L445,410.8L445.9,424.8L444.6,435.1L441.9,438.4L441.3,445.9L435,456.4L435.2,459.5L430.4,462.4L430,465L424.8,464.9L424.4,463.5L422.3,465.5L418.1,464.8L418.5,466.3L413.2,468.5L413.9,470.5L408.5,470L399.1,478.8L396.9,478.1L398.4,479.2L396.3,482.1L397.8,482.9L396.7,483.6L398.2,490.4L396.4,495.9L391.1,501.1L386.6,510L379.5,516.4L386.8,506.6L383.8,504.5L383.9,508.5L371.3,528.8L365.4,532.1L359.1,531.9L348.8,527.4L348.7,519.9L347.4,527.9L354,533.2L353.4,537.4L356.9,540.9L352.4,549.6L341,553.8L328.6,553.6L330.9,555.8L329.5,555.2L327.9,561.7L330.1,562.6L326.4,566.1L321.1,566.8L315.3,564.3L315.2,571.6L317.8,573.4L321.2,571.4L322.4,574.5L319.5,576.4L318,574.4L316,575L318.7,576.8L315,578.7L313.9,582.6L274.1,582.7L276.7,574L275.5,572.7L277.6,573.2L275.3,570.6L278.2,568.2L271.6,570L273.4,576.9L267.9,578.5L269.4,570L271.4,568.9L270,565.4L273.7,555.5L271.4,545.1L273.8,543.9L281.6,523.7L282.7,517.4L281.2,507.4L283.3,503.3L282.1,498L286.6,483.5L286.8,466.1L289.5,456L287.8,438.8L282.3,433L260.2,418.2L257.4,413.6L258.6,410.8L253.5,403.7L244.9,382.2L239.8,374L234,369.5L235.4,367.6L233.1,361L239.8,352.2L238.5,353.1L234.7,348.1L239.4,331.3L244.9,329.5L246.9,322.2L251.1,321.1L254.5,314.2L252,312.5L253.5,311.7L252,305.2L253.5,303.8L253,299.3L247.6,291L249,288.9L244.7,285.2L242.3,286.1L238,290L240.1,294.4L235.6,295.9L235,293.8L233.5,294.1L234.6,292.1L232.8,293.3L229,289.6L228.4,290.9L226.1,289.8L225.4,291.3L216.2,280.4L214.4,279.7L215.9,281L214.3,282.8L210.6,278.9L211,273.8L201.5,263.5L204.3,263L202.9,261.2L201.6,262.5L197.6,262.5L178.7,254.8L166.1,244.6L157.4,248.6L123.1,233.9L114.9,227.9L111.3,221.9L113.2,220.7L112,219.7L113.8,215.9L110.8,209.4L98.7,195.2L92.8,192.6L94.3,188.8L86.8,183.2L87.2,180.2L84.3,179.8L78.9,173.8L76.9,174.5L78.6,171.9L74.3,161.5L65.2,157.4L67.6,168L76,176.5L82.4,186.3L83.6,191.2L84.6,190.4L83.9,191.9L86.6,196.2L87.4,195.8L87.2,199.8L88.2,198.1L92.9,204.2L89.9,208.1L88.3,204.4L79.5,198.8L78.2,197.2L78.9,190.8L74.2,185.3L71.7,186.6L64.7,180.8L69.4,180.8L69.4,176.4L61.3,169.5L52.3,149.5L47.3,145.7L36.6,142.7L36.5,139.3L30.3,132.9L30.7,129.8L27.2,126L27.9,124L29.3,125.8L28,123.3L24.7,123.4L17.7,109.6L19.4,103.4L16.9,96.1L19.4,91.1L19.6,77.2L16.1,65L26,66.1L27.5,63.8L26.6,61.9L19.4,58.1L21.7,57.8L20.1,57.4L18.9,57.9L19.6,59L18.4,59.3L14,55.2L16.2,58.7L25,62.8L22.3,63.3L20.9,61L22.4,64.4L14.5,63.4L15.8,60.6L12.5,62.3L9.6,60.6L11.2,60.6L10.3,59.4L7.1,59.6L9,57.9L6.4,56.8L6.5,58.6L4.2,55.5L0.4,55.6L-0,50.6L5.7,52.8L7.2,51.8L0.9,49.5L2.3,46.8L-0.2,47.9L4,42.8L6.3,44.3L6,42.8L4.1,42.6ZM350,57.7L356.3,48.3L363.2,47.1L360.1,48.4L361.6,50L357.1,56.9L359.5,54.8L362.9,56.2L360,59L363.2,59.5L364.3,58.2L364.1,59.8L365.9,59.7L367.3,57.6L367.8,59.8L372.7,59.8L369.6,62.7L372.2,63.3L370.6,64.5L375.3,64L370.9,66L372.2,66.9L370.8,68.1L372.2,69.4L375.6,66.1L374,69.6L376.4,68.2L374.8,74.9L372.1,75.2L372,72.1L368.9,73.9L370.7,70.4L369.8,68.9L369.4,70.9L368,70.7L369.5,68.3L361.3,73.9L359.9,72.8L365.2,69.5L359,70.2L360.9,67.8L356.1,70.1L344.1,69.9L342.8,67.6L347.6,64.6L343.5,64.4L346.3,63.8L347.9,60.6L350,61.5L348.6,59.4L350.9,58.8ZM334.9,275.8L335.2,279.4L330.2,279.9L332.4,278.3L331.5,275.8ZM331.8,60.5L324.5,60.6L318.1,57L324.4,56.9ZM322,77.5L317.7,74.7L319.9,72.2L320.5,75.4L330.4,75.8L326.3,79L325.1,76.9ZM303.4,233.2L308.1,232.2L312.1,233.7L304,235.8ZM271.2,234.8L267.3,232.7L277.9,232L276.3,227.3L273,224.7L290.3,225.5L291.3,227.6L294.4,227.7L292.6,229.1L298.6,231.9L297.2,234.9L286.6,233.1L282.5,238L281.4,235ZM220,213.5L215,213.5L223.8,206.9L235.5,205.4L252.6,214.2L252.3,212.9L255.7,216.4L261.6,217.5L261.6,219.9L269.5,222.7L251.4,225.2L253.6,220.7L249.5,220.3L246.1,215.1L232,212.8L229,210.7L230.5,209.3L226.3,209.1ZM248,234L253.7,232.3L259,235.3L254.1,237.1ZM244.9,186.7L252,185L255,187.5L253.8,191.3L253.9,187.4L250.6,185.9L246.2,187.8ZM252.3,203.3L248,197.9L249.8,194.7ZM239.9,23.2L241.5,20.8L239.5,20.6L242.2,18.1L242.2,20.1L244,18.3L246.9,19.8L244.4,23.8L245.6,20.9ZM234.2,37.7L236.4,41.2L229.4,39ZM184.3,339.2L182.3,335.5L182.4,335.2L186.2,340.1L182.7,341.8Z";
  function diaspora(host, rows) {
    var mp = d3.select(host).append("div").style("position", "relative").node(), sotto = d3.select(host).append("div").style("position", "relative").style("margin-top", "18px").node();
    var D = rows.filter(function (r) { return r.blocco === "destinazione"; }).map(function (r) { return { n: r.paese, v: num(r.migliaia_2024), a: num(r.migliaia_1990), q: num(r.quota_2024), X: (num(r.lon) + 128) * 5, Y: (60 - num(r.lat)) * 5.6 }; });
    var tip = R.tooltip(mp), CX = (-79.5 + 128) * 5, CY = (60 - 22) * 5.6, LATO = { "Spagna": -1, "Ecuador": -1, "Cile": -1 };
    function via() { tip.hide(); d3.select(mp).selectAll(".mark").classed("is-dimmed", false); }
    R.dismissOutside(mp, via);
    R.responsive(mp, function (W, phase) {
      var narrow = R.isNarrow(W), k = W / 760, H = 582 * k, g = base(mp, W, H, { left: 0, top: 0 }, "Mappa: nel 2024 vivevano negli Stati Uniti 1,39 milioni di persone nate a Cuba, in Spagna 215mila, in Messico 72mila, in Italia 42mila.");
      g.append("path").attr("d", TERRA).attr("transform", "scale(" + k + ")").style("fill", "var(--grey-light)").style("opacity", .6);
      var rr = d3.scaleSqrt().domain([0, D[0].v]).range([0, narrow ? 27 : 52]), c = [CX * k, CY * k];
      // frecce: spessore proporzionale agli emigrati (minimo 1 pixel), punta al bordo del cerchio
      var smax = narrow ? 13 : 24, CURVA = { "Italia": .3, "Spagna": .13, "Canada": .1, "Stati Uniti": .08 };
      function freccia(d) {
        var x = d.X * k, y = d.Y * k, dx = x - c[0], dy = y - c[1], s = dx > 0 ? 1 : -1, u = CURVA[d.n] || .18;
        var qx = c[0] + dx / 2 + dy * u * s, qy = c[1] + dy / 2 - dx * u * s, w = Math.max(1, d.v / D[0].v * smax);
        var r = Math.max(3, rr(d.v)) + 2, r0 = narrow ? 6 : 9, P = [], n = 160, i;
        for (i = 0; i <= n; i++) { var t = i / n, z = 1 - t, a = [z * z * c[0] + 2 * z * t * qx + t * t * x, z * z * c[1] + 2 * z * t * qy + t * t * y]; if (Math.hypot(a[0] - x, a[1] - y) >= r && Math.hypot(a[0] - c[0], a[1] - c[1]) >= r0) P.push(a); }
        var e = P[P.length - 1], hl = Math.max(narrow ? 5 : 7, w * .62), hw = Math.max(narrow ? 2.6 : 3.6, w * .95);
        var Q = P.filter(function (a) { return Math.hypot(a[0] - e[0], a[1] - e[1]) >= hl; }), m = Q[Q.length - 1], L = [], Z = [];
        Q.forEach(function (a, i) { var f = Q[Math.max(0, i - 1)], h = Q[Math.min(Q.length - 1, i + 1)], l = Math.hypot(h[0] - f[0], h[1] - f[1]) || 1, nx = -(h[1] - f[1]) / l * w / 2, ny = (h[0] - f[0]) / l * w / 2; L.push([a[0] + nx, a[1] + ny]); Z.unshift([a[0] - nx, a[1] - ny]); });
        var l = Math.hypot(e[0] - m[0], e[1] - m[1]), nx = -(e[1] - m[1]) / l * hw, ny = (e[0] - m[0]) / l * hw;
        return "M" + L.concat([[m[0] + nx, m[1] + ny], e, [m[0] - nx, m[1] - ny]], Z).map(function (a) { return a[0].toFixed(1) + "," + a[1].toFixed(1); }).join("L") + "Z";
      }
      g.append("g").selectAll("path").data(D).join("path").attr("class", "mark").attr("d", freccia).style("fill", "var(--blue)").style("opacity", .6);
      var b = g.append("g").selectAll("circle").data(D).join("circle").attr("class", "mark").attr("cx", function (d) { return d.X * k; }).attr("cy", function (d) { return d.Y * k; }).style("fill", "var(--blue)").style("fill-opacity", .82).style("stroke", "var(--bg)");
      R.enter(b, phase, function (e) { e.attr("r", 0); }, function (e) { e.attr("r", function (d) { return Math.max(3, rr(d.v)); }); });
      g.append("circle").attr("cx", c[0]).attr("cy", c[1]).attr("r", narrow ? 4 : 6).style("fill", "var(--red)").style("stroke", "var(--bg)").style("stroke-width", 1.5);
      var lb = function (t, x, y, a, cl, f) { return g.append("text").attr("class", cl).attr("text-anchor", a).attr("x", x).attr("y", y).style("font-size", narrow ? "11.5px" : "13px").style("paint-order", "stroke").style("stroke", f || "var(--bg)").style("stroke-width", 3).text(t); };
      lb("Cuba", c[0] - (narrow ? 5 : 8), c[1] + (narrow ? 12 : 17), "end", "val-label");
      D.forEach(function (d, i) {
        if (narrow && i > 5 || d.n === "Portorico" && narrow) return;
        var x = d.X * k, y = d.Y * k, r = Math.max(3, rr(d.v)), v = d.v >= 1000 ? fmt(d.v / 1000, 2) + (narrow ? " mln" : " milioni") : fmt(d.v, 0) + "mila";
        if (!i) { g.append("text").attr("class", "val-label").attr("text-anchor", "middle").attr("x", x).attr("y", y - (narrow ? 1 : 3)).style("font-size", narrow ? "10px" : "14px").style("fill", "#fff").text(narrow ? "Usa" : d.n); g.append("text").attr("class", "val-label").attr("text-anchor", "middle").attr("x", x).attr("y", y + (narrow ? 11 : 15)).style("font-size", narrow ? "10px" : "14px").style("fill", "#fff").text(v); return; }
        if (d.n === "Spagna") { lb(d.n, x - r * .75, y + r + (narrow ? 4 : 5), "end", "val-label"); lb(v, x - r * .75, y + r + (narrow ? 16 : 20), "end", "tick-label"); return; }
        if (d.n === "Italia") { lb(d.n, W - 2, y + r + (narrow ? 13 : 17), "end", "val-label"); lb(v, W - 2, y + r + (narrow ? 25 : 32), "end", "tick-label"); return; }
        var sx = LATO[d.n] === -1 || d.n === "Messico"; lb(d.n, x + (sx ? -1 : 1) * (r + 5), y - 1, sx ? "end" : "start", "val-label"); lb(v, x + (sx ? -1 : 1) * (r + 5), y + (narrow ? 11 : 14), sx ? "end" : "start", "tick-label");
      });
      g.append("g").selectAll("circle").data(D).join("circle").attr("class", "hit").attr("cx", function (d) { return d.X * k; }).attr("cy", function (d) { return d.Y * k; }).attr("r", function (d) { return Math.max(narrow ? 13 : 17, rr(d.v)); }).on("pointermove pointerdown", function (e, d) {
        d3.select(mp).selectAll(".mark").classed("is-dimmed", function (z) { return z !== d; });
        tip.show(R.tipHTML({ title: d.n, value: fmt(d.v, 1) + "mila", unit: "nati a Cuba", rows: [["Quota sul totale", fmt(d.q, 1) + "%"], ["Nel 1990", fmt(d.a, 1) + "mila"]] }), d.X * k, d.Y * k);
      }).on("pointerleave", function (e) { if (e.pointerType === "mouse") via(); });
    });
    barre({ blocchi: [{ id: "destinazione", titolo: "Dove vivono i nati a Cuba, in migliaia", col: "migliaia_2024", dec: 0, unita: "mila persone, metà 2024", forte: function () { return true; } },
      { id: "confronto", titolo: "Il confronto: emigrati ogni 100 abitanti rimasti", col: "ogni_100_abitanti", dec: 1, unita: "emigrati ogni 100 abitanti" }], aria: "Barre: le prime dieci destinazioni e gli emigrati ogni 100 abitanti. Cuba 17, Repubblica Dominicana 17, El Salvador 29, Giamaica 44." })(sotto, rows);
  }
  function barre(o) {
    return function (host, rows) {
      var B = o.blocchi.map(function (b) { return { b: b, D: rows.filter(function (r) { return !b.id || r.blocco === b.id; }).map(function (r) { return { n: r[b.nome || "paese"], v: num(r[b.col]) }; }) }; });
      var tip = R.tooltip(host);
      function via() { tip.hide(); d3.select(host).selectAll(".mark").classed("is-dimmed", false); }
      R.dismissOutside(host, via);
      R.responsive(host, function (W, phase) {
        var narrow = R.isNarrow(W), rh = 29, top = 0, lw = narrow ? 118 : 178, G = [];
        B.forEach(function (q) { var t = q.b.titolo ? 42 : 4; G.push(top + t); top += t + q.D.length * rh + (q.b.titolo ? 14 : 0); });
        var g = base(host, W, top + 4, { left: 0, top: 0 }, o.aria);
        B.forEach(function (q, i) {
          var b = q.b, D = q.D, neg = d3.min(D, function (d) { return d.v; }) < 0, x0 = lw + (neg ? 48 : 0);
          var x = d3.scaleLinear().domain([Math.min(0, d3.min(D, function (d) { return d.v; })), d3.max(D, function (d) { return d.v; })]).range([x0, W - 56]);
          var s = function (v) { return (b.segno && v > 0 ? "+" : "") + fmt(v, b.piccoli && v < 10 ? (v < 1 ? 2 : 1) : b.dec) + (b.suff || ""); };
          if (b.titolo) g.append("text").attr("class", "series-label").attr("y", G[i] - 13).text(b.titolo);
          var r = g.append("g").selectAll("g").data(D).join("g").attr("transform", function (d, j) { return "translate(0," + (G[i] + j * rh) + ")"; });
          var f = function (d) { return b.forte ? b.forte(d.n) : d.n.indexOf("Cuba") === 0; };
          r.append("text").attr("class", function (d) { return f(d) && !b.forte ? "val-label" : "tick-label"; }).style("font-size", narrow ? "11.5px" : "13px").attr("y", 16).text(function (d) { return narrow && b.corti && b.corti[d.n] || d.n; });
          var a = r.append("rect").attr("class", "mark").attr("y", 3).attr("height", 18).attr("rx", 2).style("fill", function (d) { return f(d) ? "var(--blue)" : "var(--blue-light)"; });
          R.enter(a, phase, function (z) { z.attr("x", x(0)).attr("width", 0); }, function (z) { z.attr("x", function (d) { return Math.min(x(0), x(d.v)); }).attr("width", function (d) { return Math.max(1.5, Math.abs(x(d.v) - x(0))); }); });
          fade(r.append("text").attr("class", "val-label").attr("y", 16.5).attr("text-anchor", function (d) { return d.v < 0 ? "end" : "start"; }).attr("x", function (d) { return d.v < 0 ? x(d.v) - 6 : Math.max(x(d.v), x(0) + 1.5) + 6; }).text(function (d) { return s(d.v); }), phase, R.DUR * .6);
          if (neg) g.append("line").attr("class", "baseline").attr("x1", x(0)).attr("x2", x(0)).attr("y1", G[i] - 2).attr("y2", G[i] + D.length * rh - 4).style("stroke", "var(--ink-2)");
          r.append("rect").attr("class", "hit").attr("width", W).attr("height", rh).on("pointermove pointerdown", function (e, d) {
            d3.select(host).selectAll(".mark").classed("is-dimmed", function (z) { return z !== d; });
            tip.show(R.tipHTML({ title: d.n, value: s(d.v), unit: b.unita }), d3.pointer(e, host)[0], G[i] + D.indexOf(d) * rh + 4);
          }).on("pointerleave", function (e) { if (e.pointerType === "mouse") via(); });
        });
      });
    };
  }

  // ---- mappa satellitare ----
  // immagine di base in proiezione Web Mercator: estremi in metri
  var BX = { x0: -9489987, x1: -8215378, y1: 2769247, y0: 2205017, w: 1527, h: 676 };
  function merc(lon, lat, W) {
    var x = 6378137 * lon * Math.PI / 180, y = 6378137 * Math.log(Math.tan(Math.PI / 4 + lat * Math.PI / 360));
    return [(x - BX.x0) / (BX.x1 - BX.x0) * W, (BX.y1 - y) / (BX.y1 - BX.y0) * W * BX.h / BX.w];
  }
  // didascalie sulle foto ravvicinate: x e y in percentuale
  var DETT = {
    sanjuan: [[31, 40, "San Juan y Martínez"], [70, 41, "San Luis"]],
    mariel: [[42, 53, "Terminal container"], [48, 76, "Città di Mariel"]],
    avana: [[60.7, 26, "Raffineria"], [47.5, 22, "Centro"]],
    matanzas: [[51.3, 33, "Base per superpetroliere"], [24, 64, "Città di Matanzas"]],
    varadero: [[60, 40, "Penisola degli hotel"], [40.4, 61.3, "Varadero"]],
    cienfuegos: [[25, 21, "Raffineria"], [61, 63, "Città di Cienfuegos"]],
    cayococo: [[67, 46, "Hotel"], [78, 92, "Aeroporto"]],
    moa: [[69.5, 46.5, "Fabbrica Che Guevara"], [44, 58, "Fabbrica Sotto Alba"], [57, 83, "Miniere a cielo aperto"], [38, 30, "Città di Moa"]]
  };
  // spostamento dei numeri rispetto al luogo, in pixel: [largo, stretto]
  var OFF = { sanjuan: [[-26, -34], [-10, -27]], mariel: [[-34, -30], [-24, -17]], avana: [[0, -34], [-5, -22]], matanzas: [[8, -34], [2, -22]], varadero: [[36, -24], [20, -15]], cienfuegos: [[-20, 34], [-10, 24]], cayococo: [[22, -30], [14, -24]], moa: [[20, -32], [8, -26]] };
  var CLAB = { "L’Avana": [0, 0, "no"], "Santiago de Cuba": [-9, 18, "end"], "Camagüey": [10, 4, "start"], "Holguín": [9, -5, "start"], "Santa Clara": [10, 0, "start"], "Pinar del Río": [10, 4, "start"], "Guantánamo": [9, -4, "start"] };
  function link(p, f) {
    var u = f.split("|"); if (u.length > 1) p.append("span").text("Fonti: ");
    u.forEach(function (q, i) { if (i) p.append("span").text(", "); p.append("a").attr("href", q).attr("target", "_blank").attr("rel", "noopener").text(u.length > 1 ? q.split("/")[2].replace("www.", "") : "Fonte"); });
  }
  function mappa(host, rows) {
    var L = rows.map(function (r) { return { t: r.tipo, id: r.id, n: r.nome, lo: num(r.lon), la: num(r.lat), p: num(r.popolazione_2024), s: r.settore, x: r.testo, f: r.fonte }; });
    var S = L.filter(function (d) { return d.t === "attivita"; }), C = L.filter(function (d) { return d.t === "citta"; }), N = L.find(function (d) { return d.t === "notizia"; });
    var img = window.Cuba.img, sel = "moa";
    var box = d3.select(host).classed("m-host", true), tela = box.append("div").attr("class", "m-tela");
    tela.append("img").attr("src", img + "cuba.jpg").attr("alt", "Immagine satellitare di Cuba").attr("width", BX.w).attr("height", BX.h);
    var tip = R.tooltip(tela.node());
    R.dismissOutside(tela.node(), function () { tip.hide(); });
    var strip = box.append("div").attr("class", "m-strip").attr("role", "group").attr("aria-label", "Luoghi da vedere da vicino");
    var bt = strip.selectAll("button").data(S).join("button").attr("type", "button").on("click", function (e, d) { scegli(d.id); });
    bt.append("img").attr("src", function (d) { return img + d.id + "-mini.jpg"; }).attr("alt", "").attr("width", 300).attr("height", 209);
    bt.append("span").html(function (d, i) { return "<b>" + (i + 1) + "</b> " + d.n; });
    var det = box.append("div").attr("class", "m-det").attr("aria-live", "polite"), foto = det.append("div").attr("class", "m-foto");
    foto.append("img").attr("width", 1400).attr("height", 720);
    var tx = det.append("div").attr("class", "m-testo");
    function scegli(id) {
      sel = id; var d = S.find(function (q) { return q.id === id; }), i = S.indexOf(d);
      bt.attr("aria-pressed", function (q) { return q.id === id; });
      tela.selectAll("g.m-num").classed("is-sel", function (q) { return q.id === id; });
      foto.select("img").attr("src", img + id + ".jpg").attr("alt", "Foto satellitare ravvicinata di " + d.n);
      foto.selectAll("span").data(DETT[id]).join("span").style("left", function (q) { return q[0] + "%"; }).style("top", function (q) { return q[1] + "%"; }).text(function (q) { return q[2]; });
      tx.html(""); tx.append("p").attr("class", "m-nome").text((i + 1) + ". " + d.n); tx.append("p").attr("class", "m-sett").text(d.s);
      var p = tx.append("p").text(d.x + " "); link(p, d.f);
      R.scheduleHeight();
    }
    R.responsive(tela.node(), function (W) {
      var narrow = R.isNarrow(W), k = narrow ? 1 : 0, H = W * BX.h / BX.w;
      tela.select("svg").remove();
      var g = tela.insert("svg", ".r-tip").attr("width", W).attr("height", H).attr("viewBox", "0 0 " + W + " " + H).attr("role", "group").attr("aria-label", "Città e luoghi dell'economia cubana");
      var r = d3.scaleSqrt().domain([0, 1749964]).range([0, narrow ? 11 : 19]);
      function via() { tip.hide(); }
      var c = g.selectAll("g.m-citta").data(C).join("g").attr("class", "m-citta").attr("transform", function (d) { return "translate(" + merc(d.lo, d.la, W) + ")"; });
      c.append("circle").attr("r", function (d) { return r(d.p); });
      c.append("circle").attr("r", function (d) { return Math.max(12, r(d.p)); }).attr("class", "hit").on("pointerenter pointerdown", function (e, d) {
        var q = merc(d.lo, d.la, W); tip.show(R.tipHTML({ title: d.n, value: fmt(d.p, 0), unit: "abitanti, 2024" }), q[0], q[1]);
      }).on("pointerleave", function (e) { if (e.pointerType === "mouse") via(); });
      c.filter(function (d) { return CLAB[d.n] && CLAB[d.n][2] !== "no" && (!narrow || ["Santiago de Cuba"].indexOf(d.n) >= 0); }).append("text").attr("class", "m-lab")
        .attr("x", function (d) { return CLAB[d.n][0]; }).attr("y", function (d) { return CLAB[d.n][1]; }).attr("text-anchor", function (d) { return CLAB[d.n][2]; }).text(function (d) { return d.n; });
      var nq = merc(N.lo, N.la, W), nt = g.append("g").attr("class", "m-news"), nx = W - (narrow ? 4 : 12), ny = narrow ? 18 : 40;
      nt.append("line").attr("x1", nq[0] + 5).attr("y1", nq[1] - 9).attr("x2", W - (narrow ? 46 : 96)).attr("y2", ny + (narrow ? 34 : 24));
      nt.append("path").attr("d", "M0,-5L5,0L0,5L-5,0Z").attr("transform", "translate(" + (nq[0] + 4) + "," + (nq[1] - 7) + ")");
      nt.append("text").attr("text-anchor", "end").attr("x", nx).attr("y", ny).text(narrow ? "24 dicembre: nave Usa vicino alla costa" : "24 dicembre: nave da guerra Usa a 12 km da Playa Covarrubias").call(R.wrap, narrow ? 104 : 205);
      var s = g.selectAll("g.m-num").data(S).join("g").attr("class", "m-num").classed("is-sel", function (d) { return d.id === sel; }).attr("tabindex", 0).attr("role", "button")
        .attr("aria-label", function (d) { return d.n + ", " + d.s; }).on("click", function (e, d) { scegli(d.id); }).on("keydown", function (e, d) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); scegli(d.id); } });
      s.each(function (d, i) {
        var q = merc(d.lo, d.la, W), o = OFF[d.id][k], h = d3.select(this), R0 = narrow ? 8.5 : 11;
        h.append("line").attr("x1", q[0]).attr("y1", q[1]).attr("x2", q[0] + o[0]).attr("y2", q[1] + o[1]);
        h.append("circle").attr("class", "p").attr("cx", q[0]).attr("cy", q[1]).attr("r", 2);
        h.append("circle").attr("class", "n").attr("cx", q[0] + o[0]).attr("cy", q[1] + o[1]).attr("r", R0);
        h.append("text").attr("x", q[0] + o[0]).attr("y", q[1] + o[1] + (narrow ? 3.8 : 4.5)).attr("text-anchor", "middle").style("font-size", narrow ? "11px" : "13px").text(i + 1);
        h.append("circle").attr("class", "hit").attr("cx", q[0] + o[0]).attr("cy", q[1] + o[1]).attr("r", narrow ? 12 : 16)
          .on("pointerenter", function (e) { if (e.pointerType === "mouse") tip.show(R.tipHTML({ title: d.n, note: d.s }), q[0] + o[0], q[1] + o[1]); }).on("pointerleave", via);
      });
    });
    scegli(sel);
  }

  var K25 = ["var(--blue-light)", "2025"], K26 = ["var(--blue)", "2026"];
  window.Cuba = { nome: nome, img: "img/", grafici: {
    mappa: { csv: "luoghi", titolo: "Le città e i luoghi dell’economia cubana", sub: "Tocca un numero o una foto per vedere il luogo da vicino", chiavi: [["citta", "Città, area proporzionale agli abitanti"], ["num", "Luogo economico"]],
      nota: "Le immagini sono un mosaico senza nuvole del 2016-2017: mostrano dove si trovano città e impianti, non gli effetti della crisi del 2026. Il mare aperto è stato uniformato e i colori schiariti. Città con più di 90mila abitanti a fine 2024; per Cárdenas il dato è la popolazione urbana del municipio.",
      fonti: [["Sentinel-2 cloudless - https://s2maps.eu by EOX IT Services GmbH (Contains modified Copernicus Sentinel data 2016 & 2017)", "https://s2maps.eu"], ["CC BY 4.0", "https://creativecommons.org/licenses/by/4.0/"], ["ONEI, Annuario demografico 2024", "https://www.onei.gob.cu/sites/default/files/publicaciones/2025-07/00-anuario-demografico-2024.pdf"], ["GeographyQuiz su dati ONEI per L’Avana, Guantánamo e Cárdenas", "https://geographyquiz.io/es/mapa-de-cuba"]],
      tab: [["nome", "Luogo"], ["settore", "Attività"], ["popolazione_2024", "Abitanti 2024"]], disegna: mappa },
    export: { csv: "export_usa_cuba", titolo: "L’export Usa verso Cuba è raddoppiato", sub: "Beni esportati dagli Stati Uniti, milioni di dollari correnti al mese", chiavi: [K25, K26],
      nota: "Tra gennaio e ottobre: 1.307,3 milioni nel 2026 contro 652,5 nel 2025. Il totale comprende le donazioni.",
      fonti: [["U.S. Census Bureau", "https://www.census.gov/foreign-trade/balance/c2390.html"], ["Dipartimento del Commercio Usa, regole sul carburante", "https://www.bis.gov/media/documents/030426-scp-gas-petroleum-bank-faq.pdf"]],
      tab: [["mese", "Mese"], ["milioni_dollari", "Milioni di dollari"]],
      disegna: mensile({ col: "milioni_dollari", ticks: [0, 50, 100, 150, 200, 250], dec: 1, unita: "milioni di $", etichette: ["2025-01", "2026-02", "2026-09"],
        evento: { dopo: "2026-02", testo: "24 febbraio: Washington chiarisce le regole sul carburante per i privati cubani", corto: "24 febbraio: regole Usa sul carburante", lato: -1, larg: 165 },
        aria: "Colonne mensili: l'export passa da 61,7 milioni di dollari a febbraio 2026 a 220 milioni a settembre." }) },
    categorie: { csv: "export_categorie", titolo: "Il carburante passa da quasi zero a 337 milioni", sub: "Export Usa verso Cuba per categoria, milioni di dollari", chiavi: [["var(--blue-light)", "2025, dodici mesi"], ["var(--blue)", "2026, gennaio-ottobre"]],
      nota: "I due periodi non hanno la stessa durata: il 2026 copre solo dieci mesi. Gli alimentari restano la prima voce. Le statistiche non dicono chi usa il carburante una volta arrivato.",
      fonti: [["U.S.-Cuba Trade and Economic Council", "https://www.cubatrade.org/blog/2026/12/12/xbz0u3ldct6rvnk7rea99wypmqjug9"], ["La Caribeña News su dati U.S.-Cuba Trade and Economic Council", "https://www.lacaribenanews.com/us-exports-cuba-1-3-billion-ten-months-fuel-private-firms-brazil-2026/"]],
      tab: [["categoria", "Categoria"], ["anno_2025", "Tutto il 2025"], ["gen_ott_2026", "Gen-ott 2026"]], disegna: categorie },
    blackout: { csv: "blackout_giornalieri", titolo: "I tagli di corrente a Cuba sono sette volte quelli del 2023", sub: "In alto i crolli dell’intera rete, in basso la potenza massima staccata ogni giorno", chiavi: [["punto", "Un blackout nazionale"], ["var(--blue-light)", "Tagli di un giorno"], ["var(--blue)", "Media del mese"]],
      nota: "Sono due fenomeni diversi. I tagli quotidiani li decide l’azienda elettrica quando la produzione non copre la domanda. Nei blackout nazionali la rete crolla da sola, dopo un guasto o un uragano: non c’è un valore in megawatt. Media annua dei tagli: 265 MW nel 2023, 1.912 nel 2026. Da agosto i tagli calano, ma è scesa anche la domanda prevista nell’ora di punta: 3.200 MW il 29 luglio, 2.750 il 25 dicembre. Il taglio previsto valeva il 74% della domanda nel primo caso, il 51% nel secondo. Il confronto: in Sudafrica, nel pieno della crisi, la sera del 21 febbraio 2023 mancavano 7.045 MW su 30.480, meno di un quarto. Mancano 125 giorni su 1.668, compresi i blackout nazionali; a giugno e luglio 2026 i giorni con dato sono 17 e 21.",
      fonti: [["Unión Eléctrica via Cubadebate e Granma, dataset Cuba grid deficit, fino a ottobre 2026", "https://github.com/gauthiervasseur/Cuba_FSI"], ["CiberCuba su bollettini dell’Unión Eléctrica, da luglio 2026", "https://www.cibercuba.com/apagones/historico/"], ["OnCuba per i blackout nazionali dal 2024 a marzo 2026", "https://oncubanews.com/cuba/cuba-otra-vez-apagada-nueva-caida-del-sen/"], ["e per il 2026", "https://oncubanews.com/cuba/octavo-apagon-nacional-en-cuba-en-2026-otra-caida-del-sen/"], ["La Tribuna per il 2022", "https://www.latribuna.hn/2026/03/16/crisis-energetica-en-cuba-una-cronologia-apagon-a-apagon/"], ["Daily Maverick per il Sudafrica", "https://www.dailymaverick.co.za/article/2023-02-22-eskoms-ability-to-provide-power-is-steadily-worsening-csir-stats-show"], ["Bollettino del 25 dicembre", "http://www.cubadebate.cu/noticias/2026/12/25/une-pronostica-una-afectacion-de-1-400-mw-en-el-horario-pico/"], ["Previsione del 29 luglio", "https://www.cubanet.org/cuba-se-encamina-a-un-record-historico-de-apagones/"]],
      tab: [["data", "Giorno"], ["mw_registrati", "MW registrati"], ["evento", "Evento"]], disegna: blackout },
    timelapse: { csv: "timelapse", titolo: "La lunga notte cubana", sub: "Premi Avvia, o trascina la linea del tempo, per vedere tre anni di luci notturne mese per mese. Sotto la lente i centri delle tre città più popolose di Cuba e Santo Domingo, tutti alla stessa scala", chiavi: [],
      fonti: [["Nasa Black Marble, satellite NOAA-20, sensore Viirs, prodotto VJ146A2, immagini Gibs", "https://doi.org/10.5067/VIIRS/VJ146A2_NRT.002"], ["ONEI, Annuario demografico 2024", "https://www.onei.gob.cu/sites/default/files/publicaciones/2025-07/00-anuario-demografico-2024.pdf"], ["Confini: Natural Earth", "https://www.naturalearthdata.com/"]],
      tab: [["notte", "Notte"], ["cuba_indice", "Cuba, dic 2023 = 100"], ["rd_indice", "Rep. Dominicana"], ["avana_indice", "Centro L’Avana"], ["camaguey_indice", "Camagüey"], ["santiago_indice", "Santiago"], ["santo_domingo_indice", "Santo Domingo"]], disegna: timelapse },
    visitatori: { csv: "visitatori", titolo: "I visitatori crollano da febbraio", sub: "Visitatori internazionali arrivati a Cuba, migliaia al mese", chiavi: [K25, K26],
      nota: "Da gennaio a novembre: 537.828 arrivi contro 1.629.719 nel 2025 (−67%). Sono compresi i cubani residenti all’estero. I dati 2026 sono preliminari; settembre 2025 è ricavato per differenza dai totali ufficiali.",
      fonti: [["ONEI, turismo 2025", "https://www.onei.gob.cu/sites/default/files/publicaciones/2026-03/turismo-trimestral-diciembre-2025_0.pdf"], ["EFE su dati ONEI, novembre 2026", "https://www.infobae.com/america/agencias/2026/12/23/el-turismo-a-cuba-se-desploma-un-67-hasta-noviembre-por-la-crisis-y-la-presion-de-eeuu/"]],
      tab: [["mese", "Mese"], ["visitatori", "Visitatori"]],
      disegna: mensile({ col: "visitatori", k: .001, ticks: [0, 50, 100, 150, 200, 250], dec: 1, unita: "mila", etichette: ["2025-01", "2026-01", "2026-11"],
        evento: { dopo: "2026-01", testo: "29 gennaio: ordine di Trump contro chi rifornisce Cuba di petrolio", corto: "29 gennaio: stretta Usa sul petrolio", lato: 1, larg: 190 },
        aria: "Colonne mensili: i visitatori passano da 184.833 a gennaio 2026 a 30.745 a novembre." }) },
    inflazione: { csv: "inflazione", titolo: "L’inflazione ufficiale è triplicata in nove mesi", sub: "Prezzi al consumo, variazione sullo stesso mese dell’anno prima", chiavi: [],
      nota: "Il dato ONEI non comprende il mercato informale. Per i soli alimentari l’indice pilota di elTOQUE segna +104,1% accumulato tra dicembre 2025 e novembre 2026, contro il +56,96% di ONEI.",
      fonti: [["ONEI via 14ymedio, novembre 2026", "https://www.14ymedio.com/economia/cerdo-arroz-esenciales-fiestas-cuba_1_1134412.html"], ["elTOQUE", "https://eltoque.com/caida-del-12-del-pib-en-2026-cuba"]],
      tab: [["mese", "Mese"], ["inflazione_annua", "Variazione annua, %"]],
      disegna: mensile({ linea: true, col: "inflazione_annua", ticks: [0, 10, 20, 30, 40], dec: 2, suff: "%", etichette: ["2025-01", "2026-02", "2026-11"], sotto: ["2026-02"],
        evento: { dopo: "2026-01", testo: "29 gennaio: ordine di Trump contro chi rifornisce Cuba di petrolio", corto: "29 gennaio: stretta Usa sul petrolio", lato: -1, larg: 190 },
        aria: "Linea mensile: l'inflazione scende dal 24,2% di gennaio 2025 al 12,3% di febbraio 2026, poi sale al 38,1% a novembre." }) },
    pil: { csv: "pil", titolo: "Il Pil era in calo già prima del 2026", sub: "Variazione annua del Pil reale", chiavi: [["var(--blue)", "Dati"], ["tratto", "Stima 2026 e previsione 2027, Cepal"], ["punto", "Stima e obiettivo del governo cubano"]],
      nota: "Per il 2027 le attese divergono: il governo punta a crescere del 2%, Cepal prevede un altro calo.",
      fonti: [["ONEI, conti nazionali 2020-2024", "https://onei.gob.cu/sites/default/files/publicaciones/2026-11/05-cuentas-nacionales_aec2024.pdf"], ["Cepal, 2025-2027", "https://repositorio.cepal.org/server/api/core/bitstreams/0489fd7b-6ab9-4814-839c-3c8f4e02637b/content"], ["Presidenza di Cuba", "https://www.presidencia.gob.cu/es/noticias/plan-2027-avanzar-crecer-y-desarrollarnos-con-nuestros-propios-esfuerzos/"]],
      tab: [["anno", "Anno"], ["variazione_pil", "Variazione, %"], ["tipo", "Tipo"], ["governo", "Governo cubano, %"]], disegna: pil },
    cambio: { csv: "cambio", titolo: "Nel 2026 il peso cubano ha perso il 55% sul dollaro", sub: "Valore della moneta rispetto al dollaro, fine 2025 = 100", chiavi: [["var(--blue)", "Cuba"], ["var(--blue-light)", "Altri Paesi"]],
      nota: "Un dollaro costava 435 pesos a fine 2025 e 970 il 17 dicembre. Per Cuba e Argentina è il cambio informale, per Venezuela e Messico quello ufficiale. Valori di fine mese; dicembre si ferma tra il 17 e il 25. Per Cuba manca maggio e gennaio è ricavato dalla variazione di febbraio.",
      fonti: [["elTOQUE", "https://eltoque.com/el-dolar-informal-sube-a-985-cup"], ["Horizonte Cubano, Columbia Law School", "https://horizontecubano.law.columbia.edu/news/el-mercado-monetario-cubano-en-2026"], ["ACN su dati Banca centrale del Venezuela", "https://acn.com.ve/dolar-bcv-noviembre-sube-44/"], ["Diario del Dólar", "https://www.diariodeldolar.com.ar/historico/2026"], ["DolarPeso su dati Banxico", "https://dolarpeso.net/historial/2026"]],
      tab: [["paese", "Paese"], ["mese", "Mese"], ["valuta_per_dollaro", "Un dollaro costa"], ["valore_indice", "Indice"]],
      disegna: linee({ x: "mese", col: "valore_indice", ticks: [0, 25, 50, 75, 100, 125], dec: 0, unita: "fine 2025 = 100", tl: ["2025-12", "2026-03", "2026-06", "2026-09", "2026-12"], tn: ["2025-12", "2026-06", "2026-12"], aria: "Linee: a dicembre 2026 il peso cubano vale 45 rispetto a 100 di fine 2025, il bolívar venezuelano 32, le monete di Argentina e Messico circa 90." }) },
    salari: { csv: "salari", titolo: "Il salario minimo cubano vale tre dollari al mese", sub: "Salario minimo mensile a fine 2026, dollari", chiavi: [["var(--blue)", "Cuba"], ["var(--blue-light)", "Altri Paesi"]],
      nota: "Per Cuba il cambio è quello informale. Al cambio del 17 dicembre lo stipendio statale medio, 7.354 pesos, vale circa 7,60 dollari. Il salario minimo non conta bonus e servizi gratuiti o sussidiati, e un dollaro non compra le stesse cose ovunque. Per la Rep. Dominicana è la soglia più bassa.",
      fonti: [["Revista Mercado su dati Bloomberg Línea", "https://revistamercado.do/market-brief/finanzas/salarios-minimos-en-america-latina-2026-que-paises-pagan-mas-en-dolares-y-como-se-compara-rd/"], ["EFE, stipendio medio", "https://noticiassin.com/mundo/cuba/2026/12/23/crisis-en-cuba-obliga-a-elegir-entre-navidad-o-fin-de-ano-2194649"]],
      tab: [["paese", "Paese"], ["dollari_al_mese", "Dollari al mese"]],
      disegna: barre({ blocchi: [{ col: "dollari_al_mese", dec: 0, piccoli: true, unita: "dollari al mese" }], aria: "Barre: il salario minimo va dagli 841 dollari del Costa Rica ai 3,3 di Cuba e agli 0,14 del Venezuela." }) },
    cibo: { csv: "cibo", titolo: "La produzione di cibo a Cuba si è dimezzata dal 2018", sub: "Indice della produzione alimentare, media 2014-2016 = 100", chiavi: [["var(--blue)", "Cuba"], ["var(--blue-light)", "Altri Paesi"]],
      nota: "I dati comparabili si fermano al 2024. Per il 2026 i contadini intervistati dal New York Times si aspettano un altro calo del 40%: è una previsione, non una statistica, e il ministero cubano dell’Agricoltura nega il crollo.",
      fonti: [["Banca mondiale su dati Fao", "https://data.worldbank.org/indicator/AG.PRD.FOOD.XD"], ["New York Times, via Inquirer", "https://www.inquirer.com/news/nation-world/cuba-food-shortages-agriculture-collapse-us-fuel-embargo-20261219.html"]],
      tab: [["paese", "Paese"], ["anno", "Anno"], ["indice", "Indice"]],
      disegna: linee({ x: "anno", col: "indice", ticks: [0, 50, 100, 150, 200], dec: 0, unita: "2014-2016 = 100", tl: ["2010", "2012", "2014", "2016", "2018", "2020", "2022", "2024"], tn: ["2010", "2014", "2018", "2024"], aria: "Linee: l'indice di Cuba scende da 96 nel 2018 a 48 nel 2024, mentre la Repubblica Dominicana sale a 173 e l'America Latina a 119." }) },
    andamento: { csv: "andamento", titolo: "Cuba è scesa a 9,4 milioni di abitanti", sub: "Popolazione dal 1990 al 2025, in milioni. Nel 1990 Cuba aveva più abitanti di Haiti e della Repubblica Dominicana, ora ne ha meno", chiavi: [["var(--blue)", "Cuba, dato ufficiale"], ["linea:var(--blue)", "Cuba, stima Onu"], ["linea:var(--blue-light)", "Altri Paesi, stime Onu"]],
      nota: "La linea piena è il dato ufficiale cubano a fine anno, quelle tratteggiate sono stime dell’Onu, che per Cuba non seguono il calo ufficiale; i valori più recenti sono proiezioni. Dal 2021 l’ufficio statistico cubano conta solo chi passa sull’isola almeno 180 giorni l’anno: una parte del calo dipende dal cambio di regola. L’ultimo censimento cubano è del 2012; per alcuni demografi indipendenti gli abitanti sono ancora meno, tra 8 e 8,6 milioni. Haiti non fa un censimento dal 2003. Nella Repubblica Dominicana quello del 2022 ha contato 10,76 milioni di persone, meno degli 11,23 stimati dall’Onu.",
      fonti: [["ONEI, dato 2025", "https://www.onei.gob.cu/noticias/onei-anuncia-poblacion-efectiva-de-cuba/"], ["ONEI, serie 1990-2024 via AtlasBig", "https://es.atlasbig.com/cuba/estadisticas"], ["Banca mondiale su dati Onu", "https://data.worldbank.org/indicator/SP.POP.TOTL"], ["Our World in Data per Rep. Dominicana e Haiti", "https://github.com/owid/co2-data"], ["Censimento dominicano 2022", "https://presidencia.gob.do/noticias/one-informa-los-primeros-resultados-preliminares-del-x-censo-nacional-de-poblacion-y"], ["AyiboPost sul censimento di Haiti", "https://ayibopost.com/?p=53690"], ["Stime indipendenti via CiberCuba", "https://www.cibercuba.com/noticias/2026-10-10-u1-e13-s27061-nid342512-grito-yara-al-exodo-cubano-158-anos-despues-nacion"], ["e Cubanos por el mundo", "https://cubanosporelmundo.com/cuantos-habitantes-tiene-cuba-cifras-exodo/"]],
      tab: [["paese", "Paese"], ["anno", "Anno"], ["milioni", "Milioni di abitanti"]],
      disegna: linee({ x: "anno", col: "milioni", ticks: [0, 3, 6, 9, 12], dec: 1, unita: "milioni di abitanti", senzaPunti: true, stime: true, tratto: "Cuba, stima Onu", rottura: { x: "2021", t: ["Dal 2021 cambia", "il conteggio"] }, tl: ["1990", "1995", "2000", "2005", "2010", "2015", "2020", "2025"], tn: ["1990", "2000", "2010", "2025"], aria: "Linee: secondo i dati ufficiali Cuba sale da 10,7 milioni di abitanti nel 1990 a 11,2 nel 2016 e scende a 9,4 nel 2025. Repubblica Dominicana e Haiti, secondo le stime dell’Onu, la superano." }) },
    popolazione: { csv: "popolazione", titolo: "In quattro anni Cuba ha perso il 13% degli abitanti", sub: "Variazione della popolazione tra 2021 e 2025", chiavi: [["var(--blue)", "Cuba"], ["var(--blue-light)", "Altri Paesi"]],
      nota: "Le due barre di Cuba usano fonti diverse. ONEI conta la popolazione effettiva al 31 dicembre; la stima internazionale, a metà anno, registra molta meno emigrazione. Nel solo 2025 ONEI conta 313.414 abitanti in meno, di cui 245.264 per emigrazione netta. Per gli altri Paesi la fonte è la Banca mondiale.",
      fonti: [["ONEI via The Rio Times", "https://www.riotimesonline.com/cuba-population-ethnic-groups-explained-2026/"], ["Banca mondiale", "https://data.worldbank.org/indicator/SP.POP.TOTL"]],
      tab: [["paese", "Paese"], ["abitanti_2021", "2021"], ["abitanti_2025", "2025"], ["variazione", "Variazione, %"]],
      disegna: barre({ blocchi: [{ col: "variazione", dec: 1, suff: "%", segno: true, unita: "tra 2021 e 2025", corti: { "Cuba, stima internazionale": "Cuba, altra stima" } }], aria: "Barre: Cuba perde il 13,3% degli abitanti secondo ONEI, l'Ucraina il 12%, la Moldavia l'8,4%; secondo la stima internazionale Cuba perde l'1,7%." }) },
    diaspora: { csv: "diaspora", titolo: "Tre emigrati cubani su quattro vivono negli Stati Uniti", sub: "Persone nate a Cuba che vivono all’estero: 1,88 milioni a metà 2024. Tocca un cerchio per il confronto con il 1990", chiavi: [],
      nota: "Nel 1990 gli emigrati erano 840mila e l’89% viveva negli Stati Uniti: la diaspora è più che raddoppiata e si è allargata a Spagna, Messico e Sudamerica. Sono stime dell’Onu e contano chi è nato a Cuba, non i figli. I dati nazionali più recenti sono più alti: circa 1,7 milioni negli Stati Uniti nel 2024, 282.881 in Spagna a gennaio 2026. Con la popolazione ufficiale cubana gli emigrati ogni 100 abitanti salgono a 19. Lo spessore delle frecce è proporzionale al numero di emigrati, con un minimo per i Paesi più piccoli. Le posizioni dei cerchi sono indicative.",
      fonti: [["Onu, International Migrant Stock 2024, via PopulationPyramid", "https://www.populationpyramid.net/immigration-statistics/en/cuba/2024/"], ["e GeoFactbook per il 1990", "https://geofactbook.com/countries/cuba/migration"], ["Pew Research Center per gli Stati Uniti", "https://www.pewresearch.org/short-reads/2026/05/07/10-facts-about-cubans-in-the-u-s/"], ["Ine per la Spagna, via Infobae", "https://www.infobae.com/cuba/2026/11/28/cuantos-cubanos-viven-ya-en-espana-tras-cinco-anos-de-llegadas/"], ["Banca mondiale per gli abitanti", "https://data.worldbank.org/indicator/SP.POP.TOTL"], ["Confini: Natural Earth", "https://www.naturalearthdata.com/"]],
      tab: [["paese", "Paese"], ["migliaia_2024", "Emigrati 2024, migliaia"], ["migliaia_1990", "1990"], ["quota_2024", "Quota, %"], ["ogni_100_abitanti", "Ogni 100 abitanti"], ["quota_negli_usa", "Di cui negli Usa, %"]], disegna: diaspora },
    mortalita: { csv: "mortalita", titolo: "La mortalità infantile è più che raddoppiata, ma resta sotto la media regionale", sub: "Morti nel primo anno di vita ogni mille nati vivi", chiavi: [["var(--blue)", "Cuba"], ["var(--blue-light)", "Altri Paesi"]],
      nota: "Per Cuba il dato è quello ufficiale, per gli altri è la stima della Banca mondiale, ferma al 2024. L’aumento fino al 2025 precede la stretta sul petrolio del 2026. Quest’anno, secondo Díaz-Canel, la mortalità è a 10,1. A novembre l’Oms contava quasi 100mila interventi chirurgici in attesa.",
      fonti: [["Dati ufficiali cubani via Directorio Cubano", "https://www.directoriocubano.info/noticias/salud/mortalidad-infantil-cuba-10-1-2026/"], ["Banca mondiale", "https://data.worldbank.org/indicator/SP.DYN.IMRT.IN"], ["Oms, novembre 2026", "https://www.who.int/news-room/speeches/item/who-director-general-s-remarks-at-press-conference---24-november-2026"]],
      tab: [["paese", "Paese"], ["anno", "Anno"], ["morti_per_mille", "Morti ogni mille nati"]],
      disegna: linee({ x: "anno", col: "morti_per_mille", ticks: [0, 10, 20, 30, 40], dec: 1, unita: "ogni mille nati", tl: ["2018", "2019", "2020", "2021", "2022", "2023", "2024", "2025"], tn: ["2018", "2021", "2025"], aria: "Linee: a Cuba la mortalità infantile sale da 4 a 9,9 ogni mille nati tra 2018 e 2025; nel 2024 la media dell'America Latina è 13,3." }) },
    petrolio: { csv: "petrolio", titolo: "Dal Messico quasi più petrolio, che a Cuba produce l’82% dell’elettricità", sub: "Forniture a Cuba di Pemex, la compagnia petrolifera statale del Messico, e peso del petrolio nella produzione elettrica", chiavi: [["var(--blue)", "Cuba"], ["var(--blue-light)", "Altri Paesi e il mondo"]],
      nota: "Pemex (Petróleos Mexicanos) è solo uno dei fornitori di Cuba. Nel 2026 le forniture dal Venezuela si sono interrotte a gennaio e dalla Russia, secondo il governo cubano, è arrivata una sola petroliera. Nel 2026 Pemex ha inviato solo prodotti raffinati, niente greggio. La quota elettrica comprende il petrolio estratto a Cuba.",
      fonti: [["Pemex, documenti alla Sec, via The Rio Times", "https://www.riotimesonline.com/mexico-pemex-cuba-oil-shipments-fall-97-percent-2026/"], ["Our World in Data su dati Ember ed Energy Institute", "https://github.com/owid/energy-data"]],
      tab: [["blocco", "Grafico"], ["voce", "Voce"], ["valore", "Valore"]],
      disegna: barre({ blocchi: [{ id: "Pemex", nome: "voce", col: "valore", dec: 1, titolo: "Da Pemex a Cuba, gen-set, mila barili al giorno", unita: "mila barili al giorno", forte: function () { return true; } }, { id: "Elettricità", nome: "voce", col: "valore", dec: 0, suff: "%", titolo: "Elettricità prodotta con il petrolio, 2024", unita: "dell’elettricità" }], aria: "Barre: le forniture di Pemex scendono da 34,2 a 0,9 mila barili al giorno; il petrolio produce l'82% dell'elettricità di Cuba, il 22% in Repubblica Dominicana e il 3% nel mondo." }) }
  },
  monta: function (sez, id, rows, h, tabella) {
    var c = this.grafici[id], s = d3.select(sez), hd = s.append("header");
    hd.append(h).attr("class", h === "h1" ? "r-title" : "c-title").text(c.titolo);
    hd.append("p").attr("class", "r-sub").text(c.sub);
    if (h === "h1") R.addLogo();
    if (c.chiavi.length) s.append("div").attr("class", "r-key").selectAll("span").data(c.chiavi).join("span").each(function (k) {
      var i = d3.select(this).append("i").attr("class", "sw");
      if (k[0].indexOf("linea:") === 0) { var cl = k[0].slice(6); i.style("background", "linear-gradient(90deg," + cl + " 40%,transparent 40%,transparent 60%," + cl + " 60%)").style("height", "3px").style("width", "18px").style("border-radius", "0"); }
      else if (k[0] === "tratto") i.style("background", "repeating-linear-gradient(135deg,var(--blue) 0 2px,var(--bg) 2px 4px)").style("border", "1px solid var(--blue)");
      else if (k[0] === "citta") i.attr("class", "sw m-sw"); else if (k[0] === "num") i.style("background", "var(--red)").style("border-radius", "50%");
      else if (k[0] === "linea") i.style("background", "none").style("border-radius", 0).style("width", 0).style("border-left", "2px dashed var(--red)"); else if (k[0] === "punto") i.style("background", "var(--red)").style("border-radius", "50%"); else i.style("background", k[0]);
      d3.select(this).append("span").text(k[1]);
    });
    var f = s.append("figure").attr("class", "r-chart").node();
    c.disegna(f, rows);
    if (c.nota) s.append("p").attr("class", "r-note").text(c.nota);
    var ft = s.append("footer").attr("class", "r-foot"), p = ft.append("span").text(c.fonti.length > 1 ? "Fonti: " : "Fonte: ");
    c.fonti.forEach(function (q, i) { if (i) p.append("span").text("; "); p.append("a").attr("href", q[1]).attr("target", "_blank").attr("rel", "noopener").text(q[0]); });
    ft.append("span").text("Elaborazione Radar – QN");
    if (tabella) {
      var dt = s.append("details").attr("class", "c-dati"); dt.append("summary").text("Dati e link di ogni valore");
      var t = dt.append("div").attr("class", "c-scroll").append("table"), R2 = c.filtro ? rows.filter(c.filtro) : rows;
      t.append("thead").append("tr").selectAll("th").data(c.tab.map(function (q) { return q[1]; }).concat("Fonte")).join("th").text(String);
      t.append("tbody").selectAll("tr").data(R2).join("tr").each(function (r) {
        var tr = d3.select(this); c.tab.forEach(function (q) { tr.append("td").text(q[0] === "mese" ? nome(r.mese) : q[0] === "visitatori" ? fmt(num(r.visitatori), 0) : q[0] === "popolazione_2024" ? (r[q[0]] ? fmt(num(r[q[0]]), 0) : "–") : r[q[0]] || "–"); });
        var tdf = tr.append("td"); r.fonte.split("|").forEach(function (u, i) { if (i) tdf.append("span").text(", "); tdf.append("a").attr("href", u).attr("target", "_blank").attr("rel", "noopener").text(u.split("/")[2].replace("www.", "")); });
      });
    }
  } };
})();
