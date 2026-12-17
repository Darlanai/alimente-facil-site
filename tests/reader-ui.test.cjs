const {test}=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm');
const source=require('node:fs').readFileSync(require.resolve('../public/fiscal-notes.js'),'utf8');
const ctx={};
vm.runInNewContext(source.slice(source.indexOf('function readingState'),source.indexOf('function quotaText')),ctx);
test('quantidade confirmada, repetida e ilimitada',()=>{
 for(let used=1;used<=10;used++)assert(ctx.receiptMessage({limit:10,used}).includes(used+'ª'));
 assert.match(ctx.receiptMessage({limit:10,used:3},true),/não mudou/);
 assert.equal(ctx.receiptMessage({unlimited:true}),'Nota lida com sucesso.');
 assert.equal(ctx.receiptMessage({limit:1,used:1}),'Sua nota grátis foi lida.');
});
test('o painel permanece disponível após o uso da nota grátis',()=>{
 const today=Date.UTC(2026,11,1),sub={trialStart:new Date(today).toISOString(),trialEnd:new Date(today+604800000).toISOString(),status:'trialing',receiptQuota:{used:1}};
 const check=(time,access={})=>ctx.limitMessage(ctx.readingState({subscription:sub,access},time));
 assert.equal(check(today),'Você já usou sua nota grátis.');
 assert.equal(check(today+604800000),'Seu período grátis terminou.');
 assert.equal(check(today+604800000,{unlimited:true}),'');
});
test('o limite mensal é renovado após 30 dias',()=>{
 const start=Date.UTC(2026,11,1),sub={status:'active',receiptQuota:{used:10,startedAt:new Date(start).toISOString()}};
 const check=days=>ctx.limitMessage(ctx.readingState({subscription:sub},start+days*86400000));
 assert.match(check(29),/10 notas/);assert.equal(check(30),'');
});
test('foto, câmera, chave e XML seguem direto para a leitura',()=>{
 const reader=source.slice(source.indexOf('function readingState'),source.indexOf('function saveOfficialNote'));
 assert.doesNotMatch(reader,/\bconfirm\s*\(|\balert\s*\(|Infosimples|Sem custo/i);
});
