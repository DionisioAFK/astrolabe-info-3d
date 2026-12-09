/* ¿Mito o realidad? Juego de tarjetas que se voltean en 3D. Todo ocurre en tu navegador. */
(function(){
  var root=document.getElementById('juego');if(!root)return;
  var cartas=Array.prototype.slice.call(root.querySelectorAll('.carta'));
  var marc=document.getElementById('juego-puntos'),fin=document.getElementById('juego-fin');
  var hechas=0,bien=0;
  cartas.forEach(function(c){
    var resp=c.getAttribute('data-r');
    c.querySelectorAll('.opc button').forEach(function(b){
      b.addEventListener('click',function(){
        if(c.classList.contains('vuelta'))return;
        var ok=b.getAttribute('data-v')===resp;
        c.classList.add('vuelta',ok?'acierto':'fallo');
        c.querySelector('.res').textContent=ok?'¡Correcto! ':'Casi. ';
        c.querySelectorAll('.opc button').forEach(function(x){x.disabled=true});
        c.querySelector('.dorso').removeAttribute('inert');
        c.querySelector('.frente').setAttribute('inert','');
        hechas++;if(ok)bien++;
        marc.textContent=bien+' de '+cartas.length+' aciertos';
        if(hechas===cartas.length){fin.hidden=false;fin.textContent=bien===cartas.length?'¡Perfecto! Las cinco bien.':'Terminaste: '+bien+' de '+cartas.length+'. Repasa las guías para afianzar lo que falló.'}
      });
    });
  });
  var rei=document.getElementById('juego-reiniciar');
  if(rei)rei.addEventListener('click',function(){
    hechas=0;bien=0;marc.textContent='0 de '+cartas.length+' aciertos';fin.hidden=true;
    cartas.forEach(function(c){c.classList.remove('vuelta','acierto','fallo');c.querySelectorAll('.opc button').forEach(function(x){x.disabled=false});c.querySelector('.dorso').setAttribute('inert','');c.querySelector('.frente').removeAttribute('inert')});
  });
})();
