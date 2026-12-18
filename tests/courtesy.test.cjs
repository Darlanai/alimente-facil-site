const fs=require('node:fs'), assert=require('node:assert/strict'),test=require('node:test');
const src=fs.readFileSync(require.resolve('../api/index.js'),'utf8');
const extract=(a,b)=>src.slice(src.indexOf(a),src.indexOf(b,src.indexOf(a)));
const api=new Function('now','getUserSubscription','subscriptionsCollection',
  'const TRIAL_DURATION_MS=7*86400000, PREMIUM_CHECKOUT_URL="";'+
  extract('function publicSubscription(', 'async function ensureIndexes(')+
  extract('async function refreshSubscriptionState(', 'async function buildSessionPayload(')+
  extract('function receiptQuotaWindow(', 'async function releaseReceiptQuota(')+
  'return {refreshSubscriptionState,publicSubscription,reserveReceiptQuota,getAccessDecision}');
test('Cortesia: dez leituras em 30 dias, sem renovação ou cobrança',async()=>{
  const start=new Date('2026-12-18T14:00:00Z'), end=new Date(+start+30*86400000);
  let clock=start, row={_id:1,status:'courtesy',plan:'premium',courtesyStartedAt:start,courtesyEndsAt:end,receiptQuotaUsed:0,receiptQuotaStartedAt:start};
  const db={updateOne:async(q,u)=>Object.assign(row,u.$set),findOneAndUpdate:async(q,u)=>{
    if(q.status!==row.status||row.courtesyEndsAt<=q.courtesyEndsAt.$gt||row.receiptQuotaUsed>=q.$or[0].receiptQuotaUsed.$lt)return null;
    row.receiptQuotaUsed+=u.$inc.receiptQuotaUsed;
    return {...row};
  }};
  const {refreshSubscriptionState:refresh,publicSubscription:pub,reserveReceiptQuota:take,getAccessDecision:access}=api(()=>clock,async()=>({...row}),()=>db);
  const live=await refresh(1);
  assert.equal(pub(live).status,'active');assert.equal(pub(live).receiptQuota.limit,10);
  assert.equal(pub(live).lastPaymentAt,null);
  clock=new Date(+end-1);assert.equal(access(await refresh(1)).canReadReceipts,true);
  assert.equal((await Promise.all(Array.from({length:12},()=>take(1,live)))).filter(x=>x.ok).length,10);
  assert.equal(pub(await refresh(1)).receiptQuota.used,10);
  clock=end;assert.equal((await take(1,live)).ok,false);
  assert.equal(access(await refresh(1)).canReadReceipts,false);assert.equal(row.status,'basic');
  assert.equal(access(await refresh(1)).canPerformActions,true);
  row={status:'trialing',plan:'premium',trialStart:clock,trialEnd:new Date(+clock+7*86400000)};
  assert.equal(pub(await refresh(1)).receiptQuota.limit,1);
  row.receiptUnlimited=true;assert.equal((await take(1,await refresh(1))).unlimited,true);
  row={status:'active',plan:'premium',lastPaymentAt:start};
  assert.equal(pub(await refresh(1)).receiptQuota.limit,10);
});
