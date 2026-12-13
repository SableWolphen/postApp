const fs=await import('node:fs/promises');
const {icon}=await import('./branding.mjs');
const files=['app.js','model.js','ui.css','icons.js','mobile/screens.js','mobile/app.css',
 'mobile/compact.css','mobile/phone.css','art/heart.svg','art/home.svg','art/together.webp',
 'fonts/DMSans_400Regular.woff','fonts/DMSans_700Bold.woff','fonts/Fraunces_400Regular.woff',
 'fonts/DM-Sans-OFL.txt','fonts/Fraunces-OFL.txt'];
// Copy only the runtime. Keep development links, the gallery and the website out of the app.
const entry=(await fs.readFile('index.html','utf8')).replace(/ *<aside class="preview-tools">.*<\/aside>\n/,'');
if(entry.includes('preview-tools'))throw new Error('The bundled app must not link to the browser-only gallery.');
await fs.rm('www',{force:true,recursive:true});
for(const folder of ['mobile','art','fonts'])await fs.mkdir(`www/${folder}`,{recursive:true});
for(const path of files)await fs.copyFile(path,`www/${path}`);
await fs.writeFile('www/index.html',entry);
await fs.writeFile('www/mobile/icon.png',icon(1024));
console.log(`Built ${files.length+2} local app resources in www.`);
