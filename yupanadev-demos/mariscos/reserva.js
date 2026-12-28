/* Bote Rojo: platos marcados, plano de mesas y mensaje para WhatsApp */
(() => {
  "use strict";
  const WA = "56971717285";
  const ALMUERZO = ["13:00", "13:30", "14:00", "14:30", "15:00", "15:30"], CENA = ["19:30", "20:00", "20:30", "21:00", "21:30"];
  const LARGA = { weekday: "long", day: "numeric", month: "long" }, CERRADO = 1, NOCHE = [4, 5, 6], MAX = 6;
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const clp = n => "$" + n.toLocaleString("es-CL");
  const ahora = new Date(), hoy = new Date(ahora.getFullYear(), ahora.getMonth(), ahora.getDate());
  const dia = n => new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate() + n);
  const minutos = h => h.split(":")[0] * 60 + +h.split(":")[1];
  const lista = a => a.length < 2 ? a.join("") : a.slice(0, -1).join(", ") + " y " + a.at(-1);

  const horasDe = n => {
    const d = dia(n); if (d.getDay() === CERRADO) return [];
    const h = NOCHE.includes(d.getDay()) ? [...ALMUERZO, ...CENA] : ALMUERZO;
    return n ? h : h.filter(x => minutos(x) > ahora.getHours() * 60 + ahora.getMinutes() + 45);
  };
  const e = { dia: 0, hora: "", personas: 2, mesa: 0, platos: new Map() };
  while (!horasDe(e.dia).length) e.dia++;
  e.hora = horasDe(e.dia).includes("14:00") ? "14:00" : horasDe(e.dia)[0];

  /* Mesas ocupadas de ejemplo: siempre las mismas para un mismo día y turno */
  const ocupada = m => {
    const d = dia(e.dia), turno = minutos(e.hora) < 1080 ? 1 : 2;
    let x = (d.getDate() * 73 + d.getMonth() * 31 + turno * 17 + m * 101 + (minutos(e.hora) / 90 | 0) * 13) >>> 0;
    x = Math.imul(x ^ (x >>> 4), 2654435761) >>> 0;
    return x % 100 < 30;
  };

  function dias() {
    $("#dias").innerHTML = Array.from({ length: 14 }, (_, n) => {
      const d = dia(n), corto = n ? d.toLocaleDateString("es-CL", { weekday: "short" }).slice(0, 3) : "hoy";
      return `<label><input type="radio" name="dia" value="${n}"${n === e.dia ? " checked" : ""}${horasDe(n).length ? "" : " disabled"} aria-label="${d.toLocaleDateString("es-CL", LARGA).replace(",", "")}${d.getDay() === CERRADO ? ", cerrado" : ""}"><small aria-hidden="true">${corto}</small><b aria-hidden="true">${d.getDate()}</b></label>`;
    }).join("");
  }
  function horas() {
    const h = horasDe(e.dia); if (!h.includes(e.hora)) e.hora = h.includes("14:00") ? "14:00" : h[0];
    $("#horas").innerHTML = h.map(x => `<label><input type="radio" name="hora" value="${x}"${x === e.hora ? " checked" : ""}>${x}</label>`).join("");
  }
  function pinta() {
    $("#personas").textContent = e.personas; $("#menos").disabled = e.personas < 2; $("#suma").disabled = e.personas >= MAX;
    let sirve = 0;
    $$(".mesa input").forEach(i => {
      const chica = +i.dataset.cupo < e.personas, llena = ocupada(+i.value);
      i.disabled = chica || llena; if (!i.disabled) sirve++;
      i.nextElementSibling.textContent = `Mesa ${i.value}, ${i.dataset.donde}, hasta ${i.dataset.cupo} personas${llena ? ", ocupada" : chica ? ", muy chica para tu grupo" : ""}`;
      if (i.disabled && e.mesa === +i.value) e.mesa = 0;
      i.checked = e.mesa === +i.value;
    });
    const i = $(".mesa :checked"), cuando = `${dia(e.dia).toLocaleDateString("es-CL", LARGA).replace(",", "")} a las ${e.hora}`;
    const total = [...e.platos.values()].reduce((s, p) => s + p.precio, 0), nombres = [...e.platos.values()].map(p => p.nombre);
    $("#resumen").innerHTML = `<p class="g">${i ? `Mesa ${e.mesa} ${i.dataset.donde}, ${cuando}` : sirve ? "Toca una mesa libre en el plano" : "No quedan mesas a esa hora para tu grupo. Prueba otra hora."}</p>` +
      (nombres.length ? `<p>Anotado: ${lista(nombres)}. ${clp(total)} por una porción de cada uno.</p>` : `<p>${i ? "Para " + (e.personas === 1 ? "una persona" : e.personas + " personas") + ". Si quieres, marca platos en la carta." : cuando[0].toUpperCase() + cuando.slice(1)}</p>`);
    const n = e.platos.size, b = $("#barra-mesa"); b.hidden = !n || enMesa;
    b.firstElementChild.textContent = n === 1 ? "1 plato anotado" : n + " platos anotados";
  }

  let enMesa = false;
  const form = $("#reserva");
  form.addEventListener("change", ev => {
    const t = ev.target;
    if (t.name === "dia") { e.dia = +t.value; horas(); } else if (t.name === "hora") e.hora = t.value; else if (t.name === "mesa") e.mesa = +t.value; else return;
    pinta();
  });
  $("#menos").addEventListener("click", () => { e.personas--; pinta(); if (e.personas < 2) $("#suma").focus(); });
  $("#suma").addEventListener("click", () => { e.personas++; pinta(); if (e.personas >= MAX) $("#menos").focus(); });
  form.addEventListener("submit", ev => {
    ev.preventDefault();
    const i = $(".mesa :checked");
    if (!i) { ($(".mesa input:not(:disabled)") || $("#horas input")).focus(); return; }
    const nombre = $("#nombre").value.trim(), p = [...e.platos.values()].map(x => x.nombre);
    const d = dia(e.dia).toLocaleDateString("es-CL", LARGA).replace(",", "");
    const msg = `Hola${nombre ? ", soy " + nombre : ""}. Quiero reservar la mesa ${e.mesa} (${i.dataset.donde}) para ${e.personas === 1 ? "1 persona" : e.personas + " personas"}, el ${d} a las ${e.hora}.${p.length ? " Nos gustaría pedir: " + lista(p) + "." : ""} ¿Me confirman?`;
    window.open("https://wa.me/" + WA + "?text=" + encodeURIComponent(msg), "_blank", "noopener");
  });

  /* Carta */
  $$(".plato").forEach(li => {
    const b = li.querySelector(".mas"), d = li.dataset;
    b.addEventListener("click", () => {
      const pone = !e.platos.has(d.id);
      pone ? e.platos.set(d.id, { nombre: d.nombre, precio: +d.precio }) : e.platos.delete(d.id);
      b.setAttribute("aria-pressed", pone); pinta();
    });
  });
  const fotos = $$(".visor img");
  let actual = null;
  const muestra = id => {
    const f = fotos.find(x => x.dataset.foto === id); if (!f || f === actual) return;
    fotos.forEach(x => x.classList.remove("antes")); if (actual) { actual.classList.add("antes"); actual.classList.remove("ve"); }
    void f.offsetWidth; f.classList.add("ve"); actual = f;
    $$(".con-foto").forEach(li => li.classList.toggle("viendo", li.dataset.id === id));
  };
  $$(".con-foto").forEach(li => ["pointerenter", "focusin"].forEach(t => li.addEventListener(t, () => muestra(li.dataset.id))));
  if (fotos[0]) muestra(fotos[0].dataset.foto);
  /* Al bajar con la rueda o el dedo también cambia la foto */
  if (matchMedia("(min-width:901px)").matches) {
    const o = new IntersectionObserver(l => l.forEach(x => x.isIntersecting && muestra(x.target.dataset.id)), { rootMargin: "-45% 0px -50% 0px" });
    $$(".con-foto").forEach(li => o.observe(li));
  }
  new IntersectionObserver(([x]) => { enMesa = x.isIntersecting; pinta(); }, { rootMargin: "0px 0px -25% 0px" }).observe($("#mesa"));
  const nav = $("#nav"), alto = () => nav.classList.toggle("fija", scrollY > innerHeight * .3);
  addEventListener("scroll", alto, { passive: true }); alto();

  document.documentElement.classList.add("con-js");
  dias(); horas(); pinta();
})();
