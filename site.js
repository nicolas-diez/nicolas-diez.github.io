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

  // Linterna del hero: sigue al mouse o al dedo, ilumina el banner y descubre la malla de agua.
  // En el celular se activa al tocar o deslizar sobre el hero, sin frenar el scroll. Nada si la persona pidió «reducir movimiento».
  var hero = document.querySelector(".hero");
  var quieto = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (hero && !quieto) {
    var agua = iniciarAgua(hero);
    var pendiente = null, ultimo = null, apagar = null;
    function seguir(cx, cy) {
      ultimo = [cx, cy];
      if (apagar) { clearTimeout(apagar); apagar = null; }
      if (pendiente) return;
      pendiente = requestAnimationFrame(function () {
        var r = hero.getBoundingClientRect();
        var x = ultimo[0] - r.left, y = ultimo[1] - r.top;
        hero.style.setProperty("--mx", x + "px");
        hero.style.setProperty("--my", y + "px");
        hero.classList.add("activo");
        if (agua) agua.mover(x, y);
        var lema = hero.querySelector(".lema-bajo");
        if (lema) {
          var l = lema.getBoundingClientRect();
          var d = Math.hypot(ultimo[0] - (l.left + l.width / 2), ultimo[1] - (l.top + l.height / 2));
          lema.style.setProperty("--lema-op", (0.08 + 0.62 * Math.max(0, 1 - d / 300)).toFixed(3));
        }
        pendiente = null;
      });
    }
    function soltar(demora) {
      apagar = setTimeout(function () {
        hero.classList.remove("activo");
        if (agua) agua.salir();
        var lema = hero.querySelector(".lema-bajo");
        if (lema) lema.style.removeProperty("--lema-op");
      }, demora);
    }
    hero.addEventListener("pointermove", function (e) { if (e.pointerType === "mouse") seguir(e.clientX, e.clientY); });
    hero.addEventListener("pointerleave", function (e) { if (e.pointerType === "mouse") soltar(0); });
    function alTocar(e) { var t = e.touches[0]; if (t) seguir(t.clientX, t.clientY); }
    hero.addEventListener("touchstart", alTocar, { passive: true });
    hero.addEventListener("touchmove", alTocar, { passive: true });
    hero.addEventListener("touchend", function () { soltar(900); }, { passive: true });
    hero.addEventListener("touchcancel", function () { soltar(900); }, { passive: true });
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
    return {
      mover: function (x, y) { mx = x; my = y; dentro = true; },
      salir: function () { dentro = false; }
    };
  }

  // Logo del header: al pasar el hero, borra «Nicolás Diez» letra por letra y escribe el saludo
  // («Hola, soy Nico»), y queda con el cursor titilando. Una sola vez por visita.
  var marca = document.querySelector("nav.top .brand");
  if (marca && hero && marca.getAttribute("data-saludo") && "IntersectionObserver" in window) {
    var txt = marca.querySelector(".marca-txt");
    var partes = marca.getAttribute("data-saludo").split("|");
    var saludo = partes[0] + partes[1];
    var hecho = false;
    function escribirSaludo() {
      if (hecho) return; hecho = true;
      marca.classList.add("escribiendo");
      if (quieto) { pintarFinal(); return; }
      var actual = txt.textContent;
      var borrar = setInterval(function () {
        actual = actual.slice(0, -1);
        txt.textContent = actual;
        if (!actual.length) {
          clearInterval(borrar);
          var i = 0;
          setTimeout(function () {
            var tipear = setInterval(function () {
              i++;
              txt.textContent = saludo.slice(0, i);
              if (i >= saludo.length) { clearInterval(tipear); pintarFinal(); }
            }, 85);
          }, 260);
        }
      }, 45);
    }
    function pintarFinal() {
      txt.textContent = partes[0];
      var resaltado = document.createElement("span");
      resaltado.textContent = partes[1];
      txt.appendChild(resaltado);
      marca.classList.remove("escribiendo");
      marca.classList.add("escrito");
    }
    new IntersectionObserver(function (entradas) {
      entradas.forEach(function (en) { if (!en.isIntersecting && en.boundingClientRect.top < 0) escribirSaludo(); });
    }, { threshold: 0, rootMargin: "-60px 0px 0px 0px" }).observe(hero);
  }

  // Puntos debajo de cada carrusel del celular: muestran que hay más tarjetas hacia el costado y cuál se ve.
  document.querySelectorAll(".grilla, .tarjetas").forEach(function (pista) {
    var hijos = pista.children;
    var puntos = document.createElement("div");
    puntos.className = "puntos"; puntos.setAttribute("aria-hidden", "true");
    for (var i = 0; i < hijos.length; i++) puntos.appendChild(document.createElement("span"));
    pista.after(puntos);
    function marcar() {
      var paso = hijos.length > 1 ? hijos[1].offsetLeft - hijos[0].offsetLeft : 1;
      var activo = Math.round(pista.scrollLeft / paso);
      if (pista.scrollLeft + pista.clientWidth >= pista.scrollWidth - 4) activo = hijos.length - 1;
      for (var j = 0; j < puntos.children.length; j++) puntos.children[j].classList.toggle("on", j === activo);
    }
    pista.addEventListener("scroll", marcar, { passive: true });
    marcar();
  });

  if ("IntersectionObserver" in window) {
    var obs = new IntersectionObserver(function (entradas) {
      entradas.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add("visible"); obs.unobserve(en.target); } });
    }, { threshold: 0.12 });
    document.querySelectorAll(".aparece").forEach(function (el) { obs.observe(el); });
  } else {
    document.querySelectorAll(".aparece").forEach(function (el) { el.classList.add("visible"); });
  }
})();
