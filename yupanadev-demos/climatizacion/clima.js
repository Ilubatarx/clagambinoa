(()=>{
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)],clp=n=>'$'+Math.round(n).toLocaleString('es-CL'),mil=n=>n.toLocaleString('es-CL'),val=n=>$('[name='+n+']:checked').value;
const quieto=matchMedia('(prefers-reduced-motion:reduce)').matches;

/* Portada: la temperatura mezcla las dos imágenes y mueve las cintas del equipo */
const pieza=$('#pieza'),img=$('#calor'),cv=$('#cintas'),cx=cv.getContext('2d');let meta=22,t=quieto?22:31,tocado=false;
const fresco=()=>Math.min(1,Math.max(0,(30-t)/7));
function muestra(){$('#grados').textContent=Math.round(t)+'°';pieza.style.setProperty('--f',fresco())}
let W=0,H=0,ESC=1;function talla(){ESC=Math.min(2,devicePixelRatio||1);W=pieza.clientWidth;H=pieza.clientHeight;cv.width=W*ESC;cv.height=H*ESC;dibuja(performance.now())}
/* Punto de la foto (0 a 1) llevado a la pantalla, siguiendo el recorte de object-fit */
function punto(u,v){const nw=img.naturalWidth||1920,nh=img.naturalHeight||1080,k=Math.max(W/nw,H/nh),p=getComputedStyle(img).objectPosition.split(' ').map(parseFloat);return[(W-nw*k)*p[0]/100+u*nw*k,(H-nh*k)*p[1]/100+v*nh*k,nw*k]}
function dibuja(ms){
  cx.setTransform(ESC,0,0,ESC,0,0);cx.clearRect(0,0,W,H);if(!img.naturalWidth)return;
  const alto=img.naturalHeight>img.naturalWidth,A=alto?[.33,.68,.2905]:[.652,.779,.2915],[x0,y0,an]=punto(A[0],A[2]),[x1]=punto(A[1],A[2]),f=fresco(),largo=an*(alto?.17:.062),s=ms/1000;
  for(let i=0;i<5;i++){const x=x0+(x1-x0)*i/4;let a=1.5708-f*.62,px=x,py=y0;const N=16,P=[[px,py]];
    for(let j=1;j<=N;j++){const q=j/N;a=1.5708-f*(.95-.5*q)+f*Math.sin(s*7.5-j*.62+i*1.3)*(.12+.5*q)+(1-f)*Math.sin(s*1.1+i)*.02;px+=Math.cos(a)*largo/N*(.35+.65*(1-f));py+=Math.sin(a)*largo/N;P.push([px,py])}
    const g=an*(alto?.0062:.0024);cx.lineWidth=g;cx.lineCap='butt';cx.lineJoin='round';
    cx.strokeStyle='rgba(40,30,15,.22)';cx.beginPath();P.forEach(([a,b],j)=>cx[j?'lineTo':'moveTo'](a+g*(1+j*.22),b+g*(.6+j*.1)));cx.stroke();
    cx.strokeStyle=f>.5?'#2e6b4c':'#2a5238';cx.beginPath();P.forEach(([a,b],j)=>cx[j?'lineTo':'moveTo'](a,b));cx.stroke()}
}
let ve=true,ant=0,cuadro=0;const inicio=performance.now()+1100;
function paso(ms){cuadro=0;const d=Math.min(.05,(ms-ant)/1000);ant=ms;if(tocado||ms>inicio){const k=tocado?9:3.1;t=Math.abs(meta-t)<.04?meta:t+Math.sign(meta-t)*Math.min(Math.abs(meta-t),k*d)}muestra();dibuja(ms);if(ve&&!document.hidden)cuadro=requestAnimationFrame(paso)}
const anda=()=>{if(!quieto&&!cuadro&&ve&&!document.hidden){ant=performance.now();cuadro=requestAnimationFrame(paso)}};
new IntersectionObserver(e=>{ve=e[0].isIntersecting;anda()}).observe(pieza);document.addEventListener('visibilitychange',anda);new ResizeObserver(talla).observe(pieza);img.addEventListener('load',talla);
$('#control').hidden=false;$('#control').onclick=e=>{const b=e.target.closest('[data-t]');if(!b)return;if(!tocado){tocado=true;meta=Math.round(t)}meta=Math.min(33,Math.max(17,meta+ +b.dataset.t));$('#grados').setAttribute('aria-live','polite');if(quieto){t=meta;muestra();dibuja(0)}else anda()};
muestra();talla();

