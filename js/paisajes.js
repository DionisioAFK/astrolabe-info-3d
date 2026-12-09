/* Mini paisajes de fondo para tarjetas y botones. Cada tema dibuja una escena que tiene que ver con lo que dice el texto. */
(function(){
  var els=document.querySelectorAll('[data-paisaje]');var secs=document.querySelectorAll('[data-fondo]');
  var NS='http://www.w3.org/2000/svg';
  var VIDA={inmig:'montes',datos1:'montes',datos2:'montes',datos3:'dunas',quebec:'ciudad',dinero:'casas',ayuda:'faro',noche:'noche',dunas:'dunas'};
  function rnd(n){var s=n;return function(){s=(s*9301+49297)%233280;return s/233280}}
  function h(tag,a,p){var e=document.createElementNS(NS,tag);for(var k in a)e.setAttribute(k,a[k]);if(p)p.appendChild(e);return e}
  function ridge(r,base,amp,step){var d='M-10 200 L-10 '+base,x=-10;while(x<420){d+=' L'+x+' '+(base-r()*amp).toFixed(0);x+=step*(0.7+r()*0.7)}return d+' L420 200 Z'}
  function dibujar(el,seedN){
    var tema=el.getAttribute('data-paisaje'),tipo=VIDA[tema]||'montes',r=rnd(seedN*13+5);
    var s=h('svg',{viewBox:'0 0 400 200',preserveAspectRatio:'xMidYMax slice','aria-hidden':'true',focusable:'false','class':'pz'});
    var id='pz'+seedN;
    var defs=h('defs',{},s),g=h('linearGradient',{id:id,x1:0,y1:0,x2:0,y2:1},defs);
    h('stop',{offset:0,'stop-color':'var(--p1)'},g);h('stop',{offset:1,'stop-color':'var(--p2)'},g);
    h('rect',{width:400,height:200,fill:'url(#'+id+')'},s);
    var L1=h('g',{'class':'pl l1'},s),L2=h('g',{'class':'pl l2'},s),L3=h('g',{'class':'pl l3'},s);
    if(tipo==='montes'){
      h('circle',{cx:300+r()*40,cy:60,r:22,fill:'var(--pa)',opacity:.9},L1);
      h('path',{d:ridge(r,120,60,50),fill:'var(--p3)'},L1);
      h('path',{d:ridge(r,150,50,40),fill:'var(--p4)'},L2);
      for(var i=0;i<4;i++){var x=40+i*95+r()*30,hh=40+r()*26;h('path',{d:'M'+(x-22)+' 150 L'+x+' '+(150-hh)+' L'+(x+22)+' 150Z',fill:'var(--p4)'},L2);h('path',{d:'M'+(x-8)+' '+(150-hh+16)+' L'+x+' '+(150-hh)+' L'+(x+8)+' '+(150-hh+16)+'Z',fill:'#fff',opacity:.85},L2)}
      h('path',{d:ridge(r,178,18,60),fill:'var(--p5)'},L3);
      if(tema==='inmig'){var pl=h('g',{'class':'avion',transform:'translate(60 40) rotate(-6)'},L1);h('path',{d:'M0 0 L18 -2 L24 -9 L28 -9 L24 -1 L36 -1 L39 -4 L42 -4 L40 1 L42 6 L39 6 L36 2 L24 2 L28 9 L24 9 L18 3Z',fill:'#fff'},pl)}
    }else if(tipo==='ciudad'){
      h('circle',{cx:320,cy:55,r:20,fill:'var(--pa)',opacity:.85},L1);
      h('path',{d:ridge(r,150,22,70),fill:'var(--p3)'},L1);
      var x=0;while(x<400){var w=18+r()*22,hh=40+r()*70;h('rect',{x:x,y:170-hh,width:w,height:hh+30,fill:'var(--p4)'},L2);for(var k=0;k<3;k++){if(r()>.45)h('rect',{x:x+4+k*(w/3.2),y:170-hh+8+r()*hh*.6,width:3,height:4,fill:'var(--pa)',opacity:.8},L2)}x+=w+2+r()*5}
      h('rect',{x:222,y:48,width:6,height:122,fill:'var(--p5)'},L2);h('rect',{x:215,y:70,width:20,height:6,fill:'var(--p5)'},L2);
      h('path',{d:ridge(r,185,12,70),fill:'var(--p5)'},L3);
      for(var f=0;f<6;f++){var lf=h('path',{d:'M0 0 L3 -5 L6 -1 L9 -6 L9 0 L13 -2 L10 3 L13 6 L7 5 L6 10 L4 5 L-2 7 L1 2Z',fill:'var(--pa)','class':'hoja',transform:'translate('+(30+f*62+r()*20)+' '+(10+r()*90)+') scale(.9)'},L3);lf.style.animationDelay=(-r()*8).toFixed(1)+'s'}
    }else if(tipo==='casas'){
      h('circle',{cx:70,cy:55,r:20,fill:'var(--pa)',opacity:.9},L1);
      h('path',{d:ridge(r,130,40,60),fill:'var(--p3)'},L1);
      h('path',{d:ridge(r,160,22,60),fill:'var(--p4)'},L2);
      for(var c=0;c<7;c++){var cx=20+c*58+r()*10,cw=30+r()*10,ch=24+r()*14,cy=168-ch;h('rect',{x:cx,y:cy,width:cw,height:ch+14,fill:'var(--p5)'},L3);h('path',{d:'M'+(cx-4)+' '+cy+' L'+(cx+cw/2)+' '+(cy-16)+' L'+(cx+cw+4)+' '+cy+'Z',fill:'var(--p4)'},L3);h('rect',{x:cx+cw/2-3,y:cy+6,width:6,height:7,fill:'var(--pa)',opacity:.9},L3)}
    }else if(tipo==='faro'){
      h('circle',{cx:90,cy:50,r:18,fill:'var(--pa)',opacity:.85},L1);
      h('path',{d:ridge(r,140,20,80),fill:'var(--p3)'},L1);
      h('rect',{x:0,y:140,width:400,height:60,fill:'var(--p4)'},L2);
      for(var w2=0;w2<6;w2++)h('rect',{x:20+w2*65+r()*20,y:150+r()*30,width:34,height:3,rx:1.5,fill:'#fff',opacity:.3},L2);
      h('path',{d:'M300 130 L330 90 L400 70 L400 112Z',fill:'var(--pa)',opacity:.35,'class':'haz'},L2);
      h('path',{d:'M318 168 L324 96 L336 96 L342 168Z',fill:'#fff'},L3);h('rect',{x:320,y:116,width:18,height:8,fill:'var(--p5)'},L3);h('rect',{x:321,y:84,width:16,height:12,fill:'var(--pa)'},L3);h('path',{d:'M319 84 L329 74 L339 84Z',fill:'var(--p5)'},L3);
      h('path',{d:ridge(r,190,16,50),fill:'var(--p5)'},L3);
    }else if(tipo==='noche'){
      for(var q=0;q<26;q++)h('circle',{cx:(r()*400).toFixed(0),cy:(r()*110).toFixed(0),r:(r()*1.2+.5).toFixed(1),fill:'#fff',opacity:.8,'class':'est'},L1);
      h('circle',{cx:320,cy:50,r:16,fill:'var(--pa)'},L1);h('circle',{cx:326,cy:46,r:14,fill:'var(--p1)',opacity:.55},L1);
      h('path',{d:ridge(r,140,40,70),fill:'var(--p3)'},L2);h('path',{d:ridge(r,170,26,60),fill:'var(--p4)'},L3);
    }else{ // dunas
      h('circle',{cx:300,cy:62,r:24,fill:'var(--pa)',opacity:.9},L1);
      h('path',{d:'M-10 150 Q80 100 170 145 T360 135 T420 150 L420 200 L-10 200Z',fill:'var(--p3)'},L2);
      h('path',{d:'M-10 175 Q100 130 200 170 T420 160 L420 200 L-10 200Z',fill:'var(--p4)'},L3);
    }
    el.insertBefore(s,el.firstChild);
  }
  els.forEach(function(el,i){dibujar(el,i+1)});
  if(!secs.length)return;
  // Fondo de página: un paisaje por tema, que cambia con suavidad según la sección que estás leyendo
  var fondo=document.createElement('div');fondo.className='fondo';fondo.setAttribute('aria-hidden','true');
  var temas=['inmig','quebec','dinero','ayuda','datos1','datos2','dunas','noche'],capas={};
  temas.forEach(function(t,i){var c=document.createElement('div');c.className='fondo-c';c.setAttribute('data-paisaje',t);fondo.appendChild(c);dibujar(c,100+i);capas[t]=c});
  document.body.insertBefore(fondo,document.body.firstChild);
  var actual=null;function poner(t){if(t===actual||!capas[t])return;if(actual)capas[actual].classList.remove('on');capas[t].classList.add('on');actual=t}
  poner('inmig');
  if('IntersectionObserver' in window){
    var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting)poner(e.target.getAttribute('data-fondo'))})},{rootMargin:'-45% 0px -45% 0px'});
    secs.forEach(function(x){io.observe(x)});
  }
  var tick=false;window.addEventListener('scroll',function(){if(!tick){tick=true;requestAnimationFrame(function(){fondo.style.setProperty('--fy',window.pageYOffset);tick=false})}},{passive:true});
})();
