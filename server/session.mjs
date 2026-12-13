import {randomBytes,createHash,timingSafeEqual,scrypt} from 'node:crypto';
import {promisify} from 'node:util';
import {body,execute,json,fail} from './api.mjs';
export {localAPI};
const token=()=>randomBytes(32).toString('hex');
const hash=key=>createHash('sha256').update(key).digest('hex');
const derive=(pass,salt)=>promisify(scrypt)(pass,salt,64,{N:131072,r:8,p:1,maxmem:175*1024*1024});
function localAPI(storage){
 const {db}=storage;
 db.exec(`CREATE TABLE IF NOT EXISTS accounts(id TEXT PRIMARY KEY, login TEXT UNIQUE NOT NULL,
   salt TEXT NOT NULL, secret BLOB NOT NULL, recovery TEXT NOT NULL);
   CREATE TABLE IF NOT EXISTS sessions(id TEXT PRIMARY KEY, uid TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE, expires INTEGER NOT NULL)`);
 const attempts=new Map();
 let computing=0;
 return async function api(req,peer='local'){
  const url=new URL(req.url),op=url.pathname.slice(5),origin=req.headers.get('origin');
  const native=['capacitor://localhost','https://localhost'].includes(origin)&&origin!==url.origin;
  if(origin&&origin!==url.origin&&!native)return json({error:'Use the app address.'},403);
  if(native&&req.method==='OPTIONS')return new Response(null,{status:204,headers:{'Access-Control-Allow-Origin':origin,'Access-Control-Allow-Headers':'content-type, x-cradlefolk, authorization','Access-Control-Allow-Methods':'POST'}});
  const wrap=res=>{if(native){res.headers.set('Access-Control-Allow-Origin',origin);res.headers.set('Vary','Origin')}return res};
  const send=(data,status=200)=>wrap(json(data,status));
  const err=(error,status=400)=>send({error},status);
  const secure=url.protocol==='https:';
  const sessionName=secure?'__Host-cradlefolk':'cradlefolk';
  const cookie=(value,seconds)=>`${sessionName}=${value}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${seconds}${secure?'; Secure':''}`;
  try{
   const data=await body(req);
   const sessionKey=native?(req.headers.get('authorization')||'').replace(/^Bearer /,''):
    (req.headers.get('cookie')||'').split(';').map(x=>x.trim()).find(x=>x.startsWith(sessionName+'='))?.split('=')[1];
   const account=sessionKey&&db.prepare('SELECT uid FROM sessions WHERE id=? AND expires>?').get(hash(sessionKey),Date.now())?.uid;
   if(op==='session')return send({mode:'server',signedIn:!!account});
   if(['register','login','recover'].includes(op)){
    for(const [k,v] of attempts)if(v.until<Date.now())attempts.delete(k);
    const limit=attempts.get(peer)||{until:Date.now()+300000,n:0};
    attempts.set(peer,limit);
    if(++limit.n>25||computing>=2)return err('Too many attempts. Wait a few minutes and retry.',429);
    const login=String(data.login||'').trim().toLowerCase();
    if(!/^[a-z0-9][a-z0-9._-]{2,37}$/.test(login)||typeof data.pass!=='string'||data.pass.length<12||data.pass.length>128)
     return err('Use a 3–38 character username and a 12–128 character passphrase.');
    const row=db.prepare('SELECT * FROM accounts WHERE login=?').get(login);
    const salt=op==='login'&&row?row.salt:token();
    let key;
    computing++;try{key=await derive(data.pass,salt)}finally{computing--}
    const uid=row?.id||token(),recovery=token();
    if(op==='register'){
     const made=db.prepare('INSERT OR IGNORE INTO accounts VALUES (?,?,?,?,?)').run(uid,login,salt,key,hash(recovery));
     if(!made.changes)return err('Choose another username or sign in.');
    }else if(op==='recover'){
     const corrected=db.prepare('UPDATE accounts SET salt=?, secret=?, recovery=? WHERE login=? AND recovery=?').run(salt,key,hash(recovery),login,hash(String(data.recovery||'')));
     if(!corrected.changes)return err('The recovery details did not match.',400);
     db.prepare('DELETE FROM sessions WHERE uid=?').run(uid);
    }else if(!row||!timingSafeEqual(key,row.secret)||!db.prepare('SELECT 1 FROM accounts WHERE id=? AND salt=?').get(uid,salt)){
     return err('Check your username and passphrase.',400);
    }
    const secret=token();
    db.prepare('DELETE FROM sessions WHERE expires<=?').run(Date.now());
    db.prepare('INSERT INTO sessions VALUES (?,?,?)').run(hash(secret),uid,Date.now()+28800000);
    const reply=send({signedIn:true,...(native?{secret}:{}),...(op!=='login'?{recovery}:{})});
    if(!native)reply.headers.set('Set-Cookie',cookie(secret,28800));
    return reply;
   }
   if(!account)return err('Sign in to continue.',401);
   if(op==='logout'||op==='deleteAccount'){
    if(op==='deleteAccount'){
     if(data.confirm!=='DELETE')return err('Type DELETE to confirm.');
     if(db.prepare('SELECT 1 FROM members WHERE account=?').get(account))return err('Leave or delete each household before deleting your account.');
     db.prepare('DELETE FROM accounts WHERE id=?').run(account);
    }else db.prepare('DELETE FROM sessions WHERE id=?').run(hash(sessionKey));
    const out=send({signedIn:false});out.headers.set('Set-Cookie',cookie('',0));return out;
   }
   return send(await execute(storage,account,op,data));
  }catch(e){return wrap(fail(e))}
 };
}