/* Cotizador */
const TAM=[[9000,289990,119990],[12000,339990,119990],[18000,489990,149990],[24000,599990,149990]],EXTRA={dormitorio:0,living:.1,oficina:.15,local:.25};let calc,usa=false;
function cotiza(){const m=+$('#m2').value,p=+val('per'),btu=m*600*(1+EXTRA[val('amb')])*(val('sol')==='si'?1.1:1)+Math.max(0,p-2)*600,e=TAM.find(x=>x[0]>=btu-.01);
  calc={m,btu:e?mil(e[0]):'más de 24.000',total:e?e[1]+e[2]:0};$('#m2-n').textContent=m+' m²';$('#r-btu').textContent=e?calc.btu:'+24.000';$('#r-eq').textContent=e?clp(e[1]):'A cotizar';$('#r-in').textContent=e?clp(e[2]):'A cotizar';$('#r-to').textContent=e?clp(calc.total):'En la visita';plano(m,e?e[0]:30000,val('sol')==='si',p);nota()}
/* Pieza en perspectiva isométrica, a escala: 1 m = k */
function plano(m,btu,sol,per){const L=Math.sqrt(m*1.25),A=m/L,h=2.4,k=Math.min(68,470/((L+A)*.866)),X=(x,y,z)=>[((x-L/2)-(y-A/2))*.866*k,((x-L/2)+(y-A/2))*.5*k-z*k+h*k*.42],P=(...v)=>v.map(q=>X(...q).map(n=>n.toFixed(1)).join()).join(' '),G=(v,f,x='')=>`<polygon points="${P(...v)}" fill="${f}" ${x}/>`;
  let s=G([[0,0,0],[L,0,0],[L,A,0],[0,A,0]],'#c9b596');for(let y=1;y<A;y++)s+=`<path d="M${P([0,y,0])}L${P([L,y,0])}" stroke="#22261f" stroke-opacity=".13"/>`;for(let x=1;x<L;x++)s+=`<path d="M${P([x,0,0])}L${P([x,A,0])}" stroke="#22261f" stroke-opacity=".13"/>`;
  s+=G([[0,0,0],[L,0,0],[L,0,h],[0,0,h]],'#f7f3ec')+G([[0,0,0],[0,A,0],[0,A,h],[0,0,h]],'#e9e1d4');
  const v0=A*.24,v1=A*.76;s+=G([[0,v0,.8],[0,v1,.8],[0,v1,2],[0,v0,2]],sol?'#f5b45c':'#b9cdd0','stroke="#22261f" stroke-width="2"')+`<path d="M${P([0,(v0+v1)/2,.8])}L${P([0,(v0+v1)/2,2])}" stroke="#22261f" stroke-width="2"/>`;
  if(sol)s+=G([[.35,v0+.25,0],[.35,v1+.25>A?A:v1+.25,0],[Math.min(L,1.9),Math.min(A,v1+.6),0],[Math.min(L,1.9),v0+.6,0]],'#f5b45c','fill-opacity=".75"');
  const w=Math.min(L*.8,.7+btu/40000),c=L*.56,a=c-w/2,b=c+w/2,z=1.95;
  /* Manto de aire: sale del equipo, cae y se abre sobre el piso */
  const al=Math.min(A*.9,3.3),curva=q=>{const x0=a+w*q,x1=x0+(q-.5)*Math.min(1.1,L*.22);return[[x0,.2,z],[x0,.2+al*.55,z-.05],[x1,.2+al*.72,.12],[x1,al,.02]]},C=v=>`${P(v[0])}C${P(v[1])} ${P(v[2])} ${P(v[3])}`,i0=curva(0),i1=curva(1);
  s+=`<path d="M${C(i0)}L${P(i1[3])}C${P(i1[2])} ${P(i1[1])} ${P(i1[0])}Z" fill="#2e5b44" fill-opacity=".2"/>`;for(let i=0;i<6;i++)s+=`<path d="M${C(curva(i/5))}" fill="none" stroke="#2e5b44" stroke-width="2" stroke-linecap="round" stroke-dasharray="${26+i%3*8} 9"/>`;
  s+=G([[a,.22,z],[b,.22,z],[b,.22,z+.3],[a,.22,z+.3]],'#fff','stroke="#22261f" stroke-width="2"')+G([[a,0,z+.3],[b,0,z+.3],[b,.22,z+.3],[a,.22,z+.3]],'#fff','stroke="#22261f" stroke-width="2"')+G([[b,0,z],[b,.22,z],[b,.22,z+.3],[b,0,z+.3]],'#e2d9cb','stroke="#22261f" stroke-width="2"');
  const mt=n=>n.toFixed(1).replace('.',','),[lx,ly]=X(L/2,A,0),[ax,ay]=X(L,A/2,0);s+=`<text x="${lx-14}" y="${ly+26}" text-anchor="end">${mt(L)} m</text><text x="${ax+14}" y="${ay+26}">${mt(A)} m</text>`;
  const e=$('#plano');e.innerHTML=s;e.setAttribute('aria-label',`Dibujo a escala de una pieza de ${mt(L)} por ${mt(A)} metros con el equipo en el muro`)}
