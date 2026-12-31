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
 return{zip,base,spine,couv,toc:await sommaireDe(zip,base,man,opf),title:g('title')||'Sans titre',author:g('creator')||'',lang:g('language')||'en'};
}
/* Sommaire officiel du livre : nav (ePub 3) ou NCX (ePub 2), à plat avec son niveau */
async function sommaireDe(zip,base,man,opf){const T=[],un=s=>(s||'').replace(/\s+/g,' ').trim(),V=Object.values(man),lu=async it=>{const p=res(base,it.href),t=await zip.file(p)?.async('string');return[t,p,p.slice(0,p.lastIndexOf('/')+1)]};
 const fils=(e,...n)=>[...e.children].filter(c=>n.includes(c.localName.toLowerCase()));
 try{const it=V.find(x=>/\bnav\b/.test(x.prop));if(it){const[t,p,d]=await lu(it);let doc=new DOMParser().parseFromString(t,'application/xhtml+xml');if(doc.getElementsByTagName('parsererror').length)doc=new DOMParser().parseFromString(t,'text/html');
   const N=[...doc.getElementsByTagNameNS('*','nav')],nav=N.find(n=>/\btoc\b/.test(n.getAttributeNS('http://www.idpf.org/2007/ops','type')||n.getAttribute('epub:type')||n.getAttribute('role')||''))||N[0];
   const va=(ol,n)=>{for(const li of fils(ol,'li')){const a=fils(li,'a','span')[0]||li.getElementsByTagNameNS('*','a')[0],h=a?.getAttribute('href');if(a)T.push({t:un(a.textContent),n,to:h?repere(h,d,p):null});for(const o of fils(li,'ol'))va(o,n+1)}};
   const ol=nav?.getElementsByTagNameNS('*','ol')[0];if(ol)va(ol,0)}}catch(e){T.length=0}
 if(T.length<2)try{const it=man[opf.getElementsByTagNameNS('*','spine')[0]?.getAttribute('toc')]||V.find(x=>/dtbncx/.test(x.type));if(it){const[t,p,d]=await lu(it),doc=new DOMParser().parseFromString(t,'application/xml'),L=[];
   const va=(e,n)=>{for(const q of fils(e,'navpoint')){const c=fils(q,'content')[0]?.getAttribute('src');L.push({t:un(fils(q,'navlabel')[0]?.textContent),n,to:c?repere(c,d,p):null});va(q,n+1)}};
   const m=doc.getElementsByTagNameNS('*','navMap')[0];if(m)va(m,0);if(L.length>T.length)T.splice(0,T.length,...L)}}catch(e){}
 T.forEach((e,i)=>{if(!e.to)e.to=T.slice(i+1).find(x=>x.to)?.to});return T.filter(e=>e.t&&e.to)}

/* ---------- titres ----------
   Beaucoup de livres n'emploient pas de vraies balises de titre : juste un paragraphe en gros ou en gras par la feuille de style.
   On lit donc taille, graisse et centrage, et on compare au corps du texte. */
