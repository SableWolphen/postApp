import {DatabaseSync} from 'node:sqlite';
import {readdirSync,readFileSync} from 'node:fs';
export {store};
function store(filename=':memory:'){
 const db=new DatabaseSync(filename);
 db.exec('PRAGMA foreign_keys=ON; PRAGMA busy_timeout=4000; PRAGMA journal_mode=WAL; CREATE TABLE IF NOT EXISTS migrations(path TEXT PRIMARY KEY)');
 const dir=new URL('../drizzle/',import.meta.url);
 for(const path of readdirSync(dir).filter(f=>f.endsWith('.sql')).sort()){
  if(db.prepare('SELECT 1 FROM migrations WHERE path=?').get(path))continue;
  db.exec('BEGIN IMMEDIATE');
  try{
   db.exec(readFileSync(new URL(path,dir),'utf8'));
   db.prepare('INSERT INTO migrations VALUES (?)').run(path);
   db.exec('COMMIT');
  }catch(err){db.exec('ROLLBACK');throw err}
 }
 const prepare=q=>({bind:(...args)=>{
  const statement=db.prepare(q);
  return {first:()=>statement.get(...args),all:()=>({results:statement.all(...args)}),run:()=>({meta:statement.run(...args)})};
 }});
 function batch(statements){
  db.exec('BEGIN IMMEDIATE');
  try{const result=statements.map(st=>st.run());db.exec('COMMIT');return result}
  catch(e){db.exec('ROLLBACK');throw e}
 }
 return {db,prepare,batch,close:()=>db.close()};
}
