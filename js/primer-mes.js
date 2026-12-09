(function(){
var K='astrolabe-primer-mes',boxes=[].slice.call(document.querySelectorAll('.route input')),saved={};
try{saved=JSON.parse(localStorage.getItem(K)||'{}')}catch(e){}
function paint(){var n=boxes.filter(function(b){return b.checked}).length;
  document.getElementById('prog').textContent=n+' de '+boxes.length+' pasos completados';
  document.getElementById('pm').style.width=(n/boxes.length*100)+'%';}
boxes.forEach(function(b){b.checked=!!saved[b.id];
  b.addEventListener('change',function(){saved[b.id]=b.checked;try{localStorage.setItem(K,JSON.stringify(saved))}catch(e){}paint()})});
paint();
var bar=document.getElementById('bar');
addEventListener('scroll',function(){var m=document.documentElement.scrollHeight-innerHeight;bar.style.transform='scaleX('+(m>0?scrollY/m:0)+')'},{passive:true});
})();
