import M from '../model.js';
import createRules from '../family.js';
export {execute,fail,json,body,handle};
const F=createRules(M);
const {Problem,requireValue,permit}=F;
const json=(data,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}});
const fail=e=>e instanceof Problem?json({error:e.message},e.status):json({error:'Could not complete the request. Please retry.'},500);
const rand=n=>Array.from(crypto.getRandomValues(new Uint8Array(n)),x=>x.toString(16).padStart(2,'0')).join('');
const digest=async text=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(text))),x=>x.toString(16).padStart(2,'0')).join('');
const active=s=>s.invitations.filter(x=>x.until>Date.now());
const response=(s,slot,id,version,extra={})=>({home:id,version,state:F.view(s,slot),...extra});
const changed=result=>requireValue(result.meta.changes===1,'Your family changed this page. Refresh before saving.',409);
const serialize=s=>{
 const result=JSON.stringify(s);
 requireValue(new TextEncoder().encode(result).length<1650000,'This household is full. Export your data and remove older photos or records.',413);
 return result;
};
async function execute(db,account,op,d){
 requireValue(typeof account==='string'&&account.length>0,'Sign in to continue.',401);
 requireValue(d&&typeof d==='object'&&!Array.isArray(d));
 const sql=(q,...args)=>db.prepare(q).bind(...args);
 if(op==='list'){
  const {results}=await sql(`SELECT h.id AS home, m.slot, json_extract(h.data,'$.people.a.name') AS owner,
   json_extract(h.data,'$.people.b.name') AS partner FROM members m JOIN households h ON h.id=m.home WHERE m.account=?`,account).all();
  return {homes:results.map(({home,slot,owner,partner})=>({home,slot,name:[owner,partner].filter(Boolean).join(' & ')}))};
 }
 if(op==='create'){
  const n=await sql('SELECT count(*) AS n FROM members WHERE account=? AND slot=?',account,'a').first();
  requireValue(n.n<8,'This account already manages eight households.');
  const home=rand(10),s=F.household(d);
  await db.batch([
   sql('INSERT INTO households(id,version,change_id,data) VALUES(?,1,?,?)',home,rand(16),serialize(s)),
   sql("INSERT INTO members(account,home,slot) VALUES(?,?,'a')",account,home)
  ]);
  return response(s,'a',home,1);
 }
 const joining=op==='join'||op==='inspect';
 const code=joining?String(d.code||'').trim().toLowerCase():'';
 const home=joining?code.split('-')[0]:d.home;
 const missing='This invitation is invalid, expired or already used.';
 requireValue(typeof home==='string'&&/^[a-f0-9]{20}$/.test(home),joining?missing:'Select a household.');
 const row=joining?await sql('SELECT version,data FROM households WHERE id=?',home).first():
  await sql('SELECT h.version,h.data,m.slot FROM households h JOIN members m ON h.id=m.home WHERE h.id=? AND m.account=?',home,account).first();
 if(joining)requireValue(row&&/^[0-9a-f]{20}-[0-9a-f]{32}$/.test(code),missing);
 else permit(row&&(!d.expectedSlot||d.expectedSlot===row.slot));
 const version=row.version;
 if(op==='read'&&d.version===version)return {same:true,version};
 let slot=row.slot;
 const s=JSON.parse(row.data);
 if(op==='read')return response(s,slot,home,version);
 const change=rand(16),related=[];
 let result={},removed=false;
 if(joining){
  const hash=await digest(code),invite=active(s).find(x=>x.hash===hash);
  requireValue(invite,missing);
  const member=await sql('SELECT slot FROM members WHERE home=? AND account=?',home,account).first();
  requireValue(!member,'This account already belongs to this family.');
  if(op==='inspect')return {name:M.family(s),kind:invite.kind,until:invite.until};
  requireValue(d.kind===invite.kind&&d.accept==='on','Please review the role and accept the invitation.');
  slot=F.join(s,invite.kind,d);
  s.invitations=active(s).filter(x=>x!==invite&&(invite.kind==='helper'||x.kind!==invite.kind));
  related.push(sql('INSERT INTO members(account,home,slot) SELECT ?,id,? FROM households WHERE id=? AND change_id=?',account,slot,home,change));
 }else{
  requireValue(version===d.version,'There’s a newer update. Refresh before saving.',409);
  s.invitations=active(s);
  switch(op){
   case 'destroy':{
    permit(slot==='a'&&d.confirm==='DELETE');
    changed(await sql('DELETE FROM households WHERE id=? AND version=?',home,version).run());
    return {removed:true};
   }
   case 'leave':case 'remove':{
    const target=op==='leave'?slot:d.slot;
    permit(typeof target==='string'&&(op==='leave'||slot==='a'||(slot==='b'&&target!=='a'&&target!=='b')));
    requireValue(d.confirm==='on','Confirm the change before continuing.');
    F.remove(s,target);
    related.push(sql('DELETE FROM members WHERE home=? AND slot=? AND EXISTS (SELECT 1 FROM households WHERE id=? AND change_id=?)',home,target,home,change));
    removed=target===slot;
    break;
   }
   case 'invite':{
    permit(M.isParent(slot)&&['parent','helper','doula'].includes(d.kind));
    permit(d.kind!=='parent'||(slot==='a'&&!s.parentB&&!s.parentRetired));
    permit(d.kind!=='doula'||!s.doula);
    requireValue(s.invitations.length<15&&Object.keys(s.people).length<30,'Review outstanding invitations and connected people.');
    if(d.kind!=='helper')s.invitations=s.invitations.filter(x=>x.kind!==d.kind);
    const token=home+'-'+rand(16);
    const until=Date.now()+48*3600000;
    s.invitations.push({id:rand(8),kind:d.kind,until,hash:await digest(token)});
    result={token,until};break;
   }
   case 'revoke':
    permit(M.isParent(slot));s.invitations=s.invitations.filter(x=>x.id!==d.id);break;
   case 'change':{
    const cmd=d.command;
    requireValue(cmd&&typeof cmd.key==='string'&&(!cmd.id||typeof cmd.id==='string')&&(!cmd.more||typeof cmd.more==='string'));
    result=F.mutate(s,slot,cmd)||{};break;
   }
   default:throw new Problem('Unknown request.',404);
  }
 }
 // A membership write is valid only when this update won the compare-and-swap.
 const [update]=await db.batch([
  sql('UPDATE households SET version=version+1,change_id=?,data=? WHERE id=? AND version=?',change,serialize(s),home,version),
  ...related
 ]);
 changed(update);
 return removed?{removed:true}:response(s,slot,home,version+1,result);
}
async function body(request){
 requireValue(request.method==='POST'&&request.headers.get('content-type')?.split(';')[0]==='application/json'&&request.headers.get('x-cradlefolk')==='1','Only app requests are accepted.',403);
 requireValue(Number(request.headers.get('content-length')||'0')<105000,'Request too large.',413);
 const raw=await request.text();
 requireValue(raw.length<105000,'Request too large.',413);
 try{return JSON.parse(raw)}catch{throw new Problem('Invalid data.')}
}
async function handle(request,db,account){
 try{
  const url=new URL(request.url),origin=request.headers.get('origin');
  permit(!origin||origin===url.origin);
  const data=await body(request);
  if(url.pathname==='/api/session')return json({mode:'hosted',signedIn:!!account});
  return json(await execute(db,account,url.pathname.slice(5),data));
 }catch(e){return fail(e)}
}
