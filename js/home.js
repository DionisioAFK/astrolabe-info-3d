(function(){
var $=function(s){return document.querySelector(s)},$$=function(s){return [].slice.call(document.querySelectorAll(s))};
var rm=matchMedia('(prefers-reduced-motion:reduce)').matches;
try{$('#hoy').textContent=new Date().toLocaleDateString('es',{weekday:'long',day:'numeric',month:'long',year:'numeric'})}catch(e){}
var names={emigrar:'quieres emigrar a Canadá',trabajo:'tienes o buscas empleo allá',vivo:'ya vives en Canadá o Quebec',dinero:'te preocupan el arriendo y los costos'};
$$('.sit button').forEach(function(b){b.addEventListener('click',function(){
  var on=b.getAttribute('aria-pressed')==='true',s=on?'':b.dataset.s;
  $$('.sit button').forEach(function(x){x.setAttribute('aria-pressed',String(x===b&&!on))});
  $$('.item').forEach(function(it){it.classList.toggle('off',!!s&&it.dataset.for.indexOf(s)<0)});
  $('#sres').textContent=s?'Resaltamos lo que importa si '+names[s]+'. Lo demás sigue disponible.':'';
})});
$$('.seg button').forEach(function(b){b.addEventListener('click',function(){
  $$('.seg button').forEach(function(x){x.setAttribute('aria-pressed',String(x===b))});
  $('#n').textContent=b.dataset.v;$('#m').style.width=(b.dataset.v/150*100)+'%';
})});

/* franja de novedades: lee novedades.json; si falla, queda el texto de respaldo */
var news=$('#news'),ntxt=$('#ntxt'),nlab=$('#nlab'),nctl=$('#nctl'),items=[],cur=0,timer;
try{if(sessionStorage.getItem('astrolabe-news-off')==='1')news.hidden=true}catch(e){}
function esc(t){var d=document.createElement('div');d.textContent=t;return d.innerHTML}
function show(i,anim){
  if(!items.length)return;cur=(i+items.length)%items.length;var it=items[cur];
  nlab.textContent=it.etiqueta||'Novedad';ntxt.href=it.url;
  ntxt.innerHTML=esc(it.titulo)+' <svg class="i" aria-hidden="true"><use href="icons.svg#arrow-right"/></svg>';
  if(anim&&!rm){ntxt.classList.remove('sw');void ntxt.offsetWidth;ntxt.classList.add('sw')}
}
function auto(){clearInterval(timer);if(rm||items.length<2)return;timer=setInterval(function(){show(cur+1,true)},7000)}
if(window.fetch){fetch('novedades.json',{cache:'no-cache'}).then(function(r){return r.ok?r.json():Promise.reject()}).then(function(d){
  items=(d.items||[]).filter(function(x){return x&&x.titulo&&x.url});if(!items.length)return;
  show(0);if(items.length>1){nctl.hidden=false}else{nctl.hidden=false;$('#nprev').hidden=$('#nnext').hidden=true}
  auto()}).catch(function(){nctl.hidden=false;$('#nprev').hidden=$('#nnext').hidden=true})}
$('#nprev').addEventListener('click',function(){show(cur-1,true);auto()});
$('#nnext').addEventListener('click',function(){show(cur+1,true);auto()});
$('#nclose').addEventListener('click',function(){news.hidden=true;clearInterval(timer);try{sessionStorage.setItem('astrolabe-news-off','1')}catch(e){}});
news.addEventListener('mouseenter',function(){clearInterval(timer)});news.addEventListener('mouseleave',auto);

/* sección activa en la navegación */
var links=$$('.sections a[href^="#"]'),lock=0,tick=false;
function setOn(l){links.forEach(function(x){x.classList.toggle('on',x===l)})}
function update(){tick=false;if(Date.now()<lock)return;
  if(scrollY<260){setOn(links[0]);return}
  var hit=[];for(var i=1;i<links.length;i++){var t=document.getElementById(links[i].getAttribute('href').slice(1));
    if(t){var r=t.getBoundingClientRect();if(r.top<=innerHeight*.22&&r.bottom>innerHeight*.12)hit.push(links[i])}}
  var cur=links.filter(function(x){return x.classList.contains('on')})[0];
  setOn(hit.indexOf(cur)>-1?cur:(hit[0]||null))}
function queue(){if(!tick){tick=true;requestAnimationFrame(update)}}
addEventListener('scroll',queue,{passive:true});addEventListener('resize',queue);
links.forEach(function(l){l.addEventListener('click',function(){lock=Date.now()+1400;setOn(l);setTimeout(update,1500)})});
update();
if('IntersectionObserver' in window){
  /* revelado al hacer scroll */
  var rvs=$$('.tile,.lead,.latest .item,.demo,#aprende,#glosario');rvs.forEach(function(el,i){el.classList.add('rv');el.style.transitionDelay=(i%4)*60+'ms'});
  var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}})},{threshold:.08});
  rvs.forEach(function(el){io.observe(el)});
}
$$('.tile').forEach(function(t){t.addEventListener('pointermove',function(e){var r=t.getBoundingClientRect();t.style.setProperty('--mx',(e.clientX-r.left)+'px');t.style.setProperty('--my',(e.clientY-r.top)+'px')})});
var bar=$('#bar');
addEventListener('scroll',function(){var m=document.documentElement.scrollHeight-innerHeight;bar.style.transform='scaleX('+(m>0?scrollY/m:0)+')'},{passive:true});
})();
