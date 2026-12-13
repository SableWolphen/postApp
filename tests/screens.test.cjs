'use strict';
// Lightweight render and action tests. No web server or dependencies.
const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
function build(hash=''){
 const nodes={};const node=x=>nodes[x]??={innerHTML:'',textContent:'',focus(){},scrollIntoView(){},querySelector:node,showModal(){this.open=true},close(){this.open=false},classList:{toggle(){},add(){},remove(){}},addEventListener(){}};
 const browser={location:{hash},scrollTo(){},addEventListener(){},print(){}};browser.top=browser;
 const ctx=vm.createContext({document:{body:node('body'),querySelector:node,addEventListener(){}},window:browser,setTimeout(){},clearTimeout(){}});
 const run=code=>vm.runInContext(code,ctx);
 for(const f of ['model','icons','app'])run(fs.readFileSync(path.join(__dirname,'..',f+'.js'),'utf8'));
 return {run,act:code=>run('changeState(...'+JSON.stringify(code.split(':'))+')'),save:v=>run('submit('+JSON.stringify(v)+')'),html:()=>nodes['#main'].innerHTML,modal:()=>nodes['#sheet'].innerHTML};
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
