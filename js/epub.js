'use strict';
/* ---------- lecture ePub ---------- */
const res=(dir,h)=>{try{return decodeURIComponent(new URL(h.split('#')[0],'http://x/'+dir).pathname.slice(1))}catch(e){return h}};
async function parseEpub(buf){
 if(!window.JSZip)throw new Error('lib');
 const zip=await JSZip.loadAsync(buf);
 const xml=s=>new DOMParser().parseFromString(s,'application/xml');
 const cont=await zip.file('META-INF/container.xml')?.async('string');if(!cont)throw new Error('bad');
 const enc=await zip.file('META-INF/encryption.xml')?.async('string');
 if(enc&&/EncryptedData/.test(enc)&&!/font/i.test(enc))throw new Error('drm');
 const opfP=xml(cont).getElementsByTagNameNS('*','rootfile')[0].getAttribute('full-path');
 const base=opfP.includes('/')?opfP.slice(0,opfP.lastIndexOf('/')+1):'';
 const opf=xml(await zip.file(opfP).async('string'));
 const g=n=>opf.getElementsByTagNameNS('*',n)[0]?.textContent?.trim();
 const man={};for(const it of opf.getElementsByTagNameNS('*','item'))man[it.getAttribute('id')]={href:it.getAttribute('href'),type:it.getAttribute('media-type')||''};
 const spine=[...opf.getElementsByTagNameNS('*','itemref')].map(r=>man[r.getAttribute('idref')]).filter(x=>x&&/html/.test(x.type));
 return{zip,base,spine,title:g('title')||'Sans titre',author:g('creator')||'',lang:g('language')||'en'};
}
const KEEP={p:'p',div:'div',span:'span',em:'em',i:'em',b:'strong',strong:'strong',h1:'h2',h2:'h2',h3:'h3',h4:'h3',h5:'h3',h6:'h3',blockquote:'blockquote',ul:'ul',ol:'ol',li:'li',br:'br',hr:'hr',sup:'sup',sub:'sub',a:'span',small:'small',section:'div',article:'div',figure:'div',figcaption:'p',pre:'pre',code:'code',table:'table',tbody:'tbody',tr:'tr',td:'td',th:'th',cite:'cite',q:'q',dl:'div',dt:'p',dd:'p',u:'u',s:'s',aside:'div',header:'div',footer:'div',center:'div'};
const DROP=new Set(['script','style','head','title','noscript','iframe','object','embed','video','audio','link','meta','form','input','button']);
const srcOf=n=>n.getAttribute('src')||n.getAttribute('href')||n.getAttributeNS('http://www.w3.org/1999/xlink','href');
function clean(src,dst,imgs,dir){for(const n of src.childNodes){
 if(n.nodeType===3){dst.append(n.data);continue}if(n.nodeType!==1)continue;
 const t=n.localName.toLowerCase();
 if(t==='img'||t==='image'){const u=imgs[res(dir,srcOf(n)||'')];if(u){const im=document.createElement('img');im.src=u;im.alt='';dst.append(im)}continue}
 if(DROP.has(t))continue;const k=KEEP[t];if(!k){clean(n,dst,imgs,dir);continue}
 const e=document.createElement(k);dst.append(e);clean(n,e,imgs,dir)}}
async function build(ep,prog){const frag=document.createDocumentFragment(),chs=[];let i=0;
 for(const it of ep.spine){i++;prog?.(i,ep.spine.length);const path=res(ep.base,it.href);const f=ep.zip.file(path);if(!f)continue;const src=await f.async('string');
  let doc=new DOMParser().parseFromString(src,'application/xhtml+xml');if(doc.getElementsByTagName('parsererror').length)doc=new DOMParser().parseFromString(src,'text/html');
  const body=doc.getElementsByTagNameNS('*','body')[0]||doc.body;if(!body)continue;
  const dir=path.slice(0,path.lastIndexOf('/')+1),imgs={};
  for(const n of[...body.getElementsByTagNameNS('*','img'),...body.getElementsByTagNameNS('*','image')]){const p=res(dir,srcOf(n)||'');if(!imgs[p]){const z=ep.zip.file(p);if(z)imgs[p]=URL.createObjectURL(await z.async('blob'))}}
  const sec=document.createElement('section');sec.className='ch';clean(body,sec,imgs,dir);
  if(!sec.textContent.trim()&&!sec.querySelector('img'))continue;
  const h=sec.querySelector('h2,h3');chs.push({el:sec,title:(h?.textContent||doc.title||('Partie '+(chs.length+1))).replace(/\s+/g,' ').trim().slice(0,80)});frag.append(sec)}
 return{frag,chs}}
