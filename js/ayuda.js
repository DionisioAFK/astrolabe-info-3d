(function(){
var cards=[].slice.call(document.querySelectorAll('.card')),chips=[].slice.call(document.querySelectorAll('.chips button')),
q=document.getElementById('q'),count=document.getElementById('count'),empty=document.getElementById('empty'),f='todo';
function norm(s){return s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'')}
var idx=cards.map(function(c){return norm(c.textContent+' '+c.getAttribute('data-t'))});
function apply(){
  var t=norm(q.value.trim()),n=0;
  cards.forEach(function(c,i){
    var z=' '+c.getAttribute('data-z')+' '+c.getAttribute('data-k')+' ',okF=f==='todo'||z.indexOf(' '+f+' ')>-1,
        okQ=!t||idx[i].indexOf(t)>-1,show=okF&&okQ;
    c.hidden=!show;if(show){n++;c.classList.add('in')}
  });
  count.textContent='Mostrando '+n+' de '+cards.length+' servicios';
  empty.hidden=n>0;
}
chips.forEach(function(b){b.addEventListener('click',function(){
  f=b.getAttribute('data-f');chips.forEach(function(x){x.setAttribute('aria-pressed',x===b)});apply()})});
q.addEventListener('input',apply);

/* entrada suave de tarjetas */
if('IntersectionObserver' in window){
  var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}})},{threshold:.08});
  cards.forEach(function(c,i){c.style.transitionDelay=(i%3)*70+'ms';io.observe(c)});
}else cards.forEach(function(c){c.classList.add('in')});
setTimeout(function(){cards.forEach(function(c){c.classList.add('in')})},1500);
apply();

/* prueba rápida de fraude */
var boxes=[].slice.call(document.querySelectorAll('.check input')),v=document.getElementById('verdict');
boxes.forEach(function(b){b.addEventListener('change',function(){
  var n=boxes.filter(function(x){return x.checked}).length;
  if(!n){v.className='verdict';v.textContent='Marca lo que aplique y te decimos qué hacer. No guardamos tus respuestas.';return}
  v.className='verdict warn';
  v.textContent=(n>1?'Hay '+n+' señales de alerta. ':'Hay una señal de alerta. ')+'No pagues ni firmes todavía. Comprueba la licencia en college-ic.ca, exige contrato escrito y recibo firmado, y si dudas consulta a un abogado, a un notario o a 211.'
})});

var bar=document.getElementById('bar');
addEventListener('scroll',function(){var m=document.documentElement.scrollHeight-innerHeight;bar.style.transform='scaleX('+(m>0?scrollY/m:0)+')'},{passive:true});
})();

/* el formulario de la prueba de fraude no envía nada */
var chk=document.querySelector('form.check');
if(chk)chk.addEventListener('submit',function(e){e.preventDefault()});
