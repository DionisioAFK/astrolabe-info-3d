/* Escena ilustrada con profundidad: capas SVG originales que se mueven con el puntero y al desplazarse. */
(function(){
  var NS='http://www.w3.org/2000/svg';
  var hosts=document.querySelectorAll('[data-escena]');
  if(!hosts.length)return;
  var calm=(window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches)||document.documentElement.getAttribute('data-motion')==='off';
  function seed(n){var s=n;return function(){s=(s*9301+49297)%233280;return s/233280}}
  function svg(cls,vb){var e=document.createElementNS(NS,'svg');e.setAttribute('viewBox',vb||'0 0 1600 700');e.setAttribute('preserveAspectRatio','xMidYMax slice');e.setAttribute('aria-hidden','true');e.setAttribute('focusable','false');e.setAttribute('class','es-l '+cls);return e}
  function path(d,cls){var p=document.createElementNS(NS,'path');p.setAttribute('d',d);if(cls)p.setAttribute('class',cls);return p}
  function ridge(r,base,amp,step,cap){var d='M-50 700 L-50 '+base,x=-50,y;while(x<1700){y=base-r()*amp;d+=' L'+x+' '+y.toFixed(0);x+=step*(0.6+r()*0.8)}return d+' L1700 700 Z'}
  function build(host){
    var big=host.getAttribute('data-escena')==='home';
    host.classList.add('es-ok');
    var r=seed(7),layers=[];
    var sky=svg('es-sky');
    sky.innerHTML='<defs><linearGradient id="gs'+(big?'h':'g')+'" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--es-s1)"/><stop offset=".55" stop-color="var(--es-s2)"/><stop offset="1" stop-color="var(--es-s3)"/></linearGradient></defs><rect width="1600" height="700" fill="url(#gs'+(big?'h':'g')+')"/><circle cx="1180" cy="250" r="95" fill="var(--es-sun)" opacity=".95"/><circle cx="1180" cy="250" r="150" fill="var(--es-sun)" opacity=".18"/>';
    for(var i=0;i<40;i++){var c=document.createElementNS(NS,'circle');c.setAttribute('cx',(r()*1600).toFixed(0));c.setAttribute('cy',(r()*320).toFixed(0));c.setAttribute('r',(r()*1.6+.6).toFixed(1));c.setAttribute('fill','#fff');c.setAttribute('class','es-star');sky.appendChild(c)}
    layers.push([sky,.01]);
    var m1=svg('es-m1');m1.appendChild(path(ridge(seed(3),430,170,90),'es-f1'));layers.push([m1,.025]);
    var m2=svg('es-m2');m2.appendChild(path(ridge(seed(11),500,170,70),'es-f2'));
    // picos con nieve
    var sn=seed(5);for(var k=0;k<7;k++){var x=120+k*230+sn()*60,h=120+sn()*70;m2.appendChild(path('M'+(x-70)+' 520 L'+x+' '+(520-h)+' L'+(x+70)+' 520 Z','es-f2'));m2.appendChild(path('M'+(x-22)+' '+(520-h+42)+' L'+x+' '+(520-h)+' L'+(x+22)+' '+(520-h+42)+' L'+(x+8)+' '+(520-h+34)+' L'+x+' '+(520-h+48)+' L'+(x-9)+' '+(520-h+34)+' Z','es-snow'))}
    layers.push([m2,.05]);
    var lake=svg('es-lake');lake.innerHTML='<rect y="520" width="1600" height="180" fill="var(--es-lake)"/><rect x="1060" y="530" width="240" height="6" rx="3" fill="var(--es-sun)" opacity=".5"/><rect x="1100" y="548" width="160" height="5" rx="2.5" fill="var(--es-sun)" opacity=".35"/><rect x="1130" y="565" width="100" height="4" rx="2" fill="var(--es-sun)" opacity=".25"/>';layers.push([lake,.07]);
    var hill=svg('es-h');hill.appendChild(path(ridge(seed(21),600,60,160),'es-f3'));
    var pr=seed(9);for(var t=0;t<26;t++){var tx=pr()*1600,ty=620+pr()*70,th=70+pr()*90;hill.appendChild(path('M'+(tx-th*.28)+' '+ty+' L'+tx+' '+(ty-th)+' L'+(tx+th*.28)+' '+ty+' Z','es-pine'))}
    layers.push([hill,.11]);
    // avión
    var pl=svg('es-plane');pl.innerHTML='<g class="es-air" transform="translate(300 150) rotate(-8)"><path d="M0 0 L60 -8 L82 -30 L92 -30 L80 -6 L120 -4 L130 -14 L138 -14 L132 2 L138 18 L130 18 L120 8 L80 6 L92 30 L82 30 L60 10 Z" fill="#fff" opacity=".95"/></g>';layers.push([pl,.04]);
    layers.forEach(function(L,i){L[0].style.setProperty('--dz',L[1]);host.appendChild(L[0])});
    var cap=host.getAttribute('data-titulo');
    if(cap){var c=document.createElement('div');c.className='es-cap';c.innerHTML='<strong></strong><span></span>';c.firstChild.textContent=cap;c.lastChild.textContent=host.getAttribute('data-sub')||'';host.appendChild(c)}
    return layers.map(function(L){return[L[0],L[1]]});
  }
  hosts.forEach(function(host){
    var L=build(host);
    if(calm)return;
    var px=0,py=0,sc=0,busy=false;
    function draw(){busy=false;L.forEach(function(l){var d=l[1];l[0].style.transform='translate3d('+(px*d*-900).toFixed(1)+'px,'+((py*d*-500)+(sc*d*420)).toFixed(1)+'px,0)'})}
    function ask(){if(!busy){busy=true;requestAnimationFrame(draw)}}
    host.addEventListener('pointermove',function(e){var r=host.getBoundingClientRect();px=(e.clientX-r.left)/r.width-.5;py=(e.clientY-r.top)/r.height-.5;ask()});
    host.addEventListener('pointerleave',function(){px=0;py=0;ask()});
    window.addEventListener('scroll',function(){var r=host.getBoundingClientRect(),h=window.innerHeight;sc=Math.max(-1,Math.min(1,(r.top+r.height/2-h/2)/h))*-1;ask()},{passive:true});
    ask();
  });
})();
