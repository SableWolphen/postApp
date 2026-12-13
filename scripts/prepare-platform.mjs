const {spawnSync}=await import('node:child_process');
const {existsSync,writeFileSync,readFileSync,readdirSync,copyFileSync}=await import('node:fs');
const {icon}=await import('./branding.mjs');
const platform=process.argv[2];
if(!['ios','android'].includes(platform))throw new Error('Use ios or android.');
const run=cmd=>{
 const result=spawnSync(process.execPath,['node_modules/@capacitor/cli/bin/capacitor',cmd,platform],
   {stdio:'inherit',env:{...process.env,CI:'true',CAPACITOR_TELEMETRY_DISABLED:'true'}});
 if(result.status!==0)throw result.error||new Error(`Capacitor ${cmd} ${platform} failed`);
};
run(existsSync(platform)?'sync':'add');
// Apply the same symbol at native sizes, including adaptive foreground masks.
if(platform==='ios'){
 const base='ios/App/App/Assets.xcassets';
 const project='ios/App/App.xcodeproj/project.pbxproj';
 copyFileSync('scripts/PrivacyInfo.xcprivacy','ios/App/App/PrivacyInfo.xcprivacy');
 const source=readFileSync(project,'utf8');
 if(!source.includes('PrivacyInfo.xcprivacy')){
  // Mirror the resource entries in the generated App target, leaving developer settings intact.
  let added=0;
  const updated=source.replace(/^.*Assets\.xcassets.*$/gm,line=>{
   added++;
   const entry=line.replaceAll('Assets.xcassets','PrivacyInfo.xcprivacy')
    .replaceAll('504EC30E1FED79650016851F','CFA100000000000000000001')
    .replaceAll('504EC30F1FED79650016851F','CFA100000000000000000002')
    .replace('folder.assetcatalog','text.xml');
   return line+'\n'+entry;
  });
  if(added!==4||!updated.includes('CFA100000000000000000002'))throw Error('Check Xcode template resources before building.');
  writeFileSync(project,updated);
 }
 copyFileSync('www/mobile/icon.png',`${base}/AppIcon.appiconset/AppIcon-512@2x.png`);
 const splash=icon(2732,2732,.15);
 const dir=`${base}/Splash.imageset`;
 for(const file of readdirSync(dir))if(file.endsWith('.png'))writeFileSync(`${dir}/${file}`,splash);
}else{
 const res='android/app/src/main/res';
 for(const dir of readdirSync(res)){
  const base=`${res}/${dir}`;
  for(const file of readdirSync(base)){
   if(!['splash.png','ic_launcher.png','ic_launcher_round.png','ic_launcher_foreground.png'].includes(file))continue;
   const path=`${base}/${file}`,bytes=readFileSync(path);
   const w=bytes.readUInt32BE(16),h=bytes.readUInt32BE(20);
   const fg=file.includes('foreground');
   writeFileSync(path,icon(w,h,fg?.54:file==='splash.png'?.22:.71,fg?'none':'#fff4e1'));
  }
 }
 writeFileSync(`${res}/values/ic_launcher_background.xml`,
  '<resources><color name="ic_launcher_background">#FFF4E1</color></resources>\n');
}
console.log(`Cradlefolk is ready to open in ${platform==='ios'?'Xcode':'Android Studio'}.`);
