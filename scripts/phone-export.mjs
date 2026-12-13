import {Filesystem,Directory,Encoding} from '@capacitor/filesystem';
import {Share} from '@capacitor/share';

const bucket='cradlefolk-exports';
const directory=Directory.Cache;
async function expireFiles(){
 let files=[];
 try{({files}=await Filesystem.readdir({path:bucket,directory}))}catch{return}
 for(const item of files){
  if(item.type==='file'&&Date.now()-Number(item.mtime)>300000){
   await Filesystem.deleteFile({path:bucket+'/'+item.name,directory}).catch(()=>{});
  }
 }
}
const ready=expireFiles();
window.saveCradlefolkFile=async (file)=>{
 await ready;
 const path=bucket+'/'+file.name.replace('.json','-'+Date.now()+'.json');
 const {uri}=await Filesystem.writeFile({path,directory,data:await file.text(),encoding:Encoding.UTF8,recursive:true});
 try{
  await Share.share({title:'Cradlefolk',dialogTitle:'Save your Cradlefolk file',files:[uri]});
 }catch(e){
  if(!/cancel/i.test(String(e)))throw Error('Could not open the share sheet. Please try again.');
 }finally{
  // Allow the receiving app time to copy the file. Clear interrupted transfers at the next launch.
  setTimeout(()=>Filesystem.deleteFile({path,directory}).catch(()=>{}),60000);
 }
};
