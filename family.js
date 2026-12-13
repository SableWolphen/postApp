'use strict';
// Shared by the server and the independent, encrypted device workspace.
// Callers pass the verified membership slot. Session and invitation secrets never enter the view.
function createFamilyRules(M){
 class Problem extends Error{constructor(message,status=400){super(message);this.status=status}}
 const requireValue=(ok,msg='Check the highlighted details and try again.',status=400)=>{if(!ok)throw new Problem(msg,status)};
 const permit=ok=>requireValue(ok,'This action is unavailable for this account.',403);
 const clean=(v,max=600,optional=false)=>{
  if(optional&&(v===undefined||v===''))return '';
  requireValue(typeof v==='string'&&v.length<=max&&(!/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(v))&&(optional||v.trim().length>0),'Check the required text and length.');
  return v.trim();
 };
 function choice(value,items){requireValue(items.includes(value),'Choose an available option.');return value}
 const title=v=>choice(v,['Mother','Father','Parent','Caregiver']);
 const focus=v=>choice(v,Object.keys(M.paths));
 const date=v=>{
  requireValue(typeof v==='string'&&/^\d{4}-\d\d-\d\d$/.test(v)&&Number.isFinite(Date.parse(v))&&new Date(v).toISOString().slice(0,10)===v,'Enter a valid date.');
  return v;
 };
 const clock=v=>{requireValue(typeof v==='string'&&/^([01]\d|2[0-3]):[0-5]\d$/.test(v),'Enter a valid time.');return v};
 const stamp=v=>{requireValue(typeof v==='string'&&v[10]==='T');return date(v.slice(0,10))+'T'+clock(v.slice(11))};
 function timeIn(zone,ms=Date.now()){
  let f;
  try{f=new Intl.DateTimeFormat('sv-SE',{timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'})}
  catch{throw new Problem('Choose a valid time zone.')}
  const d=Object.fromEntries(f.formatToParts(new Date(ms)).map(p=>[p.type,p.value]));
  return `${d.year}-${d.month}-${d.day}T${d.hour}:${d.minute}`;
 }
 function household(data){
  const s=M.create(false);
  s.zone=clean(data.zone||'UTC',80);
  const today=timeIn(s.zone).slice(0,10);
  s.people={a:{name:clean(data.name,26),title:title(data.title),color:'peach'}};
  s.personal={a:{...M.personal(focus(data.path)),hidden:!!data.hide}};
  s.clients=[blankClient(s)];
  s.baby=clean(data.baby,26,true)||'Baby';
  s.born=data.born?date(data.born):'';
  requireValue(s.born<=today,'The birth date cannot be in the future.');
  s.invitations=[];s.hours='Contact your doula to agree on response times.';
  s.nights={};s.id=0;
  return s;
 }
 function blankClient(s){
  return {name:M.family(s),phase:'Postpartum',notes:[],messages:[],plan:[],package:'',invoices:[]};
 }
 function join(s,kind,data){
  const name=clean(data.name,26);
  if(kind==='parent'){
   permit(!s.parentB&&!s.parentRetired);
   s.parentB=true;s.people.b={name,title:title(data.title),color:'blue'};
   s.personal.b=M.personal(focus(data.path));
   s.clients[0].name=M.family(s);
   return 'b';
  }
  if(kind==='doula'){
   permit(!s.doula);s.doula=true;s.people.d={name,title:'Doula',color:'lilac'};
   s.clients=[blankClient(s)];return 'd';
  }
  permit(kind==='helper');
  const slot='h'+(++s.id);
  s.people[slot]={name,title:'Family helper',color:'gold'};
  return slot;
 }
 function remove(s,slot){
  permit(slot!=='a'&&Object.hasOwn(s.people,slot));
  delete s.nights[slot];
  if(slot==='b'){
   // Never recycle an old parent identity into a different adult's account.
   s.parentB=false;s.parentRetired=true;
   delete s.people.b;delete s.personal.b;s.personal.a.share=null;
   s.requests=s.requests.filter(r=>r.by!=='b'&&r.to!=='b');
   s.tasks.forEach(t=>{if(t.owner!=='a')t.owner='a'});
   s.shifts=[];s.clients[0].name=M.family(s);s.invitations=[];
  }else if(slot==='d'){
   M.disconnect(s,slot);delete s.people.d;
   s.clients=[blankClient(s)];s.hours='Contact your doula to agree on response times.';
  }else M.disconnect(s,slot);
 }
 function view(s,slot){
  permit(Object.hasOwn(s.people,slot));
  const isParent=M.isParent(slot),doula=slot==='d',p=s.people;
  const output={
   sample:false,active:slot,zone:s.zone,night:!!s.nights[slot],parentB:s.parentB,
   people:{a:p.a,...(s.parentB?{b:p.b}:{}),[slot]:p[slot]},requests:M.viewers(s,slot),
   visibleTo:[],ideas:s.ideas.filter(i=>isParent||i.by===slot),
   clients:[blankClient(s)],personal:{},events:[],doula:false
  };
  if(isParent){
   for(const k of ['people','visits','visibleTo','baby','born','events','tasks','shifts','activity','sleeping','memories','parentRetired'])output[k]=s[k];
   output.personal[slot]=s.personal[slot];
   if(s.parentB){
    const other=slot==='a'?'b':'a',share=s.personal[other].share;
    output.personal[other]={share:share?.day===timeIn(s.zone).slice(0,10)?share:null};
   }
   output.invitations=s.invitations.filter(i=>i.until>Date.now()).map(({id,kind,until})=>({id,kind,until}));
  }else if(doula){
   output.events=s.events.filter(e=>e.kind==='Doula visit');
  }else if(s.visibleTo.includes(slot)){
   output.visits=s.visits;output.visibleTo=[slot];
  }
  if((isParent||doula)&&s.doula){
   output.doula=true;output.hours=s.hours;
   output.clients=[{...s.clients[0],notes:doula?s.clients[0].notes:[]}];
  }
  return structuredClone(output);
 }
 function mutate(s,who,cmd){
  permit(Object.hasOwn(s.people,who));
  const {key,id,more}=cmd,d=cmd.data||{};
  const num=Number(id),isParent=M.isParent(who),pro=who==='d',p=s.personal[who],c=s.clients[0];
  const now=timeIn(s.zone),today=now.slice(0,10);
  const lookup=(arr,n=num)=>{const x=arr.find(y=>y.id===n);requireValue(x,'This item is no longer available.',409);return x};
  const insert=(arr,data)=>{const x={...data,id:++s.id};arr.unshift(x);return x};
  const edit=(arr,data)=>id&&id!=='new'?Object.assign(lookup(arr),data):insert(arr,data);
  const text=()=>clean(d.text),headline=()=>clean(d.title,90);
  s.active=who;
  if(key==='night'){s.nights[who]=!!d.night;return}
  if(key==='answer'){
   permit(M.setRequest(s,num,more,who));return {request:num};
  }
  if(key==='cancelOffer'){
   const offer=lookup(s.ideas);permit(offer.by===who&&!offer.status);s.ideas.splice(s.ideas.indexOf(offer),1);return;
  }
  if(key==='offer'||key==='suggest'){
   permit(key==='suggest'?pro:!isParent&&!pro);
   insert(s.ideas,{by:who,text:text(),status:''});return;
  }
  if(key==='chat'){
   permit((isParent||pro)&&s.doula);
   c.messages.push({by:who,time:now,text:text()});return;
  }
  if(key==='event'){
   permit(isParent||pro);
   const prior=id&&id!=='new'?lookup(s.events):null;
   const kind=choice(d.kind,['Family','Appointment','Together','Doula visit']);
   if(pro)permit(kind==='Doula visit'&&(!prior||prior.kind==='Doula visit'));
   if(kind==='Doula visit')permit(s.doula&&(!prior||prior.kind==='Doula visit'));
   if(prior?.kind==='Doula visit')permit(kind===prior.kind);
   edit(s.events,{title:headline(),date:date(d.date),time:clock(d.time),notes:clean(d.notes,600,true),kind,client:0});return;
  }
  if(key==='delete'){
   let arr;
   if(id==='proNote'&&pro)arr=c.notes;
   if(id==='event'&&(pro||isParent))arr=s.events;
   if(isParent){
    const mine={check:p.checks,well:p.care,note:p.notes,question:p.questions,memory:s.memories,task:s.tasks,log:p.pumps.some(x=>x.id===+more)?p.pumps:s.activity};
    if(Object.hasOwn(mine,id))arr=mine[id];
   }
   permit(arr);const entry=lookup(arr,Number(more));
   if(pro&&id==='event')permit(entry.kind==='Doula visit');
   if(id==='check'&&arr[0]===entry)p.share=null;
   arr.splice(arr.indexOf(entry),1);return;
  }
  if(pro){
   switch(key){
    case 'proNote':edit(c.notes,{text:text(),time:now});return;
    case 'plan':insert(c.plan,{title:headline(),text:text(),time:now});return;
    case 'hours':s.hours=clean(d.hours,90);return;
    case 'package':c.package=headline();return;
    case 'invoice':{
     const amount=Number(d.amount);requireValue(amount>=.01&&amount<=99999&&/^\d+(\.\d{1,2})?$/.test(String(d.amount)),'Check the amount in USD.');
     insert(c.invoices,{title:headline(),amount,paid:false});return;
    }
    case 'paid':{const bill=lookup(c.invoices);bill.paid=!bill.paid;return}
    default:permit(false);
   }
  }
  permit(isParent);
  switch(key){
   case 'prefs':
    s.people[who].name=clean(d.name,26);s.people[who].title=title(d.title);
    p.path=focus(d.path);p.hidden=!!d.hide;s.nights[who]=!!d.night;c.name=M.family(s);break;
   case 'check':{
    const mood=choice(Number(d.mood),[0,1,2,3,4]);
    const need=choice(d.need,['Skip','Time to rest','A meal','A listening ear','Practical help','A moment together','Nothing today']);
    insert(p.checks,{time:now,mood,need,energy:choice(d.energy,['Skip','Low','Medium','High']),sleep:choice(d.sleep,['Skip','Not much','Some','Enough']),note:clean(d.note,600,true)});
    p.share=d.share&&s.parentB?{day:today,mood,need}:null;break;
   }
   case 'unshare':p.share=null;break;
   case 'well':case 'note':edit(key==='well'?p.care:p.notes,{title:headline(),text:text(),time:now});break;
   case 'question':edit(p.questions,{text:text(),time:now});break;
   case 'babySettings':s.baby=clean(d.name,26);s.born=d.date?date(d.date):'';requireValue(s.born<=today,'Choose a past or current birth date.');break;
   case 'log':case 'editLog':{
    const old=key==='editLog'?lookup(M.myLogs(s,who)):null;
    const type=old?.type||choice(id,Object.keys(M.logs));
    const value={type,time:stamp(d.time),value:clean(d.value,90),note:clean(d.note,600,true),author:old?.author||who};
    requireValue(value.time<=now,'The entry cannot be in the future.');
    if(old)Object.assign(old,value);else insert(type==='Pump'?p.pumps:s.activity,value);
    break;
   }
   case 'startSleep':requireValue(!s.sleeping,'A timer is already running.');s.sleeping={time:now,started:Date.now(),author:who};break;
   case 'endSleep':case 'discardSleep':
    requireValue(s.sleeping,'The timer has ended.');
    if(key==='endSleep'){
     const mins=Math.floor((Date.now()-s.sleeping.started)/60000);
     insert(s.activity,{type:'Sleep',value:mins<1?'Less than a minute':mins+' min',time:s.sleeping.time,author:s.sleeping.author});
    }
    s.sleeping=null;break;
   case 'memory':{
    const day=date(d.date);requireValue(day<=today);
    let photo=id?lookup(s.memories).photo:null;
    if(d.removePhoto)photo=null;
    if(d.photo){requireValue(typeof d.photo==='string'&&d.photo.length<=85000&&/^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/=]+$/.test(d.photo),'Use a smaller JPEG, PNG or WebP photo.');photo=d.photo}
    edit(s.memories,{text:text(),date:day,by:who,photo});break;
   }
   case 'task':{
    const owner=choice(d.owner,s.parentB?['a','b','both']:['a']);
    edit(s.tasks,{owner,title:headline(),done:id?lookup(s.tasks).done:false});break;
   }
   case 'taskDone':{const t=lookup(s.tasks);t.done=!t.done;break}
   case 'shift':{
    permit(s.parentB);
    const start=clock(d.start),end=clock(d.end),day=date(d.date),owner=choice(d.owner,['a','b']);
    requireValue(start!==end&&day+'T'+start>=now,'Choose an upcoming shift with different start and end times.');
    const range=x=>[x.date+'T'+x.start,(x.end<x.start?new Date(Date.parse(x.date)+86400000).toISOString().slice(0,10):x.date)+'T'+x.end];
    const [a,b]=range({start,end,date:day});
    requireValue(!s.shifts.some(t=>{const [l,r]=range(t);return ['active','agreed','proposed'].includes(t.status)&&a<r&&l<b}),'That overlaps an existing shift.');
    insert(s.shifts,{date:day,start,end,owner,by:who,status:who===owner?'agreed':'proposed'});break;
   }
   case 'shiftAction':permit(['agree','decline','cancel'].includes(more)&&M.setShift(s,num,more));break;
   case 'handoff':{
    const x=lookup(s.shifts);
    requireValue(!!d.sure&&M.setShift(s,num,x.status==='active'?'finish':'start'),'Confirm the handoff in person and check the current shift.');break;
   }
   case 'visitors':s.visits=clean(d.visits);s.visibleTo=Object.keys(s.people).filter(k=>k.startsWith('h')&&d['see'+k]);break;
   case 'draft':case 'backup':case 'shiftBackup':{
    const prior=key==='backup'?lookup(s.requests):null;
    const shift=key==='shiftBackup'?num:prior?.shift;
    if(key==='shiftBackup')permit(shift>0);
    const subject=shift?'Help with a night shift':prior?.title||Object.keys(M.asks)[num];
    requireValue(subject&&stamp(d.date)>=now,'Choose a current or future time.');
    permit(Object.hasOwn(s.people,d.recipient)&&typeof d.recipient==='string');
    const r=M.addRequest(s,{to:d.recipient,title:subject,message:clean(d.message),date:d.date,previous:prior?.id,shift});
    requireValue(r,'Choose an available recipient or open the existing request.');
    return {request:r.id};
   }
   case 'idea':{
    const o=lookup(s.ideas);permit(!o.status);o.status=choice(more,['Accepted','Declined']);break;
   }
   default:permit(false);
  }
 }
 return {Problem,requireValue,permit,household,view,mutate,join,remove,timeIn};
}
if(typeof module!=='undefined')module.exports=createFamilyRules;
