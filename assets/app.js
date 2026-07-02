// Glosario emergente + diagramas interactivos. Vanilla, sin dependencias.
// El glosario va inline (no fetch) para que el sitio funcione abriendo los
// .html directamente (file://) y offline, tal como exige el plan.
(function () {
  "use strict";

  // Tema: aplicar preferencia guardada lo antes posible (default oscuro).
  try {
    if (localStorage.getItem("tema") === "claro") {
      document.documentElement.setAttribute("data-tema", "claro");
    }
  } catch (e) { /* localStorage puede fallar en file://; ignorar */ }

  // Versión del sitio (cache-busting): se lee del ?v= del propio <script>.
  // Un cambio de ?v= en el HTML fuerza al navegador a recargar assets. bump.py lo sube.
  var VERSION = (function () {
    var sc = document.currentScript || document.querySelector('script[src*="app.js"]');
    var m = sc && sc.getAttribute("src").match(/[?&]v=([\w.]+)/);
    return m ? m[1] : "";
  })();

  var GLOSARIO = {
    "deuterio": "Isótopo pesado del hidrógeno (un protón + un neutrón). Su exceso, según el ensayo, lastra el giro de la ATP sintasa.",
    "protio": "Hidrógeno ligero (solo un protón), el que la mitocondria prefiere para producir energía.",
    "efecto túnel": "Fenómeno cuántico por el que un electrón atraviesa una barrera de energía sin recorrer el espacio intermedio.",
    "mitocondria": "Orgánulo celular; en el ensayo, sensor cuántico del entorno y procesador de electrones y protones, no una simple 'central de ATP'.",
    "melanina": "Pigmento capaz de interactuar con la luz; el ensayo lo trata como estructura clave para captar y transformar energía.",
    "OXPHOS": "Fosforilación oxidativa: la vía clásica de síntesis de ATP en la cadena de transporte de electrones.",
    "CDR": "Respuesta al Peligro Celular: estado defensivo en el que la mitocondria prioriza la supervivencia sobre la eficiencia productiva.",
    "agua interfacial": "Agua estructurada (fase EZ) junto a las membranas; almacena carga como una batería celular.",
    "biofotón": "Luz ultradébil emitida por las propias células; central en los trabajos de Gurwitsch y Popp.",
    "nnEMF": "Radiación electromagnética no nativa (artificial), que el ensayo señala como disruptora de los estados cuánticos mitocondriales."
  };
  // expuesto para que glosario.html construya la lista y las flashcards
  window.SOLROJO_GLOSARIO = GLOSARIO;

  var popover = null;

  function cerrarPopover() {
    if (popover) { popover.remove(); popover = null; }
  }

  function mostrarPopover(el) {
    cerrarPopover();
    var def = GLOSARIO[el.dataset.term];
    if (!def) return;
    popover = document.createElement("div");
    popover.className = "popover";
    popover.setAttribute("role", "tooltip");
    popover.textContent = def;
    document.body.appendChild(popover);
    var r = el.getBoundingClientRect();
    popover.style.left = (window.scrollX + r.left) + "px";
    popover.style.top = (window.scrollY + r.bottom + 6) + "px";
  }

  function initGlosario() {
    document.querySelectorAll(".termino[data-term]").forEach(function (el) {
      el.addEventListener("mouseenter", function () { mostrarPopover(el); });
      el.addEventListener("mouseleave", cerrarPopover);
      el.addEventListener("focus", function () { mostrarPopover(el); });
      el.addEventListener("blur", cerrarPopover);
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") cerrarPopover();
    });
  }

  // Diagramas SVG: cada .hotspot, al activarse, escribe su data-explica en .explicacion.
  function initDiagramas() {
    var diagramas = document.querySelectorAll(".diagrama");
    diagramas.forEach(function (diag) {
      var salida = diag.querySelector(".explicacion");
      var porDefecto = salida ? salida.textContent : "";
      function reset() {
        diag.querySelectorAll(".hotspot.activo").forEach(function (a) {
          a.classList.remove("activo");
        });
        if (salida) salida.textContent = porDefecto;
      }
      diag._reset = reset;
      diag.querySelectorAll(".hotspot").forEach(function (h) {
        function activar() {
          diag.querySelectorAll(".hotspot.activo").forEach(function (a) {
            a.classList.remove("activo");
          });
          h.classList.add("activo");
          if (salida) salida.textContent = h.dataset.explica || "";
        }
        h.addEventListener("mouseenter", activar);
        h.addEventListener("click", activar);
        h.addEventListener("focus", activar);
      });
      // al salir con el ratón o al perder el foco, vuelve al texto por defecto
      diag.addEventListener("mouseleave", reset);
      diag.addEventListener("focusout", function (e) {
        if (!diag.contains(e.relatedTarget)) reset();
      });
    });
    // clic fuera de un diagrama -> restaura su explicación por defecto
    document.addEventListener("click", function (e) {
      diagramas.forEach(function (diag) {
        if (diag._reset && !diag.contains(e.target)) diag._reset();
      });
    });
  }

  // Motor de escenas: activa animaciones al entrar en viewport y conecta los controles.
  function initEscenas() {
    var reduce = window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var io = ("IntersectionObserver" in window) ? new IntersectionObserver(
      function (entradas) {
        entradas.forEach(function (e) {
          if (e.isIntersecting) e.target.classList.add("activa");
        });
      }, { threshold: 0.35 }) : null;
    document.querySelectorAll(".escena").forEach(function (esc) {
      if (reduce || !io) esc.classList.add("activa"); else io.observe(esc);
      esc.querySelectorAll('input[type="range"].control').forEach(function (sl) {
        function upd() {
          esc.style.setProperty("--t", sl.value);
          var lbl = esc.querySelector('[data-valor="' + sl.id + '"]');
          if (lbl) lbl.textContent = sl.value;
          var leyenda = esc.querySelector("[data-leyenda]");
          if (leyenda && esc.dataset.tramos) {
            try {
              var tr = JSON.parse(esc.dataset.tramos), v = +sl.value, txt = "";
              for (var i = 0; i < tr.length; i++) if (v >= tr[i][0]) txt = tr[i][1];
              leyenda.textContent = txt;
            } catch (e) { /* tramos malformado: no rompe el resto de la inicialización */ }
          }
        }
        sl.addEventListener("input", upd);
        upd();
      });
      var botones = esc.querySelectorAll("button[data-paso]");
      botones.forEach(function (b) {
        b.addEventListener("click", function () {
          esc.dataset.paso = b.dataset.paso;
          botones.forEach(function (o) { o.classList.toggle("sel", o === b); });
          var leyenda = esc.querySelector("[data-leyenda]");
          if (leyenda && b.dataset.ley) leyenda.textContent = b.dataset.ley;
        });
      });
      // estado inicial para poder volver a él al clicar fuera
      if (botones.length) {
        var pasoIni = esc.getAttribute("data-paso");           // "1" o null
        var leyEl = esc.querySelector("[data-leyenda]");
        var leyIni = leyEl ? leyEl.textContent : null;
        esc._resetPasos = function () {
          if (pasoIni === null) esc.removeAttribute("data-paso");
          else esc.dataset.paso = pasoIni;
          botones.forEach(function (o) {
            o.classList.toggle("sel", o.getAttribute("data-paso") === pasoIni);
          });
          if (leyEl && leyIni !== null) leyEl.textContent = leyIni;
        };
      }
    });
    // clic fuera de una escena de botones -> vuelve a su estado inicial
    document.addEventListener("click", function (e) {
      document.querySelectorAll(".escena").forEach(function (esc) {
        if (esc._resetPasos && !esc.contains(e.target)) esc._resetPasos();
      });
    });
  }

  // Barra superior fija: nº de parte, progreso de la serie, anterior/siguiente
  // y navegación con las teclas ← / →.
  function dos(x) { return (x < 10 ? "0" : "") + x; }
  function initBarraSerie() {
    var m = location.pathname.match(/parte-(\d+)\.html/);
    if (!m) return;
    var n = +m[1], total = 12;
    var prev = n > 1 ? "parte-" + dos(n - 1) + ".html" : null;
    var next = n < total ? "parte-" + dos(n + 1) + ".html" : null;
    var bar = document.createElement("nav");
    bar.className = "barra-serie";
    bar.setAttribute("aria-label", "Navegación de la serie");
    bar.innerHTML =
      '<a class="bs-inicio" href="index.html">☰ Índice</a>' +
      '<span class="bs-titulo">Parte ' + n + ' / ' + total + '</span>' +
      '<div class="bs-progreso"><span style="width:' + (n / total * 100) + '%"></span></div>' +
      '<div class="bs-nav">' +
      '<a href="' + (prev || "#") + '"' + (prev ? "" : ' aria-disabled="true"') + ' aria-label="Parte anterior">←</a>' +
      '<a href="' + (next || "#") + '"' + (next ? "" : ' aria-disabled="true"') + ' aria-label="Parte siguiente">→</a>' +
      '</div>';
    document.body.classList.add("con-barra");
    document.body.insertBefore(bar, document.body.firstChild);
    document.addEventListener("keydown", function (e) {
      var tag = document.activeElement && document.activeElement.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      if (e.key === "ArrowLeft" && prev) location.href = prev;
      if (e.key === "ArrowRight" && next) location.href = next;
    });
  }

  // Pie de página común a todas las páginas (firma).
  function initPie() {
    if (document.querySelector(".pie")) return;
    var pie = document.createElement("footer");
    pie.className = "pie";
    // La portada ya lleva su firma ("...following the teachings of the STRO");
    // ahí el pie solo muestra la versión para no repetir.
    var firma = document.body.classList.contains("portada")
      ? ''
      : 'Made with <span class="corazon">❤</span> by Samurai';
    var ver = VERSION ? (firma ? '<br>' : '') + '<span class="version">v' + VERSION + '</span>' : '';
    if (!firma && !ver) return;
    pie.innerHTML = firma + ver;
    document.body.appendChild(pie);
  }

  // Botón flotante para alternar tema claro/oscuro (en todas las páginas).
  function initTema() {
    if (document.querySelector(".toggle-tema")) return;
    var btn = document.createElement("button");
    btn.className = "toggle-tema";
    btn.type = "button";
    function pintar() {
      var claro = document.documentElement.getAttribute("data-tema") === "claro";
      btn.textContent = claro ? "🌙" : "☀";
      btn.setAttribute("aria-pressed", claro ? "true" : "false");
      btn.setAttribute("aria-label", claro ? "Cambiar a tema oscuro" : "Cambiar a tema claro");
    }
    pintar();
    btn.addEventListener("click", function () {
      var claro = document.documentElement.getAttribute("data-tema") === "claro";
      if (claro) document.documentElement.removeAttribute("data-tema");
      else document.documentElement.setAttribute("data-tema", "claro");
      try { localStorage.setItem("tema", claro ? "oscuro" : "claro"); } catch (e) {}
      pintar();
    });
    document.body.appendChild(btn);
  }

  function arrancar() {
    initGlosario(); initDiagramas(); initEscenas(); initBarraSerie(); initPie(); initTema();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", arrancar);
  } else {
    arrancar();
  }
})();
