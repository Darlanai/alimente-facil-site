(() => {
  const official = location.origin;
  const request = window.fetch.bind(window);
  const allowed = new Set(['POST /api/auth/login','GET /api/auth/me','GET /api/app-state','GET /api/access-status','POST /api/nfce/xml','POST /api/nfce/preview']);
  window.fetch = async function(input, options={}) {
    const url = new URL(input instanceof Request ? input.url : input, location.href);
    if(url.origin !== location.origin || !url.pathname.startsWith('/api/')) return request(input,options);
    if (!allowed.has((options.method||'GET').toUpperCase()+' '+url.pathname)) {
      return new Response(JSON.stringify({ok:false,message:'Esta ação está disponível apenas no site oficial.'}),{status:403,headers:{'Content-Type':'application/json'}});
    }
    return request(official+url.pathname,{...options,credentials:'omit',cache:'no-store',redirect:'error',referrerPolicy:'no-referrer'});
  };
  const el=id=>document.getElementById(id);
  const record=v=>v && typeof v==='object' && !Array.isArray(v);
  window.resetPreview=()=>{
    el('sync-badge').hidden=true;
    el('sync-label').textContent='Compras e despensa';
  };
  window.previewState=(remote,uid,backup,defaults)=>{
    if (!remote?.ok || !Object.hasOwnProperty.call(remote,'state')) throw Error('Dados indisponíveis');
    const wrap=remote.state;
    const data=wrap?.state??wrap?.data??wrap;
    if(wrap!==null && (!record(data) || (data.user?.id && String(data.user.id)!==uid))) throw Error('Conta divergente');
    const badge=el('sync-badge');
    const status=wrap===null?'Sem painel na nuvem':'Dados da conta';
    badge.hidden=false;
    badge.textContent=status+' · Atualizar';
    el('sync-label').textContent="Compras e despensa";
    badge.onclick=()=>{
      if(confirm('Recarregar os dados da conta? As alterações desta prévia ficam apenas nesta aba e podem ser substituídas.'))location.reload();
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
