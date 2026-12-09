/* Panel de comodidad visual: tema (automático, claro, oscuro) y movimiento (normal, reducido). Se guarda solo en este navegador. */
(function(){
  var d=document,root=d.documentElement;
  function get(k){try{return localStorage.getItem(k)}catch(e){return null}}
  function set(k,v){try{if(v)localStorage.setItem(k,v);else localStorage.removeItem(k)}catch(e){}}
  var wrap=d.createElement('aside');wrap.className='comodo';wrap.setAttribute('aria-label','Comodidad visual');
  wrap.innerHTML=
    '<button type="button" class="comodo-btn" aria-expanded="false" aria-controls="comodo-panel">'+
      '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>'+
      '<span class="sr">Comodidad visual: tema y movimiento</span></button>'+
    '<div class="comodo-panel" id="comodo-panel" hidden>'+
      '<p class="comodo-t">Si la luz o el movimiento te molestan, ajústalos aquí.</p>'+
      '<div role="group" aria-labelledby="c-tema"><p id="c-tema" class="comodo-l">Apariencia</p>'+
        '<button type="button" data-tema="auto">Automática</button><button type="button" data-tema="light">Clara</button><button type="button" data-tema="dark">Oscura</button></div>'+
      '<div role="group" aria-labelledby="c-mov"><p id="c-mov" class="comodo-l">Movimiento</p>'+
        '<button type="button" data-mov="on">Normal</button><button type="button" data-mov="off">Reducido</button></div>'+
      '<p class="comodo-n">Se guarda solo en este navegador.</p>'+
    '</div>';
  d.body.appendChild(wrap);
  var btn=wrap.querySelector('.comodo-btn'),panel=wrap.querySelector('.comodo-panel');
  function pintar(){
    var t=get('ai-tema');t=(t==='light'||t==='dark')?t:'auto';
    var m=get('ai-mov')==='off'?'off':'on';
    Array.prototype.forEach.call(wrap.querySelectorAll('[data-tema]'),function(b){b.setAttribute('aria-pressed',String(b.getAttribute('data-tema')===t))});
    Array.prototype.forEach.call(wrap.querySelectorAll('[data-mov]'),function(b){b.setAttribute('aria-pressed',String(b.getAttribute('data-mov')===m))});
  }
  wrap.addEventListener('click',function(e){
    var b=e.target.closest('button');if(!b)return;
    if(b===btn){var open=panel.hidden;panel.hidden=!open;btn.setAttribute('aria-expanded',String(open));return}
    if(b.hasAttribute('data-tema')){
      var v=b.getAttribute('data-tema');
      if(v==='auto'){root.removeAttribute('data-theme');set('ai-tema',null)}else{root.setAttribute('data-theme',v);set('ai-tema',v)}
    }
    if(b.hasAttribute('data-mov')){
      if(b.getAttribute('data-mov')==='off'){root.setAttribute('data-motion','off');set('ai-mov','off')}
      else{root.removeAttribute('data-motion');set('ai-mov',null)}
    }
    pintar();
  });
  d.addEventListener('keydown',function(e){if(e.key==='Escape'&&!panel.hidden){panel.hidden=true;btn.setAttribute('aria-expanded','false');btn.focus()}});
  d.addEventListener('click',function(e){if(!panel.hidden&&!wrap.contains(e.target)){panel.hidden=true;btn.setAttribute('aria-expanded','false')}});
  pintar();
})();
