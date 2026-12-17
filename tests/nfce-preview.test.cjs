const {test} = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const source = require('node:fs').readFileSync(require.resolve('../api/index.js'),'utf8');
const key = '35261200000000000000650010000000011000000018';
const base = {emitente:{nome_razao_social:'Mercado'},informacoes_nota:{chave_acesso:key},
  produtos:[{nome:'BANANA',normalizado_quantidade:1.235,unidade:'KG',valor_total_produto:'12,35'}],
  normalizado_valor_total:12.35,normalizado_valor_a_pagar:10};
function setup(payload, cached=false) {
  let handle;
  const state = {calls:0,released:0,completed:0};
  const ctx = {
    app:{locals:{}, post:(path,auth,fn)=>{handle=fn}},authMiddleware(){},ObjectId:class{},now:Date.now,
    INFOSIMPLES_TOKEN:'fake',URL,AbortController,setTimeout,clearTimeout,
    refreshSubscriptionState:()=>({_id:'x'}),getAccessDecision:()=>({allowed:true,canReadReceipts:true}),
    receiptQuotaWindow:()=>({used:1,limit:1}),reserveReceiptQuota:()=>({ok:true,used:1,limit:1}),
    releaseReceiptQuota:()=>state.released++,
    receiptImportsCollection:()=>({findOne:()=>cached?{receipt:base}:null,deleteOne(){},insertOne(){},updateOne(){state.completed++}}),
    fetch:async url=>{state.calls++;state.url=url;return {ok:true,status:200,json:async()=>payload}}
  };
  const block=(a,b)=>source.slice(source.indexOf(a),source.indexOf(b,source.indexOf(a)));
  vm.runInNewContext(block('const NFCE_CUF_STATES','function receiptQuotaWindow')+block("app.post('/api/nfce/preview'","app.get('/api/db-test'"),ctx);
  return async body=>{
    const res={status(n){state.status=n;return this},json(value){state.body=value}};
    await handle({body,auth:{sub:'test'}},res);
    return state;
  };
}
test('QR, peso fracionário e desconto',async()=>{
  const s=await setup({code:200,data:[base]})({url:'https://example.invalid/?p='+key+'|2'});
  assert.equal(s.url.origin+s.url.pathname,'https://api.infosimples.com/api/v2/consultas/sefaz/nfce');
  assert.equal(s.url.searchParams.get('nfce'),key);
  assert.equal(s.body.receipt.products[0].quantity,1.235);
  assert.equal(s.body.receipt.products[0].total,12.35);
  assert.equal(s.body.receipt.total,10);
  assert.equal(s.completed,1);
});
test('valor líquido zero e quantidade decimal em texto',async()=>{
  const s=await setup({data:[{...base,normalizado_valor_a_pagar:0,produtos:[{nome:'Uva',normalizado_quantidade:'0.425'}]}]})({key});
  assert.equal(s.body.receipt.total,0);
  assert.equal(s.body.receipt.products[0].quantity,0.425);
});
for (const [name,payload,status] of [
 ['cancelada',{data:[{...base,cancelada:'Sim'}]},422],
 ['chave divergente',{data:[{...base,informacoes_nota:{chave_acesso:'1'.repeat(44)}}]},422],
 ['sem itens',{data:[]},422],
 ['falha no provedor',{code:500},502]
]) test(name,async()=>{
 const s=await setup(payload)({key});
 assert.equal(s.status,status);assert.equal(s.released,1);assert.equal(s.completed,0);
});
test('chaves inválidas não geram consulta',async()=>{
 for(const value of [key+'1',key.slice(1),'']) {
 const s=await setup({})({key:value});assert.equal(s.status,400);assert.equal(s.calls,0);
 }
});
test('reutiliza nota já consultada',async()=>{
 const s=await setup({},true)({key});assert.equal(s.calls,0);assert.equal(s.body.alreadyImported,true);
});
test('exemplos ilustrativos do manual e resposta fictícia não geram cobrança',async()=>{
 for(const n of ['28170800156225000131650110000151341562040824','28170800156225000131650110000151349562040824','1'.repeat(44)]){
  const s=await setup({})({key:n});assert.equal(s.status,400);assert.equal(s.calls,0);
 }
});
test('parâmetro de QR com separador codificado',async()=>{
 const s=await setup({code:200,data:[base]})({url:'https://example.invalid/?p='+key+'%7C3%7C1'});
 assert.equal(s.body.receipt.accessKey,key);
});