function lireCss(C,t){for(const m of t.replace(/\/\*[\s\S]*?\*\//g,'').matchAll(/([^{}]+)\{([^}]*)\}/g)){const d={},v=n=>m[2].match(new RegExp('(?:^|[;\\s])'+n+'\\s*:\\s*([^;!]+)','i'))?.[1].trim().toLowerCase();
  const f=v('font-size'),w=v('font-weight'),a=v('text-align'),i=v('font-style'),u=v('text-transform');if(f)d.f=f;if(w)d.b=/bold|[6-9]00/.test(w);if(a)d.c=a==='center';if(i)d.i=/italic|oblique/.test(i);if(u)d.u=u==='uppercase';if(!Object.keys(d).length)continue;
  for(const s of m[1].split(',')){const P=s.trim().split(/[\s>+~]+/),z=P.pop()||'',q=z.match(/^([a-z][\w]*)?((?:\.[\w-]+)*)$/i);if(!q||!z||!q[2]&&P.length)continue;const k=(q[1]||'').toLowerCase()+q[2];C.set(k,{...C.get(k),...d})}}return C}
const MOT={'xx-small':.6,'x-small':.7,small:.85,smaller:.85,medium:1,large:1.2,larger:1.2,'x-large':1.5,'xx-large':2};
function propre(n,C){const t=n.localName.toLowerCase(),d={...C.get(t)};if(t==='b'||t==='strong')d.b=true;for(const c of(n.getAttribute('class')||'').split(/\s+/))if(c)Object.assign(d,C.get('.'+c),C.get(t+'.'+c));const s=n.getAttribute('style');if(s)Object.assign(d,lireCss(new Map(),'x{'+s+'}').get('x'));return d}
function aspect(n,C,W){if(!n||n.nodeType!==1)return{f:1};let a=W.get(n);if(a)return a;const p=aspect(n.parentNode,C,W),d=propre(n,C);a={f:p.f,b:d.b??p.b,c:d.c??p.c,u:d.u??p.u};
 if(d.f){const x=parseFloat(d.f);a.f=MOT[d.f]!=null?(/er$/.test(d.f)?p.f:1)*MOT[d.f]:!(x>0)?p.f:/%$/.test(d.f)?p.f*x/100:/rem$/.test(d.f)?x:/em$/.test(d.f)?p.f*x:/px$/.test(d.f)?x/16:/pt$/.test(d.f)?x/12:p.f}W.set(n,a);return a}
const nu=s=>(s||'').toLowerCase().normalize('NFD').replace(/[^\p{L}\p{N}]/gu,'');
const DUR='p,div,h1,h2,h3,h4,h5,h6,ul,ol,table,blockquote,img,image,svg,hr,pre';
function marquerTitres(docs,css,toc){const H=new Map(),T=[];
 for(const d of docs){const C=new Map(css);for(const s of d.doc.getElementsByTagNameNS('*','style'))lireCss(C,s.textContent);const W=new WeakMap(),voir=b=>{const w=d.doc.createTreeWalker(b,4),r={b,t:b.textContent.replace(/\s+/g,' ').trim(),g:true,l:true,u:true},F=new Map();let n;while(n=w.nextNode()){const x=n.data.trim();if(!x)continue;const a=aspect(n.parentNode,C,W);F.set(a.f,(F.get(a.f)||0)+x.length);if(!a.b&&/[\p{L}\p{N}]/u.test(x))r.g=false;if(!a.u)r.u=false;if(!n.parentNode.closest('a[href]'))r.l=false}r.f=[...F].sort((a,b)=>b[1]-a[1])[0]?.[0]||1;r.c=aspect(b,C,W).c;return r};
  // titre collé à son paragraphe par un simple retour à la ligne
  for(const b of[...d.body.querySelectorAll('p,div')]){if(b.querySelector(DUR)||b.closest('table,li'))continue;const br=b.querySelector('br');if(!br)continue;const g=d.doc.createRange();g.setStart(b,0);g.setEndBefore(br);const a=g.toString().trim();if(a.length<2||a.length>100||/[.,;:]$/.test(a)||b.textContent.trim().length-a.length<60)continue;
   const w=d.doc.createTreeWalker(b,4);let n,ok=true,suite=false;while(n=w.nextNode()){if(!n.data.trim())continue;const s=aspect(n.parentNode,C,W),av=br.compareDocumentPosition(n)&2;if(av){if(!s.b)ok=false}else if(!s.b)suite=true}if(!ok||!suite)continue;
   const h=d.doc.createElementNS(b.namespaceURI,'p');h.append(g.extractContents());b.before(h);h.setAttribute('data-titre','h3');br.remove()}
  const L=[...d.body.querySelectorAll('p,div')].filter(b=>!b.querySelector(DUR)&&!b.closest('table,li,figure,aside,h1,h2,h3,h4,h5,h6')&&b.textContent.trim()&&!b.hasAttribute('data-titre')).map(voir);
  for(const o of L){const k=Math.round(o.f*20)/20;H.set(k,(H.get(k)||0)+o.t.length)}T.push([d,L])}
 const base=[...H].sort((a,b)=>b[1]-a[1])[0]?.[0]||1;
 for(const[d,L]of T){const E=toc.filter(e=>e.to.split('#')[0]===d.path),noms=new Map(E.map(e=>[nu(e.t),e.n])),sur=new Set();
  // 1. ce que le sommaire désigne comme titre
  for(const e of E){const a=e.to.split('#')[1];if(!a)continue;const x=[...d.body.querySelectorAll('[id],[name]')].find(n=>n.getAttribute('id')===a||n.getAttribute('name')===a);if(!x)continue;let i=L.findIndex(o=>o.b===x||o.b.contains(x)||x.contains(o.b));if(i<0)i=L.findIndex(o=>x.compareDocumentPosition(o.b)&4);
   for(let k=0;k<3&&i>=0&&L[i+k];k++){const o=L[i+k],z=nu(o.t);if(o.t.length>140||!z||!(nu(e.t).includes(z)||z===nu(e.t).replace(/^(chapter|part)?\d+/,'')))break;o.h=e.n&&o.f<base*1.4?'h3':'h2';sur.add(o)}}
  // 2. ce qui en a l'allure
  const court=o=>o.t.length<=140&&/[\p{L}\p{N}]/u.test(o.t)&&!/[,;]$/.test(o.t),lien=i=>L[i]?.l;
  L.forEach((o,i)=>{if(o.h||!court(o)||o.l&&(lien(i-1)||lien(i+1)))return;const q=o.f/base;
   if(noms.has(nu(o.t))&&nu(o.t).length>2)o.h=noms.get(nu(o.t))?'h3':'h2';else if(q>=1.45)o.h='h2';else if(q>=1.12)o.h='h3';
   else if(o.t.length<=100&&!/[.:]$/.test(o.t)&&/\p{L}/u.test(o.t)&&(o.g||o.c&&o.t.length>3&&(o.u||o.t===o.t.toUpperCase()))){let a=i,z=i;while(L[a-1]?.g&&i-a<4)a--;while(L[z+1]?.g&&z-i<4)z++;if(z-a<3&&L[z+1])o.h='h3'}});
  if(L.length>5&&L.filter(o=>o.h).length>L.length/2)for(const o of L)if(!sur.has(o))delete o.h;
  for(const o of L)if(o.h)o.b.setAttribute('data-titre',o.h)}}
/* Où mène chaque ligne du sommaire. Trop maigre ou cassé, on le refait à partir des titres du texte. */
function poserSommaire(toc,chs,frag){const ids=new Map([...frag.querySelectorAll('[data-id]')].map(e=>[e.dataset.id,e])),O=[];
 for(const e of toc){const[f,a]=e.to.split('#'),sec=ids.get(f);let d=ids.get(e.to);if(a&&!d)d=[...ids].find(([k])=>k.toLowerCase()===e.to.toLowerCase())?.[1];
  if(!d||d===sec){if(!sec)continue;d=[...sec.querySelectorAll('h2,h3')].find(h=>nu(texteDe(h))===nu(e.t))||(a?null:sec)}if(!d)continue;
  if(d!==sec){if(!d.textContent.trim()&&!d.querySelector('img')){const w=document.createTreeWalker(d.closest('.ch'),4);w.currentNode=d;let n;while((n=w.nextNode())&&(!n.data.trim()||d.contains(n)));if(n)d=n.parentElement}d=d.closest('h2,h3,p,li')||d}O.push({t:e.t,n:e.n,el:d})}
 const m=Math.min(...O.map(e=>e.n));for(const e of O)e.n-=m;
 const h2=[...frag.querySelectorAll('h2')].filter(h=>h.textContent.trim()),dif=new Set(O.map(e=>e.el)).size;if(dif>=6||dif>=3&&h2.length<3*dif)return{L:O,officiel:true};
 let H=[...frag.querySelectorAll('h2,h3')].filter(h=>h.textContent.trim());if(H.length>150)H=h2;const L=[],haut=H.some(h=>h.localName==='h2');
 for(const c of chs){const I=H.filter(h=>c.el.contains(h));if(!I.length||!I[0].textContent)L.push({t:c.title,n:0,el:c.el});for(const h of I)L.push({t:texteDe(h),n:haut&&h.localName==='h3'?1:0,el:h})}
 return L.length>=O.length?{L,officiel:false}:{L:O,officiel:true}}
const texteDe=e=>e.textContent.replace(/\s+/g,' ').trim().slice(0,120);
/* Livre livré d'un bloc : chaque chapitre du sommaire commence sa page (et se tourne vite) */
function couper(chs,som){const peu=chs.length<=4;for(const c of[...chs]){const n=c.el.textContent.length;if(n<20000)continue;let E=som.L.filter(e=>e.el!==c.el&&c.el.contains(e.el)),X=E.filter(e=>!e.n);if(X.length<2)X=E.filter(e=>e.n<2);if(X.length<2||n/X.length<3000||!som.officiel&&!peu)continue;
  const pts=[];for(const{el}of X){let s=el;while(s.parentElement!==c.el&&!s.previousSibling)s=s.parentElement;for(let p;(p=s.previousSibling)&&!p.textContent.trim()&&!p.querySelector?.('img');)s=p;while(s.parentElement&&s.parentElement!==c.el&&!s.previousSibling)s=s.parentElement;
   if(s===c.el||!c.el.contains(s)||pts.some(p=>p.s===s))continue;const r=document.createRange();if(pts.length)r.setStartBefore(pts.at(-1).s);else r.setStart(c.el,0);r.setEndBefore(s);if(r.toString().trim().length<200&&pts.length)continue;if(!r.toString().trim()&&!r.cloneContents().querySelector('img'))continue;pts.push({s,el})}
  let ap=chs.indexOf(c)+1;for(const{s,el}of pts.reverse()){let k=0;for(let p=s.parentElement;p!==c.el;p=p.parentElement)k++;const r=document.createRange();r.setStartBefore(s);r.setEndAfter(c.el.lastChild);const f=r.extractContents(),sec=document.createElement('section');sec.className='ch';for(let e=f.firstChild;k--&&e;e=e.firstChild)delete e.dataset?.id;sec.append(f);c.el.after(sec);chs.splice(ap,0,{el:sec,title:som.L.find(x=>x.el===el).t.slice(0,80)})}}}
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
 if(DROP.has(t))continue;let k=n.getAttribute('data-titre')||KEEP[t];const id=n.getAttribute('id')||(t==='a'&&n.getAttribute('name'));
 if(!k){if(id){const m=document.createElement('span');m.dataset.id=c.path+'#'+id;dst.append(m)}clean(n,dst,c);continue}
 const h=t==='a'&&n.getAttribute('href'),brut=n.textContent.trim(),haut=t==='sup'||((n.getAttribute('class')||'').split(/\s+/).some(x=>c.sup.has(x))||/vertical-align\s*:\s*(super|text-top)/i.test(n.getAttribute('style')||''));
 if(haut&&k==='span'&&!h&&brut.length<7)k='sup';if(k==='span'&&!h){const d=propre(n,c.css);if(d.b&&!n.closest('[data-titre]'))k='strong';else if(d.i)k='em'}if(BLOC.test(k))c.av='';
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
async function build(ep,prog){const frag=document.createDocumentFragment(),chs=[],vus=new Set(),sup=await classesExposant(ep.zip),css=new Map();let i=0;for(const f of ep.zip.file(/\.css$/i))lireCss(css,await f.async('string'));
 const ouvrir=async path=>{vus.add(path);const f=ep.zip.file(path);if(!f)return;const src=await f.async('string');
  let doc=new DOMParser().parseFromString(src,'application/xhtml+xml');if(doc.getElementsByTagName('parsererror').length)doc=new DOMParser().parseFromString(src.replace(/<(a|span|p|div|i|b|em)\b([^<>]*)\/>/gi,'<$1$2></$1>'),'text/html');
  const body=doc.getElementsByTagNameNS('*','body')[0]||doc.body;return body&&{path,doc,body}};
 const poser=async({path,doc,body})=>{
  const dir=path.slice(0,path.lastIndexOf('/')+1),imgs={};
  for(const n of[...body.getElementsByTagNameNS('*','img'),...body.getElementsByTagNameNS('*','image')]){const p=res(dir,srcOf(n)||'');if(!imgs[p]){const z=ep.zip.file(p);if(z)imgs[p]=URL.createObjectURL(await z.async('blob'))}}
  const sec=document.createElement('section');sec.className='ch';sec.dataset.id=path;clean(body,sec,{imgs,dir,path,sup,css,av:''});if(body.getAttribute('id')){const m=document.createElement('span');m.dataset.id=path+'#'+body.getAttribute('id');sec.prepend(m)}
  if(!sec.textContent.trim()&&!sec.querySelector('img'))return;
  const h=sec.querySelector('h2,h3');chs.push({el:sec,title:(h?.textContent||doc.title||('Partie '+(chs.length+1))).replace(/\s+/g,' ').trim().slice(0,80)});frag.append(sec)};
 const docs=[];for(const it of ep.spine){prog?.(++i,2*ep.spine.length);const d=await ouvrir(res(ep.base,it.href));if(d)docs.push(d)}
 marquerTitres(docs,css,ep.toc);for(const d of docs){prog?.(++i,2*ep.spine.length);await poser(d)}
 // notes rangées dans un fichier hors du fil de lecture : ajoutées à la fin
 for(const p of new Set([...frag.querySelectorAll('[data-to]')].map(e=>e.dataset.to.split('#')[0])))if(!vus.has(p)&&/html?$/i.test(p)){const d=await ouvrir(p);if(d)await poser(d)}
 appelsNus(frag);const som=poserSommaire(ep.toc,chs,frag);couper(chs,som);return{frag,chs,toc:som.L}}

/* Vignette de couverture (JPEG léger), ou '' si le livre n'en a pas */
async function vignette(ep){const f=ep.couv&&ep.zip.file(res(ep.base,ep.couv.href));if(!f)return'';const u=URL.createObjectURL(new Blob([await f.async('arraybuffer')],{type:ep.couv.type}));
 try{const i=new Image();i.src=u;await i.decode();const w=180,h=270,k=Math.max(w/i.naturalWidth,h/i.naturalHeight),c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,w,h);
  x.drawImage(i,(w-i.naturalWidth*k)/2,(h-i.naturalHeight*k)/2,i.naturalWidth*k,i.naturalHeight*k);return c.toDataURL('image/jpeg',.72)}catch(e){return''}finally{URL.revokeObjectURL(u)}}
