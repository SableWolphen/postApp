// Postgres-backed API for the hosted website (Supabase Edge Function).
// The database runner is injected so the same code runs on Supabase and in tests.
import {execute,json,fail,body} from './api.mjs';
export {hostedAPI,translate};

const hex=bytes=>Array.from(bytes,x=>x.toString(16).padStart(2,'0')).join('');
const token=()=>hex(crypto.getRandomValues(new Uint8Array(32)));
const hash=async text=>hex(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(text))));
const SESSION_MS=7*24*3600000;

// Rewrite the shared SQLite-style queries in api.mjs for Postgres.
function translate(q){
 let i=0;
 return q
  .replace(/json_extract\((\w+)\.data,'\$\.([\w.]+)'\)/g,(_,t,p)=>`(${t}.data::jsonb #>> '{${p.split('.').join(',')}}')`)
  .replace(/SELECT \?,id,\?/g,'SELECT ?::text,id,?::text')
  .replace(/\b(FROM|INTO|UPDATE|JOIN)\s+(households|members)\b/gi,(_,k,t)=>`${k} cradlefolk.${t}`)
  .replace(/\?/g,()=>'$'+(++i));
}

// db.query(sql,args) -> {rows,count}; db.transaction(async q=>...) runs q(sql,args) inside one transaction.
function adapter(db){
 const bind=q=>(...args)=>{
  const st={q:translate(q),args};
  return {st,
   first:async()=>(await db.query(st.q,st.args)).rows[0]??null,
   all:async()=>({results:(await db.query(st.q,st.args)).rows}),
   run:async()=>({meta:{changes:(await db.query(st.q,st.args)).count}})};
 };
 return {
  prepare:q=>({bind:bind(q)}),
  batch:statements=>db.transaction(async q=>{
   const out=[];
   for(const s of statements)out.push({meta:{changes:(await q(s.st.q,s.st.args)).count}});
   return out;
  })
 };
}

function hostedAPI(db,{origins=[]}={}){
 const storage=adapter(db);
 const allowed=new Set(['capacitor://localhost','https://localhost',...origins]);
 const one=async(q,args)=>(await db.query(q,args)).rows[0];
 return async function api(req){
  const origin=req.headers.get('origin');
  if(origin&&!allowed.has(origin))return json({error:'Use the Cradlefolk app address.'},403);
  const cors=res=>{
   if(origin){res.headers.set('Access-Control-Allow-Origin',origin);res.headers.set('Vary','Origin')}
   return res;
  };
  if(req.method==='OPTIONS')return cors(new Response(null,{status:204,headers:{
   'Access-Control-Allow-Headers':'content-type, x-cradlefolk, authorization',
   'Access-Control-Allow-Methods':'POST','Access-Control-Max-Age':'600'}}));
  const send=(data,status=200)=>cors(json(data,status));
  const err=(error,status=400)=>send({error},status);
  const op=new URL(req.url).pathname.split('/api/').pop();
  try{
   const data=await body(req);
   const key=(req.headers.get('authorization')||'').replace(/^Bearer /,'');
   const account=/^[0-9a-f]{64}$/.test(key)?(await one('SELECT uid FROM cradlefolk.sessions WHERE id=$1 AND expires>$2',[await hash(key),Date.now()]))?.uid:undefined;
   if(op==='session')return send({mode:'server',signedIn:!!account});
   if(['register','login','recover'].includes(op)){
    const peer=(req.headers.get('x-forwarded-for')||'unknown').split(',')[0].trim();
    const now=Date.now();
    const tries=await one(`INSERT INTO cradlefolk.attempts(peer,n,until) VALUES($1,1,$2)
      ON CONFLICT(peer) DO UPDATE SET n=CASE WHEN cradlefolk.attempts.until<$3 THEN 1 ELSE cradlefolk.attempts.n+1 END,
      until=CASE WHEN cradlefolk.attempts.until<$3 THEN $2 ELSE cradlefolk.attempts.until END RETURNING n`,[peer,now+300000,now]);
    if(tries.n>25)return err('Too many attempts. Wait a few minutes and retry.',429);
    const login=String(data.login||'').trim().toLowerCase();
    if(!/^[a-z0-9][a-z0-9._-]{2,37}$/.test(login)||typeof data.pass!=='string'||data.pass.length<12||data.pass.length>128)
     return err('Use a 3–38 character username and a 12–128 character passphrase.');
    // bcrypt reads at most 72 bytes, so hash the passphrase first.
    const pass=await hash('cradlefolk:'+data.pass),recovery=token();
    let uid;
    if(op==='register'){
     uid=token();
     const made=await db.query(`INSERT INTO cradlefolk.accounts(id,login,secret,recovery)
       VALUES($1,$2,extensions.crypt($3,extensions.gen_salt('bf',10)),$4) ON CONFLICT(login) DO NOTHING`,[uid,login,pass,await hash(recovery)]);
     if(!made.count)return err('Choose another username or sign in.');
    }else if(op==='recover'){
     uid=(await one(`UPDATE cradlefolk.accounts SET secret=extensions.crypt($1,extensions.gen_salt('bf',10)),recovery=$2
       WHERE login=$3 AND recovery=$4 RETURNING id`,[pass,await hash(recovery),login,await hash(String(data.recovery||''))]))?.id;
     if(!uid)return err('The recovery details did not match.',400);
     await db.query('DELETE FROM cradlefolk.sessions WHERE uid=$1',[uid]);
    }else{
     uid=(await one('SELECT id FROM cradlefolk.accounts WHERE login=$1 AND secret=extensions.crypt($2,secret)',[login,pass]))?.id;
     if(!uid)return err('Check your username and passphrase.',400);
    }
    const secret=token();
    await db.query('DELETE FROM cradlefolk.sessions WHERE expires<=$1',[now]);
    await db.query('DELETE FROM cradlefolk.attempts WHERE until<$1',[now]);
    await db.query('INSERT INTO cradlefolk.sessions(id,uid,expires) VALUES($1,$2,$3)',[await hash(secret),uid,now+SESSION_MS]);
    return send({signedIn:true,secret,...(op!=='login'?{recovery}:{})});
   }
   if(!account)return err('Sign in to continue.',401);
   if(op==='logout'){
    await db.query('DELETE FROM cradlefolk.sessions WHERE id=$1',[await hash(key)]);
    return send({signedIn:false});
   }
   if(op==='deleteAccount'){
    if(data.confirm!=='DELETE')return err('Type DELETE to confirm.');
    if(await one('SELECT 1 AS x FROM cradlefolk.members WHERE account=$1',[account]))return err('Leave or delete each household before deleting your account.');
    await db.query('DELETE FROM cradlefolk.accounts WHERE id=$1',[account]);
    return send({signedIn:false});
   }
   return send(await execute(storage,account,op,data));
  }catch(e){return cors(fail(e))}
 };
}
