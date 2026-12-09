/* Movimiento 3D al desplazarse. Mejora progresiva: sin JS o con "reducir movimiento" la página se ve igual, solo sin animación. */
(function(){
  var reduce=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if(reduce||document.documentElement.getAttribute('data-motion')==='off')return;
  var root=document.documentElement,doc=document;

  // Barra de progreso
  var bar=doc.createElement('div');bar.className='mo-prog';bar.setAttribute('aria-hidden','true');doc.body.appendChild(bar);

  // Astrolabio 3D en la portada
  var hero=doc.querySelector('.hero2 .wrap');
  var orb=null;
  if(hero){orb=doc.createElement('div');orb.className='orb';orb.setAttribute('aria-hidden','true');
    orb.innerHTML='<b><i></i><i></i><i></i><i></i></b>';hero.parentNode.insertBefore(orb,hero);}

  // Aparición escalonada
  var groups=['.bento','.facts ul','.ruta ol','.front','.gl','.lesson'];
  var targets=[];
  groups.forEach(function(sel){
    var g=doc.querySelector(sel);if(!g)return;
    g.parentNode.classList.add('mo-scene');
    Array.prototype.forEach.call(g.children,function(el,i){el.classList.add('mo-r');el.style.setProperty('--d',i);targets.push(el);});
  });
  if('IntersectionObserver' in window){
    var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('mo-in');io.unobserve(e.target);}});},{threshold:.12,rootMargin:'0px 0px -6% 0px'});
    targets.forEach(function(t){io.observe(t);});
  }else{targets.forEach(function(t){t.classList.add('mo-in');});}

  // Progreso y giro del astrolabio con el scroll
  var ticking=false;
  function upd(){
    var h=doc.documentElement.scrollHeight-window.innerHeight;
    var y=window.pageYOffset||0;
    root.style.setProperty('--prog',h>0?Math.min(1,y/h).toFixed(4):0);
    var hh=hero?hero.parentNode.offsetHeight:600;
    root.style.setProperty('--sp',Math.min(1,y/(hh*1.2)).toFixed(4));
    ticking=false;
  }
  window.addEventListener('scroll',function(){if(!ticking){ticking=true;requestAnimationFrame(upd);}},{passive:true});
  window.addEventListener('resize',upd);upd();

  // Inclinación con el puntero (solo ratón)
  if(window.matchMedia&&window.matchMedia('(hover:hover) and (pointer:fine)').matches){
    Array.prototype.forEach.call(doc.querySelectorAll('.bento .tile'),function(t){
      t.classList.add('mo-tilt');
      t.addEventListener('pointermove',function(e){
        var r=t.getBoundingClientRect();var x=(e.clientX-r.left)/r.width-.5,y=(e.clientY-r.top)/r.height-.5;
        t.style.setProperty('--ry',(x*7).toFixed(2)+'deg');t.style.setProperty('--rx',(-y*7).toFixed(2)+'deg');
      });
      t.addEventListener('pointerleave',function(){t.style.setProperty('--rx','0deg');t.style.setProperty('--ry','0deg');});
    });
  }
})();
