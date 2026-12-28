/* Bahía Quieta: calendario, valor por noche y mensaje de reserva para WhatsApp */
(() => {
  "use strict";
  const WA = "56971717285";
  const CABANAS = {
    puelche: { nombre: "Puelche", cupo: 2, baja: 48000, alta: 65000 },
    travesia: { nombre: "Travesía", cupo: 4, baja: 68000, alta: 90000 },
    surazo: { nombre: "Surazo", cupo: 6, baja: 92000, alta: 120000 }
  };
  const MESES_ALTOS = [0, 1], MINIMO_ALTA = 2;
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const form = $("#reserva"); if (!form) return;

  const clp = n => "$" + Math.round(n).toLocaleString("es-CL");
  const dia = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
  const mes = (d, n) => new Date(d.getFullYear(), d.getMonth() + n, 1);
  const iso = d => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  const lee = v => { const m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(v || ""); return m ? new Date(+m[1], m[2] - 1, +m[3]) : null; };
  const corta = d => d.toLocaleDateString("es-CL", { weekday: "short", day: "numeric", month: "short" });
  const larga = d => d.toLocaleDateString("es-CL", { weekday: "long", day: "numeric", month: "long" });
  const esAlta = d => MESES_ALTOS.includes(d.getMonth());
  const noches = (a, b) => Math.round((b - a) / 864e5);
  const plural = (n, uno, varios) => n + " " + (n === 1 ? uno : varios);

  const ahora = new Date(), hoy = new Date(ahora.getFullYear(), ahora.getMonth(), ahora.getDate());
  const e = { llega: dia(hoy, 14), sale: dia(hoy, 17), cabana: "travesia", personas: 4 };
  let vista = mes(e.llega, 0), foco = null, tope = mes(hoy, 15);

  function cotiza() {
    const c = CABANAS[e.cabana];
    if (!e.llega || !e.sale) return { error: e.llega ? "Ahora elige el día de salida." : "Elige el día de llegada en el calendario." };
    const n = noches(e.llega, e.sale);
    if (n < 1) return { error: "La salida tiene que ser al menos un día después de la llegada." };
    if (e.personas > c.cupo) return { error: `${c.nombre} es para ${c.cupo} personas como máximo. Elige una cabaña más grande.` };
    let alta = 0;
    for (let i = 0; i < n; i++) if (esAlta(dia(e.llega, i))) alta++;
    if (alta && n < MINIMO_ALTA) return { error: `En temporada alta el mínimo es de ${MINIMO_ALTA} noches.` };
    return { c, n, alta, baja: n - alta, total: alta * c.alta + (n - alta) * c.baja };
  }

  /* Calendario */
  const cal = $("#calendario");
  function dibujaMes(primero) {
    const largo = dia(mes(primero, 1), -1).getDate(), hueco = (primero.getDay() + 6) % 7;
    const nombre = primero.toLocaleDateString("es-CL", { month: "long", year: "numeric" }).replace(" de ", " ");
    let h = `<div class="mes" role="group" aria-label="${nombre}"><p class="mes-n">${nombre[0].toUpperCase() + nombre.slice(1)}${esAlta(primero) ? "<span>Temporada alta</span>" : ""}</p><div class="sem" aria-hidden="true">${["L", "M", "M", "J", "V", "S", "D"].map(x => `<i>${x}</i>`).join("")}</div><div class="dias">`;
    for (let i = 1; i <= largo; i++) {
      const d = new Date(primero.getFullYear(), primero.getMonth(), i), t = +d;
      const ini = e.llega && t === +e.llega, fin = e.sale && t === +e.sale, en = e.llega && e.sale && t > +e.llega && t < +e.sale;
      const cls = [ini && "ini", fin && "fin", en && "en", ini && !e.sale && "solo"].filter(Boolean).join(" ");
      h += `<button type="button" data-d="${iso(d)}"${i === 1 ? ` style="grid-column:${hueco + 1}"` : ""} class="${cls}" tabindex="-1" aria-pressed="${!!(ini || fin || en)}"${d < hoy ? " disabled" : ""} aria-label="${larga(d)}${ini ? ", llegada" : fin ? ", salida" : ""}${esAlta(d) ? ", temporada alta" : ""}">${i}</button>`;
    }
    return h + "</div></div>";
  }
  function dibuja(enfoca) {
    cal.innerHTML = dibujaMes(vista) + dibujaMes(mes(vista, 1));
    $("#antes").disabled = vista <= mes(hoy, 0); $("#despues").disabled = mes(vista, 1) >= tope;
    const b = cal.querySelector(`[data-d="${foco}"]:not(:disabled)`) || cal.querySelector(".ini") || cal.querySelector("button:not(:disabled)");
    if (b) { b.tabIndex = 0; if (enfoca) b.focus(); }
  }
  cal.addEventListener("click", ev => {
    const b = ev.target.closest("[data-d]"); if (!b) return;
    const d = lee(b.dataset.d); foco = b.dataset.d;
    if (!e.llega || e.sale || d <= e.llega) { e.llega = d; e.sale = null; } else e.sale = d;
    pinta(true);
  });
  cal.addEventListener("keydown", ev => {
    const b = ev.target.closest("[data-d]"), salto = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[ev.key]; if (!b) return;
    let d = lee(b.dataset.d);
    if (salto) d = dia(d, salto);
    else if (ev.key === "PageDown") d = dia(d, 28); else if (ev.key === "PageUp") d = dia(d, -28); else return;
    ev.preventDefault(); if (d < hoy) d = hoy; if (d >= mes(tope, 1)) return;
    foco = iso(d);
    const visibles = getComputedStyle(cal.children[1]).display === "none" ? 1 : 2;
    if (d < vista) vista = mes(d, 0); else if (d >= mes(vista, visibles)) vista = mes(d, 1 - visibles);
    dibuja(true);
  });
  $("#antes").addEventListener("click", () => { vista = mes(vista, -1); dibuja(); });
  $("#despues").addEventListener("click", () => { vista = mes(vista, 1); dibuja(); });

  /* Resumen */
  function pinta(enfoca) {
    dibuja(enfoca);
    const q = cotiza();
    $("#f-llega").textContent = e.llega ? corta(e.llega) : "Elige el día"; $("#f-sale").textContent = e.sale ? corta(e.sale) : "Elige el día";
    $("#personas").value = e.personas;
    $$('[name="cabana"]').forEach(r => { r.checked = r.value === e.cabana; });
    const r = $("#resumen"); r.classList.toggle("aviso", !!q.error);
    r.innerHTML = q.error ? `<p>${q.error}</p>` :
      `<dl>${q.baja ? `<div><dt>${plural(q.baja, "noche", "noches")} a ${clp(q.c.baja)}</dt><dd>${clp(q.baja * q.c.baja)}</dd></div>` : ""}${q.alta ? `<div><dt>${plural(q.alta, "noche", "noches")} a ${clp(q.c.alta)}, temporada alta</dt><dd>${clp(q.alta * q.c.alta)}</dd></div>` : ""}<div><dt>Aseo final</dt><dd>Incluido</dd></div><div class="total"><dt>Total ${q.c.nombre}</dt><dd>${clp(q.total)}</dd></div></dl>`;
    if ($("#h-llega")) { $("#h-llega").value = e.llega ? iso(e.llega) : ""; $("#h-sale").value = e.sale ? iso(e.sale) : ""; $("#h-personas").value = e.personas; }
  }
  const justa = p => Object.keys(CABANAS).find(k => CABANAS[k].cupo >= p);

  form.addEventListener("change", ev => {
    if (ev.target.name === "cabana") { e.cabana = ev.target.value; if (e.personas > CABANAS[e.cabana].cupo) e.personas = CABANAS[e.cabana].cupo; }
    else if (ev.target.id === "personas") { e.personas = +ev.target.value; if (e.personas > CABANAS[e.cabana].cupo) e.cabana = justa(e.personas); }
    else return;
    pinta();
  });
  form.addEventListener("submit", ev => {
    ev.preventDefault();
    const q = cotiza(); if (q.error) { pinta(true); return; }
    const nombre = $("#nombre").value.trim();
    const msg = `Hola${nombre ? ", soy " + nombre : ""}. Quiero reservar la cabaña ${q.c.nombre} para ${plural(e.personas, "persona", "personas")}, del ${corta(e.llega)} al ${corta(e.sale)} (${plural(q.n, "noche", "noches")}). Total estimado: ${clp(q.total)}. ¿Está disponible?`;
    window.open("https://wa.me/" + WA + "?text=" + encodeURIComponent(msg), "_blank", "noopener");
  });
  $$("[data-cabana]").forEach(a => a.addEventListener("click", () => { e.cabana = a.dataset.cabana; if (e.personas > CABANAS[e.cabana].cupo || a.dataset.cabana === "surazo") e.personas = CABANAS[e.cabana].cupo; pinta(); }));

  /* Barra de la portada: deja fechas y personas puestas en el calendario */
  const barra = $("#barra");
  if (barra) {
    $("#h-llega").min = iso(hoy); $("#h-sale").min = iso(dia(hoy, 1));
    $("#h-llega").addEventListener("change", () => { const a = lee($("#h-llega").value), b = lee($("#h-sale").value); if (a) { $("#h-sale").min = iso(dia(a, 1)); if (!b || b <= a) $("#h-sale").value = iso(dia(a, 2)); } });
    barra.addEventListener("submit", ev => {
      ev.preventDefault();
      const a = lee($("#h-llega").value), b = lee($("#h-sale").value);
      if (a && a >= hoy) { e.llega = a; e.sale = b && b > a ? b : null; vista = mes(a, 0); foco = iso(a); }
      e.personas = +$("#h-personas").value; e.cabana = justa(e.personas);
      pinta(); $("#reservar").scrollIntoView(); $("#reservar-t").focus({ preventScroll: true });
    });
  }
  document.documentElement.classList.add("con-js");
  pinta();
})();
