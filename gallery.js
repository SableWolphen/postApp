const buttons=document.querySelectorAll('nav button');
buttons.forEach(button=>button.addEventListener('click',()=>{
 for(const b of buttons){
  b.setAttribute('aria-pressed',String(b===button));
  document.getElementById(b.getAttribute('aria-controls')).hidden=b!==button;
 }
}));
