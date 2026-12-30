(function () {
  // richiama il disegno quando cambia lo spazio a disposizione (finestra, font caricati, testi più lunghi)
  window.Riquadro = {
    segui: function (el, ridisegna) {
      var h = el.clientHeight, t;
      function guarda() {
        clearTimeout(t);
        t = setTimeout(function () { if (el.clientHeight !== h) { h = el.clientHeight; ridisegna(); } }, 100);
      }
      if (window.ResizeObserver) new ResizeObserver(guarda).observe(el); else window.addEventListener("resize", guarda);
    }
  };
  document.addEventListener("DOMContentLoaded", function () {
    var apri = document.querySelector(".nota-btn"), box = document.querySelector(".nota");
    if (!apri || !box) return;
    function mostra(v) { box.hidden = !v; apri.setAttribute("aria-expanded", v ? "true" : "false"); }
    apri.addEventListener("click", function () { mostra(box.hidden); });
    box.querySelector("button").addEventListener("click", function () { mostra(false); apri.focus(); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") mostra(false); });
  });
})();
