// Never cache personal data, credentials or API responses.
self.addEventListener('fetch',event=>{
 if(event.request.mode!=='navigate'||new URL(event.request.url).origin!==location.origin)return;
 event.respondWith(fetch(event.request).catch(()=>new Response('<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><body style="background:#141313;color:white;font:18px system-ui;padding:10vw"><h1>Alimente Fácil</h1><p>Conecte-se à internet para acessar sua conta.</p><a style="color:#ffb267" href="/">Tentar novamente</a></body></html>',{headers:{'Content-Type':'text/html;charset=utf-8'}})));
});
