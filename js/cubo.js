/* Cubo 3D de temas: arrástralo con el dedo o el ratón. Los enlaces reales están en las tarjetas de temas. */
(function(){
  var cubo=document.getElementById('cubo');if(!cubo)return;
  var calm=(window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches)||document.documentElement.getAttribute('data-motion')==='off';
  var rx=-18,ry=28,vx=calm?0:.18,drag=false,lx=0,ly=0;
  function put(){cubo.style.transform='rotateX('+rx+'deg) rotateY('+ry+'deg)'}
  function tick(){if(!drag){ry+=vx;vx+=((calm?0:.18)-vx)*.02;put()}requestAnimationFrame(tick)}
  cubo.parentNode.addEventListener('pointerdown',function(e){drag=true;lx=e.clientX;ly=e.clientY;cubo.parentNode.setPointerCapture(e.pointerId);cubo.parentNode.classList.add('agarra')});
  cubo.parentNode.addEventListener('pointermove',function(e){if(!drag)return;var dx=e.clientX-lx,dy=e.clientY-ly;lx=e.clientX;ly=e.clientY;ry+=dx*.6;rx=Math.max(-70,Math.min(70,rx-dy*.6));vx=dx*.25;put()});
  function up(){drag=false;cubo.parentNode.classList.remove('agarra')}
  cubo.parentNode.addEventListener('pointerup',up);cubo.parentNode.addEventListener('pointercancel',up);
  var pasos={izq:function(){ry-=90;put()},der:function(){ry+=90;put()},arr:function(){rx=Math.min(70,rx+30);put()},aba:function(){rx=Math.max(-70,rx-30);put()}};
  document.querySelectorAll('[data-cubo]').forEach(function(b){b.addEventListener('click',function(){pasos[b.getAttribute('data-cubo')]()})});
  put();if(!calm)requestAnimationFrame(tick);
})();
