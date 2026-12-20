const fs=require('node:fs'),assert=require('node:assert/strict'),test=require('node:test');
const src=fs.readFileSync(require.resolve('../api/index.js'),'utf8');
const load=new Function('mongoClient','db','usersCollection','subscriptionsCollection','getTrialEnd',
  src.slice(src.indexOf('const INVITE_ID'),src.indexOf("app.get('/api/invite/20dias'"))+';return createAccount');
test('20 vagas somente pelo convite, sem consumir vagas em falhas ou duplicatas',async()=>{
  const day=86400000,date=new Date(), accounts=new Map();let claimed=0,queue=Promise.resolve();
  const mongo={startSession(){return {endSession(){},withTransaction(run){
    const job=queue.then(async()=>{const before=claimed;try{await run()}catch(e){claimed=before;throw e}});
    queue=job.catch(()=>{});return job;
  }}}};
  const db={collection(){return {updateOne(q,u,o){
    if (u.$setOnInsert) return;
    assert(o.session);assert.equal(q.claimed.$lt,20);
    if(claimed>=q.claimed.$lt)return {modifiedCount:0};
    claimed+=u.$inc.claimed;return {modifiedCount:1};
  }}}};
  const users=()=>({insertOne({email},o){
    assert(o.session);if(accounts.has(email))throw Error('duplicate');return {insertedId:email};
  }});
  const subs=()=>({insertOne(sub,o){
    assert(o.session);if(sub.userId==='fail')throw Error('rollback');accounts.set(sub.userId,sub);
  }});
  const register=load(mongo,db,users,subs,d=>new Date(+d+7*day));
  const signup=(email,invite=true)=>register({createdAt:date,email},invite);
  await signup('ordinary',false);await assert.rejects(signup('ordinary'),/duplicate/);
  await assert.rejects(signup('fail'),/rollback/);assert.equal(claimed,0);
  const results=await Promise.all(Array.from({length:35},(_,i)=>signup(String(i))));
  assert.equal(results.filter(x=>x.granted).length,20);
  assert.equal(claimed,20);assert.equal(accounts.size,36);
  for(const [id,s] of accounts){
    assert.equal(s.receiptQuotaUsed,0);
    if(Number(id)<20){assert.equal(s.status,'courtesy');assert.equal(s.courtesyEndsAt-date,20*day)}
    else {assert.equal(s.status,'trialing');assert.equal(s.trialEnd-date,7*day)}
  }
});
