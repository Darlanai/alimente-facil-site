(()=>{
  const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
  const afterApp=(fn)=>{let n=0,t=setInterval(()=>{if(window.app){clearInterval(t);fn(window.app)}else if(++n>300)clearInterval(t)},50)};
  const syncInfoState=()=>document.body.classList.toggle('af-info-open',Boolean($('.af-info-modal.open')));
  const hideInfo=()=>{$$('.af-info-modal.open').forEach(m=>{m.classList.remove('open');m.setAttribute('aria-hidden','true')});syncInfoState()};
  const closeBlockingOverlays=()=>{$$('.modal-overlay.active,.modal-overlay.is-visible').forEach(m=>{if(m.id!=='auth-modal'){m.classList.remove('active','is-visible');m.setAttribute('aria-hidden','true')}});hideInfo()};
  const setAuthView=(view)=>{const auth=$('#auth-modal');if(!auth)return;$$('#auth-modal .auth-form-container').forEach(x=>x.classList.remove('active'));$(`#${view}-view`)?.classList.add('active');auth.classList.add('af-auth-force-front');auth.style.zIndex='999999'};
  const openSignup=(app,view='signup')=>{closeBlockingOverlays();try{app.showAuthModal()}catch(e){app.openModal?.('auth-modal')}setTimeout(()=>setAuthView(view),40);setTimeout(()=>setAuthView(view),160)};
  const startNow=app=>{hideInfo();if(app?.isLoggedIn)app.enterAppMode?.();else openSignup(app,'signup')};
  document.addEventListener('DOMContentLoaded',()=>{
    $('#guide-scan').onclick=()=>{hideInfo();window.AF_FISCAL_NOTES.open()};
    document.addEventListener('keydown',e=>{if(e.key==='Escape')hideInfo()});
    const how=$('#afHowModal'),contact=$('#afContactModal');$('#afHowWorks')?.addEventListener('click',()=>{how?.classList.add('open');how?.setAttribute('aria-hidden','false');syncInfoState()});
    const openContact=()=>{contact?.classList.add('open');contact?.setAttribute('aria-hidden','false');syncInfoState()};$('#afContactOpen')?.addEventListener('click',openContact);$('#afFooterContact')?.addEventListener('click',openContact);
    $$('[data-af-close-info]').forEach(b=>b.addEventListener('click',()=>{const m=b.closest('.af-info-modal');m?.classList.remove('open');m?.setAttribute('aria-hidden','true');syncInfoState()}));$$('.af-info-modal').forEach(m=>m.addEventListener('click',e=>{if(e.target===m){m.classList.remove('open');m.setAttribute('aria-hidden','true');syncInfoState()}}));
    $('#afContactForm')?.addEventListener('submit',async e=>{
      e.preventDefault();
      const form=e.currentTarget,status=$('#afContactStatus'),button=form.querySelector('.af-contact-submit');
      const d=new FormData(form);
      const payload={name:String(d.get('name')||'').trim(),email:String(d.get('email')||'').trim(),message:String(d.get('message')||'').trim()};
      const show=(text,type='')=>{if(!status)return;status.textContent=text;status.className=`af-contact-status ${type}`.trim()};
      if(!payload.name||!payload.email||!payload.message){show('Preencha todos os campos.','error');return}
      if(!form.reportValidity())return;
      if(button.disabled)return;
      button.disabled=true;
      show('Enviando…');
      try{
        const res=await fetch('/api/contact',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)});
        if(!res.ok||!(await res.json()).ok)throw Error();
        form.reset();show('Mensagem enviada.','success');
      }catch{show('Não foi possível enviar. Escreva para contato@alimentefacil.com.br.','error')}
      finally{button.disabled=false}
    });
    afterApp(app=>{
      document.addEventListener('af:auth-success',()=>document.body.classList.remove('modal-open','af-assistant-open'));
      try{app.renderAllPanelContent();app.activateModuleUI('inicio');app.updateThemeIcons?.()}catch(e){console.warn('Prévia do painel:',e)}
      $('#landing-theme-toggle')?.addEventListener('click',e=>{app.toggleTheme?.();setTimeout(()=>e.currentTarget?.setAttribute('aria-pressed',String(document.body.classList.contains('lua-mode'))),20)});
      const sync=()=>{const name=app.state?.user?.nome?.trim(),g=$('#afLandingGreeting');if(g)g.textContent=app.isLoggedIn&&name?`Olá, ${name}.`:'Olá, vamos começar?'};sync();
      const original=app.updateStartButton?.bind(app);if(original)app.updateStartButton=function(){const out=original();sync();return out};
      document.addEventListener('click',e=>{const start=e.target.closest('[data-af-start-trial]');if(!start)return;e.preventDefault();e.stopPropagation();startNow(app)},true);
      // O botão de energia já é controlado pelo aplicativo. Não duplicar o clique
      // aqui evita abrir o painel ao mesmo tempo em que o usuário confirma o logout.
      document.addEventListener('click',e=>{if(app.isLoggedIn||document.body.classList.contains('app-mode'))return;const insidePanel=e.target.closest('.app-panel-container-standalone');if(!insidePanel)return;e.preventDefault();e.stopPropagation();e.stopImmediatePropagation();openSignup(app,'signup')},true);
      document.addEventListener('click',e=>{const signup=e.target.closest('#plans-modal [data-action="signup"],#plans-modal .signup-btn,#plans-modal button');if(signup&&!app.isLoggedIn){e.preventDefault();e.stopPropagation();setTimeout(()=>openSignup(app,'signup'),20)}},true);
    });
  });
})();
