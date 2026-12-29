/* Agenda de demostración.
   Arma días y horas, simula horas tomadas (determinista, para que la demo
   no cambie en cada recarga) y termina en un mensaje de WhatsApp listo.
   En la versión real las horas libres vendrán del servidor (PHP + SQLite)
   y la reserva quedará bloqueada al confirmarla. */
(function () {
  "use strict";
  var DIAS = ["dom", "lun", "mar", "mié", "jue", "vie", "sáb"];
  var DIAS_L = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];
  var MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];

  function hash(s) { var h = 2166136261; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function pad(n) { return (n < 10 ? "0" : "") + n; }
  function clp(n) { return "$" + n.toLocaleString("es-CL"); }

  function esFeriado(d) { return ["1-1", "1-5", "18-9", "19-9", "25-12"].indexOf(d.getDate() + "-" + (d.getMonth() + 1)) > -1; }

  function montar(root) {
    var cfg = JSON.parse(root.querySelector("script[type='application/json']").textContent);
    var form = root.querySelector("form");
    var daysEl = root.querySelector("[data-days]");
    var slotsEl = root.querySelector("[data-slots]");
    var ticket = root.querySelector("[data-ticket]");
    var nameIn = root.querySelector("input[name='nombre']");
    var submit = root.querySelector("[data-submit]");
    var errEl = root.querySelector("[data-err]");
    var doneEl = root.querySelector("[data-done]");
    var barberSel = root.querySelectorAll("input[name='barbero']");

    var state = { dia: null, hora: null }, diseno = null;
    var conDiseno = form.querySelector("[data-con-diseno]");
    // Probador: copia el dibujo sobre la foto y lo talla trazo a trazo
    var lienzo = document.querySelector("[data-lienzo]");
    function probar(b) {
      var svg = b.querySelector("svg").cloneNode(true); lienzo.replaceChildren(svg);
      if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      svg.querySelectorAll("path").forEach(function (p, i) {
        p.setAttribute("pathLength", "1"); p.style.strokeDasharray = "1";
        p.animate([{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], { duration: 700, delay: i * 160, easing: "cubic-bezier(.16,1,.3,1)", fill: "both" });
      });
    }
    probar(document.querySelector("[data-diseno]"));
    document.querySelector("[data-con]").addEventListener("click", function () { if (!diseno) document.querySelector("[data-diseno]").click(); });
    document.querySelectorAll("[data-diseno]").forEach(function (b) {
      b.addEventListener("click", function () {
        diseno = { nombre: b.dataset.diseno, extra: +b.dataset.extra };
        document.querySelectorAll("[data-diseno]").forEach(function (x) { x.setAttribute("aria-pressed", x === b ? "true" : "false"); });
        conDiseno.checked = true;
        var l = conDiseno.closest("label");
        l.querySelector(".p").textContent = clp(12000 + diseno.extra);
        l.querySelector(".d").textContent = "60 min · diseño " + diseno.nombre;
        actualizar();
        probar(b);
        document.querySelector("[data-elegido]").textContent = "Fade + diseño " + diseno.nombre + ": " + clp(12000 + diseno.extra) + ". Quedó en tu reserva.";
      });
    });
    var hoy = new Date(); hoy.setHours(0, 0, 0, 0);
    function cerrado(d) { return d.getDay() === 0 || esFeriado(d); }

    function servicio() {
      var r = form.querySelector("input[name='svc']:checked");
      if (!r) return null;
      // Si el cliente tocó un diseño, el precio es el fade más ese diseño
      if (r.hasAttribute("data-con-diseno") && diseno) return { nombre: "Fade + diseño " + diseno.nombre, precio: 12000 + diseno.extra, min: 60 };
      return { nombre: r.dataset.nombre, precio: +r.dataset.precio, min: +r.dataset.min };
    }
    function barbero() {
      if (!barberSel.length) return cfg.barbero;
      var r = form.querySelector("input[name='barbero']:checked");
      return r ? r.value : cfg.barbero;
    }

    // Días: hoy y los 7 siguientes. Domingo cerrado.
    var dias = [];
    for (var i = 0; i < 8; i++) { var d = new Date(hoy); d.setDate(hoy.getDate() + i); dias.push(d); }
    daysEl.innerHTML = "";
    dias.forEach(function (d, i) {
      var b = document.createElement("button");
      b.type = "button"; b.className = "day";
      b.setAttribute("aria-pressed", "false");
      b.innerHTML = "<b class='num'>" + d.getDate() + "</b><span>" + (i === 0 ? "hoy" : DIAS[d.getDay()]) + "</span>";
      b.setAttribute("aria-label", (i === 0 ? "Hoy, " : "") + DIAS_L[d.getDay()] + " " + d.getDate() + " de " + MESES[d.getMonth()] + (cerrado(d) ? ", cerrado" : ""));
      if (cerrado(d)) b.disabled = true;
      b.addEventListener("click", function () { elegirDia(i); });
      daysEl.appendChild(b);
    });

    function horasDe(d) {
      var fin = d.getDay() === 6 ? 17 * 60 : 20 * 60;
      var out = [];
      for (var m = 10 * 60; m < fin; m += 30) { if (m === 14 * 60 || m === 14 * 60 + 30) continue; out.push(m); }
      return out;
    }

    function elegirDia(i) {
      state.dia = i; state.hora = null;
      Array.prototype.forEach.call(daysEl.children, function (b, j) { b.setAttribute("aria-pressed", j === i ? "true" : "false"); });
      pintarHoras();
      actualizar();
    }

    function pintarHoras() {
      slotsEl.innerHTML = "";
      if (state.dia === null) return;
      var d = dias[state.dia], ahora = new Date(), libres = 0;
      horasDe(d).forEach(function (m) {
        var t = pad(Math.floor(m / 60)) + ":" + pad(m % 60);
        var b = document.createElement("button");
        b.type = "button"; b.className = "slot";
        var pasada = state.dia === 0 && (m <= ahora.getHours() * 60 + ahora.getMinutes() + 30);
        var tomada = hash(barbero() + d.toDateString() + t) % 100 < 38;
        if (pasada || tomada) {
          b.disabled = true; b.innerHTML = "<s>" + t + "</s>";
          b.setAttribute("aria-label", t + ", " + (pasada ? "ya pasó" : "tomada"));
        } else {
          libres++;
          b.textContent = t; b.setAttribute("aria-pressed", "false");
          b.setAttribute("aria-label", t + ", libre");
          b.addEventListener("click", function () {
            state.hora = t;
            Array.prototype.forEach.call(slotsEl.querySelectorAll(".slot:not(:disabled)"), function (x) { x.setAttribute("aria-pressed", x === b ? "true" : "false"); });
            actualizar();
          });
        }
        slotsEl.appendChild(b);
      });
      if (!libres) {
        var p = document.createElement("p"); p.className = "slots-empty";
        p.textContent = "No quedan horas libres este día. Prueba con el siguiente.";
        slotsEl.prepend(p);
      }
    }

    function fechaLarga(d) { return DIAS_L[d.getDay()] + " " + d.getDate() + " de " + MESES[d.getMonth()]; }

    function actualizar() {
      var s = servicio(), listo = s && state.dia !== null && state.hora;
      var linea = [s ? s.nombre + " · " + clp(s.precio) : "Elige un servicio",
        state.dia !== null ? fechaLarga(dias[state.dia]) : "elige un día",
        state.hora ? "a las " + state.hora : "y una hora"].join(", ");
      ticket.querySelector("strong").textContent = listo ? fechaLarga(dias[state.dia]) + " · " + state.hora : "Tu hora";
      ticket.querySelector("p").textContent = listo ? s.nombre + " con " + barbero() + " · " + clp(s.precio) + " · " + s.min + " min" : linea;
      submit.disabled = !listo;
      submit.textContent = listo ? "Reservar esta hora" : "Elige una hora para reservar";
      errEl.hidden = true;
    }

    form.addEventListener("change", function (e) {
      if (e.target.name === "barbero") { state.hora = null; pintarHoras(); }
      actualizar();
    });

    // El aviso se quita al escribir: si se quitara al salir del campo, el botón se movería justo bajo el dedo.
    nameIn.addEventListener("input", function () { errEl.hidden = true; });

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var s = servicio();
      if (!nameIn.value.trim()) { errEl.textContent = "Escribe tu nombre para que " + barbero() + " sepa quién llega."; errEl.hidden = false; nameIn.focus(); return; }
      if (!s || state.dia === null || !state.hora) return;
      var txt = "Hola " + barbero() + ", quiero reservar en " + cfg.local + ": " + s.nombre + " (" + clp(s.precio) + ") el " +
        fechaLarga(dias[state.dia]) + " a las " + state.hora + ". Mi nombre es " + nameIn.value.trim() + ".";
      doneEl.querySelector("[data-done-when]").textContent = fechaLarga(dias[state.dia]) + " a las " + state.hora;
      doneEl.querySelector("[data-done-what]").textContent = s.nombre + " con " + barbero() + " · " + clp(s.precio);
      doneEl.querySelector("a").href = "https://wa.me/" + cfg.whatsapp + "?text=" + encodeURIComponent(txt);
      form.hidden = true; doneEl.hidden = false;
      doneEl.querySelector("h3").focus();
    });

    doneEl.querySelector("[data-again]").addEventListener("click", function () {
      doneEl.hidden = true; form.hidden = false; state.hora = null; pintarHoras(); actualizar();
    });

    // Día inicial: el primero con al menos 3 horas libres.
    for (var k = 0; k < dias.length; k++) {
      if (cerrado(dias[k])) continue;
      elegirDia(k);
      if (slotsEl.querySelectorAll(".slot:not(:disabled)").length >= 3) break;
    }
    root.classList.add("js");
  }

  // Para la vista previa de la portada: horas libres de un barbero en un día.
  window.horasLibres = function (barbero, d) {
    var fin = d.getDay() === 6 ? 17 * 60 : 20 * 60, out = [], ahora = new Date(), esHoy = d.toDateString() === ahora.toDateString();
    if (d.getDay() === 0 || esFeriado(d)) return out;
    for (var m = 10 * 60; m < fin; m += 30) {
      if (m === 14 * 60 || m === 14 * 60 + 30) continue;
      var t = pad(Math.floor(m / 60)) + ":" + pad(m % 60);
      if (esHoy && m <= ahora.getHours() * 60 + ahora.getMinutes() + 30) continue;
      if (hash(barbero + d.toDateString() + t) % 100 >= 38) out.push(t);
    }
    return out;
  };
  document.querySelectorAll("[data-agenda]").forEach(montar);
})();

