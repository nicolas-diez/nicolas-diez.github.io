// Página personal de Nicolás Diez: ventanas de mail y de agenda, y aparición al hacer scroll.
// La agenda todavía no existe: el botón «Agendar una sesión» abre una ventana que pide el mail.
// Si FORM_ENDPOINT tiene una URL (por ejemplo, un formulario de Formspree), el mail se guarda ahí.
// Si está vacío, se abre el programa de mail del visitante con un mensaje para Nico.
(function () {
  var FORM_ENDPOINT = "";
  var MAIL = "nicolasjdiez@gmail.com";

  function abrir(id) { var d = document.getElementById(id); if (d) d.showModal(); }
  document.querySelectorAll("[data-abre]").forEach(function (b) {
    b.addEventListener("click", function (e) { e.preventDefault(); abrir(b.getAttribute("data-abre")); });
  });
  document.querySelectorAll("dialog").forEach(function (d) {
    d.addEventListener("click", function (e) { if (e.target === d) d.close(); });
    d.querySelectorAll("[data-cierra]").forEach(function (b) { b.addEventListener("click", function () { d.close(); }); });
  });

  var copiar = document.getElementById("copiar-mail");
  if (copiar) copiar.addEventListener("click", function () {
    navigator.clipboard.writeText(MAIL).then(function () { copiar.textContent = copiar.getAttribute("data-ok"); });
  });

  var form = document.getElementById("form-agenda");
  if (form) form.addEventListener("submit", function (e) {
    e.preventDefault();
    var correo = form.querySelector("input[type=email]").value.trim();
    var aviso = form.querySelector(".ok");
    if (FORM_ENDPOINT) {
      fetch(FORM_ENDPOINT, {
        method: "POST", headers: { "Accept": "application/json", "Content-Type": "application/json" },
        body: JSON.stringify({ email: correo, origen: "agendar-sesion", pagina: location.pathname })
      }).then(function () { aviso.hidden = false; form.querySelector("button[type=submit]").disabled = true; });
    } else {
      var asunto = encodeURIComponent(form.getAttribute("data-asunto"));
      var cuerpo = encodeURIComponent(form.getAttribute("data-cuerpo") + " " + correo);
      location.href = "mailto:" + MAIL + "?subject=" + asunto + "&body=" + cuerpo;
      aviso.hidden = false;
    }
  });

  // Linterna del hero: sigue al mouse, ilumina el banner y descubre la malla. Solo con mouse y sin «reducir movimiento».
  var hero = document.querySelector(".hero");
  var conMouse = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  var quieto = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (hero && conMouse && !quieto) {
    var pendiente = null;
    hero.addEventListener("pointermove", function (e) {
      if (pendiente) return;
      pendiente = requestAnimationFrame(function () {
        var r = hero.getBoundingClientRect();
        var x = e.clientX - r.left, y = e.clientY - r.top;
        hero.style.setProperty("--mx", x + "px");
        hero.style.setProperty("--my", y + "px");
        hero.style.setProperty("--gx", (x * -0.05) + "px");
        hero.style.setProperty("--gy", (y * -0.05) + "px");
        hero.classList.add("activo");
        var lema = hero.querySelector(".lema-bajo");
        if (lema) {
          var l = lema.getBoundingClientRect();
          var d = Math.hypot(e.clientX - (l.left + l.width / 2), e.clientY - (l.top + l.height / 2));
          lema.style.setProperty("--lema-op", (0.08 + 0.62 * Math.max(0, 1 - d / 300)).toFixed(3));
        }
        pendiente = null;
      });
    });
    hero.addEventListener("pointerleave", function () {
      hero.classList.remove("activo");
      var lema = hero.querySelector(".lema-bajo");
      if (lema) lema.style.removeProperty("--lema-op");
    });
    iniciarAgua(hero);
  }

  // Malla de agua: una grilla de líneas que se ondula en anillos alrededor del mouse,
  // visible solo cerca del cursor y que se apaga despacio cuando el mouse sale.
  function iniciarAgua(hero) {
    var canvas = hero.querySelector("canvas.malla");
    if (!canvas || !canvas.getContext) return;
    var ctx = canvas.getContext("2d");
    var PASO = 32, RADIO = 260, AMPLITUD = 9, LONGITUD = 26, VELOCIDAD = 3.2;
    var mx = -9999, my = -9999, energia = 0, dentro = false, w = 0, h = 0, dpr = 1;

    function medir() {
      var r = hero.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = r.width; h = r.height;
      canvas.width = w * dpr; canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    medir();
    window.addEventListener("resize", medir);
    hero.addEventListener("pointermove", function (e) {
      var r = hero.getBoundingClientRect();
      mx = e.clientX - r.left; my = e.clientY - r.top; dentro = true;
    });
    hero.addEventListener("pointerleave", function () { dentro = false; });

    function desplazar(x, y, t) {
      var dx = x - mx, dy = y - my, d = Math.sqrt(dx * dx + dy * dy);
      if (d > RADIO || d < 0.001) return [x, y, 0];
      var caida = Math.pow(1 - d / RADIO, 2);
      var onda = Math.sin(d / LONGITUD - t * VELOCIDAD) * AMPLITUD * caida * energia;
      return [x + (dx / d) * onda, y + (dy / d) * onda, caida];
    }

    function cuadro(ms) {
      var t = ms / 1000;
      energia += ((dentro ? 1 : 0) - energia) * 0.06;
      ctx.clearRect(0, 0, w, h);
      if (energia > 0.01) {
        var x0 = Math.max(0, Math.floor((mx - RADIO) / PASO) * PASO);
        var x1 = Math.min(w, mx + RADIO), y0 = Math.max(0, Math.floor((my - RADIO) / PASO) * PASO), y1 = Math.min(h, my + RADIO);
        ctx.lineWidth = 1;
        for (var y = y0; y <= y1; y += PASO) {
          for (var x = x0; x < x1; x += PASO) {
            var a = desplazar(x, y, t), b = desplazar(x + PASO, y, t), c = desplazar(x, y + PASO, t);
            var alfa = Math.max(a[2], b[2]) * 0.5 * energia;
            if (alfa < 0.01) continue;
            ctx.strokeStyle = "rgba(61, 214, 196," + alfa.toFixed(3) + ")";
            ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]);
            ctx.moveTo(a[0], a[1]); ctx.lineTo(c[0], c[1]); ctx.stroke();
          }
        }
      }
      requestAnimationFrame(cuadro);
    }
    requestAnimationFrame(cuadro);
  }

  if ("IntersectionObserver" in window) {
    var obs = new IntersectionObserver(function (entradas) {
      entradas.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add("visible"); obs.unobserve(en.target); } });
    }, { threshold: 0.12 });
    document.querySelectorAll(".aparece").forEach(function (el) { obs.observe(el); });
  } else {
    document.querySelectorAll(".aparece").forEach(function (el) { el.classList.add("visible"); });
  }
})();
