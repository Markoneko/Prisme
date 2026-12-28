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
 const man={};for(const it of opf.getElementsByTagNameNS('*','item'))man[it.getAttribute('id')]={href:it.getAttribute('href'),type:it.getAttribute('media-type')||'',prop:it.getAttribute('properties')||''};
 const spine=[...opf.getElementsByTagNameNS('*','itemref')].map(r=>man[r.getAttribute('idref')]).filter(x=>x&&/html/.test(x.type));
 const mc=[...opf.getElementsByTagNameNS('*','meta')].find(m=>m.getAttribute('name')==='cover')?.getAttribute('content'),im=Object.entries(man).filter(([,x])=>/^image\//.test(x.type));
 const couv=(im.find(([,x])=>/\bcover-image\b/.test(x.prop))||im.find(([id])=>id===mc)||im.find(([id,x])=>/cover|couv/i.test(id+' '+x.href)))?.[1];
 return{zip,base,spine,couv,title:g('title')||'Sans titre',author:g('creator')||'',lang:g('language')||'en'};
}
const KEEP={p:'p',div:'div',span:'span',em:'em',i:'em',b:'strong',strong:'strong',h1:'h2',h2:'h2',h3:'h3',h4:'h3',h5:'h3',h6:'h3',blockquote:'blockquote',ul:'ul',ol:'ol',li:'li',br:'br',hr:'hr',sup:'sup',sub:'sub',a:'span',small:'small',section:'div',article:'div',figure:'div',figcaption:'p',pre:'pre',code:'code',table:'table',tbody:'tbody',tr:'tr',td:'td',th:'th',cite:'cite',q:'q',dl:'div',dt:'p',dd:'p',u:'u',s:'s',aside:'div',header:'div',footer:'div',center:'div'};
const DROP=new Set(['script','style','head','title','noscript','iframe','object','embed','video','audio','link','meta','form','input','button']);
const srcOf=n=>n.getAttribute('src')||n.getAttribute('href')||n.getAttributeNS('http://www.w3.org/1999/xlink','href');
/* Liens et points d'arrivée gardés sous la forme chemin#repère, uniques dans tout le livre */
const APPEL=/^[\[(]?(\d{1,4}|[*†‡§]+|[a-z])[\])]?$/i;
const repere=(h,dir,path)=>{const[f,a]=h.split('#');let d=a||'';try{d=decodeURIComponent(d)}catch(e){}return(f?res(dir,f):path)+(d?'#'+d:'')};
/* Classes que la feuille de style du livre met en exposant : souvent la seule marque d'un appel de note */
async function classesExposant(zip){const C=new Set();for(const f of zip.file(/\.css$/i)){const t=(await f.async('string')).replace(/\/\*[\s\S]*?\*\//g,'');
 for(const m of t.matchAll(/([^{}]+)\{([^}]*)\}/g))if(/vertical-align\s*:\s*(super|text-top|top|\+?0*\.?[1-9][\d.]*(em|rem|ex|px|pt|%))/i.test(m[2]))for(const sel of m[1].split(','))for(const c of(sel.trim().split(/[\s>+~]+/).pop().match(/\.[\w-]+/g)||[]))C.add(c.slice(1))}return C}
