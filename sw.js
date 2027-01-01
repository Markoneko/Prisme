/* Une version s'installe en entier ou pas du tout, puis sert depuis le téléphone : jamais de mélange, et tout marche hors ligne.
   À chaque livraison, changer N ici, data-v, les ?v= et le numéro affiché dans index.html, et la vérification de js/stockage.js. */
const N='19',VERSION='prisme-v'+N,DICO='prisme-dico',V='?v='+N;
const APPLI=['./','css/prisme.css'+V,'js/stockage.js'+V,'js/ouverture.js'+V,'js/epub.js'+V,'js/dico.js'+V,'js/notes.js'+V,'js/grammaire.js'+V,'js/app.js'+V,'vendor/jszip.min.js'+V,'manifest.webmanifest','icones/photon-180.png','icones/prisme.svg','icones/cartes.svg'];
self.addEventListener('install',e=>e.waitUntil((async()=>{const L=await Promise.all(APPLI.map(async u=>{const r=await fetch(u,{cache:'reload'});if(!r.ok)throw new Error(u);return[u,r]}));
 const page=await L[0][1].clone().text(),st=await L[2][1].clone().text();if(!page.includes('data-v="'+N+'"')||!st.includes("!=='"+N+"'"))throw new Error('version incomplète, nouvel essai plus tard');
 const c=await caches.open(VERSION);await Promise.all(L.map(([u,r])=>c.put(u,r)));await self.skipWaiting()})()));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>/^prisme-v/.test(n)&&n!==VERSION).map(n=>caches.delete(n)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);
 if(e.request.method==='POST'&&u.pathname.endsWith('/recevoir')){e.respondWith((async()=>{const f=(await e.request.formData()).get('livre');if(f)await(await caches.open('prisme-recu')).put('livre',new Response(f));return Response.redirect('./?recu',303)})());return}
 if(e.request.method!=='GET')return;
 if(/freedictionaryapi\.com|mymemory\.translated\.net|fonts\.(googleapis|gstatic)\.com/.test(u.host)){e.respondWith((async()=>{const c=await caches.open(DICO),k=await c.match(e.request);if(k)return k;const r=await fetch(e.request);
  if(r.ok||r.type==='opaque'){const bon=!/mymemory/.test(u.host)||(await r.clone().json().then(d=>+d.responseStatus===200&&!d.quotaFinished,()=>false));if(bon)c.put(e.request,r.clone())}return r})());return}
 if(u.origin!==location.origin)return;
 e.respondWith((async()=>{const c=await caches.open(VERSION),k=await c.match(e.request.mode==='navigate'?'./':e.request);return k||fetch(e.request).catch(()=>c.match(e.request,{ignoreSearch:true}))})())});
