const {test}=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm');
const code=require('node:fs').readFileSync(require.resolve('../api/index.js'),'utf8');
const part=(a,b)=>code.slice(code.indexOf(a),code.indexOf(b,code.indexOf(a)));
const day=86400000, start=Date.UTC(2026,10,1);
let time=start, dbHits=0;
const ctx={PREMIUM_CHECKOUT_URL:'test',TRIAL_DURATION_MS:day*7, now:()=>new Date(time),subscriptionsCollection:()=>({findOneAndUpdate(){dbHits++;return {value:null}}})};
vm.runInNewContext(part('function getAccessDecision','async function buildSessionPayload')+part('function receiptQuotaWindow','async function releaseReceiptQuota')+part('function publicSubscription','async function ensureIndexes'),ctx);
const sub={plan:'premium',status:'trialing',trialStart:new Date(start),trialEnd:new Date(start+7*day),receiptQuotaUsed:1};
test('Teste de 7 dias inclui só uma consulta',async()=>{
 time=start+day*7-1;assert(ctx.getAccessDecision(sub).canReadReceipts);
 assert.equal(ctx.receiptQuotaWindow(sub).limit,1);
 assert.equal((await ctx.reserveReceiptQuota('u',sub)).ok,false);
 assert.equal(dbHits,0);
});
test('A partir do oitavo dia o painel continua livre, mesmo com data final prorrogada',()=>{
 time=start+7*day;
 for(const s of [null,sub,{...sub,trialEnd:new Date(start+40*day)},...['basic','trial_expired','canceled','standby'].map(status=>({...sub,status}))]){
  let a=ctx.getAccessDecision(s);assert(a.canPerformActions && a.allowed);assert.equal(a.canReadReceipts,false)
 }
});
test('Permissão ilimitada é independente de cobrança e não consome cota',async()=>{
 time=start+10*day;const owner={...sub,receiptUnlimited:true,receiptQuotaUsed:400};
 assert(ctx.getAccessDecision(owner).unlimited); assert.equal(ctx.publicSubscription(owner).receiptQuota.limit,null);
 const n=dbHits;assert((await ctx.reserveReceiptQuota('u',owner)).ok);assert.equal(n,dbHits);
 assert(!ctx.getAccessDecision({...sub,receiptUnlimited:'true'}).unlimited);
});
test('Premium mantém dez por ciclo e não libera a última vaga duas vezes',async()=>{
 const paid={...sub,status:'active',receiptQuotaUsed:9};
 assert.equal(ctx.receiptQuotaWindow(paid).limit,10);assert(ctx.getAccessDecision(paid).canReadReceipts);
 assert.equal((await ctx.reserveReceiptQuota('u',paid)).ok,false);
});
test('XML e leitura visual obedecem à mesma cota e devolvem a leitura em caso de erro',async()=>{
 const {EventEmitter}=require('node:events');
 let sub={status:'trial_expired'},left=1,called=0;
 const scope={ObjectId:class{},refreshSubscriptionState:async()=>sub,getAccessDecision:ctx.getAccessDecision,reserveReceiptQuota:async()=>left?{ok:true,used:left--}:{ok:false},releaseReceiptQuota:async()=>left++};
 vm.runInNewContext(part('async function requireReading',"app.post('/api/nfce/xml'"),scope);
 const check=async(code=200)=>{
 const res=Object.assign(new EventEmitter(),{statusCode:code,status(n){this.statusCode=n;return this},json(){}});
 await scope.requireReading({auth:{sub:'u'}},res,()=>called++);res.emit('finish');return res.statusCode
 };
 assert.equal(await check(),402);assert.equal(called,0);
 sub={plan:'premium',status:'active'};
 assert.equal(await check(422),422);assert.equal(left,1);
 assert.equal(await check(),200);assert.equal(left,0);
 assert.equal(await check(),429);assert.equal(called,2);
});
test('servidor recém-iniciado conecta ao Atlas antes de conferir a cota de imagem',async()=>{
 let middleware,connected=false,proceeded=false;
 const app={use:(path,fn)=>{middleware=fn}};
 vm.runInNewContext(part("app.use('/api', async","app.get('/api/health'"),{app,ensureMongoConnection:async()=>{connected=true}});
 await middleware({path:'/receipts/vision'},{},()=>{proceeded=connected});
 assert.equal(proceeded,true);
});
