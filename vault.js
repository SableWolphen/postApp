'use strict';
// IndexedDB contains only a salt, IV, schema number, revision and authenticated ciphertext.
const DeviceVault=(()=>{
 const bytes=n=>crypto.getRandomValues(new Uint8Array(n));
 const enc=new TextEncoder();
 const base64=value=>{
  let text='';const input=new Uint8Array(value);
  for(let i=0;i<input.length;i+=8192)text+=String.fromCharCode(...input.subarray(i,i+8192));
  return btoa(text);
 };
 const unpack=v=>Uint8Array.from(atob(v),c=>c.charCodeAt(0));
 async function derive(pass,salt){
  if(pass.length<12||pass.length>128)throw Error('Use a passphrase of 12 to 128 characters.');
  const seed=await crypto.subtle.importKey('raw',enc.encode(pass),'PBKDF2',false,['deriveKey']);
  return crypto.subtle.deriveKey({name:'PBKDF2',salt,iterations:600000,hash:'SHA-256'},seed,{name:'AES-GCM',length:256},false,['encrypt','decrypt']);
 }
 async function seal(data,key,salt,version){
  const iv=bytes(12);
  const encrypted=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:enc.encode('Cradlefolk/'+version)},key,enc.encode(JSON.stringify(data)));
  return {schema:1,version,salt:base64(salt),iv:base64(iv),payload:base64(encrypted)};
 }
 async function unlock(record,pass){
  try{
   if(record.schema!==1||!Number.isSafeInteger(record.version))throw Error();
   const salt=unpack(record.salt);
   const key=await derive(pass,salt);
   const decoded=await crypto.subtle.decrypt({name:'AES-GCM',iv:unpack(record.iv),additionalData:enc.encode('Cradlefolk/'+record.version)},key,unpack(record.payload));
   const data=JSON.parse(new TextDecoder().decode(decoded));
   if(data.sample!==false||!data.personal?.a||data.parentB||data.doula)throw Error();
   return {key,salt,data,record};
  }catch{throw Error('Could not open this space. Check the passphrase and the backup file.')}
 }
 function transaction(fn){
  return new Promise((resolve,reject)=>{
   const request=indexedDB.open('cradlefolk-device',1);
   request.onupgradeneeded=()=>request.result.createObjectStore('spaces');
   request.onerror=()=>reject(Error('Device storage is unavailable.'));
   request.onsuccess=()=>{
    const db=request.result,t=db.transaction('spaces','readwrite'),table=t.objectStore('spaces'),r=table.get('private');
    let result,reason;
    r.onsuccess=()=>{try{result=fn(r.result,table)}catch(e){reason=e;t.abort()}};
    t.onabort=()=>{db.close();reject(reason||Error('Could not save. Check free storage and try again.'))};
    t.oncomplete=()=>{db.close();resolve(result)};
   };
  });
 }
 const read=()=>transaction(value=>value);
 const replace=(previous,record)=>transaction((old,table)=>{
  if(old?.iv!==previous?.iv||old?.version!==previous?.version)throw Error('Another tab changed this space. Lock it and open it again.');
  if(record)table.put(record,'private');else table.delete('private');
 });
 async function create(data,pass){
  const salt=bytes(16),key=await derive(pass,salt),record=await seal(data,key,salt,1);
  await replace(undefined,record);return {data,key,salt,record};
 }
 async function save(v,data){
  const record=await seal(data,v.key,v.salt,v.record.version+1);
  await replace(v.record,record);
  return {...v,data,record};
 }
 return {read,replace,create,save,unlock,derive,seal};
})();
if(typeof module!=='undefined')module.exports=DeviceVault;
