'use strict';
// Runs the hosted (Supabase) API against an in-memory Postgres.
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');

async function setup(){
 const {PGlite}=await import('@electric-sql/pglite');
 const {pgcrypto}=await import('@electric-sql/pglite/contrib/pgcrypto');
 const pg=await PGlite.create({extensions:{pgcrypto}});
 await pg.exec('create schema extensions; create role anon; create role authenticated;');
 await pg.exec(fs.readFileSync(path.join(__dirname,'../supabase/migrations/0001_cradlefolk.sql'),'utf8'));
 const wrap=r=>({rows:r.rows,count:r.affectedRows??r.rows.length});
 const db={
  query:async(q,args=[])=>wrap(await pg.query(q,args)),
  transaction:fn=>pg.transaction(tx=>fn(async(q,args=[])=>wrap(await tx.query(q,args))))
 };
 const {hostedAPI}=await import('../server/hosted.mjs');
 const api=hostedAPI(db,{origins:['https://family.example']});
 const call=async(op,data={},secret='',origin='https://family.example',ip='1.1.1.1')=>{
  const res=await api(new Request('https://x.supabase.co/functions/v1/cradlefolk/api/'+op,{method:'POST',
   headers:{'Content-Type':'application/json','X-Cradlefolk':'1','x-forwarded-for':ip,...(origin?{origin}:{}),...(secret?{Authorization:'Bearer '+secret}:{})},
   body:JSON.stringify(data)}));
  return {status:res.status,cors:res.headers.get('access-control-allow-origin'),...await res.json()};
 };
 return {pg,api,call};
}
const family={name:'Robin',title:'Mother',path:'Adjusting to parenthood',baby:'Birdie',zone:'America/Chicago'};

test('hosted accounts: register, login, recover, logout and delete',async t=>{
 const {pg,call}=await setup();t.after(()=>pg.close());
 assert.equal((await call('session')).signedIn,false);
 const weak=await call('register',{login:'robin',pass:'short'});assert.equal(weak.status,400);
 const r=await call('register',{login:'Robin',pass:'correct horse battery'});
 assert.equal(r.status,200);assert.match(r.secret,/^[0-9a-f]{64}$/);assert.ok(r.recovery);
 assert.equal(r.cors,'https://family.example');
 assert.equal((await call('register',{login:'robin',pass:'another long passphrase'})).status,400);
 assert.equal((await call('session',{},r.secret)).signedIn,true);
 assert.equal((await call('login',{login:'robin',pass:'wrong passphrase!!'})).status,400);
 const l=await call('login',{login:'robin',pass:'correct horse battery'});assert.equal(l.status,200);assert.equal(l.recovery,undefined);
 const rec=await call('recover',{login:'robin',pass:'brand new passphrase',recovery:r.recovery});
 assert.equal(rec.status,200);
 assert.equal((await call('session',{},l.secret)).signedIn,false,'recovery ends old sessions');
 assert.equal((await call('recover',{login:'robin',pass:'brand new passphrase',recovery:r.recovery})).status,400,'recovery code is single-use');
 assert.equal((await call('login',{login:'robin',pass:'brand new passphrase'})).status,200);
 await call('logout',{},rec.secret);
 assert.equal((await call('session',{},rec.secret)).signedIn,false);
 const again=await call('login',{login:'robin',pass:'brand new passphrase'});
 assert.equal((await call('deleteAccount',{confirm:'DELETE'},again.secret)).signedIn,false);
 assert.equal((await call('login',{login:'robin',pass:'brand new passphrase'})).status,400);
});

test('hosted households: create, invite, join, share, conflicts and access',async t=>{
 const {pg,call}=await setup();t.after(()=>pg.close());
 const a=(await call('register',{login:'maya',pass:'maya long passphrase'})).secret;
 const b=(await call('register',{login:'leo',pass:'leo long passphrase!'})).secret;
 const c=(await call('register',{login:'stranger',pass:'stranger passphrase'})).secret;
 const made=await call('create',family,a);
 assert.equal(made.status,200,made.error);
 const home=made.home;
 assert.deepEqual((await call('list',{},a)).homes.map(h=>h.name),['Robin']);
 assert.equal((await call('read',{home},c)).status,403,'non-members cannot read');
 const inv=await call('invite',{home,version:made.version,kind:'parent'},a);
 assert.equal(inv.status,200,inv.error);
 const peek=await call('inspect',{code:inv.token},b);assert.equal(peek.kind,'parent');
 const joined=await call('join',{code:inv.token,kind:'parent',accept:'on',name:'Leo',title:'Father',path:'Adjusting to parenthood'},b);
 assert.equal(joined.status,200,joined.error);
 assert.equal((await call('join',{code:inv.token,kind:'parent',accept:'on',name:'X'},c)).status,400,'invitation is single-use');
 assert.deepEqual((await call('list',{},b)).homes.map(h=>h.slot),['b']);
 const before=(await call('read',{home},a)).version;
 const stale=await call('change',{home,version:before-1,command:{key:'note',more:JSON.stringify({title:'x',text:'y'})}},a);
 assert.equal(stale.status,409);
 const helper=await call('invite',{home,version:before,kind:'helper'},a);assert.equal(helper.status,200);
 const outdated=await call('invite',{home,version:before,kind:'helper'},b);assert.equal(outdated.status,409,'compare-and-swap blocks lost updates');
 assert.equal((await call('destroy',{home,version:helper.version,confirm:'DELETE'},b)).status,403,'co-parent cannot delete');
 assert.equal((await call('destroy',{home,version:helper.version,confirm:'DELETE'},a)).removed,true);
 assert.deepEqual((await call('list',{},b)).homes,[]);
});

test('hosted API rejects other sites and answers preflight',async t=>{
 const {pg,api,call}=await setup();t.after(()=>pg.close());
 assert.equal((await call('session',{},'','https://evil.example')).status,403);
 const pre=await api(new Request('https://x/api/session',{method:'OPTIONS',headers:{origin:'https://family.example'}}));
 assert.equal(pre.status,204);assert.equal(pre.headers.get('access-control-allow-origin'),'https://family.example');
 const res=await api(new Request('https://x/api/session',{method:'POST',headers:{'Content-Type':'application/json'},body:'{}'}));
 assert.equal(res.status,403,'requests must come from the app');
 for(let i=0;i<25;i++)await call('login',{login:'nobody',pass:'x'},'', 'https://family.example','9.9.9.9');
 assert.equal((await call('login',{login:'nobody',pass:'x'},'','https://family.example','9.9.9.9')).status,429);
});