const BLOC=/^(p|div|h2|h3|li|td|th|blockquote|pre|br|tr)$/;
/* c : contexte du fichier lu ; c.av = fin du texte déjà posé, pour savoir si un chiffre est collé à un mot */
const colle=av=>/[\p{L}\p{P}]{2}$/u.test(av);
const enAppel=(e,x)=>{e.dataset.n=x;e.textContent=''};
function clean(src,dst,c){for(const n of src.childNodes){
 if(n.nodeType===3){dst.append(n.data);c.av=(c.av+n.data).slice(-4);continue}if(n.nodeType!==1)continue;
 const t=n.localName.toLowerCase();
 if(t==='img'||t==='image'){const u=c.imgs[res(c.dir,srcOf(n)||'')];if(u){const im=document.createElement('img');im.src=u;im.alt='';dst.append(im)}continue}
 if(DROP.has(t))continue;let k=KEEP[t];const id=n.getAttribute('id')||(t==='a'&&n.getAttribute('name'));
 if(!k){if(id){const m=document.createElement('span');m.dataset.id=c.path+'#'+id;dst.append(m)}clean(n,dst,c);continue}
 const h=t==='a'&&n.getAttribute('href'),brut=n.textContent.trim(),haut=t==='sup'||((n.getAttribute('class')||'').split(/\s+/).some(x=>c.sup.has(x))||/vertical-align\s*:\s*(super|text-top)/i.test(n.getAttribute('style')||''));
 if(haut&&k==='span'&&!h&&brut.length<7)k='sup';if(BLOC.test(k))c.av='';
 const e=document.createElement(k),av=c.av;if(id)e.dataset.id=c.path+'#'+id;
 if(h){if(/^https?:/i.test(h))e.dataset.web=h;else if(!/^[a-z]+:/i.test(h))e.dataset.to=repere(h,c.dir,c.path);if(/noteref/.test([n.getAttributeNS('http://www.idpf.org/2007/ops','type'),n.getAttribute('epub:type'),n.getAttribute('role')].join(' ')))e.dataset.ref='1'}
 dst.append(e);clean(n,e,c);
 // appel de note : affiché par la feuille de style, donc absent des mots cherchés et des citations
 if(APPEL.test(brut)&&!e.querySelector('img,[data-n]')){const c2=/^[\[(]?(\d|[*†‡§])/.test(brut)&&/\S$/.test(av);
  if(e.dataset.to){const s=e.querySelector('sup')||haut||c2;enAppel(e,brut);if(s&&!e.closest('sup'))e.dataset.sup='1';c.av=av}
  else if(k==='sup'&&!h&&/^\D?\d/.test(brut)&&colle(av)&&!e.closest('[data-to]')&&!n.parentNode?.closest?.('a')){enAppel(e,brut);e.dataset.libre='1';c.av=av}}
 if(BLOC.test(k))c.av=''}}
/* Livres mal convertis : « romans23 », sans lien ni exposant. On n'y touche que si c'est systématique. */
function appelsNus(frag){if(frag.querySelector('[data-n]'))return;const w=document.createTreeWalker(frag,NodeFilter.SHOW_TEXT),L=[];let n;const re=/(?<=\p{Ll}{3}[.,;:!?”"’')\]]{0,3})\d{1,3}(?=[\s.,;:)”"]|$)/gu;
 while(n=w.nextNode())for(const m of[...n.data.matchAll(re)].reverse())L.push([n,m.index,m[0]]);if(L.length<6)return;
 for(const[t,i,x]of L){const r=t.splitText(i);r.data=r.data.slice(x.length);const s=document.createElement('sup');s.dataset.n=x;s.dataset.libre='1';r.before(s)}}
async function build(ep,prog){const frag=document.createDocumentFragment(),chs=[],vus=new Set(),sup=await classesExposant(ep.zip);let i=0;
 const lire=async path=>{vus.add(path);const f=ep.zip.file(path);if(!f)return;const src=await f.async('string');
  let doc=new DOMParser().parseFromString(src,'application/xhtml+xml');if(doc.getElementsByTagName('parsererror').length)doc=new DOMParser().parseFromString(src.replace(/<(a|span|p|div|i|b|em)\b([^<>]*)\/>/gi,'<$1$2></$1>'),'text/html');
  const body=doc.getElementsByTagNameNS('*','body')[0]||doc.body;if(!body)return;
  const dir=path.slice(0,path.lastIndexOf('/')+1),imgs={};
  for(const n of[...body.getElementsByTagNameNS('*','img'),...body.getElementsByTagNameNS('*','image')]){const p=res(dir,srcOf(n)||'');if(!imgs[p]){const z=ep.zip.file(p);if(z)imgs[p]=URL.createObjectURL(await z.async('blob'))}}
  const sec=document.createElement('section');sec.className='ch';sec.dataset.id=path;clean(body,sec,{imgs,dir,path,sup,av:''});if(body.getAttribute('id')){const m=document.createElement('span');m.dataset.id=path+'#'+body.getAttribute('id');sec.prepend(m)}
  if(!sec.textContent.trim()&&!sec.querySelector('img'))return;
  const h=sec.querySelector('h2,h3');chs.push({el:sec,title:(h?.textContent||doc.title||('Partie '+(chs.length+1))).replace(/\s+/g,' ').trim().slice(0,80)});frag.append(sec)};
 for(const it of ep.spine){prog?.(++i,ep.spine.length);await lire(res(ep.base,it.href))}
 // notes rangées dans un fichier hors du fil de lecture : ajoutées à la fin
 for(const p of new Set([...frag.querySelectorAll('[data-to]')].map(e=>e.dataset.to.split('#')[0])))if(!vus.has(p)&&/html?$/i.test(p))await lire(p);
 appelsNus(frag);return{frag,chs}}

/* Vignette de couverture (JPEG léger), ou '' si le livre n'en a pas */
async function vignette(ep){const f=ep.couv&&ep.zip.file(res(ep.base,ep.couv.href));if(!f)return'';const u=URL.createObjectURL(new Blob([await f.async('arraybuffer')],{type:ep.couv.type}));
 try{const i=new Image();i.src=u;await i.decode();const w=180,h=270,k=Math.max(w/i.naturalWidth,h/i.naturalHeight),c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,w,h);
  x.drawImage(i,(w-i.naturalWidth*k)/2,(h-i.naturalHeight*k)/2,i.naturalWidth*k,i.naturalHeight*k);return c.toDataURL('image/jpeg',.72)}catch(e){return''}finally{URL.revokeObjectURL(u)}}
