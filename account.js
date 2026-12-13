'use strict';
const Account=(()=>{
 const rules=createFamilyRules(Cradlefolk);
 const endpoint=document.querySelector('meta[name="family-server"]')?.content||'';
 const isApp=!!window.Capacitor?.isNativePlatform?.();
 const preview=/^#(welcome|mom|father|dad|check|baby|together|handoff|backup|village|ask|helper|clients|doula|recap|schedule|messages|practice|setup|journal|help|private|visit|memories)$/.test(window.location.hash);
 let mode=(isApp&&!endpoint)||location.protocol==='file:'?'local':'connecting',signedIn=false,secret='',vault=null;
 // On the hosted website the sign-in lives in this browser tab only, so a reload keeps you signed in.
 const KEY='cradlefolk-session',web=!!endpoint&&!isApp;
 const keep=v=>{try{if(web)v?sessionStorage.setItem(KEY,v):sessionStorage.removeItem(KEY)}catch{}return v};
 try{if(web)secret=sessionStorage.getItem(KEY)||''}catch{}
 let home='',version=0,homes=[],busy=false,invitation=null,sessionId=0,offline=false,activity=Date.now(),codeToCopy='';
 const live=()=>!!(home||vault);
 const roleName=v=>({a:'Household owner',b:'Co-parent',d:'Doula',parent:'Co-parent',doula:'Doula',helper:'Family helper'})[v]||'Family helper';
 async function request(op,data={}){
  let res,r;
  try{
   res=await fetch(endpoint+'/api/'+op,{method:'POST',credentials:endpoint?'omit':'same-origin',cache:'no-store',signal:AbortSignal.timeout(16000),
    headers:{'Content-Type':'application/json','X-Cradlefolk':'1',...(secret?{Authorization:'Bearer '+secret}:{})},body:JSON.stringify(data)});
   r=await res.json();
  }catch{throw Error('Could not reach Cradlefolk. Check your connection and try again.')}
  if(!res.ok)throw Object.assign(Error(r.error||'Please try again.'),{status:res.status});
  return r;
 }
 const locationInfo=()=>Intl.DateTimeFormat().resolvedOptions().timeZone||'UTC';
 function alertUser(e){
  if(e.status===401||e.status===403&&home){
   clear();signedIn=e.status!==401;homes=[];if(!signedIn)secret=keep('');render();
   if(signedIn)refreshHomes().catch(()=>{});
   say(signedIn?'Access changed. Reopen your household to continue.':'Sign in again to continue.');return;
  }
  if(e.status===409&&home){
   show('Newer update available','<p>Someone changed the household while this page was open. Your edit hasn’t been saved. Review the latest version before trying again.</p>'+action('cfRefresh','Load latest version','swap'));return;
  }
  if(sheet.open&&$('#error'))stopSubmit(e.message);else say(e.message);
 }
 async function perform(fn){
  if(busy)return;
  busy=true;document.body.classList.add('working');
  try{await fn()}catch(e){alertUser(e)}finally{busy=false;document.body.classList.remove('working')}
 }
 function clear(){
  closeSheet();sheet.innerHTML='';$('#print').innerHTML='';$('#toast').textContent='';
  photos.forEach(x=>URL.revokeObjectURL(x));photos.clear();
  vault=null;home='';version=0;invitation=null;codeToCopy='';sessionId++;M.zone='';offline=false;
  page='today';sub='';client=0;filter='All';pickDay=M.day();night=false;S=M.create();
  document.body.classList.remove('offline');window.scrollTo({top:0,behavior:'instant'});
 }
 function apply(response,first=false){
  home=response.home;version=response.version;S=response.state;M.zone=S.zone;night=!!S.night;
  if(first){sessionId++;activity=Date.now();client=0;if(appMode)CradleMobile.enter();setPage('today')}else render();
 }
 async function refreshHomes(){
  const current=sessionId;
  const data=await request('list');
  if(current!==sessionId)return;
  homes=data.homes;if(!live())render();
 }
 async function detect(){
  if(mode==='local')return;
  try{
   const r=await request('session');mode=r.mode;signedIn=r.signedIn;if(signedIn)await refreshHomes();
  }catch{mode='unavailable'}
  if(!live())render();
 }
 function welcome(){
  document.title='Cradlefolk · Postpartum support';document.body.classList.add('starting');
  $('#header').innerHTML=`<div class="topbar"><div class="brand"><img src="art/heart.svg" alt="">Cradlefolk</div><div class="controls">${act('help',icon('shield')+'<span>Urgent help</span>','urgent','aria-label="Urgent help"')}${small('night',night?'sun':'moon',night?'Day mode':'Night mode')}</div></div>`;
  let controls='';
  if(signedIn){
   controls=homes.map(h=>act('cfOpen:'+h.home,sym(h.slot==='d'?'village':'today')+`<span class="grow"><strong>${esc(h.name)}</strong><small>${roleName(h.slot)}</small></span>`+icon('down'),'agendaItem enter-home')).join('')+
    action('cfNew',homes.length?'Create another household':'Set up my family','plus',homes.length?'soft':'mainbtn')+act('cfCode','I have an invitation','outline');
  }else if(mode==='server')controls=action('cfRegister','Create an account','plus')+act('cfLogin','Sign in','outline');
  else if(mode==='connecting')controls='<p role="status">Opening your space…</p>';
  else if(mode!=='local')controls='<p class="meta">Shared access is unavailable. Check your connection.</p>'+act('cfRetry','Try again','outline');
  const device=action('cfDevice','Use only this device','lock',mode==='local'?'mainbtn':'text');
  const exit=signedIn&&mode==='server'?act('cfLogout','Sign out','text')+(!homes.length?act('cfCloseAccount','Delete account','dangerlink'):''):'';
  root.innerHTML=`<section class="entry">
   <div class="entry-art"><img width="850" height="638" src="art/together.webp" alt="Two parents holding their sleeping newborn"></div>
   <div class="entry-copy">
    <h1>${homes.length?'Welcome back.':'Care for you, too.'}</h1>
    <p>${homes.length?'Choose a family to open your space.':'A place for new parents to check in, share the night shift and ask for a hand.'}</p>
    <div class="entry-actions">${controls}${device}</div>
    <div class="entry-links">${act('cfExample','Explore a sample family','text')}${exit}</div>
    <p class="entry-note">${mode==='local'?'Device spaces stay on this device. Keep an encrypted backup.':'For everyday support. Nobody monitors entries for emergencies.'}</p>
    ${act('cfInfo','Privacy & data','text')}
   </div></section>`;
  $('#foot').innerHTML='';
 }
 function dialog(key,title,contents,ok='',id=''){
  modalState={key,id};show(title,contents,ok,'Cradlefolk');
 }
 const pass=(label='Passphrase',existing=false)=>field('pass',label,'','password',`required minlength="12" maxlength="128" autocomplete="${existing?'current-password':'new-password'}"`);
 const repeat=()=>field('again','Repeat passphrase','','password','required autocomplete="new-password" maxlength="128"');
 function auth(op){
  const reg=op==='register',login=op==='login';
  dialog('cfAuth',login?'Sign in':reg?'Create an account':'Reset passphrase',
   field('login','Username','','text','required autocomplete="username" autocapitalize="none" minlength="3" maxlength="38"')+
   (!login?'<p class="meta">Use letters, numbers, dots, dashes or underscores. Choose a unique passphrase of at least 12 characters.</p>':'')+
   (op==='recover'?field('recovery','Recovery code','','text','required autocapitalize="none" autocomplete="off"'):'')+
   pass(login?'Passphrase':'New passphrase',login)+(login?act('cfRecover','Use recovery code'):repeat())+
   (reg?'<p>Save your recovery code when it appears. There is no email reset.</p>':''),
   login?'Sign in':reg?'Create account':'Reset and sign in',op);
 }
 const parentFields=()=>option('title','Parent title',['Mother','Father','Parent','Caregiver'],'Parent')+
   option('path','My current focus',Object.keys(M.paths),'Adjusting to parenthood');
 const displayName=()=>field('name','Your first name','','text','required maxlength="26" autocomplete="given-name"');
 function setupSpace(local){
  dialog(local?'cfCreateDevice':'cfCreate','Start with you',displayName()+parentFields()+
   field('baby','Baby’s nickname (optional)','','text','maxlength="26"')+
   field('born','Birth date (optional)','','date',`max="${M.day()}"`)+tick('hide','Hide baby features for now')+
   (local?caution('Only this device will have a copy. No invites or cloud sync. Use 12 or more characters and keep your passphrase safe. It cannot be reset.')+pass()+repeat():
    `<p>Invite a co-parent, doula or helper later. Calendar times use ${esc(locationInfo())} for everyone in this family.</p>`),
   local?'Save on this device':'Create household');
 }
 async function device(){
  if(!window.crypto?.subtle||!window.indexedDB)throw Error('Open the app over HTTPS or on localhost for device storage.');
  const r=await DeviceVault.read();
  if(r)dialog('cfUnlock','Unlock your space',pass('Device passphrase',true)+
   '<p class="meta">Device data stays in this browser or app. Clearing storage removes your copy.</p>'+act('cfErase','Erase device space','dangerlink'),'Unlock');
  else dialog('','On this device','<p>This personal space works offline. It is separate from shared households. Save a backup before changing phones or clearing browser data.</p>'+
   action('cfNewDevice','Create device space','lock')+act('cfRestore','Restore encrypted backup','outline'));
 }
 function enterLocal(){apply({home:'',version:vault.record.version,state:rules.view(vault.data,'a')},true)}
 function accountMenu(){
  const local=!!vault;
  dialog('',name(self()),`<p>${esc(me().title)} · ${local?'On this device':esc(M.family(S))}</p>
   <p class="meta">${local?'Encrypted on this device. Keep a backup.':`Family time zone · ${esc(S.zone)}. ${offline?'Connection lost. Refresh before editing.':'Updates automatically when connected.'}`}</p>`+
   (parent()?action('prefs','My preferences','me','outline')+act('privacy','Who can see what?','lightbutton'):'')+
   (local?act('cfBackup','Save encrypted backup','outline'):
    act('cfRefresh','Refresh family','outline')+(parent()?act('cfInvitations','Invitations & access','lightbutton'):'')+act('cfExport','Export my view','outline'))+
   act('cfInfo','Privacy & data')+
   action('cfHome',local?'Lock this space':'All households',local?'lock':'village')+
   (!local&&mode==='server'?act('cfLogout','Sign out'):'')+
   act(local?'cfErase':self()==='a'?'cfDestroy':'cfLeave',local?'Erase device space':self()==='a'?'Delete household':'Leave this family','dangerlink'));
 }
 const permissions={
  parent:'Both parents see the baby log, household plans, visits and the family’s doula conversation. Personal notes stay separate.',
  helper:'Helpers can see their requests, their own offers and visitor instructions you choose to share.',
  doula:'A doula can see the family conversation, doula appointments, shared recaps and invoices. Only the doula sees private visit notes.'
 };
 function invite(kind){
  if(vault)return localOnly();
  dialog('cfInvite','Invite a '+roleName(kind).toLowerCase(),`<p>${permissions[kind]}</p><p>Anyone with the code and access to this service can join once within 48 hours. Share it privately. Creating a new parent or doula code replaces the previous one.</p>`,'Create invitation code',kind);
 }
 function invitations(){
  const buttons=action('invite','Invite a helper','hands','soft')+(!S.parentB&&!S.parentRetired?act('partner','Invite a co-parent','soft'):'')+(!S.doula?act('connectDoula','Invite a doula','soft'):'');
  const waiting=S.invitations.map(i=>line(sym('clock'),roleName(i.kind),'Expires '+esc(new Date(i.until).toLocaleString()),act('cfRevoke:'+i.id,'Revoke','dangerlink'))).join('');
  const members=Object.keys(S.people).filter(x=>x!==self()).map(x=>line(avatar(x),name(x),esc(S.people[x].title),x==='a'?'':act('disconnect:'+x,'Remove','dangerlink'))).join('');
  dialog('','Invitations & access',`<div class="actions">${buttons}</div><h3>Pending invitations</h3>`+list(waiting||empty('No pending invitations.'))+'<h3>Connected people</h3>'+list(members||empty('Only you so far.')));
 }
 function localOnly(){
  dialog('','On this device','<p>Use a shared household for family invitations, requests and doula visits. Your device space stays separate.</p>'+action('cfHome','Lock and return to start','lock'));
 }
 function remove(slot,leaving=false){
  const warning=slot==='b'?'This removes the co-parent’s private entries, invitations, their requests and shift schedule. Shared baby care and family records remain. A new parent cannot inherit this slot.':
   slot==='d'?'This ends the connection and removes doula visits, messages, recaps, private visit notes and invoice records. Export what you need first.':'The helper loses access. Open requests are withdrawn and their offers are removed.';
  dialog(leaving?'cfLeave':'cfRemove',leaving?'Leave this family?':'End access for '+name(slot)+'?',caution(warning)+tick('confirm','I understand this cannot be undone.',false,true),leaving?'Leave family':'End access',slot);
 }
 function confirmDelete(key){
  const info=key==='cfDestroy'?'Permanently delete the household and everyone’s entries, notes and access. This includes private records.':
   key==='cfErase'?'Permanently remove this device’s saved space. You will need an existing encrypted backup and passphrase to restore it.':'Delete this sign-in and all of its active sessions.';
  dialog(key,'Confirm deletion',caution(info)+field('confirm','Type DELETE to confirm','','text','required pattern="DELETE" autocomplete="off"'),'Delete permanently');
 }
 function privacyInfo(){
  dialog('','Privacy & data',`<p>Shared households store family records on the server. Access depends on your invitation. People who run the service can access stored records. Keep sensitive details to a minimum.</p>
   <p>Device spaces use an encrypted copy in this browser or app. They do not sync. Closing an unlocked space locks it, and you will need the passphrase next time.</p>
   <p>Export shared data from the account menu before leaving. Removing a member cannot recall anything they already copied. Permanent deletion affects the active database.</p>
   <p>Cradlefolk helps with everyday coordination. It does not provide medical advice, monitor messages or send emergency alerts.</p>`+act('help','Urgent help','dangerlink'));
 }
 function displayCode(value,recovery=false){
  codeToCopy=value;
  dialog('',recovery?'Save your recovery code':'Your one-time invitation',
   `<p>${recovery?'Keep this code somewhere safe and separate from your passphrase. It can reset your account and is shown only once.':'Send this code directly to the intended person. They can choose “I have an invitation” after signing in. The code expires in 48 hours.'}</p>
    <code class="secret-code">${esc(value)}</code>`+act('cfCopy','Copy code','outline')+act('close','Done','mainbtn'));
 }
 async function download(data,name){
  const file=new File([JSON.stringify(data)],name+'.json',{type:'application/json'});
  if(isApp&&window.saveCradlefolkFile)return window.saveCradlefolkFile(file);
  if(navigator.canShare?.({files:[file]})){
   try{await navigator.share({files:[file],title:'Cradlefolk'})}catch(e){if(e.name!=='AbortError')throw e}
   return;
  }
  const a=document.createElement('a');a.href=URL.createObjectURL(file);a.download=file.name;
  document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
 }
 async function preparePhoto(file){
  if(!file?.size)return null;
  if(file.size>5e6||!['image/jpeg','image/png','image/webp'].includes(file.type))throw Error('Use a JPG, PNG or WebP image under 5 MB.');
  const bitmap=await createImageBitmap(file);
  try{
   const canvas=document.createElement('canvas');
   for(const side of [512,384,256]){
    const factor=Math.min(1,side/Math.max(bitmap.width,bitmap.height));
    canvas.width=Math.max(1,Math.round(bitmap.width*factor));canvas.height=Math.max(1,Math.round(bitmap.height*factor));
    canvas.getContext('2d').drawImage(bitmap,0,0,canvas.width,canvas.height);
    const src=canvas.toDataURL('image/jpeg',.73);
    if(src.length<=85000)return src;
   }
   throw Error('Choose a smaller photo.');
  }finally{bitmap.close()}
 }
 const update=(op,fields={})=>request(op,{...fields,home,version,expectedSlot:self()});
 async function save(key,id,more,data={}){
  if(key==='memory')data.photo=await preparePhoto(data.photo);
  const command={key,id,more,data};
  let r;
  if(vault){
   const next=structuredClone(vault.data);
   const result=rules.mutate(next,'a',command);
   vault=await DeviceVault.save(vault,next);
   r={home:'',version:vault.record.version,state:rules.view(next,'a'),...result};
  }else r=await update('change',{command});
  if(key==='event'){pickDay=data.date;if(!['calendar','us'].includes(page)||sub==='shifts'||sub==='connect'){page=pro()?'calendar':'us';sub='plan'}}
  if(key==='log'||key==='editLog'){pickDay=data.time.slice(0,10);filter='All'}
  closeSheet();apply(r);
  if(key==='chat')return openDialog('chat','0');
  if(r.request&&['draft','backup','shiftBackup'].includes(key)||r.request&&['missed','expiry'].includes(more))return openDialog('request',String(r.request));
  if(!['night','taskDone'].includes(key))say(key==='check'?(data.share?'Mood and need shared today':'Check-in saved privately'):'Saved');
 }
 function inspect(){dialog('cfInspect','Join a family',field('code','Private invitation code','','text','required autocapitalize="none" autocomplete="off" maxlength="70"')+'<p>Review your role and the family name before joining.</p>','Review invitation')}
 async function doSubmit(key,id,data){
  if(data.again!==undefined&&data.pass!==data.again)throw Error('The passphrases do not match.');
  if(['cfErase','cfCloseAccount','cfDestroy'].includes(key)&&data.confirm!=='DELETE')throw Error('Type DELETE to confirm.');
  switch(key){
   case 'cfAuth':{
    const r=await request(id,{login:data.login,pass:data.pass,recovery:data.recovery});
    signedIn=true;secret=keep(r.secret||'');closeSheet();
    if(r.recovery)displayCode(r.recovery,true);
    return refreshHomes();
   }
   case 'cfUnlock':vault=await DeviceVault.unlock(await DeviceVault.read(),data.pass);return enterLocal();
   case 'cfRestore':{
    if(!data.file?.size||data.file.size>30000000)throw Error('Choose an encrypted Cradlefolk backup under 30 MB.');
    let record;
    try{record=JSON.parse(await data.file.text())}catch{throw Error('Choose a Cradlefolk backup file.')}
    const restored=await DeviceVault.unlock(record,data.pass);
    await DeviceVault.replace(undefined,record);vault=restored;return enterLocal();
   }
   case 'cfCreateDevice':vault=await DeviceVault.create(rules.household({...data,zone:locationInfo()}),data.pass);return enterLocal();
   case 'cfCreate':apply(await request('create',{...data,zone:locationInfo()}),true);return;
   case 'cfInspect':{
    const r=await request('inspect',data);invitation={code:data.code,kind:r.kind};
    return dialog('cfJoin','Join '+esc(r.name)+'?',`<p>${roleName(r.kind)} · ${permissions[r.kind]}</p>`+displayName()+(r.kind==='parent'?parentFields():'')+
     tick('accept','I recognize this family and agree to join in this role.',false,true),'Join family');
   }
   case 'cfJoin':apply(await request('join',{...data,...invitation}),true);invitation=null;return;
   case 'cfInvite':{const r=await update('invite',{kind:id});apply(r);displayCode(r.token);return}
   case 'cfRemove':apply(await update('remove',{slot:id,confirm:data.confirm}));closeSheet();say('Access ended');return;
   case 'cfErase':await DeviceVault.replace(vault?.record||await DeviceVault.read(),null);break;
   case 'cfDestroy':await update('destroy',data);break;
   case 'cfLeave':await update('leave',data);break;
   case 'cfCloseAccount':await request('deleteAccount',data);secret=keep('');signedIn=false;break;
   case 'cfExport':await download(S,'cradlefolk-'+M.day());closeSheet();return;
   default:throw Error('Choose an available action.');
  }
  clear();homes=[];render();if(signedIn)await refreshHomes();
 }
 function handle(key,id,more){
  if(preview){
   if(key==='cfExit'){window.location.replace(window.location.pathname);return true}
   return false;
  }
  if(busy&&!['help'].includes(key))return true;
  if(['close','help'].includes(key))return false;
  if(!live()&&key==='night')return false;
  switch(key){
   case 'cfExample':location.hash='welcome';location.reload();break;
   case 'cfRetry':perform(detect);break;
   case 'cfRegister':auth('register');break;
   case 'cfLogin':auth('login');break;
   case 'cfRecover':auth('recover');break;
   case 'cfNew':setupSpace(false);break;
   case 'cfDevice':perform(device);break;
   case 'cfRestore':dialog(key,'Restore a backup','<label class="field">Encrypted Cradlefolk backup<input type="file" name="file" required accept=".json,application/json"></label>'+pass('Backup passphrase',true),'Restore on this device');break;
   case 'cfNewDevice':setupSpace(true);break;
   case 'cfBackup':perform(()=>download(vault.record,'cradlefolk-encrypted-backup'));break;
   case 'cfExport':dialog(key,'Export your view',caution('This file contains your visible entries, including private notes. Anyone with the file can read them. Keep it somewhere safe.'),'Export JSON');break;
   case 'cfInfo':privacyInfo();break;
   case 'cfCode':case 'clientNew':inspect();break;
   case 'cfOpen':perform(async()=>apply(await request('read',{home:id}),true));break;
   case 'cfRefresh':perform(async()=>{const r=await request('read',{home,expectedSlot:self()});closeSheet();offline=false;apply(r);say('Up to date')});break;
   case 'cfCopy':perform(async()=>{try{await navigator.clipboard.writeText(codeToCopy);sheet.querySelector('[data-act=cfCopy]').textContent='Copied'}catch{throw Error('Select the code and copy it manually.')}});break;
   case 'cfDestroy':case 'cfErase':case 'cfCloseAccount':confirmDelete(key);break;
   case 'cfLeave':remove(self(),true);break;
   case 'cfRevoke':perform(async()=>{apply(await update('revoke',{id}));invitations()});break;
   case 'cfInvitations':invitations();break;
   case 'cfLogout':perform(async()=>{await request('logout');signedIn=false;secret=keep('');homes=[];clear();render()});break;
   case 'cfHome':clear();homes=[];render();if(signedIn)perform(refreshHomes);break;
   case 'invite':invite('helper');break;
   case 'partner':invite('parent');break;
   case 'connectDoula':invite('doula');break;
   case 'disconnect':remove(id);break;
   case 'switch':accountMenu();break;
   case 'night':perform(()=>save(key,id,more,{night:!night}));break;
   case 'answer':case 'unshare':case 'taskDone':case 'shiftAction':case 'startSleep':case 'discardSleep':case 'idea':case 'cancelOffer':case 'paid':
    perform(()=>save(key,id,more));break;
   case 'as':case 'launch':case 'reset':case 'setup':case 'setupFamily':break;
   default:return !live();
  }
  return true;
 }
 function submitForm(data){
  if(preview||modalState?.key==='summary')return false;
  const {key,id,more}=modalState||{};
  if(key)perform(()=>key.startsWith('cf')?doSubmit(key,id,data):save(key,id,more,data));
  return true;
 }
 async function sync(){
  if(!home||busy||document.hidden)return;
  const marker=sessionId,current=version;
  try{
   const r=await update('read');
   if(marker!==sessionId||current!==version||busy)return;
   if(offline){offline=false;render()}
   if(!r.same&&!sheet.open)apply(r);
  }catch(e){
   if(marker!==sessionId||busy)return;
   if(e.status===401||e.status===403)return alertUser(e);
   if(!offline){offline=true;render();say('Offline. Shared changes need a connection.')}
  }
 }
 function boot(){
  if(preview)return;
  detect();
  for(const event of ['pointerdown','keydown'])document.addEventListener(event,()=>{activity=Date.now()});
  const refresh=()=>{
   if(busy)return;
   if(live()&&Date.now()-activity>15*60000){clear();homes=[];render();if(signedIn)perform(refreshHomes);say('Space closed after inactivity.');return}
   sync();
  };
  setInterval(refresh,18000);
  document.addEventListener('visibilitychange',refresh);
  window.addEventListener('online',refresh);
  window.addEventListener('pageshow',event=>{if(event.persisted&&live()){clear();render();detect()}});
  if('serviceWorker' in navigator&&!isApp&&location.protocol!=='file:')navigator.serviceWorker.register('./sw.js').catch(()=>{});
 }
 return {boot,handle,submitForm,live,preview,welcome,local:()=>!!vault,offline:()=>offline};
})();
