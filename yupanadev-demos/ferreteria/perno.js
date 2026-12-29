(()=>{
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)],raiz=document.documentElement;raiz.classList.add('js');
const CLAVE='elperno-lista',clp=n=>'$'+Math.round(n).toLocaleString('es-CL'),norm=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
const items=$$('.item').map(el=>({el,sku:el.dataset.sku,precio:+el.dataset.price,nom:el.querySelector('b').textContent,det:el.querySelector('.det').textContent,sec:el.closest('.grupo').querySelector('h3').textContent})),por=Object.fromEntries(items.map(i=>[i.sku,i]));
let lista={};try{const g=JSON.parse(localStorage.getItem(CLAVE)||'{}');for(const k in g)if(por[k]&&g[k]>0)lista[k]=Math.min(999,Math.floor(g[k]))}catch{}
const guarda=()=>{try{localStorage.setItem(CLAVE,JSON.stringify(lista))}catch{}};
const cambia=(k,d)=>{lista[k]=Math.min(999,(lista[k]||0)+d);if(lista[k]<1)delete lista[k];guarda();pinta()};

function pinta(){
  let t=0,n=0;const ul=$('#lineas');ul.textContent='';
  for(const i of items){const c=lista[i.sku]||0;i.el.querySelector('.cant').hidden=!c;i.el.querySelector('.agrega').hidden=!!c;i.el.querySelector('output').textContent=c;if(!c)continue;
    t+=c*i.precio;n+=c;const li=document.createElement('li'),b=document.createElement('b'),s=document.createElement('span'),d=document.createElement('small'),p=document.createElement('b');
    b.textContent=c;s.textContent=i.nom;d.textContent=i.det;s.append(d);p.textContent=clp(c*i.precio);li.append(b,s,p);ul.append(li)}
  $('#vacia').hidden=n>0;$('#total-f').hidden=$('#vaciar').hidden=$('#flete').hidden=!n;$('#total').textContent=clp(t);
  $('#flete').textContent=t>=50000?'Despacho en la comuna sin costo.':'Te faltan '+clp(50000-t)+' para el despacho sin costo.';
  $('#nav-n').textContent=n?' ('+n+')':'';$('#barra').hidden=!n;$('#barra-n').textContent='Ver mi lista: '+n+(n===1?' producto':' productos');$('#barra-t').textContent=clp(t);
  raiz.classList.toggle('con-lista',n>0);if(n)$('#aviso').textContent='';return{t,n}}
for(const i of items){i.el.querySelector('.agrega').onclick=()=>{cambia(i.sku,1);i.el.querySelector('[data-d="1"]').focus({preventScroll:true})};
  i.el.querySelectorAll('[data-d]').forEach(b=>b.onclick=()=>{cambia(i.sku,+b.dataset.d);if(!lista[i.sku])i.el.querySelector('.agrega').focus({preventScroll:true})})}
$('#vaciar').onclick=()=>{lista={};guarda();pinta();$('#aviso').textContent='Lista vacía.';$('#lista').focus({preventScroll:true})};

let sec='todas';$('#filtros').hidden=false;
function filtra(){const q=norm($('#q').value.trim());let n=0;
  $$('.grupo').forEach(g=>{let v=0;g.querySelectorAll('.item').forEach(e=>{const i=por[e.dataset.sku],ok=(sec==='todas'||g.dataset.cat===sec)&&(!q||q.split(/\s+/).every(w=>norm(i.nom+' '+i.det+' '+i.sec).includes(w)));e.hidden=!ok;v+=ok});g.hidden=!v;n+=v});
  $('#res').textContent=!n?'No lo tenemos en la lista. Escríbelo en “Algo que no encontraste” y lo buscamos por ti.':q||sec!=='todas'?n+(n===1?' producto':' productos'):'';mide()}
$('#q').oninput=filtra;$$('[data-f]').forEach(b=>b.onclick=()=>{sec=b.dataset.f;$$('[data-f]').forEach(x=>x.setAttribute('aria-pressed',x===b));filtra()});
$('#busca').onsubmit=e=>{e.preventDefault();$('#q').value=$('#q0').value;$('[data-f=todas]').click();$('#catalogo').scrollIntoView();$('#cat-t').focus({preventScroll:true})};

$('#boleta').onsubmit=e=>{e.preventDefault();const r=pinta(),nota=$('#nota').value.trim(),nom=$('#nombre').value.trim();
  if(!r.n&&!nota){$('#aviso').textContent='Agrega al menos un producto o escribe lo que buscas.';return}
  let m='Hola'+(nom?', soy '+nom:'')+'. Quiero cotizar:';for(const i of items)if(lista[i.sku])m+='\n- '+lista[i.sku]+' x '+i.nom+' ('+i.det+')';
  if(r.n)m+='\nTotal de referencia: '+clp(r.t);if(nota)m+=(r.n?'\nTambién busco: ':'\n')+nota;
  window.open('https://wa.me/56971717285?text='+encodeURIComponent(m),'_blank','noopener')};

const muro=$('#muro');muro.innerHTML='<i></i>'.repeat(200);let pide;
const OBRA={pintar:m=>{const n=Math.ceil(m*2/35/4);return{sku:'P-402',n,t:n+(n===1?' tineta':' tinetas'),d:'de látex blanco de 4 galones, para dos manos.',l:'Cálculo con 35 m² por galón y por mano. Un muro muy poroso puede pedir más.',c:'#fff'}},
  volcanita:m=>{const n=Math.ceil(m*12/100);return{sku:'F-604',n,t:n+(n===1?' caja':' cajas'),d:'de tornillos para volcanita, de 100 unidades.',l:'Cálculo con 12 tornillos por m², una cara. Si cambia la separación, lo ajustamos al cotizar.',c:'#f7941d'}}};
function calcula(){const m=+$('#m2').value;pide=OBRA[$('[name=obra]:checked').value](m);$('#m2-n').textContent=m;$('#r-n').textContent=pide.t;$('#r-d').textContent=pide.d;$('#r-l').textContent=pide.l;muro.style.setProperty('--c',pide.c);[...muro.children].forEach((x,i)=>x.classList.toggle('si',i<m));$('#r-add').textContent='Agregar a mi lista'}
$('#m2').oninput=calcula;$$('[name=obra]').forEach(x=>x.onchange=calcula);$('#r-add').onclick=()=>{lista[pide.sku]=pide.n;guarda();pinta();$('#r-add').textContent='Listo, quedó en tu lista'};

/* El hilo mide siempre un número entero de vueltas para que calce con la punta */
const perno=$('#perno'),hilo=$('#hilo'),tuerca=$('#tuerca'),quieto=matchMedia('(prefers-reduced-motion:reduce)');
function mide(){const d=perno.clientWidth/2,paso=d*.86067/5;raiz.style.setProperty('--hp',$('.portada').offsetHeight+'px');hilo.style.height=Math.max(1,Math.floor((perno.clientHeight-d*(1.7632+.7868))/paso))*paso+'px'}
let f=-1,pend=0;const gira=()=>{pend=0;$('#nav').classList.toggle('fija',scrollY>innerHeight*.12);if(quieto.matches)return;const k=((Math.floor(scrollY/16)%8)+8)%8;if(k!==f)tuerca.style.setProperty('--f',f=k)};
addEventListener('scroll',()=>{if(!pend)pend=requestAnimationFrame(gira)},{passive:true});new ResizeObserver(mide).observe($('#recorrido'));
new IntersectionObserver(e=>$('#barra').classList.toggle('fuera',e[0].isIntersecting)).observe($('#boleta'));
pinta();calcula();mide();gira();
})();
