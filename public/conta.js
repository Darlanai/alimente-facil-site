(()=>{
  const el=id=>document.getElementById(id);
  const record=v=>v && typeof v==='object' && !Array.isArray(v);
  window.resetAccountBadge=()=>{
    el('sync-badge').hidden=true;
    el('sync-label').textContent='Compras e despensa';
  };
  window.accountState=(remote,uid,backup,defaults)=>{
    if (!remote?.ok || !Object.hasOwnProperty.call(remote,'state')) throw Error('Dados indisponíveis');
    const wrap=remote.state;
    const data=wrap?.state??wrap?.data??wrap;
    if(wrap!==null && (!record(data) || (data.user?.id && String(data.user.id)!==uid))) throw Error('Conta divergente');
    const badge=el('sync-badge');
    badge.hidden=false;
    badge.textContent='Sincronizado';
    badge.onclick=async()=>{
      try{await window.app.flushAccountData();location.reload()}
      catch{badge.textContent='Falha ao salvar. Tentar novamente'}
    };
    if(wrap===null && backup?.state)return backup;
    return {state:{...defaults, listas:{listaDaSemana:{nome:'Lista da Semana',items:[]}},despensa:[],essenciais:[],notasFiscais:[],planejador:{},orcamento:{total:0},...(data||{})},activeListId:wrap?.activeListId||'listaDaSemana',activeModule:'inicio'};
  };
  document.addEventListener('click',e=>{
    if(!e.target.closest('#open-panel-preview'))return;
    e.preventDefault();e.stopImmediatePropagation();
    if(window.app?.isLoggedIn){window.app.handleStartButtonClick();}
    else el('landing-auth-btn').click();
  },true);
})();