$('#calc').oninput=cotiza;$('#calc').onsubmit=e=>e.preventDefault();$('#usar').onclick=()=>{usa=true;$('[name=serv]').checked=true;nota()};

/* Visita: próximos seis días hábiles, sin domingos ni feriados fijos */
const FER=['1-1','1-5','21-5','16-7','15-8','18-9','19-9','1-11','8-12','25-12'],dias=[];for(let d=new Date(),i=0;dias.length<6&&i<20;i++){d=new Date(d.getFullYear(),d.getMonth(),d.getDate()+1);if(d.getDay()&&!FER.includes(d.getDate()+'-'+(d.getMonth()+1)))dias.push(d)}
$('#dias').innerHTML=dias.map((d,i)=>`<label><input type="radio" name="dia" value="${d.toLocaleDateString('es-CL',{weekday:'long',day:'numeric',month:'long'}).replace(',','')}" data-sab="${d.getDay()===6?1:''}"${i?'':' checked'}><span>${d.toLocaleDateString('es-CL',{weekday:'short'}).replace('.','')}<b>${d.getDate()}</b></span></label>`).join('');
function nota(){const sab=!!$('[name=dia]:checked').dataset.sab,tarde=$('[name=hora][value="en la tarde"]');tarde.disabled=sab;if(sab&&tarde.checked)$('[name=hora]').checked=true;
  $('#nota').textContent=usa&&val('serv')==='instalación split'?`Incluye tu cálculo: ${calc.m} m², equipo de ${calc.btu} BTU${calc.total?', total estimado '+clp(calc.total):''}.`:sab?'Los sábados atendemos hasta las 14:00.':''}
$('#agenda').hidden=false;$('#agenda').onchange=nota;
$('#agenda').onsubmit=e=>{e.preventDefault();const n=$('#nombre').value.trim(),c=$('#comuna').value.trim();let m='Hola'+(n?', soy '+n:'')+'. Quiero agendar una visita técnica para '+val('serv')+(c?' en '+c:'')+', el '+val('dia')+' '+val('hora')+'.';
  if(usa&&val('serv')==='instalación split')m+=`\nMi cálculo: ${calc.m} m², equipo de ${calc.btu} BTU${calc.total?', total estimado '+clp(calc.total):''}.`;window.open('https://wa.me/56971717285?text='+encodeURIComponent(m),'_blank','noopener')};
cotiza();
})();