{
  const PEEK = "Matías";
  /* Espejo: próximas horas libres; al tocar una, queda marcada en la reserva. */
  const box = document.querySelector("[data-peek]"), lbl = document.querySelector("[data-peek-day]");
  if (box && window.horasLibres) {
    const d = new Date(); let libres = [];
    for (let i = 0; i < 8 && libres.length < 3; i++) { libres = window.horasLibres(PEEK, d); if (libres.length < 3) d.setDate(d.getDate() + 1); }
    const esHoy = d.toDateString() === new Date().toDateString();
    lbl.textContent = (esHoy ? "Hoy" : d.toLocaleDateString("es-CL", { weekday: "long", day: "numeric" })) + " · con Matías";
    libres.slice(0, 4).forEach(t => {
      const a = document.createElement("a"); a.className = "slot"; a.href = "#reservar"; a.textContent = t;
      a.setAttribute("aria-label", "Reservar a las " + t);
      a.addEventListener("click", () => {
        const btns = document.querySelectorAll("#reservar .day");
        const idx = Math.round((new Date(d).setHours(0,0,0,0) - new Date().setHours(0,0,0,0)) / 864e5);
        if (btns[idx]) btns[idx].click();
        document.querySelectorAll("#reservar .slot").forEach(s => { if (s.textContent === t && !s.disabled) s.click(); });
      });
      box.appendChild(a);
    });
  }
  const cp = document.querySelector("[data-copiar]"), dir = document.querySelector("[data-dir]");
  cp.addEventListener("click", async () => {
    try { await navigator.clipboard.writeText(dir.textContent); cp.textContent = "Dirección copiada"; }
    catch (e) { getSelection().selectAllChildren(dir); cp.textContent = "Seleccionada, cópiala"; }
    setTimeout(() => cp.textContent = "Copiar la dirección", 2400);
  });
  document.querySelectorAll("[data-pick]").forEach(a => a.addEventListener("click", () => {
    const r = document.querySelector("#reservar input[name='barbero'][value='" + a.dataset.pick + "']");
    if (r) { r.checked = true; r.dispatchEvent(new Event("change", { bubbles: true })); }
  }));
}
