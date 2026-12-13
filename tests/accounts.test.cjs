'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {store}=require('../server/sqlite.mjs');
const {execute,handle}=require('../server/api.mjs');
const {localAPI}=require('../server/session.mjs');
const vault=require('../vault.js');
const family={name:'Alex',title:'Mother',path:'Vaginal birth',baby:'Sky',zone:'America/Chicago'};
const future='2099-02-04T23:00';
async function setup(t){
 const db=store();t.after(()=>db.close());
 const start=await execute(db,'owner','create',family);
 const read=who=>execute(db,who,'read',{home:start.home});
 async function op(who,type,data={}){
  const {home,version}=await read(who);
  return execute(db,who,type,{home,version,...data});
 }
 const save=(who,key,data={},id,more)=>op(who,'change',{command:{key,id,more,data}});
 const add=async(who,kind)=>{
  const {token}=await op('owner','invite',{kind});
  return execute(db,who,'join',{code:token,kind,name:who,title:'Father',path:'Adjusting to parenthood',accept:'on'});
 };
 return {db,start,read,save,op,add};
}
test('invites expire, are single use and do not let someone change roles',async t=>{
 const {db,op,add,read}=await setup(t);
 const {token}=await op('owner','invite',{kind:'helper'});
 const join={kind:'helper',code:token,accept:'on',name:'friend'};
 assert.equal((await execute(db,'friend','inspect',{code:token})).kind,'helper');
 await assert.rejects(execute(db,'friend','join',{...join,kind:'parent'}));
 await execute(db,'friend','join',join);
 await assert.rejects(execute(db,'stranger','join',join));
 await assert.rejects(read('stranger'));
 const invite=await op('owner','invite',{kind:'parent'});
 await op('owner','revoke',{id:invite.state.invitations[0].id});
 await assert.rejects(execute(db,'new','inspect',{code:invite.token}));
 const stale=await op('owner','invite',{kind:'helper'});
 db.db.exec("UPDATE households SET data=json_set(data,'$.invitations[0].until',1)");
 await assert.rejects(execute(db,'new','inspect',{code:stale.token}));
 await add('coparent','parent');
 await op('owner','remove',{slot:'b',confirm:'on'});await assert.rejects(read('coparent'));
 await assert.rejects(op('owner','invite',{kind:'parent'}));
});
test('database projections separate both parents, helper, doula, journal, visits and recaps',async t=>{
 const {add,save,read,op}=await setup(t);
 await add('father','parent');await add('doula','doula');
 const friend=await add('friend','helper');
 await save('owner','check',{mood:1,sleep:'Some',energy:'Low',note:'personal1',need:'A meal',share:'on'});
 await save('owner','note',{title:'personal2',text:'only mine'});
 await save('owner','log',{time:'2025-02-04T15:30',value:'personal3'},'Pump');
 await save('owner','log',{time:'2025-02-04T15:30',value:'sharedFeed'},'Feed');
 await save('doula','proNote',{text:'privatevisit'});await save('doula','plan',{title:'Recap',text:'familyplan'});
 await save('doula','chat',{text:'Shared message'});
 await save('owner','event',{title:'exam',kind:'Appointment',date:'2099-02-04',time:'20:30'});
 await save('owner','event',{title:'homevisit',kind:'Doula visit',date:'2099-02-04',time:'21:30'});
 const dad=await read('father'),pro=await read('doula'),helper=await read('friend');
 assert.deepEqual(Object.keys(dad.state.personal.a),['share']);assert.equal(dad.state.personal.a.share.need,'A meal');
 assert.match(JSON.stringify(dad),/sharedFeed/);assert.match(JSON.stringify(dad),/familyplan/);
 assert.doesNotMatch(JSON.stringify(dad),/privatevisit|personal[123]/);
 assert.match(JSON.stringify(pro),/privatevisit/);assert.match(JSON.stringify(pro),/homevisit/);
 assert.doesNotMatch(JSON.stringify(pro),/A meal|sharedFeed|personal[123]|exam/);
 assert.doesNotMatch(JSON.stringify(helper),/personal[123]|homevisit|exam|privatevisit|sharedFeed|familyplan|Shared message|Sky/);
 await assert.rejects(save('friend','note',{title:'test',text:'not allowed'}));
 await assert.rejects(save('doula','delete',{},'event',String(dad.state.events.find(e=>e.kind==='Appointment').id)));
 await assert.rejects(save('father','proNote',{text:'private'}));
 await save('owner','unshare');assert.equal((await read('father')).state.personal.a.share,null);
 await op('owner','remove',{slot:'d',confirm:'on'});await assert.rejects(read('doula'));
 assert.doesNotMatch(JSON.stringify(await add('newDoula','doula')),/familyplan|privatevisit|Shared message/);
 await op('owner','remove',{slot:friend.state.active,confirm:'on'});await assert.rejects(read('friend'));
});
test('stale commits never overwrite a newer edit or change group membership',async t=>{
 const {db,save,start,read,op}=await setup(t);
 await save('owner','task',{title:'Clean bottles',owner:'a'});
 await assert.rejects(execute(db,'owner','destroy',{home:start.home,version:start.version,confirm:'DELETE'}),e=>e.status===409);
 assert.equal((await read('owner')).state.tasks[0].title,'Clean bottles');
 const invitation=await op('owner','invite',{kind:'helper'});
 const results=await Promise.allSettled(['guest1','guest2'].map(name=>execute(db,name,'join',{kind:'helper',code:invitation.token,name,accept:'on'})));
 assert.equal(results.filter(x=>x.status==='fulfilled').length,1);
 await op('owner','destroy',{confirm:'DELETE'});
 assert.equal(db.db.prepare('SELECT count(*) AS n FROM members').get().n,0);
});
test('night coverage requires confirmation and each request has a single audience',async t=>{
 const {add,save,read}=await setup(t);
 await add('father','parent');
 const friend=await add('friend','helper');
 await add('other','helper');
 const shift=await save('owner','shift',{date:'2099-02-04',start:'21:00',end:'01:00',owner:'b'});
 const id=String(shift.state.shifts[0].id);
 await save('father','shiftAction',{},id,'agree');
 await assert.rejects(save('father','handoff',{},id));
 await assert.rejects(save('owner','handoff',{sure:'on'},id));
 await save('father','shiftAction',{},id,'cancel');
 const ask=await save('owner','shiftBackup',{recipient:friend.state.active,message:'Someone to help',date:future},id);
 const rid=String(ask.request);
 assert.equal((await read('other')).state.requests.length,0);
 await assert.rejects(save('other','answer',{},rid,'accept'));
 await save('friend','answer',{},rid,'accept');
 await save('owner','answer',{},rid,'missed');
 const r=(await read('friend')).state.requests[0];
 assert.equal(r.state,'closed');assert.equal('shift' in r,false);
 assert.equal((await read('owner')).state.shifts[0].status,'canceled');
});
test('device backups decrypt only with the original key and intact ciphertext',async()=>{
 const salt=crypto.getRandomValues(new Uint8Array(16)),password='test-only-passphrase';
 const key=await vault.derive(password,salt);
 const value={sample:false,personal:{a:{notes:['my confidential note']}}};
 const blob=await vault.seal(value,key,salt,1);
 assert.doesNotMatch(JSON.stringify(blob),/confidential/);
 assert.deepEqual((await vault.unlock(blob,password)).data,value);
 await assert.rejects(vault.unlock(blob,password+'incorrect'));
 await assert.rejects(vault.unlock({...blob,version:2},password));
});
test('managed API requires an identity, rejects cross-site writes and returns uncached data',async t=>{
 const {db}=await setup(t);
 const req=origin=>new Request('https://example.test/api/list',{method:'POST',headers:{origin,'x-cradlefolk':'1','content-type':'application/json'},body:'{}'});
 assert.equal((await handle(req('https://example.test'),db,null)).status,401);
 assert.equal((await handle(req('https://other.test'),db,'owner')).status,403);
 const r=await handle(req('https://example.test'),db,'owner');
 assert.match(r.headers.get('cache-control'),/no-store/);assert.equal((await r.json()).homes.length,1);
});
test('standalone registration, recovery, session revocation and account deletion',async t=>{
 const db=store();t.after(()=>db.close());
 const serve=localAPI(db);
 const call=(op,data={},cookie='')=>serve(new Request('https://example.test/api/'+op,{method:'POST',headers:{cookie,'x-cradlefolk':'1','content-type':'application/json'},body:JSON.stringify(data)}));
 const details={login:'familytest',pass:'a fake very long password'};
 const registered=await call('register',details);assert.equal(registered.status,200);
 const cookie=registered.headers.get('set-cookie');assert.match(cookie,/HttpOnly/);assert.match(cookie,/Secure/);
 assert.equal((await call('list',{},cookie)).status,200);
 const reset=await call('recover',{...details,recovery:(await registered.json()).recovery,pass:'replacement test passphrase'});
 assert.equal(reset.status,200);assert.equal((await call('list',{},cookie)).status,401);
 assert.equal((await call('login',details)).status,400);
 assert.equal((await call('deleteAccount',{confirm:'DELETE'},reset.headers.get('set-cookie'))).status,200);
});
test('a tab left open across two sign-ins cannot write as another family member',async t=>{
 const {db,add,read}=await setup(t);
 const {home,version}=await add('other','parent');
 await assert.rejects(execute(db,'other','change',{home,version,expectedSlot:'a',command:{key:'note',data:{title:'Wrong tab',text:'Private'}}}),e=>e.status===403);
 await assert.rejects(execute(db,'other','read',{home,version,expectedSlot:'a'}),e=>e.status===403);
 assert.equal((await read('other')).state.personal.b.notes.length,0);
});
