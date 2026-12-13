const fs=await import('node:fs/promises');
const {icon}=await import('./branding.mjs');
const files=['family.js','vault.js','account.js','account.css','manifest.webmanifest','mobile/icon-512.png','mobile/icon-192.png','app.js','model.js','ui.css','icons.js','mobile/screens.js','mobile/app.css',
 'mobile/compact.css','mobile/phone.css','art/heart.svg','art/home.svg','art/together.webp',
 'fonts/DMSans_400Regular.woff','fonts/DMSans_700Bold.woff','fonts/Fraunces_400Regular.woff',
 'fonts/DM-Sans-OFL.txt','fonts/Fraunces-OFL.txt'];
// Copy only the runtime. Keep development links, the gallery and the website out of the app.
let entry=(await fs.readFile('index.html','utf8')).replace(/ *<aside class="preview-tools">.*<\/aside>\n/,'');
const server=process.env.CRADLEFOLK_SERVER;
if(server){
 const url=new URL(server);
 if(url.protocol!=='https:'||url.search||url.hash||server.endsWith('/')||url.origin+url.pathname!==server)throw Error('Set CRADLEFOLK_SERVER to an HTTPS address without a trailing slash.');
 entry=entry.replace('<head>','<head>\n  <meta name="family-server" content="'+server+'">').replace("connect-src 'self'", "connect-src 'self' "+url.origin);
}
if(entry.includes('preview-tools'))throw new Error('The bundled app must not link to the browser-only gallery.');
await fs.rm('www',{force:true,recursive:true});
for(const folder of ['mobile','art','fonts'])await fs.mkdir(`www/${folder}`,{recursive:true});
for(const path of files)await fs.copyFile(path,`www/${path}`);
const {build}=await import('esbuild');
await build({entryPoints:['scripts/phone-export.mjs'],outfile:'www/phone-export.js',format:'iife',bundle:true,platform:'browser',target:'es2021'});
entry=entry.replace('<script defer src="account.js">','<script defer src="phone-export.js"></script>\n  <script defer src="account.js">');
await fs.writeFile('www/index.html',entry);
await fs.writeFile('www/mobile/icon.png',icon(1024));
console.log(`Built ${files.length+3} local app resources in www.`);
