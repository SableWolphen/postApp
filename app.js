'use strict';
const M=Cradlefolk, $=sel=>document.querySelector(sel), root=$('#main'), sheet=$('#sheet');
const moods=['Rough','Low','Okay','Good','Great'];
const parentTabs=[['today','Today'],['me','Me'],['baby','Baby'],['us','Us'],['village','Village']];
const proTabs=[['today','Today'],['village','Clients'],['calendar','Visits'],['chat','Inbox'],['work','Practice']];
const helperTabs=[['today','Requests'],['hands','Offer help']];
let S=M.create(),page='today',sub='',pickDay=M.day(),filter='All',client=0,night=false,toastId=0,modalState=null,setup={};
const self=()=>S.active,me=()=>S.people[self()],priv=()=>S.personal[self()],partner=()=>self()==='a'?'b':'a',pro=()=>self()==='d',parent=()=>M.isParent(self());
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const name=id=>esc(S.people[id]?.name||'Former helper');
const shortName=id=>esc((S.people[id]?.name||'').split(/\s+/)[0]);
const baby=()=>esc(S.baby);
const days=(d,offset=0)=>M.day(offset,d+'T12:00');
const fmt=(d,opt={month:'short',day:'numeric'})=>new Date(d.length===10?d+'T12:00':d).toLocaleDateString('en-US',opt);
const niceDate=d=>d===M.day()?'Today':d===M.day(1)?'Tomorrow':fmt(d);
const time=t=>{if(!t)return '';const [hh,mm]=t.slice(-5).split(':');return `${+hh%12||12}:${mm} ${+hh>=12?'pm':'am'}`};
const when=s=>`${niceDate(s.slice(0,10))} · ${time(s)}`;
function relative(ts){let m=Math.max(0,Math.floor((Date.parse(M.stamp()+'Z')-Date.parse(ts+'Z'))/60000));return m<1?'Just now':m<60?m+' min ago':m<1440?Math.floor(m/60)+'h '+m%60+'m ago':when(ts)}
function age(){if(!S.born)return '';const n=Math.floor((Date.parse(M.day())-Date.parse(S.born))/86400000);return n<7?`${n} ${n===1?'day':'days'} old`:`${Math.floor(n/7)} ${n<14?'week':'weeks'} old`}
const sym=(k,c='green')=>`<span class="tile ${c}">${icon(k)}</span>`;
const avatar=(u,big=false)=>`<span class="avatar ${S.people[u]?.color||'peach'} ${big?'large':''}">${esc((S.people[u]?.name||'?').slice(0,1).toUpperCase())}</span>`;
const act=(code,body,cls='text',extra='')=>`<button type="button" class="${cls}" data-act="${esc(code)}" ${extra}>${body}</button>`;
const action=(k,label,i='',c='mainbtn')=>act(k,(i?icon(i):'')+label,c);
const small=(k,i,label)=>act(k,icon(i),'circle',`aria-label="${esc(label)}" title="${esc(label)}"`);
const label=(title,more='',size='h2')=>`<div class="between"><${size}>${title}</${size}>${more}</div>`;
const panel=(title,body,more='',cls='')=>`<section class="card ${cls}">${title?label(title,more):''}${body}</section>`;
const list=(html)=>`<div class="list">${html}</div>`;
const line=(ico,title,detail='',end='',cls='')=>`<div class="row ${cls}">${ico}<div class="grow"><strong>${title}</strong>${detail?`<div class="meta">${detail}</div>`:''}</div>${end}</div>`;
const flag=(msg,color='green')=>`<span class="flag ${color}">${msg}</span>`;
const empty=txt=>`<p class="empty">${txt}</p>`;
const audience=(txt='Only you',i='lock')=>`<p class="audience">${icon(i)}${localOnly()?'Only on this device':txt}</p>`;
const intro=(title,desc='',buttons='',eyebrow='')=>`<div class="intro"><div>${eyebrow?`<div class="eyebrow">${eyebrow}</div>`:''}<h1>${title}</h1>${desc?`<p>${desc}</p>`:''}</div>${buttons?`<div class="actions">${buttons}</div>`:''}</div>`;
const grid=(left,right)=>`<div class="grid"><div class="stack">${left}</div><div class="stack">${right}</div></div>`;
const tabs=(entries,current,action='sub')=>`<div class="tabs">${entries.map(([key,title])=>act(`${action}:${key}`,title,'tab',`aria-pressed="${key===current}"`)).join('')}</div>`;
const privacy=()=>audience('Only you');
const datestr=()=>fmt(M.day(),{weekday:'long',month:'long',day:'numeric'});
const photos=new Set();
function addText(t){return `<p class="preserve">${esc(t)}</p>`}
function say(text){const t=$('#toast');clearTimeout(toastId);t.textContent=text; t.classList.add('on');toastId=setTimeout(()=>t.classList.remove('on'),4000)}
function setPage(key,topic=''){
 page=key;sub=topic||(key==='me'?'check':key==='baby'?'log':key==='us'?'plan':key==='village'?'circle':'');
 pickDay=M.day();filter='All';closeSheet();render();window.scrollTo({top:0,behavior:'instant'});root.focus({preventScroll:true});
}
const account=typeof Account==='undefined'?null:Account;
const live=()=>!!account?.live(),localOnly=()=>!!account?.local();
const appMode=typeof CradleMobile!=="undefined";
function render(){
 const nav=pro()?proTabs:parent()?parentTabs.filter(([k])=>k!=='baby'||(!priv().hidden)):helperTabs;
 const home=nav.find(x=>x[0]===page)||nav[0];page=home[0];
 document.title=`${home[1]} · Cradlefolk`;
 document.body.classList.toggle('night',night);
 $('meta[name="theme-color"]').content=night?'#152729':'#FCFAF6';
 if(account&&!account.preview&&!live())return account.welcome();
 document.body.classList.remove('starting');
 if(appMode)return CradleMobile.render(nav);
 $('#header').innerHTML=`<div class="topbar">
  ${act('nav:today','<img src="art/heart.svg" alt="">Cradlefolk','brand')}
  <nav class="nav" aria-label="Main">${nav.map(([k,t])=>act('nav:'+k,icon(k)+`<span>${localOnly()&&k==='us'?'Plan':t}</span>`,'navitem',k===page?'aria-current="page"':'')).join('')}</nav>
  <div class="controls">${act('help',icon('shield')+'<span>Urgent help</span>','urgent','aria-label="Urgent help"')}${small('night',night?'sun':'moon',night?'Day mode':'Night mode')}
  ${act('switch',avatar(self())+`<span class="userlabel">${shortName(self())}<small>${esc(me().title)}</small></span>`+icon('down'),'switch','aria-label="Open profile and settings" title="Open profile and settings"')}</div></div>`;
 root.innerHTML=pro()?professional():parent()?({today:todayPage,me:mePage,baby:babyPage,us:usPage,village:villagePage}[page]||todayPage)():helperPage();
 $('#foot').innerHTML=live()?`<div class="foot"><span>${localOnly()?'On this device':account.offline()?'Offline · refresh to reconnect':'Shared household'}</span>${act('switch','Account')}${act('help','Urgent help')}<a href="index.html">Phone layout</a></div>`:`<div class="foot"><span>Design demo · Fictional data · Clears on refresh</span>${window.top===window?'<a href="index.html" target="_blank" rel="noopener">Open app</a><a href="design.html" target="_blank" rel="noopener">Mobile views</a>':''}${action('switch','Switch view','swap','text')}${act('setup','Set up a family')}${act('help','U.S. support')}${act('reset','Reset demo')}</div>`;
}
function moodBar(selected=-1,form=false){
 return `<div class="faces">${moods.map((m,i)=>form?`<label class="feeling"><input type="radio" name="mood" required value="${i}" ${i===selected?'checked':''}>${face(i)}<span>${m}</span></label>`:act(`check:${i}`,face(i)+`<span>${m}</span>`,'feeling',`aria-label="Check in as ${m}"`)).join('')}</div>`;
}
function moodHero(){
 const c=priv().checks[0],recent=c?.time.slice(0,10)===M.day();
 return `<section class="hero"><div class="herotext"><span class="mini">${icon('leaf')} Daily check-in</span><h2>${recent?'How are you now?':'How are you feeling?'}</h2>${moodBar()}<div class="subtle">${recent?`Last check-in · ${moods[c.mood]} at ${time(c.time)}`:icon('lock')+'Private unless you share'}</div></div><img src="${priv().hidden||!S.parentB?'art/home.svg':'art/together.webp'}" width="850" height="638" alt=""></section>`;
}
function quickLog(){
 const l=M.myLogs(S,self());
 return panel('Quick log',`<div class="quick">${Object.entries(M.logs).slice(0,4).map(([k,[i,c]])=>{
  const item=l.find(t=>t.type===k),running=k==='Sleep'&&S.sleeping;
  return act(running?'endSleep':`log:${k}`,sym(i,c)+`<strong>${running?'End sleep':k}</strong><small>${running?'Since '+time(S.sleeping.time):item?relative(item.time):'Add entry'}</small>`,'quickbtn')
 }).join('')}</div>`,act('nav:baby',`${baby()}’s log`));
}
function activityView(limit=100){
 const items=M.myLogs(S,self()).filter(x=>limit!==100||(filter==='All'||x.type===filter)&&x.time.slice(0,10)===pickDay).slice(0,limit);
 return (S.sleeping&&(limit!==100||pickDay===M.day()&&(filter==='All'||filter==='Sleep'))?line(sym('timer','lilac'),'Sleeping',`Since ${when(S.sleeping.time)}`,act('endSleep','End sleep','soft')):'')+
 list(items.map(x=>line(sym(...M.logs[x.type]),`${x.type} · ${esc(x.value)}`,`${x.type==='Pump'?'Only you':name(x.author)}${x.note?' · '+esc(x.note):''}`,`<div class="endcol">${limit===100?time(x.time):when(x.time)}${small('editLog:'+x.id,'edit','Edit '+x.type+' entry')}</div>`)).join('')||empty('No entries here yet. Use Quick log when you’re ready.'));
}
function dayStrip(){
 const i=(new Date(pickDay+'T12:00').getDay()+6)%7;
 return `<div class="weekhead">${act('week:-7','Previous')}${act('day:'+M.day(),'Today','soft')}${act('week:7','Next week')}</div><div class="week">${Array.from({length:7},(_,j)=>{
 const d=days(pickDay,j-i);
 const has=page==='baby'?M.myLogs(S,self()).some(x=>x.time.startsWith(d)):eventsFor(d).length>0;
 return act('day:'+d,`<span>${fmt(d,{weekday:'short'})}</span><b>${Number(d.slice(-2))}</b>`,has?'hasitem':'',`aria-pressed="${d===pickDay}" aria-label="${fmt(d)}${has?', has entries':''}"`)
 }).join('')}</div><p class="meta">${fmt(pickDay,{weekday:'long',month:'long',day:'numeric',year:'numeric'})}</p>`;
}
function eventsFor(d){return S.events.filter(x=>x.date===d&&(pro()?x.kind==='Doula visit'&&(x.client!==0||S.doula):!x.client)).sort((a,b)=>a.time.localeCompare(b.time))}
const kindmap={'Doula visit':['village','green'],Family:['meal','peach'],Appointment:['calendar','blue'],Together:['us','lilac']};
function events(d,limit=100){
 const all=eventsFor(d);
 return `<div class="agenda">${all.slice(0,limit).map(x=>act('event:'+x.id,sym(...kindmap[x.kind])+`<span class="grow"><strong>${esc(x.title)}</strong><span class="meta">${pro()?esc(S.clients[x.client].name):x.kind}</span></span><time>${time(x.time)}</time>`,'agendaItem')).join('')||empty('Nothing planned for this day.')}</div>`;
}
function checklist(limit=100){
 const a=S.tasks.slice().sort((x,y)=>x.done-y.done).slice(0,limit);
 return list(a.map(x=>line(act(`taskDone:${x.id}`,x.done?icon('check'):'','checkbox',`role="checkbox" aria-checked="${x.done}" aria-label="${esc(x.title)}"`),act('task:'+x.id,esc(x.title),'bare'),'',x.owner==='both'?flag('Both'):avatar(x.owner),x.done?'done':'')).join('')||empty('Add something you’d like help with.'));
}
function todayPage(){
 const h=new Date().getHours(),g=h<5?'Hello':h<12?'Good morning':h<18?'Good afternoon':'Good evening';
 const asks=M.viewers(S,self()).filter(M.pending);
 const introText=(!priv().hidden)&&S.born?` · ${baby()} is ${age()}`:'';
 const links=S.parentB?`<p class="meta">Your view</p>${act('switch',`${name(self())} · ${esc(me().title)} ${icon('down')}`)}`:'';
 const summary=asks.length?panel('Help requests',list(asks.slice(0,2).map(r=>requestLine(r)).join('')),act('nav:village:asks','See all')):'';
 return intro(`${g}, ${shortName(self())}`,'',localOnly()?action('well','Add observation','leaf'):action('ask','Ask for help','hands'),datestr()+introText)+grid(
 moodHero()+summary+((!priv().hidden)?quickLog()+panel('Recent care',activityView(3),act('nav:baby','All entries')):panel('For you',guide(),act('nav:me','My space'))),
 panel('Today’s plan',events(M.day(),4)+act('nav:us:plan',icon('calendar')+'View calendar','lightbutton'),small('event','plus','Add event'))+
 panel(localOnly()?'My tasks':'Shared tasks',checklist(4),small('task','plus','Add a task'))+
 (S.parentB?panel('A moment together',`<p>What’s one small thing you’d like more time for this week?</p>${act('nav:us:connect','Check in together','soft')}`,'','tint'):panel('Your support circle',`<p>Invite a trusted person or try an example on your own.</p>${act('nav:village','My village','soft')}`))+
 `<div class="profileReminder">${links}${action('switch','My account','swap','text')}</div>`);
}
function wellbeing(){
 const p=priv();
 const entries=p.care.map(item=>line(sym('leaf'),esc(item.title),when(item.time)+' · '+esc(item.text),small('well:'+item.id,'edit','Edit personal note'))).join('');
 return panel('Wellbeing & recovery',privacy()+
  '<p>Keep a personal record of rest, comfort or recovery. No one monitors these notes.</p>'+
  list(entries||empty('Add an observation for your next conversation.'))+
  '<div class="actions">'+action('well','Add observation','plus','soft')+act('help','Urgent support','dangerlink')+'</div>');
}
function guide(){
 const [a,b,c,d]=M.paths[priv().path];return `<span class="mini">${icon('leaf')}${esc(priv().path)}</span><h3>${a}</h3><p>${b}</p><h3>${c}</h3><p>${d}</p>${act('prefs','Change my focus')}`;
}
function mePage(){
 const p=priv(),view=sub||'check';
 let html='';
 if(view==='check')html=moodHero()+panel('My check-ins',privacy()+list(p.checks.map(c=>line(face(c.mood),moods[c.mood]+' · '+esc(c.need),`${when(c.time)} · Energy ${esc(c.energy)} · Sleep ${esc(c.sleep)}${c.note?' · '+esc(c.note):''}`,small('removeCheck:'+c.id,'trash','Remove check-in'))).join('')||empty('Choose a face to record how today feels. You can skip any extra questions.')));
 if(view==='check')html+=wellbeing();
 if(view==='journal')html=panel('Private journal',privacy()+list(p.notes.map(n=>line(sym('book','lilac'),esc(n.title),`${when(n.time)}<div class="preserve">${esc(n.text)}</div>`,small('note:'+n.id,'edit','Edit journal entry'))).join('')||empty('A space to write without sharing. ')),action('note','Write','plus','soft'));
 if(view==='care')html=panel('Preparing for a visit',`<p>Keep questions for your clinician here. ${appMode?'Choose which ones to show together on your screen.':'Choose which ones to print or save as a PDF.'}</p>${privacy()}${list(p.questions.map(q=>line(sym('note','peach'),esc(q.text),when(q.time),small('question:'+q.id,'edit','Edit question'))).join('')||empty('What would you like to bring up at your next appointment?'))}<div class="actions">${action('question','Add question','plus')}${p.questions.length?action('summary','Prepare summary',appMode?'note':'print','soft'):''}</div>`);
 return intro('My space',`${name(self())} · ${esc(me().title)}`,action('prefs','Preferences','me','outline'))+tabs([['check','Check-ins'],['journal','Journal'],['care','Visit questions']],view)+grid(html,panel('My focus',guide(),'','tint')+panel('Sharing',p.share&&p.share.day===M.day()?`<p>${name(partner())} can see “${moods[p.share.mood]}” and “${esc(p.share.need)}” for today.</p>${act('unshare','Stop sharing','soft')}`:`<p>Your journal, appointment questions and personal notes stay in this view. You choose whether to share today’s mood and need with your co-parent.</p>`)+supportCard());
}
function supportCard(){return panel('Help when you need it',`<p>U.S. emergency information, warning signs and emotional support.</p>${action('help','Find support','shield','outline')}`)}
function babyPage(){
 const body=sub==='memories'?panel('Little moments',`<p>Visible to your family’s parent accounts.</p>`+list(S.memories.map(x=>line(x.photo?`<img class="thumb" src="${esc(x.photo)}" alt="">`:sym('star','gold'),esc(x.text),`${fmt(x.date)} · ${name(x.by)}`,small('memory:'+x.id,'edit','Edit memory'))).join('')||empty('Save a first smile or a favorite moment.')),action('memory','Add memory','camera','soft')):
 panel('Care timeline',dayStrip()+tabs(['All',...Object.keys(M.logs)].map(t=>[t,t]),filter,'filter')+activityView()+audience('Parents share baby care. Pump entries stay personal.','village'));
 return intro(`${baby()}’s day`,age()||'Care and moments',action('babySettings','Baby profile','baby','outline'))+tabs([['log','Care log'],['memories','Memories']],sub)+grid((sub==='log'?quickLog():'')+body,panel('Today so far',list(Object.keys(M.logs).slice(0,4).map(k=>line(sym(...M.logs[k]),k+(k==='Pump'?' · Private':''),'',`<b>${M.myLogs(S,self()).filter(x=>x.type===k&&x.time.startsWith(M.day())).length}</b>`)).join('')))+panel('Growth log',`<p>Keep measurements from${S.baby?' '+baby()+'’s':''} visits.</p>${list(S.activity.filter(x=>x.type==='Growth').map(x=>line('',esc(x.value),when(x.time),small('editLog:'+x.id,'edit','Edit measurement'))).join(''))}${action('log:Growth','Add measurement','growth','soft')}`));
}
function shifts(){
 return list(S.shifts.map(x=>{
 const mine=x.owner===self(),active=x.status==='active',proposed=x.status==='proposed';
 const backup=S.requests.find(r=>r.by===self()&&r.shift===x.id);
 const alternative=backup?act('request:'+backup.id,'View support request','soft'):act('shiftBackup:'+x.id,'Find backup help','soft');
 const buttons=(mine&&proposed?act('shiftAction:'+x.id+':agree','Agree','soft')+act('shiftAction:'+x.id+':decline','Decline'):'')+
 (mine&&x.status==='agreed'?act('handoff:'+x.id,'Take over','soft'):'')+(mine&&active?act('handoff:'+x.id,'End shift','soft'):'')+
 (['proposed','agreed'].includes(x.status)&&(!mine||!proposed)?act('shiftAction:'+x.id+':cancel','Cancel plan'):'')+
 (!mine&&['declined','canceled'].includes(x.status)?alternative:'');
 return `<div class="item">${line(sym('moon','lilac'),`${name(x.owner)} · ${time(x.start)} – ${time(x.end)}`,niceDate(x.date)+(x.end<x.start?' · Overnight':''),flag(active?'On duty':proposed?'Proposed':x.status[0].toUpperCase()+x.status.slice(1),active?'green':'lilac'))}${buttons?`<div class="actions">${buttons}</div>`:''}</div>`;
 }).join('')||empty('Plan a rest period when it works for your family.'));
}
function together(){
 const shared=id=>{const p=S.personal[id].share;return line(avatar(id),name(id),p?.day===M.day()?moods[p.mood]+' · '+esc(p.need):'Nothing shared today')};
 return panel('How are we doing?',`<p>Each person chooses what to share for today.</p>`+list(shared(self())+(S.parentB?shared(partner()):''))+`<div class="actions">${action('check','Check in','us')}${priv().share?act('unshare','Stop sharing'):''}</div>`)+
 panel('A question for tonight',`<h3>What could I take off your plate tomorrow?</h3><p>Take turns choosing one small thing. Add it to your plan if that helps.</p>${action('task','Add a shared task','plus','soft')}`,'','tint');
}
function usPage(){
 if(localOnly())return intro('My plan','Only on this device',action('event','Add event','plus'))+
  grid(panel('Calendar',dayStrip()+events(pickDay),small('event','plus','New event')),panel('Tasks',checklist()+action('task','Add task','plus','text')));
 const view=sub||'plan';const body=view==='connect'?together():view==='shifts'?panel('Rest & handoffs',`<p>Plan shifts together. Always check in face to face before changing who is caring for a baby. A scheduled time alone never transfers care.</p>${shifts()}${S.parentB?action('shift','Propose shift','plus'):S.parentRetired?'':act('partner','Add a co-parent','soft')}`):panel('Family calendar',dayStrip()+events(pickDay),small('event','plus','New event'));
 return intro('Our family',M.family(S).split(' & ').map(esc).join(' &amp; '),action('event','Add event','plus'))+tabs([['plan','Calendar'],['shifts','Night shifts'],['connect','Together']],view)+
 grid(body,panel('Household tasks',checklist()+action('task','Add task','plus','text'))+panel('Visiting preferences',addText(S.visits)+act('visitors','Edit preferences'),'','tint')+(!S.parentB&&!S.parentRetired?panel('Planning solo',`<p>You can invite another parent whenever you want.</p>${act('partner','Add a co-parent','soft')}`):''));
}
const stateLabels={open:'Waiting for reply',agreed:'Agreed',declined:'Declined',canceled:'Canceled',withdrawn:'Withdrawn',expired:'No reply',completed:'Helped',missed:'Still needed',closed:'Closed'};
function requestLine(r){
 const mine=r.by===self();
 const i=M.asks[r.title]?.[0]||'hands',status=stateLabels[r.state];
 return act('request:'+r.id,sym(i,r.state==='agreed'?'green':'peach')+`<span class="grow"><strong>${esc(r.title)}</strong><span class="meta">${mine?'To '+name(r.to):'From '+name(r.by)} · ${when(r.date)}</span></span>${flag(status,r.state==='agreed'?'green':'gold')}`,'agendaItem');
}
function requests(){
 const items=M.viewers(S,self()).sort((a,b)=>Number(M.pending(b))-Number(M.pending(a)));
 return panel('Help requests',list(items.map(requestLine).join('')||empty('No requests yet. Ask for a meal, a call or a little time to yourself.'))+(parent()?action('ask','Ask for help','hands','soft'):''));
}
function offers(){
 const offers=S.ideas.filter(x=>parent()||x.by===self());
 return panel('Offers & suggestions',list(offers.map(x=>line(avatar(x.by),esc(x.text),`${name(x.by)} · ${esc(x.status||'Offered')}`,x.status?'':parent()?act('offerView:'+x.id,'Review','soft'):act('cancelOffer:'+x.id,'Withdraw'))).join('')||empty('Offers from helpers and suggestions from your doula appear here.')));
}
function connections(){
 const others=Object.keys(S.people).filter(x=>x!==self()&&(x!=='d'||S.doula)&&M.allowed(S,x));
 return panel('My people',list(others.map(id=>line(avatar(id),name(id),esc(S.people[id].title),id==='d'?act('nav:village:doula','Open','soft'):id==='b'||id==='a'?act('askTo:'+id,'Ask','soft'):act('helper:'+id,'Manage','soft'))).join('')||empty('Add someone you trust when you’re ready.'))+`<div class="actions">${action('invite','Add helper','plus','outline')}${!S.parentB&&!S.parentRetired?act('partner','Add co-parent'):''}${!S.doula?act('connectDoula','Connect a doula'):''}</div>`);
}
function accessCard(){return panel('Who sees what?',`<p>Parents share baby care and the household calendar. Friends see only their own requests and any visitor instructions you share. Your doula sees your shared visit plan and messages.</p>${action('privacy','Review access','lock','text')}`,'','tint')}
function doulaInfo(){
 if(!S.doula)return panel('A doula, if you want one',`<p>You can stay here without a doula. Connect one to share visit plans and ask practical questions.</p>${act('connectDoula','Connect a doula','mainbtn')}`);
 const c=S.clients[0];
 return panel('My doula',line(avatar('d'),name('d'),esc(S.hours),act('chat:0','Messages','soft'))+`<p>For routine questions only. Both parents see this conversation. Confirm changes directly with your doula.</p><div class="actions">${action('event:new:visit','Plan a visit','calendar','outline')}${act('disconnect:d','End access','dangerlink')}</div>`)+
 panel('Visit plans & recaps',list(c.plan.map(item=>line(sym('book','green'),esc(item.title),`<div class="preserve">${esc(item.text)}</div>${when(item.time)}`)).join('')||empty('Plans your doula shares will appear here.')))+
 panel('Packages & invoices',`<p>${esc(c.package||'No package selected')}</p>${invoiceList(c)}`);
}
function villagePage(){
 if(localOnly())return intro('My village','Your device space is personal.')+panel('Share with people you trust','<p>Start a separate shared household to invite a co-parent, a helper or your doula. Your device entries will stay here.</p>'+act('cfHome','Lock and return to start','mainbtn'))+supportCard();
 const view=sub||'circle';
 return intro('My village','Support on your terms.',action('ask','Ask for help','hands'))+tabs([['circle','People'],['asks','Requests'],['doula','My doula']],view)+grid(view==='doula'?doulaInfo():view==='asks'?requests()+offers():connections()+(live()?action('cfInvitations','Invitations & access','lock','lightbutton'):'')+requests(),view==='circle'?offers()+panel('Visits at home',addText(S.visits)+act('visitors','Edit boundaries'),'','tint')+accessCard():accessCard()+supportCard());
}
function helperPage(){
 return intro(`Hi, ${shortName(self())}`,`Helping ${esc(M.family(S))}`,action('offer','Offer help','hands'),'Helper view')+grid((page==='hands'?panel('I have 30 minutes',`<p>Choose a practical task. Wait for the family to agree before visiting.</p>${['Bring a meal','Pick up groceries','Make a friendly call','Walk the dog'].map((t,i)=>act('offer:'+i,icon(['meal','work','chat','sun'][i])+t,'lightbutton')).join('')}`)+offers():requests()+offers()),(S.visibleTo.includes(self())?panel('How to visit',addText(S.visits),'','tint'):'')+panel('Your invitation',`<p>Only your requests and offers are shown. Check in with the family directly about important changes.</p>${act('switch',live()?'My account':'Switch demo view')}`));
}
function invoiceList(c){return list(c.invoices.map(x=>line(sym('work','green'),esc(x.title),`$${Number(x.amount).toFixed(2)} · Invoice`,flag(x.paid?'Paid':'Open',x.paid?'green':'gold'))+(pro()?act('paid:'+x.id,x.paid?'Mark unpaid':'Record payment'):'')).join('')||empty('No invoices. No payments are processed.'))}
function professional(){
 const available=S.clients.map((c,i)=>i>0||S.doula?i:-1).filter(i=>i!==-1);
 if(!available.includes(client))client=available[0];
 const c=S.clients[client]; const selector=live()?panel('Connected family',`<p>${esc(c.name)}</p>${act('cfHome','Choose another family','soft')}`):panel('Families',list(available.map(i=>act('client:'+i,`<span class="avatar ${i===client?'green':'gold'}">${esc(S.clients[i].name[0])}</span><span class="grow"><strong>${esc(S.clients[i].name)}</strong><span class="meta">${esc(S.clients[i].phase)}</span></span>${i===client?icon('check'):''}`,'agendaItem')).join('')),small('clientNew','plus',live()?'Join another family':'New sample family'));
 const title=page==='today'?`Hello, ${shortName('d')}`:proTabs.find(x=>x[0]===page)[1];
 const summary=panel(esc(c.name),`<p>${esc(c.phase)} · ${esc(c.package||'No package')}</p><div class="actions">${action('chat:'+client,'Message','chat','soft')}${action('event:new:visit','Add visit','calendar','outline')}</div>`);
 const schedule=panel('Visit calendar',dayStrip()+events(pickDay),small('event:new:visit','plus','New visit'));
 const h=intro(title,live()?esc(c.name)+' · Routine support only.':'Routine support only. Keep clinical questions with the family’s care team.',action('clientNew',live()?'Join family':'Add family','plus','outline'),'Doula workspace');
 if(page==='today')return h+grid(panel('Today’s visits',events(M.day())+act('nav:calendar','Open schedule','lightbutton'),small('event:new:visit','plus','Schedule visit'))+panel('Visit toolkit',`<p>Choose a family first. Write down what helped, agree on a plan and leave one clear next step.</p>${act('nav:village','Open client workspace','soft')}`,'','tint'),selector+panel('Availability',`<p>${esc(S.hours)}</p>${act('hours','Edit hours')}`));
 if(page==='calendar')return h+grid(schedule,selector+summary);
 if(page==='chat')return h+grid(panel('Family conversations',list(available.map(i=>{const fam=S.clients[i];return line(sym('chat','green'),esc(fam.name),esc(fam.messages.at(-1)?.text||'Start a routine conversation'),act('chat:'+i,'Open','soft'))}).join(''))),panel('Response hours',`<p>${esc(S.hours)}</p>${act('hours','Edit availability')}`));
 if(page==='work')return h+grid(panel(esc(c.name),`<p>${esc(c.package||'No package yet')}</p>${act('package','Edit package','soft')}`)+panel('Invoices',invoiceList(c)+`<p>No payment details or transactions.</p>`,small('invoice','plus','Create invoice')),selector+panel('Support hours',`<p>${esc(S.hours)}</p>${act('hours','Edit hours')}`));
 return h+grid(summary+panel('Shared visit plan',list(c.plan.map(x=>line(sym('book','green'),esc(x.title),`<div class="preserve">${esc(x.text)}</div>${when(x.time)}`)).join('')||empty('Share a short plan with this family.'))+`<div class="actions">${action('plan','Write a recap','edit','soft')}${act('template','Use a template')}${client===0?act('suggest','Suggest help'):''}</div>`)+panel('Private visit notes',list(c.notes.map(x=>line('',esc(x.text),when(x.time),small('proNote:'+x.id,'edit','Edit note'))).join('')||empty('These working notes stay in the doula view.')),small('proNote','plus','New private note')),selector+panel('Boundaries',`<p>${esc(S.hours)}</p><p>Only the family’s shared plans and messages are available. Never rely on this workspace for urgent support.</p>`,'','tint'));
}
const option=(field,legend,items,value='',required=true)=>`<label class="field"><span>${legend}</span><select name="${field}" ${required?'required':''}>${items.map(x=>{const [id,text]=Array.isArray(x)?x:[x,x];return `<option value="${esc(id)}" ${String(id)===String(value)?'selected':''}>${esc(text)}</option>`}).join('')}</select></label>`;
const field=(key,t,value='',type='text',attrs='required')=>`<label class="field"><span>${t}</span><input name="${key}" value="${esc(value)}" type="${type}"${type==='text'&&!attrs.includes('maxlength=')?' maxlength="90"':''} ${attrs}></label>`;
const area=(key,t,value='',required=false)=>`<label class="field"><span>${t}</span><textarea name="${key}" rows="3" maxlength="600" ${required?'required':''}>${esc(value)}</textarea></label>`;
const tick=(key,t,checked=false,required=false)=>`<label class="tick"><input type="checkbox" name="${key}" ${checked?'checked':''} ${required?'required':''}><span>${t}</span></label>`;
const caution=txt=>`<div class="caution">${icon('shield')}<div>${txt}</div></div>`;
const allParents=()=>['a',...(S.parentB?['b']:[])].map(x=>[x,S.people[x].name]);
const recipients=()=>Object.keys(S.people).filter(x=>x!==self()&&x!=='d'&&M.allowed(S,x)).map(x=>[x,S.people[x].name+' · '+S.people[x].title]);
const stopSubmit=(text)=>{const el=$('#error');if(el){el.textContent=text;el.hidden=false;el.scrollIntoView({block:'nearest'})}};
const possibleDelete=(id,code)=>id?action(`delete:${code}:${id}`,'Remove','trash','dangerlink'):'';
function closeSheet(){if(sheet.open)sheet.close();modalState=null;if(account)sheet.innerHTML=''}
function show(title,body,ok='',context=''){
 sheet.innerHTML=`<div class="sheethead"><div>${context?`<p class="mini">${context}</p>`:''}<h2 id="sheet-title">${title}</h2></div>${small('close','close','Close')}</div><form autocomplete="off"><div class="fields">${body}<p role="alert" class="error" id="error" hidden></p></div>${ok?`<div class="formfoot"><button class="mainbtn" type="submit">${ok}</button></div>`:''}</form>`;
 if(!sheet.open)sheet.showModal();sheet.scrollTop=0;
 sheet.querySelector('.circle')?.focus({preventScroll:true});
}
function finish(message='Saved in this demo'){closeSheet();render();if(message)say(message)}
function profileSheet(){
 if(live())return account.handle('switch');
 const ids=Object.keys(S.people).filter(k=>M.allowed(S,k));
 show('Switch view',`${account?act('cfExit','Exit sample family','mainbtn'):''}${appMode?act('launch','Back to the start screen','lightbutton'):''}<p>This is a design demo. Use fictional details only. Reloading clears your changes. Switching views simulates separate accounts and offers no real access protection.</p><div class="list">${ids.map(k=>act('as:'+k,avatar(k)+`<span class="grow"><strong>${name(k)}</strong><span class="meta">${esc(S.people[k].title)}${k==='d'&&!S.doula?' · Disconnected':''}</span></span>${k===self()?icon('check'):''}`,'agendaItem')).join('')}</div><div class="actions">${parent()?action('prefs','Preferences','me','soft'):''}${action('setup','Set up a family','plus','outline')}${act('reset','Reset demo','dangerlink')}</div>`, '', 'Cradlefolk demo');
}
function openDialog(key,id,more,detail){
 modalState={key,id,more,detail};
 const num=Number(id), p=priv(),c=S.clients[client],today=M.day();
 if(key==='switch')return profileSheet();
 if(key==='help')return show('Urgent help',`<div class="emergency"><h3>Immediate danger or emergency?</h3><strong>Call 911 in the United States.</strong><p>Do not wait for a doula or a reply here. Cradlefolk cannot contact emergency services.</p></div>
 <p>During pregnancy and for one year afterward, seek immediate medical care for urgent maternal warning signs. Examples include trouble breathing, chest pain, a worsening severe headache, heavy bleeding or thoughts of harming yourself or your baby.</p><p>These are examples only. Tell the clinician when the birth happened.</p>
 <a class="link" href="https://www.cdc.gov/hearher/maternal-warning-signs/index.html" target="_blank" rel="noreferrer">CDC warning signs and symptoms</a>
 <h3>Emotional support</h3><p>Call or text <strong>1-833-852-6262</strong> for free, confidential support around the clock from the <a href="https://mchb.hrsa.gov/programs-impact/national-maternal-mental-health-hotline" target="_blank" rel="noreferrer">National Maternal Mental Health Hotline</a>.</p>
 <p>For a mental health or suicide crisis, call or text <strong>988</strong>. <a href="https://988lifeline.org/" target="_blank" rel="noreferrer">988 Lifeline</a></p><p class="meta">Outside the U.S., use your local emergency and support services.</p>`,'','United States');
 if(key==='reset')return show('Restart the demo?',`<p>This clears your local examples, including notes and images, and restores the sample family.</p>`,'Reset demo');
 if(key==='setup')return show('Start with you',`<p>Try a new family with sample names. Completing setup replaces this demo session.</p>${field('name','Your first name',setup.name||'Alex','text','required maxlength="26"')}${option('role','Parent title',['Mother','Father','Parent','Caregiver'],setup.role)}${option('path','What fits right now?',Object.keys(M.paths),setup.path||'Adjusting to parenthood')}<p class="meta">Titles don’t decide what you can do. You can change your focus at any time.</p>`,'Continue','Family setup · About you');
 if(key==='setupFamily')return show('Who’s with you?',`${field('other','Co-parent name (optional)','','text','maxlength="26"')}${option('title','Co-parent title',['Parent','Mother','Father','Caregiver'])}${field('baby','Baby’s nickname (optional)','','text','maxlength="26"')}${field('born','Birth date (optional)','','date',`max="${today}"`)}${tick('hide','Hide baby features for now')}${tick('doula','Try a sample doula connection')}${act('setup','Back to your details')}`,'Create sample family','Family setup · Household');
 if(key==='prefs')return show('My preferences',field('name','Display name',me().name,'text','required maxlength="26"')+option('title','How I identify',['Mother','Father','Parent','Caregiver'],me().title)+option('path','My focus',Object.keys(M.paths),p.path)+tick('night','Use night mode',night)+tick('hide','Hide Baby in my navigation',p.hidden)+`<p class="meta">Your name and title are visible to connected people. Your focus and display preferences stay in your view.</p>`+act('privacy','Review what others see'),'Save preferences');
 if(key==='privacy'&&localOnly())return show('Private device space','<p>People who can unlock this space can see its contents. Nothing in this space syncs to a shared household.</p>'+act('cfBackup','Save encrypted backup','outline'));
 if(key==='privacy')return show('Your audience',`<p><strong>Only in your view</strong><br>Private journal, personal check-in details, pumping entries, appointment questions and your response after help.</p><p><strong>Family</strong><br>Baby care, memories, household tasks, handoffs and family events. Sharing a mood and need is optional.</p><p><strong>Helpers</strong><br>Each sees the requests sent to them, their own offers and visitor instructions you choose to share.</p><p><strong>Doula</strong><br>Doula visits, conversation, plans and billing records. Access ends when you disconnect. A recipient may already have read or copied something you shared.</p>${p.share?act('unshare','Stop sharing today’s check-in','soft'):''}${live()?audience('Export only to a trusted place.'):caution('This prototype lets anyone using this tab switch roles. Use sample information only.')}`);
 if(key==='check')return show('How are you feeling?',`${moodBar(id===undefined?-1:num,true)}<div class="pair">${option('energy','Energy',['Skip','Low','Medium','High'])}${option('sleep','Rest',['Skip','Not much','Some','Enough'])}</div>${option('need','What would help?',['Skip','Time to rest','A meal','A listening ear','Practical help','A moment together','Nothing today'])}${area('note','Private thought (optional)')}${privacy()}${S.parentB?tick('share',`Share just my mood and need with ${name(partner())} until the end of today. This replaces what I shared before.`):''}<p class="meta">Nobody monitors this check-in.</p>${act('help','Find urgent support','dangerlink')}`,'Save check-in','My space');
 if(key==='well'){
   const item=p.care.find(x=>x.id===num);
   return show('Personal observation',privacy()+option('title','What would you like to note?',['Physical recovery','Comfort or pain','Rest','Hydration','Emotional wellbeing','Bonding','Work and home'],item?.title)+area('text','Your observation',item?.text,true)+caution('This is an unmonitored journal. Seek immediate medical care for urgent warning signs.')+act('help','View urgent support','dangerlink')+possibleDelete(item?.id,key),'Save privately');
 }
 if(key==='note'||key==='question'||key==='proNote'){
  const a=key==='note'?p.notes:key==='question'?p.questions:c.notes,n=a.find(x=>x.id===num);
  return show(key==='note'?'Journal entry':key==='question'?'Question for my clinician':'Private visit note',privacy()+(key==='note'?field('title','Title',n?.title):'')+area('text',key==='question'?'What do you want to ask?':'Write a note',n?.text,true)+possibleDelete(n?.id,key),'Save privately');
 }
 if(key==='summary')return show('Visit summary',`<p>Choose what to include ${appMode?'on your screen.':'in a printable page.'} No entries are sent. </p>${p.questions.map(q=>tick('q'+q.id,esc(q.text),true)).join('')}${p.checks[0]?tick('mood','Include my latest mood, energy and rest (no private note)'):''}`,appMode?'Show selected items':'Print or save PDF');
 if(key==='babySettings')return show('Baby profile',field('name','Nickname',S.baby,'text','required maxlength="26"')+field('date','Birth date (optional)',S.born,'date',`max="${today}"`)+audience('Shared between parents','village'),'Save profile');
 if(key==='log'||key==='editLog'){
   const entry=key==='editLog'?M.myLogs(S,self()).find(x=>x.id===num):null;
   const type=entry?.type||id; if(!M.logs[type])return;
   const value=entry?.value||'';
   const description={Feed:'Method and amount or duration',Sleep:'Duration',Growth:'Measurement and units',Pump:'Amount and units',Diaper:'Type'}[type];
   const defaultTime=page==='baby'&&pickDay<today?pickDay+'T12:00':M.stamp();
   const input=type==='Diaper'?option('value','Type',['Wet','Dirty','Both','Dry'],value):field('value',description,value,'text',`required placeholder="${{Pump:'e.g. 45 ml',Sleep:'e.g. 40 min',Feed:'e.g. Bottle, 75 ml or nursing, 15 min',Growth:'e.g. Weight, 4 kg'}[type]||''}"`);
   return show(`${entry?'Edit':'Log'} ${type.toLowerCase()}`,`${type==='Sleep'&&!entry&&!S.sleeping?act('startSleep','Start sleep timer now','soft'):''}${input}${field('time',type==='Sleep'?'Started at':'When',entry?.time||defaultTime,'datetime-local',`required max="${M.stamp()}"`)}${area('note','Note (optional)',entry?.note)}${type==='Pump'?privacy():audience('Visible to both parents','village')}${possibleDelete(entry?.id,'log')}`,'Save entry',type==='Pump'?'My space':baby());
 }
 if(key==='endSleep'&&S.sleeping)return show('End sleep timer?',`<p>Started ${when(S.sleeping.time)}. Save this as a shared sleep entry?</p>${act('discardSleep','Discard timer','dangerlink')}`,'Save sleep');
 if(key==='memory'){const item=S.memories.find(x=>x.id===num);return show('A little moment',area('text','What happened?',item?.text,true)+field('date','Date',item?.date||today,'date',`required max="${today}"`)+`<label class="field"><span>Photo (optional, under 5 MB)</span><input type="file" name="photo" accept="image/png,image/jpeg,image/webp"></label><p class="meta">${live()?'A small copy is saved with the memory. Original files stay on your device.':'Images stay in memory in this tab and disappear on refresh.'}${live()&&item?.photo?tick('removePhoto','Remove existing photo'):''}</p>`+possibleDelete(item?.id,key),'Save memory')}
 if(key==='task'){const t=S.tasks.find(x=>x.id===num);return show(t?'Edit task':'Household task',field('title','Task',t?.title)+option('owner','Who’s taking this?',allParents().concat(S.parentB?[['both','Both of us']]:[]),t?.owner||self())+possibleDelete(t?.id,key),'Save task')}
 if(key==='event'){
   const ev=S.events.find(x=>x.id===num);const visit=pro()||more==='visit'||ev?.kind==='Doula visit';
   const opts=Object.keys(kindmap).filter(k=>k!=='Doula visit');
   return show(ev?'Edit event':visit?'Plan a doula visit':'New event',field('title','Title',ev?.title||(visit?'Doula visit':''))+(visit?`<input name="kind" type="hidden" value="Doula visit">${pro()?option('client','Family',S.clients.map((x,i)=>[i,x.name]).filter(x=>x[0]||S.doula),ev?.client??client):audience('Shared with your doula and co-parent. Confirm times directly.','calendar')}`:option('kind','Type',opts,ev?.kind))+
    `<div class="pair datepair">${field('date','Date',ev?.date||pickDay,'date')}${field('time','Time',ev?.time||'14:00','time')}</div>`+area('notes','Details (optional)',ev?.notes)+possibleDelete(ev?.id,key),'Save event');
 }
 if(key==='shift')return show('Plan a night shift',option('owner','Who will cover?',allParents(),partner())+field('date','Starts on',today,'date',`required min="${today}"`)+`<div class="pair">${field('start','Start','22:00','time')}${field('end','End','02:00','time')}</div>`+`<p>An earlier end time means the next day. The other parent can accept or decline. Confirm in person when care changes.</p>`,'Save plan');
 if(key==='handoff'){
  const start=S.shifts.find(x=>x.id===num)?.status==='agreed';
  const recent=appMode&&!priv().hidden?CradleMobile.handoff():''; 
  return show(start?'Take over now?':'End this shift?',recent+tick('sure',start?'I’ve checked in with the other adult in person and I am taking over now.':'We have confirmed in person who is responsible now.',false,true)+caution('A shift record alone never transfers care.'),start?'Confirm takeover':'Confirm end');
 }
 if(key==='delete')return show('Remove this entry?',`<p>This removes the entry from every view where it appears.</p>`,'Remove entry');
 socialDialogs(key,id,more,detail);
}
const offerOptions=['Bring a meal','Pick up groceries','Make a friendly call','Walk the dog'];
function socialDialogs(key,id,more,detail){
 const num=Number(id),c=S.clients[client],people=recipients();
 if(key==='invite'||key==='partner'||key==='connectDoula'){
  const d=key==='connectDoula',b=key==='partner';
  return show(d?'Connect a doula':b?'Add a co-parent':'Invite a helper',field('name','Sample name',d?'Elena':'','text','required maxlength="26"')+(b?option('role','Title',['Parent','Father','Mother','Caregiver']):'')+
  `<p>${d?'Your doula can see family conversations, doula visits and shared plans.':b?'The second parent will see family tasks, events, baby care, memories and doula messages. Each parent gets a separate private space.':'This person will see requests sent to them and only the visitor preferences you approve.'}</p>${tick('consent','I understand this adds a sample role here. No real invitation is sent.',false,true)}`,'Add to demo');
 }
 if(key==='helper')return show(name(id),`<p>This helper can see their requests and offers. ${S.visibleTo.includes(id)?'They also see visiting preferences.':'Your visitor preferences are hidden.'}</p>`+act('askTo:'+id,'Ask for help','soft')+act('disconnect:'+id,'Remove helper','dangerlink'));
 if(key==='disconnect')return show('End access?',`<p>${id==='d'?'The family will disappear from this doula workspace. Visits will be removed and old notes will not be given to a future doula.':'This role will be removed and their open invitations canceled.'} Anything already read or copied cannot be taken back.</p>`,'End access');
 if(key==='visitors')return show('Visitor preferences',area('visits','Our boundaries',S.visits,true)+`<p>Both parents see this. Choose any helpers who should see it too.</p>`+Object.keys(S.people).filter(k=>k.startsWith('h')).map(k=>tick('see'+k,name(k),S.visibleTo.includes(k))).join(''),'Save preferences');
 if(key==='ask'||key==='askTo'){
  const to=key==='askTo'?id:'';
  if(!people.length)return show('Who could help?',`<p>You can add a trusted helper or write a private reminder for later.</p>${act('invite','Add a helper','mainbtn')}${act('note','Keep a private note','soft')}${act('help','Find support')}`);
  return show('What would help?',`<p>Choose one need. You’ll review the words and the recipient before sharing.</p>`+list(Object.entries(M.asks).map(([t,[ico]],i)=>act('draft:'+i+':'+to,sym(ico,['lilac','peach','blue','green','gold','peach'][i])+t,'agendaItem')).join(''))+act('note','Keep a private note instead'));
 }
 if(key==='shiftBackup'||key==='draft'||key==='backup'){
  const old=key==='backup'?S.requests.find(x=>x.id===num):null;
  const shiftId=key==='shiftBackup'?num:old?.shift;
  const shift=S.shifts.find(x=>x.id===shiftId);
  if(shiftId&&(!shift||shift.owner===self()||!['canceled','declined'].includes(shift.status)))return finish('Check your shift plan first.');
  const options=people.filter(([u])=>u!==old?.to&&u!==shift?.owner);
  if(!options.length)return show('No other helper yet',`<p>You can add another person or keep this for later.</p>${act('invite','Add a helper','mainbtn')}${act('note','Write a private reminder','soft')}`);
  if(shift){
   const start=shift.date+'T'+shift.start;
   const whenToAsk=old?.date||start;
   return show('Help with a night shift',`<p>Review the time and message. No one has been contacted. Agree in person before changing who is caring for your baby.</p>`+
    option('recipient','Only share with',options,options[0][0])+field('date','When',whenToAsk>M.stamp()?whenToAsk:M.stamp(Date.now()+90*60000),'datetime-local',`required min="${M.stamp()}"`)+
    area('message','Exact message',old?.message||'Could you come by to give me a break? Let’s confirm the details together.',true)+
    audience('Only this request is shared. The shift and your personal notes stay private.')+(live()?'<p class="meta">Confirm directly with the recipient. No push alerts are sent.</p>':'<p class="meta">No messages leave this demo.</p>'),'Share request','Review a backup');
  }
  const title=old?.title||Object.keys(M.asks)[num];
  return show(title,option('recipient','Only share with',options,more||options[0][0])+field('date','When',old&&old.date>M.stamp()?old.date:M.stamp(Date.now()+90*60000),'datetime-local',`required min="${M.stamp()}"`)+area('message','Exact message',old?.message||M.asks[title][1],true)+audience('Only this request is shared. Your check-in and notes stay private.')+`<p class="meta">${live()?'The recipient will see this in Cradlefolk. Follow up directly for any time-sensitive help.':'No messages leave this demo. Switch views to reply.'}</p>`,'Share request','Review request');
 }
 if(key==='request'){
  const r=M.viewers(S,self()).find(x=>x.id===num);if(!r)return;
  const mine=r.by===self(),prefix='answer:'+r.id+':';
  const status=stateLabels[r.state];
  const button=(k,l,cls='soft')=>act(prefix+k,l,cls);
  let a='';
  if(mine&&r.state==='open')a=`<p>Nobody has agreed yet. Check back for a reply.</p>${live()?'':act('as:'+r.to,'View as '+name(r.to),'mainbtn')}${button('expiry',live()?'Mark as unanswered':'Simulate no reply')}${button('withdraw','Withdraw request','dangerlink')}`;
  if(mine&&r.state==='agreed')a=`<p>Agree in person before anyone takes over baby care.</p><h3>Later, did this help?</h3>${privacy()}<div class="actions">${button('received','Yes, it helped','mainbtn')}${button('missed','I still need help')}</div>${button('withdraw','Cancel plan','dangerlink')}`;
  if(mine&&['expired','missed','declined','canceled','withdrawn'].includes(r.state)){
   const next=S.requests.find(x=>x.by===self()&&x.previous===r.id);
   a=next?act('request:'+next.id,'View backup request','mainbtn'):
    `<p>No backup has been asked. Choose another person or keep a reminder.</p>${act('backup:'+r.id,'Review a backup','mainbtn')}${act('note','Keep a private note','soft')}`;
  }
  if(!mine&&r.state==='open')a=`<p>Confirm directly before taking over child care.</p>${button('accept','I can help','mainbtn')}${button('decline','I can’t today')}`;
  if(!mine&&r.state==='agreed')a=button('cancel','I need to cancel','dangerlink');
  return show(esc(r.title),`<p>${when(r.date)} · ${mine?'To '+name(r.to):'From '+name(r.by)}</p>${addText(r.message)}`+a,'',status);
 }
 if(key==='offer'||key==='suggest')return show(key==='offer'?'Offer a hand':'Suggest practical support',area('text',`For ${esc(M.family(S))}`,key==='offer'?offerOptions[num]||'':'Could we plan a quiet hour after dinner?',true)+`<p>The parents can accept or decline. Please wait for an answer.</p>`,'Share suggestion');
 if(key==='offerView'){const o=S.ideas.find(x=>x.id===num);return show('An offer from '+name(o.by),addText(o.text)+`<p>Confirm the details directly before a visit.</p>${act('idea:'+num+':Accepted','Accept offer','mainbtn')}${act('idea:'+num+':Declined','Decline','soft')}`)}
 if(key==='chat'){
  const i=pro()?num:0, fam=S.clients[i];if(!fam||(!i&&!S.doula))return;
  show(pro()?esc(fam.name):name('d'),`<p class="meta">Shared with both parents and the doula. Routine messages only · ${esc(S.hours)}. ${live()?'Messages appear in the app. No push alerts are sent.':'No real messages are sent.'}</p><div class="messages">${fam.messages.map(m=>`<div class="bubble ${m.by===self()?'sent':''}"><div class="meta">${name(m.by)} · ${when(m.time)}</div>${addText(m.text)}</div>`).join('')||empty('Start with one practical question.')}</div>${area('text','Your message','',true)}${act('help','Need urgent help?','dangerlink')}`,live()?'Send to conversation':'Send in demo','Shared conversation');
  const history=$('.messages');history.scrollTop=history.scrollHeight;return;
 }
 if(!pro())return;
 if(key==='clientNew')return show('Add sample family',field('name','Family display name')+option('phase','Focus',['Planning ahead','Postpartum','Return to work'])+`<p>Use fictional details. This adds a separate example to the doula workspace.</p>`,'Add family');
 if(key==='hours')return show('Response hours',field('hours','Shown to connected parents',S.hours),'Save hours');
 if(key==='package')return show('Service package',field('title','Package name and scope',c.package)+`<p>Visible to ${esc(c.name)}. No subscription will be created.</p>`,'Save package');
 if(key==='invoice')return show('New invoice',field('title','Service',c.package)+field('amount','Amount (USD)','','number','required min="0.01" max="99999" step="0.01"')+`<p>Visible to ${esc(c.name)}. No email or payment.</p>`,'Add invoice');
 if(key==='template')return show('Choose a template',Object.keys(templates).map((t,i)=>act('plan:'+i,t,'lightbutton')).join('')+`<p>Review and edit the draft before sharing.</p>`);
 if(key==='plan'){const title=Object.keys(templates)[num];return show('Shared recap',field('title','Title',title||'Our visit')+area('text','What helped and what comes next',templates[title]||'',true)+audience(`Visible to ${esc(c.name)}. Leave private notes out.`,'village'),'Share plan')}
}
const templates={'A plan for tonight':'What would help most this evening? Pick one person to ask and agree on a backup together.','First week at home':'Agree on visitor preferences and one quiet window. Write down any questions for your care team.','Returning to work':'Pick a weekday to practice the morning routine. Decide who can cover a last-minute change.','Conversation starter':'When did you feel most supported this week? What could be simpler at the next visit?'};
function switchUser(key){
 if(!M.allowed(S,key))return;
 if(appMode)CradleMobile.enter();
 S.active=key;client=S.doula?0:1;setPage('today');say('Viewing as '+me().name+' · '+me().title);
}
function changeState(k,id,more,detail){
 if(account?.handle(k,id,more))return;
 if(appMode && CradleMobile.handle(k,id))return;
 const n=Number(id);
 switch(k){
 case 'nav':return setPage(id,more);
 case 'sub':return setPage(page,id);
 case 'filter':filter=id;return render();
 case 'day':pickDay=id;return render();
 case 'week':pickDay=days(pickDay,n);return render();
 case 'as':return switchUser(id);
 case 'client':client=n;return setPage(page==='today'?'village':page);
 case 'night':night=!night;return render();
 case 'close':return closeSheet();
 case 'answer':{
   if(!M.setRequest(S,n,more))return finish('This request has changed.');
   if(['missed','expiry'].includes(more)){render();return openDialog('request',id)}
   return finish(['received'].includes(more)?'Saved privately':'Request updated');
 }
 case 'taskDone':{const t=S.tasks.find(t=>t.id===n);t.done=!t.done;return finish(t.done?'Task complete':'Task reopened')}
 case 'shiftAction':return finish(M.setShift(S,n,more)?'Plan updated':'This shift has changed.');
 case 'startSleep':if(!S.sleeping)S.sleeping={time:M.stamp(),author:self()};return finish('Sleep timer started');
 case 'discardSleep':S.sleeping=null;return finish('Timer discarded');
 case 'removeCheck':return openDialog('delete','check',id);
 case 'unshare':priv().share=null;return finish('Your check-in is private');
 case 'idea':S.ideas.find(x=>x.id===n).status=more;return finish('Offer updated');
 case 'cancelOffer':S.ideas=S.ideas.filter(x=>x.id!==n);return finish('Offer withdrawn');
 case 'paid':{const invoice=S.clients[client].invoices.find(x=>x.id===n);invoice.paid=!invoice.paid;return finish('Sample record updated')}
 default:return openDialog(k,id,more,detail);
 }
}
function reset(s){photos.forEach(url=>URL.revokeObjectURL(url));photos.clear();S=s;night=false;setup={};switchUser('a')}
function printable(form){
 const p=priv(),questions=p.questions.filter(x=>form['q'+x.id]),last=p.checks[0];
 if(!questions.length&&!form.mood)return stopSubmit('Select at least one item.');
 const content=`<h1>My appointment questions</h1><p>${name(self())} · ${datestr()} · Cradlefolk</p>${form.mood?`<p>${moods[last.mood]} · Energy ${esc(last.energy)} · Rest ${esc(last.sleep)}</p>`:''}<ol>${questions.map(x=>`<li>${esc(x.text)}</li>`).join('')}</ol>`;
 if(appMode){
   modalState=null;
   return show('Visit summary',content+act('summary','Change selection','outline')+act('close','Done','mainbtn'),'','Selected details only');
 }
 $('#print').innerHTML=content;
 closeSheet();window.print();
}
function submit(data){
 const {key,id,more}=modalState, n=Number(id),p=priv(),c=S.clients[client],old=a=>a.find(x=>x.id===n);
 const write=(arr,item,edit=false)=>{if(edit&&old(arr)){Object.assign(old(arr),item)}else arr.unshift({...item,id:++S.id})};
 const title=data.title,text=data.text;
 const fail=stopSubmit;
 switch(key){
 case 'setup':setup=data;return openDialog('setupFamily');
 case 'setupFamily':{
   const s=M.create(false);s.people.a.name=setup.name;s.people.a.title=setup.role;s.personal.a.path=setup.path;
   s.parentB=!!data.other;s.people.b.name=data.other||'Leo';s.people.b.title=data.title;s.personal.a.hidden=!!data.hide;
   s.baby=data.baby||'Baby';s.born=data.born;s.doula=!!data.doula;s.clients[0].name=M.family(s);return reset(s)
 }
 case 'reset':return reset(M.create());
 case 'prefs':me().name=data.name;me().title=title;p.path=data.path;p.hidden=!!data.hide;night=!!data.night;S.clients[0].name=M.family(S);break;
 case 'check':M.checkin(S,{mood:Number(data.mood),energy:data.energy,sleep:data.sleep,need:data.need,note:data.note},!!data.share);return finish(data.share?'Mood and need shared for today':'Check-in saved privately');
 case 'well':write(p.care,{title,text,time:M.stamp()},true);break;
 case 'note':write(p.notes,{title,text,time:M.stamp()},true);break;
 case 'question':write(p.questions,{text,time:M.stamp()},true);break;
 case 'proNote':write(c.notes,{text,time:M.stamp()},true);break;
 case 'summary':return printable(data);
 case 'babySettings':S.baby=data.name;S.born=data.date;break;
 case 'editLog':case 'log':{
   const editing=key==='editLog',entry=editing?old(M.myLogs(S,self())):null,type=editing?entry.type:id;
   if(data.time>M.stamp())return fail('Please use a time in the past or the current minute.');
   write(type==='Pump'?p.pumps:S.activity,{value:data.value,type,time:data.time,note:data.note,author:entry?.author||self()},editing);
   pickDay=data.time.slice(0,10);filter='All';return finish(type+' saved');
 }
 case 'endSleep':{
   if(!S.sleeping)return finish('');
   const min=Math.floor((Date.now()-new Date(S.sleeping.time))/60000);
   write(S.activity,{type:'Sleep',...S.sleeping,value:min<1?'Less than a minute':min+' min'});S.sleeping=null;break;
 }
 case 'memory':{
  let photo=old(S.memories)?.photo;
  if(data.photo?.size){
   if(data.photo.size>5e6||!['image/png','image/jpeg','image/webp'].includes(data.photo.type))return fail('Choose a JPG, PNG or WebP image under 5 MB.');
   if(photo){URL.revokeObjectURL(photo);photos.delete(photo)}
   photo=URL.createObjectURL(data.photo);photos.add(photo);
  }
  write(S.memories,{text,date:data.date,photo,by:self()},true);break;
 }
 case 'task':write(S.tasks,{title,owner:data.owner,done:old(S.tasks)?.done||false},true);break;
 case 'event':{
  const e={title,notes:data.notes,date:data.date,time:data.time,kind:data.kind,client:Number(data.client||0)};
  write(S.events,e,true);pickDay=e.date;
  if((page!=='us'&&page!=='calendar'&&e.date!==M.day())||(page==='us'&&sub!=='plan'))setPage(pro()?'calendar':'us','plan');
  pickDay=e.date;break;
 }
 case 'shift':{
   if(data.start===data.end)return fail('Choose different start and end times.');
   if(data.date+'T'+data.start<M.stamp())return fail('Choose an upcoming start time.');
   const range=x=>[x.date+'T'+x.start,(x.end<x.start?days(x.date,1):x.date)+'T'+x.end];
   const [a,b]=range(data);
   if(S.shifts.some(t=>{const [start,end]=range(t);return ['agreed','proposed','active'].includes(t.status)&&a<end&&start<b}))return fail('This overlaps another plan. Choose another time or cancel that plan first.');
   write(S.shifts,{...data,status:self()===data.owner?'agreed':'proposed',by:self()});break;
 }
 case 'handoff':{
  const action=old(S.shifts).status==='active'?'finish':'start';
  if(!data.sure||!M.setShift(S,n,action))return fail('Check the current shift before taking over.');
  break;
 }
 case 'delete':{
  const arrays={well:p?.care,check:p?.checks,question:p?.questions,note:p?.notes,proNote:c.notes,log:parent()&&p.pumps.some(x=>x.id===+more)?p.pumps:S.activity,memory:S.memories,task:S.tasks,event:S.events};
  const arr=arrays[id],i=arr.findIndex(x=>x.id===Number(more));if(i<0)return finish('');
  if(id==='check'&&i===0)p.share=null;
  if(arr[i].photo){URL.revokeObjectURL(arr[i].photo);photos.delete(arr[i].photo)}arr.splice(i,1);return finish('Entry removed');
 }
 case 'partner':S.parentB=true;S.people.b.name=data.name;S.people.b.title=data.role;S.clients[0].name=M.family(S);break;
 case 'invite':S.people['h'+ ++S.id]={name:data.name,title:'Family helper',color:'gold'};break;
 case 'connectDoula':S.doula=true;S.people.d.name=data.name;S.clients[0]={name:M.family(S),phase:'Postpartum',notes:[],plan:[],invoices:[],messages:[],package:''};break;
 case 'disconnect':M.disconnect(S,id);break;
 case 'visitors':S.visits=data.visits;S.visibleTo=Object.keys(S.people).filter(k=>k.startsWith('h')&&data['see'+k]);break;
 case 'draft':case 'backup':case 'shiftBackup':{
   const previous=key==='backup'?old(S.requests):null;
   const shift=key==='shiftBackup'?n:previous?.shift;
   const title=shift?'Help with a night shift':previous?.title||Object.keys(M.asks)[n];
   if(data.date<M.stamp())return fail('Choose a time that has not passed.');
   const r=M.addRequest(S,{to:data.recipient,title,message:data.message,date:data.date,shift,previous:previous?.id});
   if(!r)return fail('Choose a connected person.');
   render();return openDialog('request',String(r.id));
 }
 case 'offer':case 'suggest':write(S.ideas,{by:self(),text,status:''});break;
 case 'chat':S.clients[pro()?n:0].messages.push({by:self(),text,time:M.stamp()});render();return openDialog('chat',id);
 case 'clientNew':S.clients.push({name:data.name,phase:data.phase,notes:[],plan:[],messages:[],invoices:[],package:''});client=S.clients.length-1;return setPage('village');
 case 'plan':write(c.plan,{title,text,time:M.stamp()});break;
 case 'hours':S.hours=data.hours;break;
 case 'package':c.package=title;break;
 case 'invoice':write(c.invoices,{title,amount:Number(data.amount),paid:false});break;
 default:return fail('Choose another action.');
 }
 finish();
}
document.addEventListener('click',e=>{const b=e.target.closest('button[data-act]');if(b){e.preventDefault();changeState(...b.dataset.act.split(':'))}});
sheet.addEventListener('submit',e=>{
 e.preventDefault();const data=Object.fromEntries(new FormData(e.target));
 for(const [k,v] of Object.entries(data)){if(typeof v==='string'){data[k]=['pass','again'].includes(k)?v:v.trim();if(!data[k]&&e.target.elements.namedItem(k)?.required)return stopSubmit('Please fill in the required fields.');}}
 if(!account?.submitForm(data))submit(data);
});
sheet.addEventListener('click',e=>{if(e.target===sheet){const r=sheet.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closeSheet()}});
sheet.addEventListener('cancel',e=>{e.preventDefault();closeSheet()});
window.addEventListener('afterprint',()=>{$('#print').innerHTML=''});
window.addEventListener('focus',()=>{if(!sheet.open)render()});
// Entry points for the local screen gallery. URL fragments never contain entry data.
switch(window.location.hash){
 case '#mom':break;
 case '#backup':S.shifts[0].status='declined';page='us';sub='shifts';break;
 case '#handoff':S.active='b';night=true;page='us';sub='shifts';break;
 case '#memories':page='baby';sub='memories';break;
 case '#schedule':S.active='d';page='calendar';break;
 case '#recap':S.active='d';page='village';break;
 case '#private':page='me';sub='check';break;
 case '#together':page='us';sub='connect';break;
 case '#clients':S.active='d';page='today';break;
 case '#practice':S.active='d';page='work';break;
 case '#messages':S.active='d';page='chat';break;
 case '#dad':S.active='b';break;
 case '#father':S.active='b';night=true;page='us';sub='shifts';break;
 case '#doula':S.active='d';page='village';break;
 case '#helper':S.active='h';page='hands';break;
 case '#journal':page='me';sub='care';break;
 case '#baby':page='baby';sub='log';break;
 case '#village':page='village';sub='circle';break;
}
render();

if(window.location.hash==='#setup')openDialog('setup');
if(window.location.hash==='#check')openDialog('check','3');
if(window.location.hash==='#ask')openDialog('draft','0','b');
if(window.location.hash==='#visit')openDialog('chat','0');
if(window.location.hash==='#help')openDialog('help');
if(window.location.hash==='#handoff')openDialog('handoff','40');
if(window.location.hash==='#recap')openDialog('plan');
if(window.location.hash==='#backup')openDialog('shiftBackup','40');

account?.boot();
