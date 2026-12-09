document.documentElement.classList.add('js');
try{
  var t=localStorage.getItem('ai-tema');
  if(t==='light'||t==='dark')document.documentElement.setAttribute('data-theme',t);
  if(localStorage.getItem('ai-mov')==='off')document.documentElement.setAttribute('data-motion','off');
}catch(e){}
