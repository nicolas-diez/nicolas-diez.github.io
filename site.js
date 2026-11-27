// Página personal de Nicolás Diez: ventanas de mail y de agenda, y aparición al hacer scroll.
// La agenda todavía no existe: el botón «Agendar una sesión» abre una ventana que pide el mail.
// Si FORM_ENDPOINT tiene una URL (por ejemplo, un formulario de Formspree), el mail se guarda ahí.
// Si está vacío, se abre el programa de mail del visitante con un mensaje para Nico.
(function () {
  var FORM_ENDPOINT = "";
  var MAIL = "nicolasjdiez@gmail.com";

  // Agenda real (27-nov-2026): con AGENDA_URL (el link de la página de reservas de Google Calendar), «Agendá una
  // sesión» abre la agenda dentro de la ventana, sin salir de la página. Vacío: queda el formulario del mail.
  var AGENDA_URL = "https://calendar.google.com/calendar/appointments/schedules/AcZssZ0zPDLLK01ipLNbF9NAXxIdnOMu8-7IG0LxDbCsJMW5fPeSzbWSWeKdweSclv7vH-M36S0J9JaI?gv=true";
  var agenda = document.getElementById("ventana-agenda");
  if (AGENDA_URL && agenda) {
    // Una sola salida: la cruz arriba a la derecha, como en la mayoría de las ventanas (27-nov, feedback de Nico).
    // Google no le avisa a la página cuándo se confirmó la reserva, así que la ventana no se puede cerrar sola.
    var cerrar = agenda.querySelector("[data-cierra]");
    var etiqueta = cerrar ? cerrar.textContent.trim() : "Cerrar";
    var titulo = agenda.querySelector("h3");
    agenda.querySelectorAll("p, form").forEach(function (n) { n.remove(); });
    agenda.classList.add("con-agenda");
    var cabeza = document.createElement("div");
    cabeza.className = "cabeza";
    agenda.insertBefore(cabeza, titulo);
    cabeza.appendChild(titulo);
    var cruz = document.createElement("button");
    cruz.type = "button";
    cruz.className = "cruz";
    cruz.setAttribute("data-cierra", "");
    cruz.setAttribute("aria-label", etiqueta);
    cruz.innerHTML = "&times;";
    cabeza.appendChild(cruz);
    var marco = document.createElement("iframe");
    marco.title = titulo.textContent;
    marco.setAttribute("loading", "lazy");
    agenda.appendChild(marco);
  }

  function abrir(id) {
    var d = document.getElementById(id);
    if (!d) return;
    var m = d.querySelector("iframe");
    if (m && !m.src) m.src = AGENDA_URL;   // Google se carga recién cuando alguien abre la agenda
    d.showModal();
  }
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

  // Linterna del hero: sigue al mouse o al dedo, ilumina el banner y despierta la red de nodos.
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

  // Red viva: polvo de puntos que flota sobre el hero. Cerca del mouse (o del dedo) la red se va armando:
  // las conexiones crecen de a una desde un nodo hacia otro, en curvas suaves como neuronas, y nacen nodos
  // nuevos que viven unos segundos. Los nodos grandes y cálidos son «agentes»: por sus conexiones viajan
  // pulsos de luz. Al alejarse, las conexiones se repliegan y queda solo el polvo. Pausa fuera de pantalla.
  // Agua: alrededor del cursor la superficie ondula (como la grilla de antes) y mueve nodos e hilos.
  function iniciarAgua(hero) {
    var canvas = hero.querySelector("canvas.malla");
    if (!canvas || !canvas.getContext) return;
    var ctx = canvas.getContext("2d");
    var RADIO = 300, ENLACE = 140, CELDA = 140, DENSIDAD = 2600, MAX_NUEVOS = 22;
    var AMPLITUD = 9, LONGITUD = 26, VELOCIDAD = 3.2;
    var mx = -9999, my = -9999, energia = 0, dentro = false, w = 0, h = 0, dpr = 1, visible = true;
    var nodos = [], nuevos = [], conexiones = {}, pulsos = [], proximoId = 0, ultimoT = 0;

    function nodo(x, y, agente, nuevo) {
      return {
        id: proximoId++, bx: x, by: y, x: x, y: y, c: 0, agente: agente,
        r: agente ? 1.8 + Math.random() * 1.2 : 0.5 + Math.random() * 1.1,
        fase: Math.random() * 6.28, vel: 0.15 + Math.random() * 0.35, amp: 4 + Math.random() * 10,
        vida: nuevo ? 0 : 1, dura: nuevo ? 3.5 + Math.random() * 3 : 0, edad: 0
      };
    }
    function sembrar() {
      nodos = []; nuevos = []; conexiones = {}; pulsos = [];
      var n = Math.round((w * h) / DENSIDAD);
      for (var i = 0; i < n; i++) nodos.push(nodo(Math.random() * w, Math.random() * h, Math.random() < 0.07, false));
    }
    function medir() {
      var r = hero.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = r.width; h = r.height;
      canvas.width = w * dpr; canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      sembrar();
    }
    medir();
    window.addEventListener("resize", medir);
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (e) { visible = e[0].isIntersecting; }).observe(hero);
    }

    function cercania(x, y) {
      var d = Math.hypot(x - mx, y - my);
      return d > RADIO ? 0 : Math.pow(1 - d / RADIO, 1.6) * energia;
    }
    // Punto de una curva suave entre A y B: la panza la fija cada conexión y respira con el tiempo.
    function punto(A, B, curva, t, s) {
      var cx = (A.x + B.x) / 2 - (B.y - A.y) * curva, cy = (A.y + B.y) / 2 + (B.x - A.x) * curva;
      var u = 1 - s;
      return [u * u * A.x + 2 * u * s * cx + s * s * B.x, u * u * A.y + 2 * u * s * cy + s * s * B.y];
    }

    function cuadro(ms) {
      requestAnimationFrame(cuadro);
      if (!visible) return;
      var t = ms / 1000, dt = Math.min(0.05, t - ultimoT || 0.016);
      ultimoT = t;
      energia += ((dentro ? 1 : 0) - energia) * 0.05;
      ctx.clearRect(0, 0, w, h);

      // Nacen nodos nuevos alrededor del cursor y se apagan solos.
      if (energia > 0.3 && nuevos.length < MAX_NUEVOS && Math.random() < 0.08) {
        var ang = Math.random() * 6.28, dist = 30 + Math.random() * (RADIO * 0.6);
        nuevos.push(nodo(mx + Math.cos(ang) * dist, my + Math.sin(ang) * dist, Math.random() < 0.15, true));
      }
      for (var k = nuevos.length - 1; k >= 0; k--) {
        var z = nuevos[k];
        z.edad += dt;
        z.vida = Math.min(1, z.edad / 0.8) * Math.max(0, Math.min(1, (z.dura - z.edad) / 1.2));
        if (z.edad >= z.dura) nuevos.splice(k, 1);
      }

      var todos = nodos.concat(nuevos), grilla = {}, i, n, c;
      for (i = 0; i < todos.length; i++) {
        n = todos[i];
        n.x = n.bx + Math.sin(t * n.vel + n.fase) * n.amp;
        n.y = n.by + Math.cos(t * n.vel * 0.8 + n.fase) * n.amp;
        c = cercania(n.x, n.y) * n.vida;
        n.c = c;
        if (c > 0) {
          n.x += (mx - n.x) * 0.06 * c;
          n.y += (my - n.y) * 0.06 * c;
          // La onda de agua: empuja el nodo hacia adentro y hacia afuera, en anillos que salen del cursor.
          var ddx = n.x - mx, ddy = n.y - my, dd = Math.sqrt(ddx * ddx + ddy * ddy);
          if (dd > 0.001 && dd < RADIO) {
            var onda = Math.sin(dd / LONGITUD - t * VELOCIDAD) * AMPLITUD * Math.pow(1 - dd / RADIO, 2) * energia;
            n.x += (ddx / dd) * onda; n.y += (ddy / dd) * onda;
          }
          var key = Math.floor(n.x / CELDA) + ":" + Math.floor(n.y / CELDA);
          (grilla[key] = grilla[key] || []).push(n);
        }
      }

      // Qué pares podrían conectarse ahora. Cada uno se suma a la red con su propio ritmo, no todos a la vez.
      var vigentes = {};
      for (var g in grilla) {
        var p = g.split(":"), gx = +p[0], gy = +p[1], celda = grilla[g];
        for (var a = 0; a < celda.length; a++) {
          var A = celda[a];
          for (var ox = 0; ox <= 1; ox++) for (var oy = -1; oy <= 1; oy++) {
            if (ox === 0 && oy < 0) continue;
            var otra = grilla[(gx + ox) + ":" + (gy + oy)];
            if (!otra) continue;
            for (var b = (ox === 0 && oy === 0) ? a + 1 : 0; b < otra.length; b++) {
              var B = otra[b];
              if (Math.hypot(A.x - B.x, A.y - B.y) > ENLACE) continue;
              var id = A.id < B.id ? A.id + "-" + B.id : B.id + "-" + A.id;
              vigentes[id] = true;
              if (!conexiones[id]) {
                conexiones[id] = { A: A, B: B, largo: 0, espera: Math.random() * 2.5,
                  curva: (Math.random() - 0.5) * 0.5, ritmo: 0.6 + Math.random() * 0.9 };
              }
            }
          }
        }
      }

      // Las conexiones crecen desde un extremo hacia el otro, y se repliegan cuando dejan de valer.
      var conAgente = [];
      ctx.lineWidth = 0.8;
      for (var cid in conexiones) {
        var q = conexiones[cid], A2 = q.A, B2 = q.B;
        if (vigentes[cid]) {
          if (q.espera > 0) { q.espera -= dt; continue; }
          q.largo = Math.min(1, q.largo + dt * q.ritmo);
        } else {
          q.largo -= dt * 1.4;
          if (q.largo <= 0) { delete conexiones[cid]; continue; }
        }
        var d = Math.hypot(A2.x - B2.x, A2.y - B2.y);
        var alfa = Math.max(0, 1 - d / (ENLACE * 1.15)) * Math.min(A2.c || 0.05, B2.c || 0.05) * 0.8;
        if (alfa < 0.015 || q.largo <= 0) continue;
        var curva = q.curva + Math.sin(t * 0.7 + A2.fase) * 0.06;
        ctx.strokeStyle = "rgba(61, 214, 196," + alfa.toFixed(3) + ")";
        ctx.beginPath();
        var pasos = 10, inicio = punto(A2, B2, curva, t, 0);
        ctx.moveTo(inicio[0], inicio[1]);
        for (var s = 1; s <= pasos; s++) {
          var pt = punto(A2, B2, curva, t, (s / pasos) * q.largo);
          ctx.lineTo(pt[0], pt[1]);
        }
        ctx.stroke();
        if (q.largo < 1) {                 // la punta que crece brilla un poco
          var punta = punto(A2, B2, curva, t, q.largo);
          ctx.fillStyle = "rgba(170, 245, 235," + Math.min(1, alfa * 2).toFixed(3) + ")";
          ctx.beginPath(); ctx.arc(punta[0], punta[1], 1.1, 0, 6.283); ctx.fill();
        } else if (A2.agente || B2.agente) conAgente.push([q, curva, alfa]);
      }

      // Pulsos: mensajes que salen de un agente por una de sus conexiones ya armadas.
      if (conAgente.length && pulsos.length < 12 && Math.random() < 0.2 * energia) {
        var e = conAgente[Math.floor(Math.random() * conAgente.length)];
        pulsos.push({ q: e[0], curva: e[1], ida: e[0].A.agente, s: 0 });
      }
      for (i = pulsos.length - 1; i >= 0; i--) {
        var u = pulsos[i];
        u.s += dt * 0.9;
        if (u.s >= 1 || !u.q.A.c || !u.q.B.c) { pulsos.splice(i, 1); continue; }
        var pp = punto(u.q.A, u.q.B, u.curva, t, u.ida ? u.s : 1 - u.s);
        ctx.fillStyle = "rgba(255, 196, 140," + (0.9 * Math.min(u.q.A.c, u.q.B.c) * Math.sin(u.s * 3.14)).toFixed(3) + ")";
        ctx.beginPath(); ctx.arc(pp[0], pp[1], 1.6, 0, 6.283); ctx.fill();
      }

      // Los puntos: polvo tenue en todo el hero, más brillantes cerca del cursor; los agentes, cálidos.
      for (i = 0; i < todos.length; i++) {
        n = todos[i];
        var luz = (0.10 + 0.85 * n.c) * n.vida;
        if (luz < 0.01) continue;
        ctx.fillStyle = n.agente
          ? "rgba(255, 170, 110," + (luz * 0.9).toFixed(3) + ")"
          : "rgba(170, 235, 225," + (luz * 0.8).toFixed(3) + ")";
        ctx.beginPath(); ctx.arc(n.x, n.y, n.r * (1 + 0.5 * n.c), 0, 6.283); ctx.fill();
      }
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
