'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const M=require('../model.js');
const req=(s,to='b')=>M.addRequest(s,{title:'A little rest',message:'Can you take over?',date:M.stamp(),to});
test('a family can begin with one parent and no assigned doula',()=>{
 const s=M.create(false);assert.equal(s.doula,false);assert.equal(s.parentB,false);assert.equal(M.allowed(s,'b'),false);
 assert(!req(s));assert.equal(s.activity.length,0);assert.equal(s.clients[0].messages.length,0);
});
test('private notes stay separate even when mood and need are shared',()=>{
 const s=M.create(),mood=3, need='Time off';
 M.checkin(s,{mood,need,note:'private string',energy:'Low',sleep:'Some'},true);
 assert.deepEqual(s.personal.a.share,{mood,need,day:M.day()});assert.equal(s.personal.b.share,null);
 s.active='b';M.checkin(s,{mood:4,need:'Coffee'},false);assert.equal(s.personal.a.checks[0].note,'private string');
 s.active='a';M.checkin(s,{mood,need},false);assert.equal(s.personal.a.share,null);
});
test('the family timeline includes shared entries and only the viewer’s own pumping history',()=>{
 const s=M.create();s.personal.b.pumps.push({id:5,type:'Pump',value:'42 ml',time:M.stamp()});
 assert.equal(M.myLogs(s,'a').length,3);assert.equal(M.myLogs(s,'b').length,4);
});
test('asking, agreeing and actually getting support are separate',()=>{
 const s=M.create(),r=req(s);assert.equal(r.state,'open');assert(!M.setRequest(s,r.id,'accept','a'));assert(!M.setRequest(s,r.id,'accept','h'));
 assert.deepEqual(M.viewers(s,'d'),[]);assert.deepEqual(M.viewers(s,'h'),[]);
 assert(M.setRequest(s,r.id,'accept','b'));assert(!M.setRequest(s,r.id,'received','b'));assert(M.setRequest(s,r.id,'missed','a'));
 assert.equal(r.state,'missed');assert(!M.setRequest(s,r.id,'received','a'));assert.equal(s.requests.length,1);
});
test('refusal, expiry, withdrawal and cancellation never invite an automatic backup',()=>{
 for(const action of ['decline','expiry','withdraw','cancel']){
 const s=M.create(),r=req(s);if(action==='cancel')assert(M.setRequest(s,r.id,'accept','b'));
 assert(M.setRequest(s,r.id,action,['withdraw','expiry'].includes(action)?'a':'b'));assert.equal(s.requests.length,1);
 assert(!M.setRequest(s,r.id,'accept','b'));assert.equal(M.viewers(s,'h').length,0);
 if(action==='withdraw')assert.equal(M.viewers(s,'b').length,0);
 const n=req(s,'h');assert.equal(n.state,'open');assert.deepEqual(M.viewers(s,'h').map(x=>x.id),[n.id]);
 }
});
test('removing a helper withdraws open requests and visitor access',()=>{
 const s=M.create();const r=req(s,'h');s.visibleTo=['h'];M.disconnect(s,'h');
 assert(!M.allowed(s,'h'));assert.equal(r.state,'withdrawn');assert.deepEqual(s.visibleTo,[]);assert(!M.setRequest(s,r.id,'accept','h'));
});
test('disconnecting a doula retains other families and household events',()=>{
 const s=M.create();s.events.push({kind:'Doula visit',client:1});M.disconnect(s,'d');
 assert(!s.doula);assert(!s.events.some(x=>x.kind==='Doula visit'&&x.client===0));assert(s.events.some(x=>x.client===1));assert(s.events.some(x=>x.kind==='Family'));
});
test('only the scheduled adult starts or finishes a handoff and only one shift can run',()=>{
 const s=M.create();s.shifts.push({id:50,owner:'a',status:'proposed'});
 assert(!M.setShift(s,40,'start'));assert(!M.setShift(s,50,'start'));assert(M.setShift(s,50,'agree'));assert(M.setShift(s,50,'start'));
 s.active='b';assert(!M.setShift(s,40,'start'));assert(!M.setShift(s,50,'finish'));s.active='a';assert(M.setShift(s,50,'finish'));s.active='b';assert(M.setShift(s,40,'start'));
});
