const mime={html:'text/html; charset=utf-8',css:'text/css; charset=utf-8',js:'text/javascript; charset=utf-8',webmanifest:'application/manifest+json',webp:'image/webp',svg:'image/svg+xml',png:'image/png',woff:'font/woff',txt:'text/plain; charset=utf-8'};
function respond(path,archive){
 const key=path==='/'?'index.html':path.slice(1);
 if(!Object.hasOwn(archive,key))return new Response('Not found',{status:404});
 const headers={'Content-Type':mime[key.split('.').pop()],'Cache-Control':'no-cache','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','Permissions-Policy':'microphone=(),geolocation=(),camera=()'};
 if(key.endsWith('.html'))headers['Content-Security-Policy']="default-src 'self'; frame-ancestors 'self'; img-src 'self' data: blob:; font-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'none'; form-action 'none'; style-src 'self'";
 return new Response(Uint8Array.from(atob(archive[key]),c=>c.charCodeAt(0)),{headers});
}
export {respond};
