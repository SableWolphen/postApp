import {build} from 'esbuild';
import {files} from '../server/files.mjs';
const bundle=JSON.stringify(files());
await build({entryPoints:['server/worker.mjs'],outfile:'dist/server/index.js',bundle:true,format:'esm',target:'es2022',platform:'browser',plugins:[{
 name:'embedded-app',
 setup(b){
  b.onResolve({filter:/^cradlefolk-assets$/},()=>({path:'archive',namespace:'embed'}));
  b.onLoad({filter:/.*/,namespace:'embed'},()=>({contents:'export default '+bundle,loader:'js'}));
 }
}]});
