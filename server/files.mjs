import {readFileSync,readdirSync} from 'node:fs';
export function files(){
 const all=['index.html','website.html','design.html','design.css','gallery.js','model.js','icons.js','app.js','family.js','account.js','vault.js','account.css','ui.css','manifest.webmanifest','sw.js'];
 for(const dir of ['art','mobile','fonts'])for(const item of readdirSync(dir))if(/\.(svg|png|webp|woff|txt|css|js)$/.test(item))all.push(dir+'/'+item);
 return Object.fromEntries(all.map(p=>[p,readFileSync(p).toString('base64')]));
}
