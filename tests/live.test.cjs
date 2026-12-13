'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const {store}=require('../server/sqlite.mjs');
const {handle,execute}=require('../server/api.mjs');
const later=()=>new Promise(resolve=>setImmediate(resolve));
async function app(db,identity,mobile=true,hash=''){
 const nodes={};
 function node(key){
  return nodes[key]??={innerHTML:'',textContent:'',focus(){},scrollIntoView(){},querySelector:node,showModal(){this.open=true},close(){this.open=false},classList:{toggle(){},add(){},remove(){}},addEventListener(){}};
 }
 const location={hash,protocol:'https:'},window={location,scrollTo(){},addEventListener(){}};
 window.top=window;
 let pending;
 const invoke=(url,opts)=>pending=handle(new Request('https://app.test'+url,opts),db,identity);
 async function settle(){
  do{const call=pending;await call;await later();if(call===pending)return}while(true);
 }
 const ctx=vm.createContext({document:{body:node('body'),querySelector:node,addEventListener(){}},window,location,navigator:{},fetch:invoke,AbortSignal,structuredClone,TextEncoder,TextDecoder,URL,crypto,setTimeout(){},setInterval(){},clearTimeout(){}});
 const run=code=>vm.runInContext(code,ctx);
 for(const f of ['model','icons',...(mobile?['mobile/screens']:[]),'family','vault','account','app'])run(fs.readFileSync(path.join(__dirname,'..',f+'.js'),'utf8'));
 await settle();
 const act=async code=>{run('changeState(...'+JSON.stringify(code.split(':'))+')');await settle()};
 const save=async data=>{run('Account.submitForm('+JSON.stringify(data)+')');await settle()};
 return {run,act,save,root:()=>node('#main').innerHTML,footer:()=>node('#foot').innerHTML,modal:()=>node('#sheet').innerHTML,error:()=>node('#error').textContent||node('#toast').textContent};
}
const family={name:'Robin',title:'Mother',path:'Adjusting to parenthood',baby:'Birdie'};
for(const mobile of [true,false])test(`signed-in ${mobile?'phone':'website'} opens a clean household, saves notes and reopens it`,async t=>{
 const db=store();t.after(()=>db.close());
 const p=await app(db,'parent',mobile);
 assert.match(p.root(),/Set up my family/);
 await p.act('cfNew');await p.save(family);
 assert.match(p.root(),/Robin/,p.error());
 assert.doesNotMatch(p.root(),/Maya|Olive|undefined|NaN/);
 for(const item of ['me:check','me:journal','me:care','baby:log','baby:memories','us:shifts','us:connect','us:plan','village:asks','village:circle','village:doula']){
  await p.act('nav:'+item);assert.doesNotMatch(p.root(),/undefined|NaN|Maya|Olive|Elena/);
 }
 await p.act('note');await p.save({title:'After the visit',text:'Test journal entry'});
 await p.act('nav:me:journal');assert.match(p.root(),/Test journal entry/,p.error());
 await p.act('cfHome');assert.doesNotMatch(p.root()+p.modal(),/Test journal entry/);
 const home=(await execute(db,'parent','list',{})).homes[0].home;
 const fresh=await app(db,'parent',mobile);
 await fresh.act('cfOpen:'+home);await fresh.act('nav:me:journal');
 assert.match(fresh.root(),/Test journal entry/);
 await fresh.act('as:d');assert.equal(fresh.run('S.active'),'a');
});
test('signed-in co-parent, helper and doula render from filtered server data',async t=>{
 const db=store();t.after(()=>db.close());
 const {home}=await execute(db,'owner','create',family);
 for(const [kind,links] of [['parent',['baby:log','us:shifts','us:connect','village:doula']],['helper',['hands','today']],['doula',['village','calendar','work','chat']]]){
  const {version}=await execute(db,'owner','read',{home});
  const {token}=await execute(db,'owner','invite',{kind,home,version});
  const user=await app(db,kind);
  await user.act('cfCode');await user.save({code:token});await user.save({...family,name:kind,accept:'on'});
  assert.ok(user.run('Account.live()'),user.error());
  for(const dest of links){await user.act('nav:'+dest);assert.doesNotMatch(user.root(),/undefined|NaN|Maya|Olive|Elena/)}
  if(kind!=='parent')assert.doesNotMatch(user.footer(),/nav:baby/);
 }
});
test('gallery hashes bypass accounts while unrelated links stay on the real app',async t=>{
 const db=store();t.after(()=>db.close());
 const u=await app(db,'one',true,'#unknown');
 assert.match(u.root(),/Set up my family/);
 const demo=await app(db,'one',true,'#mom');
 assert.match(demo.root(),/Maya/);assert.equal(demo.run('Account.live()'),false);
});
