// Supabase Edge Function entry. Bundled by scripts/build-supabase.mjs into supabase/functions/cradlefolk/index.js.
import postgres from 'npm:postgres@3.4.5';
import {hostedAPI} from './hosted.mjs';

const pg=postgres(Deno.env.get('SUPABASE_DB_URL'),{prepare:false,max:3,idle_timeout:20});
const db={
 query:async(q,args=[])=>{const r=await pg.unsafe(q,args);return {rows:[...r],count:r.count}},
 transaction:fn=>pg.begin(tx=>fn(async(q,args=[])=>{const r=await tx.unsafe(q,args);return {rows:[...r],count:r.count}}))
};
const origins=(Deno.env.get('CRADLEFOLK_ORIGINS')||'https://sablewolphen.github.io').split(',').map(x=>x.trim()).filter(Boolean);
const api=hostedAPI(db,{origins});

Deno.serve(async req=>{
 if(Number(req.headers.get('content-length')||'0')>=105000)return new Response(null,{status:413});
 return api(req);
});
