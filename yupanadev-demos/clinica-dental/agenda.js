(() => {
  const WA = "56971717285";
  const T = [
    {id:"eval", name:"Evaluación y limpieza", dur:45, price:25000, desc:"Revisión completa, destartraje, pulido y plan de tratamiento por escrito.", pros:["rojas","fuentes","soto"], img:"brush"},
    {id:"urg", name:"Urgencia dental", dur:30, price:30000, desc:"Dolor, infección o pieza rota. Tomas la primera hora de urgencia libre.", pros:["rojas","soto"], img:"eval"},
    {id:"orto", name:"Ortodoncia", dur:30, price:15000, desc:"Evaluación para brackets o alineadores transparentes, con presupuesto en cuotas.", pros:["fuentes"], img:"smile"},
    {id:"blanq", name:"Blanqueamiento", dur:60, price:180000, desc:"Una sesión en clínica con gel profesional y protección de encías.", pros:["rojas"], img:"smile"},
    {id:"ninos", name:"Odontopediatría", dur:30, price:20000, desc:"Primera visita de adaptación gratis, sellantes y flúor para niños desde 3 años.", pros:["rojas"], img:"kids"},
    {id:"impl", name:"Implantes", dur:45, price:20000, desc:"Evaluación con revisión de radiografía y presupuesto completo.", pros:["soto"], img:"tools"}
  ];
  const P = {
    rojas:{name:"Dra. Camila Rojas", role:"Odontología general y niños", days:[1,2,3,4,5,6], hue:"#0a7f73"},
    fuentes:{name:"Dr. Matías Fuentes", role:"Ortodoncia", days:[2,4,6], hue:"#b8402a"},
    soto:{name:"Dra. Valentina Soto", role:"Endodoncia e implantes", days:[1,3,5], hue:"#3b5b8c"}
  };
  const DAYN=["dom","lun","mar","mié","jue","vie","sáb"], MON=["enero","febrero","marzo","abril","mayo","junio","julio","agosto","septiembre","octubre","noviembre","diciembre"];
  const $=id=>document.getElementById(id), clp=n=>"$"+n.toLocaleString("es-CL");
  const store={get(){try{return JSON.parse(localStorage.getItem("marea-citas")||"[]")}catch(e){return[]}},set(v){try{localStorage.setItem("marea-citas",JSON.stringify(v))}catch(e){}}};
  const state={t:"eval",p:"any",day:null,slot:null,pro:null};
  const reduce=matchMedia("(prefers-reduced-motion: reduce)").matches;

  function hash(s){let h=2166136261;for(const c of s){h^=c.charCodeAt(0);h=Math.imul(h,16777619)}return h>>>0}
  const iso=d=>d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");
  function daysAhead(){const o=[],d=new Date();d.setHours(0,0,0,0);for(let i=0;o.length<14;i++){const x=new Date(d);x.setDate(d.getDate()+i);if(x.getDay()!==0&&!["1-1","1-5","18-9","19-9","25-12"].includes(x.getDate()+"-"+(x.getMonth()+1)))o.push(x)}return o}
  const tr=()=>T.find(x=>x.id===state.t);
  const prosFor=()=>state.p==="any"?tr().pros:[state.p];
  function slotsFor(date,proId,tid=state.t){
    const dow=date.getDay();if(!P[proId].days.includes(dow))return[];
    const end=dow===6?13*60:19*60,dur=T.find(x=>x.id===tid).dur,now=new Date(),booked=store.get(),out=[];
    for(let m=9*60;m+dur<=end;m+=30){
      if(m>=13*60+30&&m<14*60+30)continue;
      const hh=String(Math.floor(m/60)).padStart(2,"0")+":"+String(m%60).padStart(2,"0");
      let taken=hash(iso(date)+hh+proId)%100<38;
      if(tid==="urg"&&(hh==="09:00"||hh==="15:00"))taken=false;
      if(booked.some(b=>b.date===iso(date)&&b.time===hh&&b.pro===proId))taken=true;
      const dt=new Date(date);dt.setHours(Math.floor(m/60),m%60);if(dt<new Date(now.getTime()+3600000))taken=true;
      out.push({time:hh,pro:proId,taken});
    }return out}
  function merged(date){const map=new Map();for(const p of prosFor())for(const s of slotsFor(date,p)){const c=map.get(s.time);if(!c||(c.taken&&!s.taken))map.set(s.time,s)}return[...map.values()].sort((a,b)=>a.time.localeCompare(b.time))}
  function chip(html,pressed,fn){const b=document.createElement("button");b.type="button";b.className="chip-b";b.setAttribute("aria-pressed",pressed);b.innerHTML=html;b.onclick=fn;return b}

  function renderT(){const box=$("tChips");box.replaceChildren();T.forEach(t=>box.append(chip(`${t.name}<small>${t.dur} min</small>`,state.t===t.id,()=>{state.t=t.id;if(state.p!=="any"&&!t.pros.includes(state.p))state.p="any";state.slot=null;render()})))}
  function renderP(){const box=$("pChips");box.replaceChildren();box.append(chip("Primera hora disponible",state.p==="any",()=>{state.p="any";state.slot=null;render()}));tr().pros.forEach(id=>box.append(chip(P[id].name,state.p===id,()=>{state.p=id;state.slot=null;render()})))}
  function renderDays(){
    const box=$("days");box.replaceChildren();const list=daysAhead();
    if(!state.day||!list.some(d=>iso(d)===state.day)){const f=list.find(d=>merged(d).some(s=>!s.taken));state.day=iso(f||list[0])}
    list.forEach(d=>{const free=merged(d).filter(s=>!s.taken).length;const b=document.createElement("button");b.type="button";b.className="day";b.disabled=!free;b.setAttribute("aria-pressed",iso(d)===state.day);b.setAttribute("aria-label",`${DAYN[d.getDay()]} ${d.getDate()} de ${MON[d.getMonth()]}, ${free} horas libres`);b.innerHTML=`${DAYN[d.getDay()]}<b>${d.getDate()}</b><span>${free?free+" libres":"lleno"}</span>`;b.onclick=()=>{state.day=iso(d);state.slot=null;render()};box.append(b)});
    const s=list.find(d=>iso(d)===state.day);$("monthLbl").textContent=s?"· "+MON[s.getMonth()]:"";
  }
  function renderSlots(){const box=$("slots");box.replaceChildren();const d=daysAhead().find(x=>iso(x)===state.day),s=d?merged(d):[];
    if(!s.length){box.innerHTML='<p class="muted">No hay atención ese día para este tratamiento.</p>';return}
    s.forEach(x=>{const b=document.createElement("button");b.type="button";b.className="slot";b.textContent=x.time;b.disabled=x.taken;b.setAttribute("aria-label",x.time+(x.taken?", ocupada":", libre con "+P[x.pro].name));b.setAttribute("aria-pressed",state.slot===x.time);b.onclick=()=>{state.slot=x.time;state.pro=x.pro;render()};box.append(b)})}
  function setTk(id,txt){const el=$(id);if(el.textContent===txt)return;el.textContent=txt;el.classList.toggle("empty",!txt||txt.startsWith("Elige"));el.classList.remove("fill");void el.offsetWidth;el.classList.add("fill")}
  function renderTicket(){
    const t=tr();setTk("tkT",t.name);
    setTk("tkP",state.slot?P[state.pro].name:(state.p==="any"?"Elige una hora":P[state.p].name));
    if(state.slot){const d=new Date(state.day+"T12:00");setTk("tkD",`${DAYN[d.getDay()]} ${d.getDate()} de ${MON[d.getMonth()]}, ${state.slot}`)}else setTk("tkD","Elige día y hora");
    $("tkV").textContent=clp(t.price);$("go").disabled=!state.slot;$("go").textContent=state.slot?"Confirmar hora":"Elige una hora para confirmar";
    $("st1").classList.add("ok");$("st2").classList.add("ok");$("st3").classList.toggle("ok",!!state.slot);
  }
  // Portada: las próximas horas libres de verdad, una por profesional y día, listas para tocar
  function renderNext(){
    const out=[];
    for(const d of daysAhead()){for(const id of Object.keys(P)){const f=slotsFor(d,id,"eval").find(s=>!s.taken);if(f&&!out.some(o=>o.pro===id))out.push({d,...f})}if(out.length===3)break}
    const hoy=iso(new Date()),man=iso(new Date(Date.now()+864e5)),box=$("horas");box.replaceChildren();
    out.sort((a,b)=>(iso(a.d)+a.time).localeCompare(iso(b.d)+b.time)).forEach(o=>{const k=iso(o.d),dia=k===hoy?"Hoy":k===man?"Mañana":DAYN[o.d.getDay()].replace(/^./,c=>c.toUpperCase())+" "+o.d.getDate(),b=document.createElement("button");
      b.type="button";b.className="hora";b.innerHTML=`<span>${dia}</span><b>${o.time}</b><small>${P[o.pro].name.replace(/ \S+ /," ")}</small>`;
      b.onclick=()=>{Object.assign(state,{t:"eval",p:o.pro,day:k,slot:o.time,pro:o.pro});render();$("reserva").scrollIntoView({behavior:reduce?"auto":"smooth"});$("nombre").focus({preventScroll:true});toast(`${dia} a las ${o.time}. Completa tus datos para confirmar.`)};box.append(b)});
    $("proximas").hidden=!out.length;
  }
  function renderMine(){const list=store.get().filter(b=>new Date(b.date+"T"+b.time)>new Date());$("mine").hidden=!list.length;const ul=$("mineList");ul.replaceChildren();
    list.forEach(b=>{const li=document.createElement("li"),d=new Date(b.date+"T12:00");li.innerHTML=`<span><b>${b.code}</b> · ${b.tname}, ${DAYN[d.getDay()]} ${d.getDate()} a las ${b.time}</span>`;const x=document.createElement("button");x.className="link";x.type="button";x.textContent="Cancelar";x.onclick=()=>{store.set(store.get().filter(y=>y.code!==b.code));toast("Hora "+b.code+" cancelada");render()};li.append(x);ul.append(li)})}
  function render(){renderT();renderP();renderDays();renderSlots();renderTicket();renderMine();renderNext()}
  function toast(m){const t=$("toast");t.textContent=m;t.hidden=false;clearTimeout(toast.h);toast.h=setTimeout(()=>t.hidden=true,2600)}

  $("form").addEventListener("submit",e=>{
    e.preventDefault();const nombre=$("nombre").value.trim(),fono=$("fono").value.replace(/[^\d+]/g,"");let bad=false;
    $("e-nombre").textContent=nombre.split(/\s+/).length<2?(bad=true,"Escribe tu nombre y apellido."):"";
    $("e-fono").textContent=/^(\+?56)?9\d{8}$/.test(fono)?"":(bad=true,"Usa un celular chileno, por ejemplo +56 9 1234 5678.");
    $("e-ok").textContent=$("ok").checked?"":(bad=true,"Necesitamos tu autorización para agendar.");
    if(bad){(document.querySelector(".err:not(:empty)")?.previousElementSibling||$("ok")).focus();return}
    if(!state.slot)return;
    const t=tr(),code="MR-"+(1000+hash(state.day+state.slot+nombre)%9000),d=new Date(state.day+"T12:00");
    store.set([...store.get(),{code,date:state.day,time:state.slot,pro:state.pro,tname:t.name}]);
    const msg=`Hola Marea Dental, reservé una hora:\n${t.name} con ${P[state.pro].name}\n${DAYN[d.getDay()]} ${d.getDate()} de ${MON[d.getMonth()]} a las ${state.slot}\nCódigo ${code}\nNombre: ${nombre}\nPrevisión: ${$("prevision").value}${$("nota").value?"\nNota: "+$("nota").value:""}`;
    $("flow").hidden=true;const done=$("done");done.hidden=false;
    done.innerHTML=`<b class="listo">Tu hora quedó anotada</b><span class="code">${code}</span><p>${t.name} con ${P[state.pro].name}<br><b>${DAYN[d.getDay()]} ${d.getDate()} de ${MON[d.getMonth()]}, ${state.slot}</b></p><p class="muted">Envía el mensaje para que la clínica la confirme. Te recordamos el día antes.</p><div class="ctas"><a class="btn" target="_blank" rel="noopener" href="https://wa.me/${WA}?text=${encodeURIComponent(msg)}">Enviar por WhatsApp</a><button class="btn line" type="button" id="again">Reservar otra hora</button></div>`;
    $("again").onclick=()=>{$("flow").hidden=false;done.hidden=true;state.slot=null;$("form").reset();render()};
    toast("Hora "+code+" guardada");render();
  });
  $("urgBtn").addEventListener("click",()=>{state.t="urg";state.p="any";state.slot=null;state.day=null;render()});

  // Momento 1: lista de tratamientos que cambia la foto
  const imgs=[...document.querySelectorAll("#stage img")];
  function showStage(t){imgs.forEach(i=>i.classList.toggle("on",i.dataset.k===t.img));$("stageTag").textContent=t.name}
  $("tlist").innerHTML=T.map((t,i)=>`<li><button class="trow" type="button" aria-expanded="${i===0}" aria-controls="td-${t.id}" data-t="${t.id}"><span class="tn">${t.name}</span><span class="pr">desde ${clp(t.price)}</span></button><div class="td" id="td-${t.id}"><p>${t.desc} <a class="u" href="#reserva" data-book="${t.id}" style="color:var(--accent);font-weight:600">Reservar</a></p></div></li>`).join("");
  document.querySelectorAll(".trow").forEach(b=>{const t=T.find(x=>x.id===b.dataset.t);
    const open=()=>{document.querySelectorAll(".trow").forEach(x=>x.setAttribute("aria-expanded",x===b));showStage(t)};
    b.addEventListener("click",open);
    b.addEventListener("mouseenter",()=>{if(matchMedia("(hover:hover)").matches)open()});b.addEventListener("focus",open)});

  document.querySelectorAll("[data-book]").forEach(a=>a.addEventListener("click",()=>{state.t=a.dataset.book;state.p="any";state.slot=null;state.day=null;render()}));
  // Momento 2: frase que se ilumina con el scroll, solo dentro de su sección
  const say=$("say");say.innerHTML=say.textContent.split(" ").map(w=>`<span class="w${/^Sin$/.test(w)?" ac":""}">${w}</span>`).join(" ");
  const words=[...say.querySelectorAll(".w")];
  function lightUp(){const r=say.getBoundingClientRect(),vh=innerHeight,p=Math.min(1,Math.max(0,(vh*.85-r.top)/(r.height+vh*.35)));const n=Math.round(p*words.length);words.forEach((w,i)=>w.classList.toggle("on",i<n))}
  if(reduce)words.forEach(w=>w.classList.add("on"));else{addEventListener("scroll",lightUp,{passive:true});lightUp()}

  // Equipo
  $("pros").innerHTML=Object.entries(P).map(([k,p])=>{const ini=p.name.replace(/^Dra?\.\s/,"").split(" ").map(w=>w[0]).join("");return `<li><span class="av" style="background:${p.hue}">${ini}</span><span><b>${p.name}</b><span>${p.role} · ${p.days.map(d=>DAYN[d]).join(", ")}</span></span><a class="u" href="#reserva" data-pro="${k}">Reservar</a></li>`}).join("");
  document.querySelectorAll("[data-pro]").forEach(a=>a.addEventListener("click",()=>{const k=a.dataset.pro;state.p=k;if(!tr().pros.includes(k))state.t=T.find(t=>t.pros.includes(k)).id;state.slot=null;state.day=null;render()}));

  // Nav y barra móvil
  const nav=$("nav"),mbar=$("mbar"),res=$("reserva");
  function onScroll(){nav.classList.toggle("scrolled",scrollY>8);const r=res.getBoundingClientRect();mbar.classList.toggle("show",scrollY>innerHeight*.6&&!(r.top<innerHeight&&r.bottom>0))}
  addEventListener("scroll",onScroll,{passive:true});onScroll();

  // Dirección: copiar funciona de verdad; el mapa se conecta con la dirección real del cliente
  $("copiar").addEventListener("click",async()=>{const t=$("dir").textContent;try{await navigator.clipboard.writeText(t);toast("Dirección copiada")}catch(e){getSelection().selectAllChildren($("dir"));toast("Dirección seleccionada, cópiala")}});
  render();
})();
