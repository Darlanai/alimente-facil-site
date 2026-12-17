const {test}=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm');
const src=require('node:fs').readFileSync(require.resolve('../api/index.js'),'utf8');
const users={a:{},b:{}}, handlers={};
const db={findOne:({_id})=>users[_id.id],updateOne:({_id},op)=>{if(!users[_id.id])return {matchedCount:0};Object.assign(users[_id.id],op.$set);return {matchedCount:1}}};
const app={get:(p,a,h)=>handlers.get=h,put:(p,a,h)=>handlers.put=h};
vm.runInNewContext(src.slice(src.indexOf("app.get('/api/app-state'"),src.indexOf('// NOVA ROTA: Alteração de senha')),{app,authMiddleware(){},usersCollection:()=>db,ObjectId:class{constructor(id){this.id=id}},Buffer});
async function call(method,sub,state){let code=200;return handlers[method]({auth:{sub},body:{state}},{status(n){code=n;return this},json(body){return {code,body}}})}
test('grava e recupera sem misturar contas simuladas',async()=>{
 const data={despensa:[{name:'Banana',qtd:1.235}]};
 assert.equal((await call('put','a',data)).code,200);
 assert.deepEqual((await call('get','a')).body.state,data);
 assert.equal((await call('get','b')).body.state,null);
});
test('recusa dados inválidos, excesso e usuário ausente',async()=>{
 assert.equal((await call('put','a',[])).code,400);
 assert.equal((await call('put','a',{x:'ç'.repeat(750001)})).code,413);
 assert.equal((await call('get','inexistente')).code,404);
 assert.equal((await call('put','inexistente',{})).code,404);
});
