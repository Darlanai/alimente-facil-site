(()=>{
 const q=s=>document.querySelector(s),all=s=>Array.from(document.querySelectorAll(s));
 const paths={
 inicio:'M3 10l9-8 9 8v11h-6v-7H9v7H3Z',
 lista:'M2 3h3l3 13h11l3-9H6M9 20h.5M18 20h.5',
 notas:'M5 21V3h14v18l-4-2-3 2-3-2zM8 8h8M8 12h6',
 despensa:'M3 4h18v5H3zM5 9v12h14V9M10 13h4',
 receitas:'M4 3v6q3 4 6 0V3M7 3v18M19 21V3q-6 4-5 11h5',
 planejador:'M3 5h18v16H3zM8 3v4m8-4v4M3 10h18M8 15h2m4 0h2',
 analises:'M3 3v18h18M7 16l5-6 4 3 5-7',
 configuracoes:'M3 7h5m4 0h9M3 17h10m4 0h4M8 5h4v4H8zM13 15h4v4h-4z',
 qr:'M3 3h6v6H3zM15 3h6v6h-6zM3 15h6v6H3zM15 14v3h3v4h3m0-7v1m-7 6h.5',
 menu:'M3 5h18M3 12h18M3 19h18',sair:'M10 4H4v16h6M9 12h13m-5-5 5 5-5 5',
 salvar:'M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5',star:'M12 2l3 7h7l-5.5 5 2 7-6.5-4-6.5 4 2-7L2 9h7Z',
 tema:'M20 15A9 9 0 0 1 9 3a9 9 0 1 0 11 12Z',fechar:'M6 6l12 12M18 6 6 18',
 voltar:'M20 12H4m7-7-7 7 7 7'
 };
 const svg=k=>'<svg class="line-icon" width="21" height="21" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" fill="none" aria-hidden="true"><path d="'+paths[k]+'"/></svg>';
 for(const b of all('.main-nav .nav-item,#dock button,[data-install]')){
   b.querySelector('i')?.remove();
   b.insertAdjacentHTML('afterbegin',svg(b.dataset.module||b.dataset.moduleTarget||(b.hasAttribute('data-install')?'salvar':'qr')));
 }
 for(const [s,k] of Object.entries({'#menu-toggle-btn':'menu','#logout-btn':'sair','#home-btn-panel':'voltar','#auth-modal .close-btn':'fechar','.header-actions [data-modal-open="essentials-modal"]':'star','.header-actions [data-module-target]':'configuracoes'})){
   const el=q(s);if(el)el.innerHTML=svg(k);
 }
 const video=q('#filme'),toggle=q('#film-toggle');
 let autoplay=!matchMedia('(prefers-reduced-motion: reduce)').matches&&!navigator.connection?.saveData;
 function play(){
  const on=autoplay&&!document.hidden&&!document.body.classList.contains('app-mode');
  if(on){
   if(!video.src)video.src=video.canPlayType('video/mp4; codecs="avc1.42E01E"')?'/cafe.mp4':'/cafe.webm';
   video.muted=true;
   video.play()?.catch(e=>{if(e.name!=='AbortError'){autoplay=false;label()}});
  }else video.pause();
  label();
 }
 function label(){toggle.dataset.running=String(autoplay);toggle.textContent='';toggle.setAttribute('aria-label',autoplay?'Pausar vídeo':'Reproduzir vídeo')}
 toggle.onclick=()=>{autoplay=!autoplay;play()};
 document.addEventListener('visibilitychange',play);
 q('#more-info').onclick=()=>q('#afHowWorks').click();
 document.addEventListener('af:auth-success',()=>setTimeout(refresh,40));
 new MutationObserver(()=>document.body.classList.toggle('has-account',Boolean(window.app?.isLoggedIn))).observe(q('#landing-auth-btn'),{attributes:true,attributeFilter:['class']});
 function refresh(){
  play();
  document.body.classList.toggle('has-account',Boolean(window.app?.isLoggedIn));
  const active=q('.main-nav .active')?.dataset.module;
  for(const b of all('#dock button'))b.setAttribute('aria-current',b.dataset.moduleTarget===active?'page':'false');
 }
 new MutationObserver(refresh).observe(document.body,{attributes:true,attributeFilter:['class']});
 new MutationObserver(refresh).observe(q('.main-nav'),{subtree:true,attributes:true,attributeFilter:['class']});
 refresh();
 if('serviceWorker' in navigator)navigator.serviceWorker.register('/service-worker.js').catch(()=>{});
 let prompt;
 const installed=()=>document.body.classList.add('af-installed');
 if(matchMedia('(display-mode: standalone)').matches||navigator.standalone)installed();
 window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();prompt=e});
 window.addEventListener('appinstalled',()=>{prompt=null;installed()});
 const showInstall=()=>{
  if(location.hash!=='#instalar-app'||document.body.classList.contains('af-installed'))return;
  const dialog=q('#instalar');
  dialog.querySelector('p').textContent='Adicione a prévia à sua tela inicial para abrir o Alimente Fácil direto pelo ícone. O acesso exige internet e a conta autorizada.';
  dialog.querySelector('form button').textContent='Agora não';
  const action=document.createElement('button');action.textContent='Instalar app';action.type='button';
  action.onclick=()=>{dialog.close();q('#install-hero').click()};
  dialog.querySelector('form').prepend(action);
  dialog.showModal();
 };
 if(location.hash==='#instalar-app')showInstall();
 document.addEventListener('click',async e=>{
  if(!e.target.closest('[data-install]'))return;
  e.preventDefault();e.stopImmediatePropagation();
  if(prompt){
   const install=prompt;prompt=null;
   try{await install.prompt();await install.userChoice;return}catch{}
  }
  const d=q('#instalar');
  d.querySelector('button[type=button]')?.remove();
  d.querySelector('form button').textContent='Entendi';
  q('#instalar p').textContent=/iPhone|iPad|iPod/.test(navigator.userAgent)?'Abra esta página no Safari. Toque em Compartilhar, depois em Adicionar à Tela de Início e confirme.':/Android/.test(navigator.userAgent)?'Abra esta página no Chrome. Toque nos três pontos ⋮, em Adicionar à tela inicial e depois em Instalar ou Criar atalho.':'Abra a página no Chrome ou Edge. Use o ícone de instalação na barra de endereço ou procure a opção de instalar o site no menu do navegador.';
  d.showModal();
 },true);
})();
(()=>{
 const icons={
 'wand-magic-sparkles':'M4 20l-1-3L16 4l3 3L6 20zM13 7l3 3M6 3v5M3.5 5.5h5M18 14v6M15 17h6',
 'comment-dots':'M4 4h16v13H9l-5 4ZM8 10h.1m4 0h.1m4 0h.1',
 'calendar-plus':'M3 5h18v16H3zM3 10h18M7 3v4m10-4v4m-5 6v5m-2.5-2.5h5',
 'receipt':'M5 21V3l3 2 4-2 4 2 3-2v18l-3-2-4 2-4-2zM9 9h6m-6 4h4',
 'print':'M6 8V3h12v5M6 17H2V8h20v9h-4M6 14h12v7H6zM17 11h1',
 'cart-shopping':'M2 3h3l3 13h11l3-9H6M9 20h.5M18 20h.5',
 'floppy-disk':'M4 3h13l4 4v14H4zM8 3v6h8V3M8 21v-7h9v7',
 'utensils':'M4 3v6q3 4 6 0V3M7 3v18M19 21V3q-6 4-5 11V21',
 'microphone':'M9 6a3 3 0 0 1 6 0v5a3 3 0 0 1-6 0ZM5 10a7 7 0 0 0 14 0M12 17v5',
 'camera':'M3 7h5l2-3h4l2 3h5v13H3zM8 13a4 4 0 1 0 8 0 4 4 0 1 0-8 0',
 'arrow-right':'M3 12h18m-7-7 7 7-7 7',

 'ordenar':'M3 6h12M3 12h8M3 18h5M18 4v16m-4-4 4 4 4-4',
 'plus':'M4 12h16M12 4v16','whatsapp':'M5 18a9 9 0 1 1 4 2L3 22l2-4M8 8q0 8 8 8l1-2-3-1-1 1-3-3 1-1-1-3Z',
 'trash':'M4 6h16M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7',
 'pen':'M4 16L17 3l4 4L8 20l-5 1zM14 6l4 4','check':'M4 12l5 5L20 6','xmark':'M5 5l14 14M19 5 5 19',
 'arrow-left':'M20 12H4m7 7-7-7 7-7','file-pdf':'M5 3h10l4 4v14H5zM9 12h6m-6 4h4',
 'share-alt':'M6 12l12-7M6 12l12 7M4 12a2 2 0 1 0 4 0 2 2 0 1 0-4 0M16 5a2 2 0 1 0 4 0 2 2 0 1 0-4 0M16 19a2 2 0 1 0 4 0 2 2 0 1 0-4 0',
 'chart-line':'M3 4v17h18M7 16l5-6 4 3 5-7','chart-pie':'M10 3A9 9 0 1 0 21 14H10zM14 3v7h7q-1-6-7-7',
 'chart-simple':'M5 20v-8m7 8V4m7 16V9','arrow-trend-up':'M3 18l7-8 4 4 7-9m-6 0h6v6','box-archive':'M3 4h18v5H3zM5 9v12h14V9M10 13h4',
 'chevron-right':'M9 5l7 7-7 7','qrcode':'M3 3h6v6H3zM15 3h6v6h-6zM3 15h6v6H3zM15 14v3h3v4h3m0-7v1m-7 6h.5',
 'list':'M3 5h1m4 0h13M3 12h1m4 0h13M3 19h1m4 0h13','eye':'M2 12Q12-3 22 12 12 27 2 12M9 12a3 3 0 1 0 6 0 3 3 0 1 0-6 0'
 };
 for(const [k,v] of Object.entries({'pencil':'pen','trash-can':'trash','times':'xmark','list-ul':'list','eraser':'trash','chevron-left':'arrow-left','share-nodes':'share-alt'}))icons[k]=icons[v];
 const area=document.body;
 const draw=()=>area.querySelectorAll('.modules-area button>i:not(.af-swap),.modal-overlay button>i:not(.af-swap),#nfce-modal button>i:not(.af-swap)').forEach(i=>{
   const k=i.parentElement.classList.contains('luxury-sort-btn')?'ordenar':Array.from(i.classList).map(n=>n.slice(3)).find(n=>icons[n]);if(!k)return;
   i.classList.add('af-swap');i.hidden=true;
   const b=i.parentElement;
   if(!b.hasAttribute('aria-label')&&!b.textContent.trim())b.setAttribute('aria-label',b.title||({'arrow-left':'Voltar',xmark:'Fechar',plus:'Adicionar',pen:'Editar',trash:'Excluir',microphone:'Ditar item',print:'Imprimir',check:'Confirmar'}[k]||'Opções'));
   i.insertAdjacentHTML('afterend','<svg class="af-local" aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" fill="none"><path d="'+icons[k]+'"/></svg>');
 });
 new MutationObserver(draw).observe(area,{childList:true,subtree:true});draw();
})();
document.addEventListener('click',event=>{
 if(event.target.closest('[data-add-first]')){
  event.preventDefault();
  document.querySelector('#list-view-edit-btn')?.click();
 }
});
