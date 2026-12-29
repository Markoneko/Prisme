/* Penser aussi au ?v= et au numéro affiché dans index.html. Hors ligne : l'appli d'abord depuis le réseau, sinon depuis le cache ; mots déjà consultés gardés.
   Changer VERSION à chaque livraison. */
const VERSION='prisme-v12',DICO='prisme-dico';
const APPLI=['./','css/prisme.css','js/stockage.js','js/epub.js','js/dico.js','js/notes.js','js/grammaire.js','js/app.js','vendor/jszip.min.js','manifest.webmanifest','icones/photon-180.png','icones/prisme.svg','icones/cartes.svg'];
self.addEventListener('install',e=>e.waitUntil(caches.open(VERSION).then(c=>c.addAll(APPLI.map(u=>new Request(u,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>/^prisme-v/.test(n)&&n!==VERSION).map(n=>caches.delete(n)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);
 if(e.request.method==='POST'&&u.pathname.endsWith('/recevoir')){e.respondWith((async()=>{const f=(await e.request.formData()).get('livre');if(f)await(await caches.open('prisme-recu')).put('livre',new Response(f));return Response.redirect('./?recu',303)})());return}
 if(e.request.method!=='GET')return;
 if(/freedictionaryapi\.com|mymemory\.translated\.net|fonts\.(googleapis|gstatic)\.com/.test(u.host)){e.respondWith((async()=>{const c=await caches.open(DICO),k=await c.match(e.request);if(k)return k;const r=await fetch(e.request);
  if(r.ok||r.type==='opaque'){const bon=!/mymemory/.test(u.host)||(await r.clone().json().then(d=>+d.responseStatus===200&&!d.quotaFinished,()=>false));if(bon)c.put(e.request,r.clone())}return r})());return}
 if(u.origin===location.origin)e.respondWith(fetch(e.request,{cache:'no-cache'}).then(r=>{if(r.ok){const k=r.clone();caches.open(VERSION).then(c=>c.put(e.request,k))}return r}).catch(()=>caches.match(e.request,{ignoreSearch:true})))});
