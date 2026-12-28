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
      var g = tl.insert("svg", "input").attr("width", W).attr("height", 64).attr("aria-hidden", "true"), ME = d3.timeMonths(new Date(2023, 11, 1), new Date(2027, 0, 1)), cen = function (d) { return (x(d) + x(d3.timeMonth.offset(d, 1))) / 2; };
      g.append("line").attr("class", "t-base").attr("x1", x(T[0])).attr("x2", x(T[U])).attr("y1", y).attr("y2", y);
      var fatto = g.append("line").attr("class", "t-fatto").attr("x1", x(T[0])).attr("y1", y).attr("y2", y);
      g.append("g").selectAll("circle").data(T).join("circle").attr("class", "t-tacca").attr("cx", function (d) { return x(d); }).attr("cy", y).attr("r", narrow ? 1.2 : 1.8);
      var lt = g.append("g").selectAll("text").data(ME.filter(function (d) { return !narrow || d.getMonth() % 3 === 0; })).join("text").attr("class", "t-lettera").attr("text-anchor", "middle").attr("x", cen).attr("y", 41).text(function (d) { var b = BR[d.getMonth()]; return narrow ? b : b.charAt(0).toUpperCase(); });
      ME.filter(function (d) { return d.getMonth() === 0; }).forEach(function (d) { g.append("line").attr("class", "t-anno").attr("x1", x(d)).attr("x2", x(d)).attr("y1", narrow ? 48 : 29).attr("y2", 62); g.append("text").attr("class", "t-annot").attr("x", x(d) + 5).attr("y", 60).text(d.getFullYear()); });
      if (!narrow) g.append("text").attr("class", "t-annot").attr("x", 1).attr("y", 60).style("font-size", "11.5px").text("’23");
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
          var c = q[0] === "Cuba", a = g.append("path").datum(q[1]).attr("d", ln).style("fill", "none").style("stroke", c ? "var(--blue)" : "var(--blue-light)").style("stroke-width", c ? 3 : 2), L = a.node().getTotalLength();
          R.enter(a, phase, function (e) { e.attr("stroke-dasharray", L + " " + L).attr("stroke-dashoffset", L); }, function (e) { e.attr("stroke-dashoffset", 0); });
          if (c) fade(g.append("g").selectAll("circle").data(q[1]).join("circle").attr("cx", function (d) { return x(d.k); }).attr("cy", function (d) { return y(d.v); }).attr("r", 3.5).style("fill", "var(--blue)").style("stroke", "var(--bg)").style("stroke-width", 1.5), phase, R.DUR * .6);
        });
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
      nota: "Una notte per ogni luna nuova, 38 in tutto. Ogni immagine è la mediana di tre lune nuove vicine: un cambiamento può apparire un mese prima o dopo. «Spenta» vuol dire scesa sotto la soglia di luce, non per forza al buio. Punti ingranditi, mare uniformato. A ottobre 2026 un secondo satellite, Suomi NPP, dà per Cuba un calo attorno al 50%, contro il 55% di NOAA-20: il calo è confermato, la crescita dominicana no. Le lenti coprono 12 chilometri attorno al centro. Le loro percentuali confrontano cinque notti di dicembre 2023 e cinque di dicembre 2026 e cambiano con la soglia e le notti scelte: L’Avana tra −20% e −5%, Santiago tra −70% e −60%, Camagüey tra −62% e −40%, Santo Domingo tra −4% e +7%. Con la periferia il calo dell’Avana è maggiore. A Santiago può pesare anche l’uragano Melissa dell’ottobre 2025. Camagüey e Holguín hanno quasi gli stessi abitanti.",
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
    popolazione: { csv: "popolazione", titolo: "In quattro anni Cuba ha perso il 13% degli abitanti", sub: "Variazione della popolazione tra 2021 e 2025", chiavi: [["var(--blue)", "Cuba"], ["var(--blue-light)", "Altri Paesi"]],
      nota: "Le due barre di Cuba usano fonti diverse. ONEI conta la popolazione effettiva al 31 dicembre; la stima internazionale, a metà anno, registra molta meno emigrazione. Nel solo 2025 ONEI conta 313.414 abitanti in meno, di cui 245.264 per emigrazione netta. Per gli altri Paesi la fonte è la Banca mondiale.",
      fonti: [["ONEI via The Rio Times", "https://www.riotimesonline.com/cuba-population-ethnic-groups-explained-2026/"], ["Banca mondiale", "https://data.worldbank.org/indicator/SP.POP.TOTL"]],
      tab: [["paese", "Paese"], ["abitanti_2021", "2021"], ["abitanti_2025", "2025"], ["variazione", "Variazione, %"]],
      disegna: barre({ blocchi: [{ col: "variazione", dec: 1, suff: "%", segno: true, unita: "tra 2021 e 2025", corti: { "Cuba, stima internazionale": "Cuba, altra stima" } }], aria: "Barre: Cuba perde il 13,3% degli abitanti secondo ONEI, l'Ucraina il 12%, la Moldavia l'8,4%; secondo la stima internazionale Cuba perde l'1,7%." }) },
    mortalita: { csv: "mortalita", titolo: "La mortalità infantile è più che raddoppiata, ma resta sotto la media regionale", sub: "Morti nel primo anno di vita ogni mille nati vivi", chiavi: [["var(--blue)", "Cuba"], ["var(--blue-light)", "Altri Paesi"]],
      nota: "Per Cuba il dato è quello ufficiale, per gli altri è la stima della Banca mondiale, ferma al 2024. L’aumento fino al 2025 precede la stretta sul petrolio del 2026. Quest’anno, secondo Díaz-Canel, la mortalità è a 10,1. A novembre l’Oms contava quasi 100mila interventi chirurgici in attesa.",
      fonti: [["Dati ufficiali cubani via Directorio Cubano", "https://www.directoriocubano.info/noticias/salud/mortalidad-infantil-cuba-10-1-2026/"], ["Banca mondiale", "https://data.worldbank.org/indicator/SP.DYN.IMRT.IN"], ["Oms, novembre 2026", "https://www.who.int/news-room/speeches/item/who-director-general-s-remarks-at-press-conference---24-november-2026"]],
      tab: [["paese", "Paese"], ["anno", "Anno"], ["morti_per_mille", "Morti ogni mille nati"]],
      disegna: linee({ x: "anno", col: "morti_per_mille", ticks: [0, 10, 20, 30, 40], dec: 1, unita: "ogni mille nati", tl: ["2018", "2019", "2020", "2021", "2022", "2023", "2024", "2025"], tn: ["2018", "2021", "2025"], aria: "Linee: a Cuba la mortalità infantile sale da 4 a 9,9 ogni mille nati tra 2018 e 2025; nel 2024 la media dell'America Latina è 13,3." }) },
    petrolio: { csv: "petrolio", titolo: "Dal Messico quasi più petrolio, che a Cuba produce l’82% dell’elettricità", sub: "Forniture di Pemex a Cuba e peso del petrolio nella produzione elettrica", chiavi: [["var(--blue)", "Cuba"], ["var(--blue-light)", "Altri Paesi e il mondo"]],
      nota: "Pemex è un solo fornitore: contano anche Venezuela e Russia, ma sulle loro consegne del 2026 le fonti non concordano. Nel 2026 Pemex ha inviato solo prodotti raffinati, niente greggio. La quota elettrica comprende il petrolio estratto a Cuba.",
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
      if (k[0] === "tratto") i.style("background", "repeating-linear-gradient(135deg,var(--blue) 0 2px,var(--bg) 2px 4px)").style("border", "1px solid var(--blue)");
      else if (k[0] === "citta") i.attr("class", "sw m-sw"); else if (k[0] === "num") i.style("background", "var(--red)").style("border-radius", "50%");
      else if (k[0] === "linea") i.style("background", "none").style("border-radius", 0).style("width", 0).style("border-left", "2px dashed var(--red)"); else if (k[0] === "punto") i.style("background", "var(--red)").style("border-radius", "50%"); else i.style("background", k[0]);
      d3.select(this).append("span").text(k[1]);
    });
    var f = s.append("figure").attr("class", "r-chart").node();
    c.disegna(f, rows);
    s.append("p").attr("class", "r-note").text(c.nota);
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
