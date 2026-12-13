import { handle } from './api.mjs';
import { respond } from './assets.mjs';
import archive from 'cradlefolk-assets';

export default {
 async fetch(request,env) {
  const path=new URL(request.url).pathname;
  if(path.startsWith('/api/'))return handle(request,env.DB,request.headers.get('oai-authenticated-user-id'));
  return respond(path,archive);
 }
};
