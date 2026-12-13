'use strict';
// The phone navigation uses the same dialogs, permissions and sample session as the website.
const CradleMobile=(()=>{
 let launching=['','#welcome','#setup'].includes(window.location.hash);
 function welcome(){
  const roles=Object.keys(S.people).filter(id=>M.allowed(S,id)).map(id=>
    act('as:'+id,avatar(id)+`<span><strong>${esc(S.people[id].title)}</strong><small>${name(id)}</small></span>`,'choose-role')
  ).join('');
  return `<section class="welcome">
    <div class="cover"><img src="art/together.webp" width="850" height="638" alt="Two parents holding their sleeping newborn"></div>
    <h1>Care for you, too.</h1>
    <p>Take a moment for yourself, share the night shift or ask someone to bring dinner.</p>
    ${account?act('cfExit','Exit sample family','mainbtn'):action('setup','Set up a family','plus')}
    <h2>${S.sample?'Try a sample view':'Return to a view'}</h2>
    <div class="role-grid">${roles}</div>
    <p class="demo-note">Use made-up details only. Anyone can switch views.<br>Closing or reloading clears this demo.</p>
  </section>`;
 }
 function nextShift(){
  const next=S.shifts.filter(x=>['active','agreed','proposed'].includes(x.status))
    .sort((a,b)=>Number(b.status==='active')-Number(a.status==='active')||(a.date+a.start).localeCompare(b.date+b.start))[0];
  const who=next?.owner===self()?'You':next&&name(next.owner);
  const title=!next?'Plan a break together':next.status==='active'?`${who} · On duty`:next.status==='agreed'?`${who} · Planned shift`:`${who} · Proposed shift`;
  const detail=next?`${niceDate(next.date)} · ${time(next.start)} – ${time(next.end)}`:'Choose a time for each of you to rest';
  return act('nav:us:shifts',sym('moon','lilac')+`<span class="grow"><strong>${title}</strong><span class="meta">${detail}</span></span>`+icon('down'),'agendaItem next-shift');
 }
 function dashboard(){
  const h=new Date().getHours(),g=h<5?'Hello':h<12?'Good morning':h<18?'Good afternoon':'Good evening';
  const requests=M.viewers(S,self()).filter(M.pending);
  const child=!priv().hidden&&S.born?` · ${baby()} is ${age()}`:'';
  const incoming=requests.filter(r=>r.to===self()&&r.state==='open').length;
  const active=requests.length?panel('Help requests',list(requests.slice(0,2).map(requestLine).join('')),act('nav:village:asks','View all')):'';
  const mine=S.tasks.filter(t=>!t.done&&[self(),'both'].includes(t.owner));
  const reminders=mine.length?panel('On my list',list(mine.map(t=>line(act('taskDone:'+t.id,'','checkbox',`role="checkbox" aria-checked="false" aria-label="${esc(t.title)}"`),act('task:'+t.id,esc(t.title),'bare'),'','')).join('')),act('nav:us:plan','All tasks')):'';
  return `<div class="day-title"><span class="eyebrow">${datestr()}${child}</span>
    <h1>${g}, ${shortName(self())}</h1></div>
    <div class="stack">
      ${incoming?active:''}${moodHero()}
      <div class="care-actions">${localOnly()?action('nav:me:journal','My journal','book'):action('ask','Ask for help','hands')}${action('well','Add a note','leaf','outline')}</div>
      ${priv().hidden?panel('For you',guide(),act('nav:me','My space'),'tint'):quickLog()}
      ${S.parentB?nextShift():''}${incoming?'':active}
      ${panel('Today’s plan',events(M.day(),3)+act('nav:us:plan','Open calendar','lightbutton'),small('event','plus','Add event'))}
      ${reminders}
      ${panel(S.parentB?'A moment together':'My support circle',S.parentB?
       `<p>What could I take off your plate tomorrow?</p>${act('nav:us:connect','Check in together','soft')}`:
       `<p>Who would you like to hear from this week?</p>${act('nav:village','My village','soft')}`,'','tint')}
    </div>`;
 }
 function render(nav){
  const brand='<img src="art/heart.svg" alt="">Cradlefolk';
  document.body.classList.toggle('starting',launching);
  if(launching)document.title='Welcome · Cradlefolk';
  $('#header').innerHTML=`<div class="topbar">
   ${launching?`<div class="brand">${brand}</div>`:act('nav:today',brand,'brand')}
   ${live()?(account.offline()?'<span class="sample">Offline</span>':''):'<span class="sample">Demo</span>'}
   <div class="controls">${act('help',icon('shield')+'<span>Urgent help</span>','urgent','aria-label="Urgent help"')}
    ${small('night',night?'sun':'moon',night?'Day mode':'Night mode')}
    ${launching?'':act('switch',avatar(self())+icon('down'),'switch',`aria-label="Open profile and settings, ${name(self())}"`)}</div></div>`;
  const routes={today:dashboard,me:mePage,baby:babyPage,us:usPage,village:villagePage};
  root.innerHTML=launching?welcome():pro()?professional():parent()?routes[page]():helperPage();
  $('#foot').innerHTML=launching?'':`<nav class="nav" aria-label="Main">${nav.map(([k,t])=>
   act('nav:'+k,icon(k)+`<span>${localOnly()&&k==='us'?'Plan':t}</span>`,'navitem',k===page?'aria-current="page"':'')).join('')}</nav>`;
 }
 function handle(key){
  if(key!=='launch')return false;
  launching=true;
  setPage('today');
  return true;
 }
 function handoff(){
  // Only shared baby care belongs here, even for the adult who logged a pump.
  const shared=S.activity.slice().sort((a,b)=>b.time.localeCompare(a.time)||b.id-a.id);
  const rows=['Feed','Diaper','Sleep'].map(type=>{
   const last=shared.find(x=>x.type===type);
   if(type==='Sleep'&&S.sleeping)return line(sym('moon','lilac'),'Sleep in progress','Since '+when(S.sleeping.time));
   return line(sym(...M.logs[type]),'Last '+type.toLowerCase(),last?esc(last.value)+' · '+when(last.time):'No entry yet');
  });
  return '<div><h3>Recent care for '+baby()+'</h3>'+list(rows.join(''))+'</div>';
 }
 return {render,handle,handoff,enter(){launching=false}};
})();
