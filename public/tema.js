(()=>{
 const root=document.documentElement,key='af-color';
 try{root.dataset.afColor=localStorage.getItem(key)==='light'?'light':'dark'}catch{root.dataset.afColor='dark'}
 const ids='#landing-theme-toggle,#theme-toggle-btn-panel';
 function paint(){
  const light=root.dataset.afColor==='light';
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content',light?'#faf4eb':'#181516');
  for(const btn of document.querySelectorAll(ids)){
   btn.title=light?'Ativar modo escuro':'Ativar modo claro';
   btn.setAttribute('aria-label',btn.title);
   btn.innerHTML='<svg aria-hidden="true" viewBox="0 0 24 24" width="21" height="21" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" fill="none">'+(light?'<path d="M20 15A9 9 0 0 1 9 3a9 9 0 1 0 11 12Z"/>':'<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/>')+'</svg>';
  }
 }
 window.addEventListener('click',e=>{
  if(!e.target.closest(ids))return;
  e.preventDefault();e.stopImmediatePropagation();
  root.dataset.afColor=root.dataset.afColor==='dark'?'light':'dark';
  try{localStorage.setItem(key,root.dataset.afColor)}catch{}
  paint()
 },true);
 document.addEventListener('DOMContentLoaded',paint);window.addEventListener('load',paint);
})();
