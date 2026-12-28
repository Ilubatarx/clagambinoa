/* Pulso Gym: ritmo por clase, horario, planes y mensaje para WhatsApp */
(() => {
  "use strict";
  const WA = "56971717285", DIAS = ["lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const clp = n => "$" + Math.round(n).toLocaleString("es-CL");
  const quieto = matchMedia("(prefers-reduced-motion: reduce)");

  /* Línea del pulso: un latido son cinco ondas sumadas */
  const lienzo = $("#pulso"), cx = lienzo.getContext("2d");
  const onda = t => [[.18, .025, .11], [.265, .009, -.13], [.29, .011, 1], [.318, .011, -.3], [.52, .042, .22]].reduce((s, [c, a, h]) => s + h * Math.exp(-((t - c) ** 2) / (2 * a * a)), 0);
  let meta = 165, ppm = 165, fase = 0, ultimo = 0, id = 0, visible = false, pausado = quieto.matches;
  function traza() {
    const e = Math.min(devicePixelRatio || 1, 2), w = lienzo.clientWidth, h = lienzo.clientHeight;
    if (lienzo.width !== Math.round(w * e)) { lienzo.width = Math.round(w * e); lienzo.height = Math.round(h * e); }
    cx.setTransform(e, 0, 0, e, 0, 0); cx.clearRect(0, 0, w, h);
    cx.strokeStyle = "#ffe14a"; cx.lineWidth = w < 700 ? 3 : 4; cx.lineJoin = "round"; cx.beginPath();
    const paso = 60 / ppm * (w < 700 ? 330 : 430);
    for (let x = 0; x <= w; x += 1.5) { const t = (((x - w) / paso + fase) % 1 + 1) % 1, y = h * .74 - onda(t) * h * .66; x ? cx.lineTo(x, y) : cx.moveTo(x, y); }
    cx.stroke();
  }
  function cuadro(t) {
    const dt = Math.min(.05, (t - ultimo) / 1000 || 0); ultimo = t;
    ppm += (meta - ppm) * Math.min(1, dt * 5); fase += dt * ppm / 60 * .55;
    traza(); id = visible && !pausado ? requestAnimationFrame(cuadro) : 0;
  }
  const corre = () => { if (!id && visible && !pausado) { ultimo = performance.now(); id = requestAnimationFrame(cuadro); } };
  const boton = $("#pausa");
  const estado = () => { boton.textContent = pausado ? "Mover el pulso" : "Pausar el pulso"; };
  boton.removeAttribute("aria-pressed");
  boton.addEventListener("click", () => { pausado = !pausado; estado(); corre(); });
  new IntersectionObserver(([x]) => { visible = x.isIntersecting; corre(); }).observe(lienzo);
  addEventListener("resize", traza);

  /* Clase elegida */
  const fotos = $$(".fotos img"), bloques = $$("td button");
  let elegida = null;
  function clase(c) {
    const r = $(`[name=clase][value=${c}]`); r.checked = true; meta = +r.dataset.ppm; $("#ppm").textContent = meta;
    const nueva = fotos.find(f => f.dataset.c === c), vieja = fotos.find(f => f.classList.contains("ve"));
    if (nueva !== vieja) { fotos.forEach(f => f.classList.remove("antes")); vieja.classList.replace("ve", "antes"); void nueva.offsetWidth; nueva.classList.add("ve"); }
    $$(".desc p").forEach(p => { p.hidden = p.dataset.c !== c; });
    bloques.forEach(b => b.classList.toggle("otra", b.dataset.c !== c));
    if (pausado) { ppm = meta; traza(); }
  }
  $$("[name=clase]").forEach(r => r.addEventListener("change", () => { clase(r.value); if (elegida && elegida.dataset.c !== r.value) elige(null); }));

  /* Horario */
  function elige(b) {
    elegida = b; bloques.forEach(x => x.setAttribute("aria-pressed", x === b));
    if (b) clase(b.dataset.c);
    $("#eleccion").textContent = b ? `${b.textContent}, ${DIAS[b.dataset.dia]} a las ${b.dataset.hora}` : "Toca una clase del horario";
  }
  bloques.forEach(b => {
    b.setAttribute("aria-label", `${b.textContent}, ${DIAS[b.dataset.dia]} a las ${b.dataset.hora}`);
    b.addEventListener("click", () => elige(b === elegida ? null : b));
  });
  const caja = $("#dias-m"), hoy = (new Date().getDay() + 6) % 7, ini = hoy > 5 ? 0 : hoy;
  caja.innerHTML = DIAS.map((d, i) => `<label><input type="radio" name="dia-m" value="${i}"${i === ini ? " checked" : ""} aria-label="${d}"><span aria-hidden="true">${d[0].toUpperCase() + d.slice(1, 3)}</span></label>`).join("");
  caja.setAttribute("role", "radiogroup"); caja.setAttribute("aria-label", "Día");
  const muestra = i => $$("tbody tr").forEach(tr => [...tr.querySelectorAll("td")].forEach((td, n) => td.classList.toggle("hoy", n === i)));
  caja.addEventListener("change", ev => muestra(+ev.target.value)); muestra(ini);
  const chica = matchMedia("(max-width:900px)"), ajusta = () => { caja.hidden = !chica.matches; };
  chica.addEventListener("change", ajusta); ajusta();

  $("#prueba").addEventListener("submit", ev => {
    ev.preventDefault();
    if (!elegida) { $("#eleccion").textContent = "Primero toca una clase del horario"; (bloques.find(b => b.offsetParent && !b.classList.contains("otra")) || bloques.find(b => b.offsetParent)).focus(); return; }
    const n = $("#nombre").value.trim();
    const msg = `Hola${n ? ", soy " + n : ""}. Quiero agendar una clase de prueba de ${elegida.textContent}, el ${DIAS[elegida.dataset.dia]} a las ${elegida.dataset.hora}. ¿Hay cupo?`;
    window.open("https://wa.me/" + WA + "?text=" + encodeURIComponent(msg), "_blank", "noopener");
  });

  /* Planes: cuánto sale cada visita, con 52 semanas repartidas en 12 meses */
  const SEM = 52 / 12, PLANES = { mes: v => 29990 / (v * SEM), est: v => 22990 / (v * SEM), tri: v => 79990 / (3 * v * SEM), dia: () => 4990 };
  const planes = () => {
    const v = +$("#veces").value, texto = v === 1 ? "1 vez" : v + " veces";
    $("#veces-n").textContent = texto; $("#veces").setAttribute("aria-valuetext", texto + " por semana");
    const mejor = ["mes", "tri", "dia"].sort((a, b) => PLANES[a](v) - PLANES[b](v))[0];
    $$("[data-plan]").forEach(li => {
      const k = li.dataset.plan; li.classList.toggle("conviene", k === mejor);
      li.querySelector("[data-v]").textContent = `${clp(PLANES[k](v))} cada visita${k === mejor ? ". Te conviene" : ""}`;
    });
  };
  $("#veces").addEventListener("input", planes);

  const nav = $("#nav"), alto = () => nav.classList.toggle("fija", scrollY > innerHeight * .85);
  addEventListener("scroll", alto, { passive: true }); alto();
  document.documentElement.classList.add("con-js");
  estado(); clase("box"); planes(); traza();
})();
