'use strict';
// Lightweight render and action tests. No web server or dependencies.
const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
function build(hash='',mobile=false){
 const nodes={};const node=x=>nodes[x]??={innerHTML:'',textContent:'',focus(){},scrollIntoView(){},querySelector:node,showModal(){this.open=true},close(){this.open=false},classList:{toggle(){},add(){},remove(){}},addEventListener(){}};
 const browser={location:{hash},scrollTo(){},addEventListener(){},print(){}};browser.top=browser;
 const ctx=vm.createContext({document:{body:node('body'),querySelector:node,addEventListener(){}},window:browser,setTimeout(){},clearTimeout(){}});
 const run=code=>vm.runInContext(code,ctx);
 for(const f of ['model','icons',...(mobile?['mobile/screens']:[]),'app'])run(fs.readFileSync(path.join(__dirname,'..',f+'.js'),'utf8'));
 return {run,foot:()=>nodes['#foot'].innerHTML,act:code=>run('changeState(...'+JSON.stringify(code.split(':'))+')'),save:v=>run('submit('+JSON.stringify(v)+')'),html:()=>nodes['#main'].innerHTML,modal:()=>nodes['#sheet'].innerHTML};
}
test('desktop and mobile design gallery entry points render',()=>{
 for(const location of ['','#father','#baby','#journal','#helper','#doula','#village']){
  const u=build(location);assert.match(u.html(),/<h1>/);assert.doesNotMatch(u.html(),/>undefined</);
 }
});
test('all main screens and key sheets render in both parent views',()=>{
 const u=build();
 for(const id of ['a','b']){
  u.act('as:'+id);
  for(const dest of ['today','me:check','me:journal','me:care','baby:log','baby:memories','us:shifts','us:connect','us:plan','village:asks','village:circle','village:doula']){
   u.act('nav:'+dest);assert.match(u.html(),/<h1>/);assert.doesNotMatch(u.html(),/undefined|NaN/);
  }
  for(const k of ['ask','draft:1:b','note','question','check:0','prefs','switch','help','task','event','shift','memory','log:Pump','editLog:20','privacy','chat:0','visitors','invite','setup']){
   u.act(k);assert.match(u.modal(),/id="sheet-title"/);assert.doesNotMatch(u.modal(),/undefined|NaN/);u.act('close');
  }
 }
});
test('a parent can share one request, switch to the recipient and record the outcome privately',()=>{
 const u=build();u.act('draft:0:h');u.save({recipient:'h',date:'2099-03-30T12:00',message:'My visit'});
 assert.match(u.modal(),/Waiting for reply/);u.act('as:h');u.act('request:101');assert.match(u.modal(),/My visit/);u.act('answer:101:accept');u.act('as:a');u.act('request:101');u.act('answer:101:missed');u.act('as:h');assert.doesNotMatch(u.html(),/Still needed/);assert.match(u.html(),/Closed/);
});
test('a journal entry never appears in the other parent or doula pages',()=>{
 const u=build();u.act('note');u.save({title:'Example',text:'Testing <b>markup</b>'});u.act('nav:me:journal');assert.match(u.html(),/&lt;b&gt;markup/);
 for(const key of ['b','d','h']){u.act('as:'+key);if(key==='b')u.act('nav:me:journal');if(key==='d')u.act('nav:village');assert.doesNotMatch(u.html(),/markup/)}
});
test('family members see a visit recap, never a private professional note',()=>{
 const u=build();u.act('as:d');
 for(const screen of ['today','calendar','chat','work','village']){u.act('nav:'+screen);assert.match(u.html(),/<h1>/)}
 u.act('proNote');u.save({text:'Doula eyes only'});u.act('plan');u.save({title:'Recap',text:'Plan dinner'});u.act('as:a');u.act('nav:village:doula');
 assert.match(u.html(),/Plan dinner/);assert.doesNotMatch(u.html(),/Doula eyes only/);u.act('disconnect:d');u.save({});u.act('as:d');u.act('nav:village');assert.doesNotMatch(u.html(),/Maya|Doula eyes only|Plan dinner/);
});
test('all 21 phone previews load and match the selected route or sheet',()=>{
 const gallery=fs.readFileSync(path.join(__dirname,'..','design.html'),'utf8');
 const hashes=[...gallery.matchAll(/src="index.html(#[a-z]+)"/g)].map(m=>m[1]);
 assert.equal(new Set(hashes).size,21);
 for(const hash of hashes){
  const u=build(hash,true);
  assert.match(u.html(),/<h1>/,hash);
  assert.doesNotMatch(u.html()+u.modal()+u.foot(),/undefined|NaN/,hash);
  if(['#check','#setup','#help','#ask','#handoff','#recap','#backup'].includes(hash))assert.match(u.modal(),/id="sheet-title"/,hash);
 }
});
test('welcome leads to the correct mobile navigation for all four roles and back',()=>{
 const u=build('',true);
 for(const [id,visible,absent] of [['a','Village','Practice'],['b','Village','Practice'],['d','Practice','Baby'],['h','Offer help','Baby']]){
  assert.match(u.html(),/Try a sample view/);
  u.act('as:'+id);assert.match(u.foot(),new RegExp(visible));assert.doesNotMatch(u.foot(),new RegExp(absent));
  u.act('switch');u.act('launch');assert.equal(u.foot(),'');
 }
});
test('a solo household can keep baby features out of Today and skip all invitations',()=>{
 const u=build('',true);
 u.act('setup');u.save({name:'Sam',role:'Father',path:'Just my wellbeing'});
 assert.match(u.modal(),/Who’s with you/);
 u.save({title:'Parent',other:'',baby:'',born:'',hide:'on'});
 assert.match(u.html(),/Sam/);
 assert.doesNotMatch(u.foot()+u.html(),/nav:baby|Quick log|together.webp/);
 u.act('ask');assert.match(u.modal(),/Who could help/);
 u.act('switch');assert.doesNotMatch(u.modal(),/as:b|as:h/);
});
test('a declined night plan can lead to one reviewed helper request and no automatic handoff',()=>{
 const u=build('#mom',true);
 u.act('well');u.save({title:'Rest',text:'Personal context'});
 u.act('shift');u.save({owner:'b',date:'2099-03-30',start:'22:30',end:'01:15'});
 u.act('as:b');u.act('shiftAction:102:decline');assert.equal(u.run('S.requests.length'),0);
 u.act('as:a');u.act('nav:us:shifts');assert.match(u.html(),/Find backup help/);
 u.act('shiftBackup:102');assert.match(u.modal(),/2099-03-30T22:30/);
 assert.doesNotMatch(u.modal(),/Leo|Personal context/);assert.equal(u.run('S.requests.length'),0);
 u.save({date:'2099-03-30T22:30',message:'Could you come by?',recipient:'h'});
 assert.equal(u.run('S.requests.length'),1);
 assert.equal(u.run("M.addRequest(S,{to:'h',title:'Duplicate',shift:102})"),false);
 u.act('as:h');u.act('request:103');assert.match(u.modal(),/Could you come by/);
 assert.doesNotMatch(u.modal(),/Leo|Personal context|declined/i);
 assert.equal(u.run("'shift' in M.viewers(S,'h')[0]"),false);
 u.act('answer:103:accept');assert.equal(u.run('S.shifts[0].status'),'declined');
 u.act('as:a');u.act('nav:us:shifts');assert.match(u.html(),/View support request/);
});
test('a backup for a declined request is editable, restricted to the new recipient and tracked once',()=>{
 const u=build('#mom',true);
 u.act('draft:0:b');u.save({recipient:'b',date:'2099-03-30T21:00',message:'Original request'});
 u.act('as:b');u.act('answer:101:decline');u.act('as:a');u.act('request:101');u.act('backup:101');
 assert.match(u.modal(),/Original request/);assert.equal(u.run('S.requests.length'),1);
 u.save({recipient:'h',date:'2099-03-30T21:00',message:'New request'});
 u.act('request:101');assert.match(u.modal(),/View backup request/);
 u.act('as:h');u.act('request:102');assert.match(u.modal(),/New request/);
 assert.doesNotMatch(u.modal(),/Original request|Leo/);
 assert.equal(u.run("'previous' in M.viewers(S,'h')[0]"),false);
});
test('the phone handoff and visit summary show only the intended details',()=>{
 const u=build('#father',true);
 u.run("priv().pumps.push({id:81,type:'Pump',time:M.stamp(),value:'Private pump'})");
 u.act('handoff:40');assert.match(u.modal(),/Bottle · 75 ml/);assert.doesNotMatch(u.modal(),/Private pump/);
 u.save({sure:'on'});assert.equal(u.run('S.shifts[0].status'),'active');
 u.act('question');u.save({text:'Selected question'});u.act('question');u.save({text:'Omitted question'});
 u.act('well');u.save({title:'Rest',text:'Hidden thought'});
 u.act('summary');u.save({q101:'on'});
 assert.match(u.modal(),/Selected question/);assert.doesNotMatch(u.modal(),/Hidden thought|Omitted question/);
 u.act('as:a');u.act('nav:me:check');assert.doesNotMatch(u.html(),/Hidden thought/);
});
