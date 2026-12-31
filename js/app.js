'use strict';
const SAMPLE={id:'alice',title:"Alice's Adventures in Wonderland",author:'Lewis Carroll',sample:true};
const ALICE=[["Chapter I. Down the Rabbit-Hole",["Alice was beginning to get very tired of sitting by her sister on the bank, and of having nothing to do: once or twice she had peeped into the book her sister was reading, but it had no pictures or conversations in it, “and what is the use of a book,” thought Alice “without pictures or conversations?”","So she was considering in her own mind (as well as she could, for the hot day made her feel very sleepy and stupid), whether the pleasure of making a daisy-chain would be worth the trouble of getting up and picking the daisies, when suddenly a White Rabbit with pink eyes ran close by her.","There was nothing so very remarkable in that; nor did Alice think it so very much out of the way to hear the Rabbit say to itself, “Oh dear! Oh dear! I shall be late!” (when she thought it over afterwards, it occurred to her that she ought to have wondered at this, but at the time it all seemed quite natural); but when the Rabbit actually took a watch out of its waistcoat-pocket, and looked at it, and then hurried on, Alice started to her feet, for it flashed across her mind that she had never before seen a rabbit with either a waistcoat-pocket, or a watch to take out of it, and burning with curiosity, she ran across the field after it, and fortunately was just in time to see it pop down a large rabbit-hole under the hedge.","In another moment down went Alice after it, never once considering how in the world she was to get out again.","The rabbit-hole went straight on like a tunnel for some way, and then dipped suddenly down, so suddenly that Alice had not a moment to think about stopping herself before she found herself falling down a very deep well.","Either the well was very deep, or she fell very slowly, for she had plenty of time as she went down to look about her and to wonder what was going to happen next. First, she tried to look down and make out what she was coming to, but it was too dark to see anything; then she looked at the sides of the well, and noticed that they were filled with cupboards and book-shelves; here and there she saw maps and pictures hung upon pegs."]],["Chapter II. The Pool of Tears",["“Curiouser and curiouser!” cried Alice (she was so much surprised, that for the moment she quite forgot how to speak good English); “now I’m opening out like the largest telescope that ever was! Good-bye, feet!” (for when she looked down at her feet, they seemed to be almost out of sight, they were getting so far off)."]]];
const books=()=>[...LS.get('books',[]),SAMPLE];

function buildSample(){const frag=document.createDocumentFragment(),chs=[];
 for(const[t,ps]of ALICE){const sec=document.createElement('section');sec.className='ch';const h=document.createElement('h2');h.textContent=t;sec.append(h);for(const p of ps){const e=document.createElement('p');e.textContent=p;sec.append(e)}chs.push({el:sec,title:t});frag.append(sec)}
 return{frag,chs,toc:chs.map(c=>({t:c.title,n:0,el:c.el}))}}

/* ---------- accueil ---------- */
const pos=id=>LS.get('pos.'+id,0);
function dueCards(){const n=Date.now();return Store.all('cards').filter(c=>(c.due||0)<=n)}
const couv=b=>/^data:image\/jpeg;base64,/.test(b.couv||'')?`<img class="couv" src="${esc(b.couv)}" alt="">`:'';
function renderHome(){
 const due=dueCards().length;$('#dueN').textContent=due;$('#revBox').classList.toggle('hide',!due);
 const gj=gramAFaire()&&gramSuivant();$('#gramBox').classList.toggle('hide',!gj);if(gj)$('#gjT').textContent=gj.t;
 const last=books().find(b=>b.id===LS.get('last'));
 $('#resBox').innerHTML=last?`<button class="resume" data-open="${esc(last.id)}">${couv(last)}<span class="tx"><span class="cue">Reprendre</span><b>${esc(last.title)}</b><span>${esc(last.author)} · ${Math.round(pos(last.id)*100)} %</span></span></button>`:'';
 $('#books').innerHTML=books().map(b=>{const p=Math.round(pos(b.id)*100);return`<div class="bk"><button class="open" data-open="${esc(b.id)}">${couv(b)}<span class="tx"><span class="t">${esc(b.title)}</span><span class="a">${esc(b.author)}${b.sample?' · <span class="smp">extrait d’exemple</span>':''}</span><span class="prog"><i style="width:${p}%"></i></span></span></button>${b.sample?'<span></span>':`<button class="ic" data-del="${esc(b.id)}" aria-label="Retirer ce livre"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button>`}</div>`}).join('');
}
$('#home').addEventListener('click',async e=>{const o=e.target.closest('[data-open]');if(o)return openBook(o.dataset.open);const d=e.target.closest('[data-del]');if(!d)return;
 if(d.dataset.sure!=='1'){d.dataset.sure='1';d.style.color='#ff9a8f';toast('Touche encore pour retirer ce livre');setTimeout(()=>{d.dataset.sure='';d.style.color=''},3000);return}
 const id=d.dataset.del;LS.set('books',LS.get('books',[]).filter(b=>b.id!==id));try{localStorage.removeItem('prisme.mq.'+id);await IDB.del(id)}catch(e){}renderHome()});
function showErr(m){const e=$('#err');e.textContent=m;e.classList.toggle('hide',!m)}
async function importBook(f){showErr('');ld(true,'Import…');
 try{const buf=await f.arrayBuffer();const ep=await parseEpub(buf);const id=uid();await IDB.put({id,data:buf});
  LS.set('books',[{id,title:ep.title,author:ep.author,couv:await vignette(ep),added:Date.now()},...LS.get('books',[])]);navigator.storage?.persist?.();ld(false);openBook(id)}
 catch(err){ld(false);view('home');showErr(err.message==='drm'?'Ce livre est protégé par DRM : il ne peut pas être ouvert ici.':'Ce fichier n’a pas pu être lu comme un ePub.')}}
$('#file').addEventListener('change',e=>{const f=e.target.files[0];e.target.value='';if(f)importBook(f)});
function ld(on,t){$('#loading').classList.toggle('on',on);if(t)$('#ldTxt').textContent=t}
function view(id){finSel();if(Z)fermerImage();$$('.view').forEach(v=>v.classList.toggle('on',v.id===id));closeSheets();if(id==='home')renderHome();veiller()}
$$('[data-home]').forEach(b=>b.onclick=()=>{if($('#notes').classList.contains('on')&&NV.liste&&NV.livre!=null){NV.livre=null;return renderNotes()}view(R.id?'rd':'home')});
$('#later').onclick=()=>view(R.id?'rd':'home');
$('#goPrefs').onclick=()=>{syncSet();openSheet('pf')};

/* ---------- écran allumé pendant la lecture et la révision ----------
   Relâché après 10 min sans toucher l'écran, pour ne pas vider la batterie si on s'endort. */
let verrou=null,verrouT,demande=false;
const enLecture=()=>S.eveil&&document.visibilityState==='visible'&&($('#rd').classList.contains('on')||$('#cards').classList.contains('on'));
function relacher(){clearTimeout(verrouT);const v=verrou;verrou=null;v?.release().catch(()=>{})}
async function veiller(){if(!('wakeLock'in navigator))return;if(!enLecture())return relacher();clearTimeout(verrouT);verrouT=setTimeout(relacher,6e5);if(verrou||demande)return;
 demande=true;try{const v=await navigator.wakeLock.request('screen');verrou=v;v.addEventListener('release',()=>{if(verrou===v)verrou=null});if(!enLecture())relacher()}catch(e){}demande=false}
for(const ev of['pointerdown','keydown','visibilitychange'])document.addEventListener(ev,veiller);

/* ---------- lecteur ---------- */
const stage=$('#stage'),flow=$('#flow');
let R={};
async function openBook(id){ld(true,'Ouverture…');
 try{const meta=books().find(b=>b.id===id);let bk,langue='en';
  if(id==='alice')bk=buildSample();else{const rec=await IDB.get(id);if(!rec)throw 0;const ep=await parseEpub(rec.data);langue=ep.lang;bk=await build(ep,(i,n)=>$('#ldTxt').textContent=`Mise en page… ${Math.round(i/n*100)} %`)}
  flow.lang=langue;flow.textContent='';flow.append(bk.frag);const end=document.createElement('span');end.id='end';flow.append(end);
  await Promise.race([Promise.all([...flow.querySelectorAll('img')].map(i=>i.complete||new Promise(r=>i.onload=i.onerror=r))),new Promise(r=>setTimeout(r,5000))]);
  R={id,title:meta.title,author:meta.author,chs:bk.chs,toc:bk.toc,page:0,total:1,step:1,ids:new Map([...flow.querySelectorAll('[data-id]')].map(e=>[e.dataset.id,e]))};finRetour();$('#bkT').textContent=meta.title;
  view('rd');await document.fonts?.ready;layout(pos(id));LS.set('last',id)}
 catch(e){showErr('Impossible d’ouvrir ce livre.')}ld(false)}
/* ---------- fond de page et contraste ---------- */
const TONS=[['auto','Auto'],['jour','Jour','#F7F9F6','#1B2340'],['papier','Papier','#EDE3CC','#2B2620'],['nuit','Nuit','#090F26','#E9E3CC'],['doux','Doux','#14161C','#D6C89E'],['noir','Noir','#000000','#CFC29C']];
function teinte(){const t=TONS.find(t=>t[0]===S.ton)||TONS[0],e=$('#rd').style;for(const p of['--page','--txt','color-scheme'])e.removeProperty(p);if(t[2]){e.setProperty('--page',t[2]);e.setProperty('--txt',t[3]);e.colorScheme=/jour|papier/.test(t[0])?'light':'dark'}e.setProperty('--ct',S.ct+'%');
 $('#sCt').value=S.ct;$('#oCt').textContent=S.ct+' %';for(const b of $$('#tons button'))b.setAttribute('aria-pressed',b.dataset.ton===t[0])}
for(const[id,n,f,x]of TONS){const b=document.createElement('button');b.dataset.ton=id;const p=document.createElement('span');p.textContent='Aa';if(f){p.style.background=f;p.style.color=x}b.append(p,n);b.onclick=()=>setS('ton',id);$('#tons').append(b)}
function applyStyle(){flow.style.fontSize=S.size+'px';flow.style.lineHeight=S.lh;flow.classList.toggle('sans',S.font==='sans');document.body.classList.toggle('notes',!!S.notes)}
function layout(frac){if(!R.id)return;applyStyle();const W=stage.clientWidth,H=stage.clientHeight,m=S.margin,cw=W-2*m;
 Object.assign(flow.style,{left:m+'px',width:cw+'px',height:(H-36)+'px',columnWidth:cw+'px',columnGap:2*m+'px',transition:'none',transform:'none'});
 R.ch=null;flow.classList.remove('un'); // tout le livre, le temps de compter les pages
 R.step=W;const fl=flow.getBoundingClientRect().left,col=el=>Math.max(0,Math.floor((el.getBoundingClientRect().left-fl+4)/W));
 R.total=col($('#end'))+1;R.chs.forEach(c=>c.page=col(c.el));R.toc.forEach(e=>e.page=col(e.el));R.mq=pageMarque(col);flow.classList.add('un');go(Math.round(frac*(R.total-1)),true)}
function go(p,instant){if(!R.id)return;p=Math.max(0,Math.min(R.total-1,p));R.page=p;
 // Un seul chapitre affiché à la fois : c'est ce qui rend le tournage rapide sur un long livre
 const ch=R.chs.findLast(c=>c.page<=p)||R.chs[0];if(ch!==R.ch){R.ch?.el.classList.remove('vu');ch.el.classList.add('vu');R.ch=ch;instant=true;setTimeout(dorer)}
 flow.style.transition=instant?'none':'';flow.style.transform=`translateX(${-(p-ch.page)*R.step}px)`;
 $('#pg').textContent=`${p+1} / ${R.total}`;voirMarque();if(R.retour!=null&&R.tours++>8)finRetour();const f=R.total>1?p/(R.total-1):1;LS.set('pos.'+R.id,f);marker(f);clearHl();if(SEL){if(SEL.ch&&SEL.ch!==ch)finSel();else{SEL.ch=ch;placer();setTimeout(placer,130)}}}
/* ---------- marque-page : un par livre, posé en touchant le coin en haut à droite ----------
   On retient le premier mot de la page, pour le retrouver même si la taille du texte change. */
function pageMarque(col){const m=LS.get('mq.'+R.id);if(!m)return null;const c=R.chs[m.c];if(m.n!==R.chs.length||!c)return Math.round(m.f*(R.total-1));
 const w=m.o>=0&&carte(c.el).M[m.o];return w?col(plage(c.el,w.s,w.e)):Math.min(R.total-1,c.page+m.d)}
function marquer(){if(R.mq===R.page){R.mq=null;try{localStorage.removeItem('prisme.mq.'+R.id)}catch(e){}voirMarque();return toast('Marque-page retiré')}
 const c=R.ch,{M}=carte(c.el),x0=flow.getBoundingClientRect().left,pg=i=>{const b=plage(c.el,M[i].s,M[i].e).getClientRects()[0];return c.page+Math.floor(((b?.left??x0)-x0+4)/R.step)};
 let a=0,z=M.length;while(a<z){const k=(a+z)>>1;if(pg(k)<R.page)a=k+1;else z=k}const deja=R.mq!=null;
 LS.set('mq.'+R.id,{c:R.chs.indexOf(c),n:R.chs.length,o:a<M.length&&pg(a)===R.page?a:-1,d:R.page-c.page,f:R.total>1?R.page/(R.total-1):0});R.mq=R.page;voirMarque();toast(deja?'Marque-page déplacé ici':'Marque-page posé')}
function voirMarque(){const b=$('#mq'),m=R.mq;b.classList.toggle('hide',m==null);$('#ruban').classList.toggle('hide',m!==R.page);if(m==null)return;b.querySelector('span').textContent=m+1;b.classList.toggle('ici',m===R.page);b.setAttribute('aria-label',m===R.page?'Marque-page, sur cette page':'Aller au marque-page, page '+(m+1))}
const retourVers=de=>{R.retour=de;R.tours=0;$('#ret').textContent='↩ p. '+(de+1);$('#ret').classList.remove('hide')};
$('#mq').onclick=()=>{const de=R.page;if(R.mq==null||R.mq===de)return;finSel();go(R.mq,true);retourVers(de)};
function marker(f){const top=stage.offsetTop,h=stage.clientHeight-20,hue=270*(1-f),m=$('#mk');m.style.top=(top+f*h)+'px';m.style.background=`hsl(${hue.toFixed(0)} ${hue>45&&hue<190?'75%':'85%'} ${hue>45&&hue<170?'46%':'58%'})`}
function toggleTop(on){$('#top').classList.toggle('on',on)}
$('#back').onclick=()=>{R.id=null;view('home')};
/* ---------- liens du livre : un appel de note s'ouvre en fiche, le reste emmène à la page, avec retour ---------- */
/* Lien le plus proche du doigt : large tolérance pour un petit appel de note, faible pour un lien de texte */
function lienA(x,y){let m=null,d0=1e9;for(const l of R.ch?.el.querySelectorAll('[data-to],[data-web],[data-libre]')||[])for(const b of l.getClientRects()){if(b.right<0||b.left>innerWidth)continue;const d=Math.hypot(Math.max(b.left-x,0,x-b.right),Math.max(b.top-y,0,y-b.bottom));if(d<=(l.dataset.n?26:6)&&d<d0){d0=d;m=l}}return m}
const suit=(a,b)=>!!(a.compareDocumentPosition(b)&Node.DOCUMENT_POSITION_FOLLOWING);
function cibleDe(l){const to=l.dataset.to,d=R.ids.get(to);if(d)return d;const k=to.indexOf('#');if(k>=0){const a=to.slice(k).toLowerCase(),c=[...R.ids].filter(([i])=>i.toLowerCase().endsWith(a)).map(x=>x[1]);if(c.length)return c.find(e=>suit(l,e))||c[0]}return R.ids.get(k<0?to:to.slice(0,k))}
const texte=e=>[...e.childNodes].map(n=>n.nodeType===3?n.data:n.dataset?.n||texte(n)).join('');
const court=e=>texte(e).replace(/[\s\d.*†‡§\[\]()↩↑]/g,'').length<3;
const BL='p,li,td,blockquote,h2,h3';
/* Du point d'arrivée au texte de la note : ancre vide posée avant, numéro seul sur sa ligne, etc. */
function blocNote(t){if(t.matches('.ch'))return[];let b=t.closest(BL)||(t.matches('div')?t:null);if(!b){b=t;while(b&&!b.nextElementSibling&&!b.parentElement.matches('.ch'))b=b.parentElement;b=!t.textContent.trim()&&b?.nextElementSibling||t.parentElement}if(!b||b.matches('.ch,h2,h3'))return[];const L=[b];if(court(b)&&b.nextElementSibling)L.push(b.nextElementSibling);return L}
/* Appel sans lien utilisable : on cherche plus loin le paragraphe qui commence par ce numéro.
   Si la numérotation repart à chaque chapitre, on prend la série de même rang. */
function noteNumero(l,x,zone){const N=x.replace(/\D/g,'');if(!N)return null;const S=[[]];for(const c of R.chs){if(zone?c.el!==zone:!(c.el===l.closest('.ch')||suit(l,c.el)))continue;
  for(const b of c.el.querySelectorAll('p,li,td,div')){if(b.querySelector('p,li,div')||!zone&&!suit(l,b)||b.contains(l))continue;const m=texte(b).match(/^\s*[\[(]?(\d{1,4})(?:[\])]|\.(?!\d)|\s|\u00a0|(?=\p{Lu}))/u);if(!m)continue;if(m[1]==='1'&&S.at(-1).length)S.push([]);S.at(-1).push([m[1],b])}}
 const ok=S.map(s=>s.find(([n])=>n===N)?.[1]);if(ok.filter(Boolean).length<2)return ok.find(Boolean)||null;
 let rang=-1;for(const c of R.chs){if([...c.el.querySelectorAll('[data-n]')].some(e=>e.dataset.n.replace(/\D/g,'')==='1'&&!S.flat().some(([,b])=>b.contains(e))))rang++;if(c.el===l.closest('.ch'))break}return ok[Math.max(0,rang)]||ok.find(Boolean)}
function fiche2(L,t){const o=$('#nbTxt');o.textContent='';for(const e of L){const c=document.createElement('div');c.append(...e.cloneNode(true).childNodes);o.append(c)}$('#nbGo').onclick=()=>{closeSheets();saut(t)};openSheet('nb')}
function suivre(l){if(l.dataset.web){window.open(l.dataset.web,'_blank','noopener');return}
 const x=l.dataset.n||'';let t=l.dataset.to?cibleDe(l):null;const appel=l.dataset.ref||x||l.closest('sup')||l.querySelector('sup');
 if(appel&&x&&(!t||t.matches('.ch')||t.contains(l)||l.contains(t)||t.closest('p,li,td')?.contains(l)))t=noteNumero(l,x,t)||t;
 if(!t)return toast(x?'Note '+x+' introuvable dans ce livre':'Ce lien ne mène nulle part dans le livre');
 if(appel&&suit(l,t)){const L=blocNote(t);if(L.length&&L.reduce((n,e)=>n+e.textContent.length,0)<2500&&L.some(e=>e.textContent.trim()))return fiche2(L,t)}
 saut(t)}
$('#nbTxt').onclick=e=>{const l=e.target.closest('[data-web]');if(l)window.open(l.dataset.web,'_blank','noopener')};
/* Page d'un élément ou d'une plage : on affiche son chapitre, puis on mesure */
function pageDe(o){const el=o.startContainer||o,ch=R.chs.find(c=>c.el.contains(el));if(!ch)return null;go(ch.page,true);const b=o.getClientRects()[0]||o.getBoundingClientRect();return ch.page+Math.max(0,Math.floor((b.left-flow.getBoundingClientRect().left+4)/R.step))}
function saut(o){const de=R.page,p=pageDe(o);if(p==null)return;go(p,true);eclair(o);if(p!==de)retourVers(de)}
/* Montre où l'on arrive, même si c'est sur la page déjà ouverte */
function eclair(o){const r=o.startContainer?o:document.createRange();if(r!==o)r.selectNodeContents(o.textContent.trim()?o:o.closest('p,li,td')||o.nextElementSibling||o);hl('pick',[r],2);setTimeout(()=>{if(!prise&&!SEL&&!cur)clearHl()},1300)}
function finRetour(){R.retour=null;$('#ret').classList.add('hide')}
$('#ret').onclick=()=>{const p=R.retour;finRetour();go(p,true)};
let pd=null,lpT;
stage.addEventListener('pointerdown',e=>{if($('#top').classList.contains('on')){toggleTop(false);pd=null;return}pd={x:e.clientX,y:e.clientY,long:false,lien:SEL?null:lienA(e.clientX,e.clientY),img:SEL?null:imageA(e)};clearTimeout(lpT);lpT=setTimeout(()=>{if(pd&&!pd.lien?.dataset.n)pd.long=pickAt(pd.x,pd.y)},420)});
stage.addEventListener('pointermove',e=>{if(!pd)return;if(pd.long)etendre(e.clientX,e.clientY);else if(Math.hypot(e.clientX-pd.x,e.clientY-pd.y)>14)clearTimeout(lpT)});
stage.addEventListener('pointerup',e=>{clearTimeout(lpT);if(!pd)return;const d=pd;pd=null;if(d.long)return lacher();const dx=e.clientX-d.x,dy=e.clientY-d.y;
 if(Math.abs(dx)>40&&Math.abs(dx)>Math.abs(dy))return go(R.page+(dx<0?1:-1));if(Math.hypot(dx,dy)>28)return;
 if(d.lien)return suivre(d.lien);if(!SEL&&d.x>stage.clientWidth-60&&d.y-stage.getBoundingClientRect().top<60)return marquer();if(d.img)return ouvrirImage(d.img);const W=stage.clientWidth;if(SEL&&e.clientX>W*.3&&e.clientX<W*.7)return finSel();if(e.clientX<W*.3)go(R.page-1);else if(e.clientX>W*.7)go(R.page+1);else toggleTop(true)});
stage.addEventListener('pointercancel',()=>{clearTimeout(lpT);pd=null;prise=null;clearHl()});
stage.addEventListener('contextmenu',e=>e.preventDefault());
addEventListener('keydown',e=>{if(Z){if(e.key==='Escape')fermerImage();return}if(!$('#rd').classList.contains('on')||document.querySelector('.sheet.on'))return;if(e.key==='ArrowRight'||e.key===' ')go(R.page+1);if(e.key==='ArrowLeft')go(R.page-1)});
let rzT;addEventListener('resize',()=>{clearTimeout(rzT);rzT=setTimeout(()=>{if($('#rd').classList.contains('on'))layout(pos(R.id))},150)});

/* ---------- illustrations en plein écran : pincer, double-toucher, déplacer ---------- */
function imageA(e){const i=e.target.closest?.('#flow img');if(!i)return null;const b=i.getBoundingClientRect(),W=stage.clientWidth;return b.width<60||b.height<40||e.clientX<W*.1||e.clientX>W*.9?null:i}
let Z=null;
function ouvrirImage(i){const v=$('#vImg');v.src=i.src;Z={k:1,x:0,y:0,p:new Map(),t:0};$('#vue').classList.remove('hide');cadreZ()}
function cadreZ(){const v=$('#vImg'),w=v.naturalWidth||300,h=v.naturalHeight||150,f=Math.min(innerWidth/w,innerHeight/h);v.style.width=w*f+'px';v.style.height=h*f+'px';dessineZ()}
function fermerImage(){Z=null;$('#vue').classList.add('hide');$('#vImg').removeAttribute('src')}
function dessineZ(){const v=$('#vImg'),w=v.offsetWidth*Z.k,h=v.offsetHeight*Z.k,mx=Math.max(0,(w-innerWidth)/2),my=Math.max(0,(h-innerHeight)/2);Z.x=Math.max(-mx,Math.min(mx,Z.x));Z.y=Math.max(-my,Math.min(my,Z.y));v.style.transform=`translate(${Z.x}px,${Z.y}px) scale(${Z.k})`}
/* Le point (x,y) de l'écran reste sous les doigts pendant qu'on change d'échelle */
function zoomer(k,x,y){k=Math.max(1,Math.min(8,k));const cx=x-innerWidth/2,cy=y-innerHeight/2,f=k/Z.k;Z.x=cx-(cx-Z.x)*f;Z.y=cy-(cy-Z.y)*f;Z.k=k;dessineZ()}
{const v=$('#vue'),pince=()=>{const[a,b]=[...Z.p.values()];return{d:Math.hypot(a.x-b.x,a.y-b.y)||1,x:(a.x+b.x)/2,y:(a.y+b.y)/2}};
 v.onpointerdown=e=>{if(!Z||e.target.closest('button'))return;v.setPointerCapture(e.pointerId);Z.p.set(e.pointerId,{x:e.clientX,y:e.clientY});Z.bouge=Z.p.size>1;Z.d0={x:e.clientX,y:e.clientY}};
 v.onpointermove=e=>{const a=Z?.p.get(e.pointerId);if(!a)return;if(Z.p.size===2){const o=pince();a.x=e.clientX;a.y=e.clientY;const n=pince();Z.x+=n.x-o.x;Z.y+=n.y-o.y;zoomer(Z.k*n.d/o.d,n.x,n.y);return}
  if(Math.hypot(e.clientX-Z.d0.x,e.clientY-Z.d0.y)>8)Z.bouge=true;if(Z.bouge){Z.x+=e.clientX-a.x;Z.y+=e.clientY-a.y;dessineZ()}a.x=e.clientX;a.y=e.clientY};
 v.onpointerup=v.onpointercancel=e=>{if(!Z?.p.delete(e.pointerId)||Z.bouge||e.type!=='pointerup')return;const n=Date.now();if(n-Z.t<320){Z.t=0;zoomer(Z.k>1.2?1:3,e.clientX,e.clientY)}else Z.t=n};
 v.onwheel=e=>{e.preventDefault();if(Z)zoomer(Z.k*(e.deltaY<0?1.2:1/1.2),e.clientX,e.clientY)};$('#vImg').onload=()=>Z&&cadreZ();$('#vFin').onclick=fermerImage;addEventListener('resize',()=>Z&&cadreZ())}

/* ---------- choix du mot ---------- */
function caretAt(x,y){if(document.caretPositionFromPoint){const p=document.caretPositionFromPoint(x,y);if(p)return{node:p.offsetNode,off:p.offset}}if(document.caretRangeFromPoint){const r=document.caretRangeFromPoint(x,y);if(r)return{node:r.startContainer,off:r.startOffset}}}
const MOTS=/[\p{L}\p{N}](?:[\p{L}\p{M}\p{N}'’-]*[\p{L}\p{M}\p{N}])?/gu;
const mots=t=>[...t.matchAll(MOTS)].map(m=>({s:m.index,e:m.index+m[0].length}));
const hl=(n,rs,pr=0)=>{if(!window.Highlight||!CSS.highlights)return;const h=new Highlight(...rs);h.priority=pr;CSS.highlights.set(n,h)};
function clearHl(){CSS.highlights?.delete('pick')}
let cur=null,prise=null;
/* Texte du chapitre d'un seul tenant : un saut de ligne entre deux blocs (paragraphe, puce, titre…), et de quoi revenir aux nœuds */
const cartes=new WeakMap(),BLOCS='p,li,blockquote,h2,h3,td,th,pre,div,section';
function carte(ch){let k=cartes.get(ch);if(k)return k;const w=document.createTreeWalker(ch,NodeFilter.SHOW_TEXT|NodeFilter.SHOW_ELEMENT),N=[],L=[],LI=new Set();let t='',av=null,n,br=false;
 while(n=w.nextNode()){if(n.nodeType===1){if(n.localName==='br')br=true;continue}const b=n.parentElement.closest(BLOCS);if(!n.data.trim()&&b!==av)continue;if(b!==av||br){if(t)t+='\n';const li=n.parentElement.closest('li');L.push({s:t.length,li:!!li&&!LI.has(li)});if(li)LI.add(li);av=b;br=false}
  N.push({n,s:t.length});t+=n.data.replace(/\s/g,' ')}
 k={t,N,L,M:mots(t)};cartes.set(ch,k);return k}
function plage(ch,a,b){const{N}=carte(ch),r=document.createRange(),q=p=>{let l=0,h=N.length-1;while(l<h){const m=(l+h+1)>>1;if(N[m].s<=p)l=m;else h=m-1}return N[l]},x=q(a),y=q(Math.max(a,b-1));r.setStart(x.n,Math.min(a-x.s,x.n.length));r.setEnd(y.n,Math.min(b-y.s,y.n.length));return r}
/* Mot sous le doigt. strict : pile dessus. Sinon le plus proche : entre deux mots, une fin de sélection prend celui d'avant, un début celui d'après.
   On ne franchit jamais un saut de ligne : après le point final, c'est le dernier mot du paragraphe, pas le premier du suivant. */
function motA(x,y,strict,fin){const c=caretAt(x,y);if(!c||c.node.nodeType!==3||!R.ch?.el.contains(c.node))return-1;const k=carte(R.ch.el),{M,N,t}=k;let e=N.find(o=>o.n===c.node),p;
 if(e)p=e.s+c.off;else{if(strict)return-1;e=N.findLast(o=>suit(o.n,c.node));p=e?e.s+e.n.length:0}
 const i=M.findIndex(m=>p<=m.e);if(strict)return i>=0&&M[i].s<=p&&[...plage(R.ch.el,M[i].s,M[i].e).getClientRects()].some(b=>x>=b.left-10&&x<=b.right+10&&y>=b.top-10&&y<=b.bottom+10)?i:-1;
 if(i<0)return M.length-1;if(!i||M[i].s<=p)return i;return fin&&!t.slice(M[i-1].e,p).includes('\n')||t.slice(p,M[i].s).includes('\n')?i-1:i}
/* Appui long : on attrape un mot. Doigt toujours posé, on glisse. On lève : la fiche s'ouvre, ou les poignées si c'est long. */
function pickAt(x,y){prise=null;const i=motA(x,y,true);if(i<0)return false;finSel();prise={i,a:i,b:i};surligner(prise);navigator.vibrate?.(10);return true}
const surligner=p=>{const{M}=carte(R.ch.el);hl('pick',[plage(R.ch.el,M[p.a].s,M[p.b].e)],2)};
function etendre(x,y){const p=prise;if(!p)return;let k=motA(x,y,false,true);if(k>=0&&k<p.i)k=motA(x,y);if(k<0)return;const a=Math.min(p.i,k),b=Math.max(p.i,k);if(a!==p.a||b!==p.b){p.a=a;p.b=b;surligner(p)}}
function lacher(){const p=prise;prise=null;if(!p)return;const k=carte(R.ch.el),deux=k.t.slice(k.M[p.a].s,k.M[p.b].e).includes('\n');if(p.b-p.a>=LONG||deux)return debutSel(p.a,p.b);ficheMots(p.a,p.b)}
const infos=()=>({book:R.title,author:R.author,page:R.page+1,chap:R.ch?.title||'',ci:R.chs.indexOf(R.ch)});
/* Bornes, dans le chapitre, du bloc puis de la phrase qui contiennent la sélection */
function phraseDe(a,b){const{t,M}=carte(R.ch.el),A0=M[a].s,B0=M[b].e,o=t.lastIndexOf('\n',A0-1)+1;let z=t.indexOf('\n',B0);if(z<0)z=t.length;const all=t.slice(o,z),A=A0-o,B=B0-o;let d=0,f=all.length,m,deb=false;const re=/[^.!?…]+(?:[.!?…]+["”’)\]]*|$)\s*/g;
 while((m=re.exec(all))){const fin=m.index+m[0].length;if(!deb&&A<fin){d=m.index;deb=true}if(B<=fin){f=fin;break}}const brut=all.slice(d,f),lead=brut.length-brut.trimStart().length;return{all,s:o+d+lead,text:brut.trim(),A:A-d-lead,B:B-d-lead}}
function ficheMots(a,b){const p=phraseDe(a,b),W=mots(p.text),sel=W.flatMap((w,i)=>w.s>=p.A&&w.e<=p.B?[i]:[]);if(!sel.length)return;
 cur=fiche({sent:{text:p.text},s0:p.s,W,sel,para:p.all.replace(/\s+/g,' ').trim(),...infos()});openWord()}

/* ---------- sélection longue : deux poignées, à travers paragraphes, puces, titres et pages d'un chapitre ---------- */
let SEL=null;
function debutSel(a,b){SEL={a,b,ch:R.ch};toggleTop(false);$('#selbar').classList.remove('hide');placer()}
function finSel(){if(!SEL)return;SEL=null;for(const x of['#hA','#hB','#selbar'])$(x).classList.add('hide');clearHl()}
function placer(){if(!SEL||!R.ch)return;surligner(SEL);const{M}=carte(R.ch.el),W=stage.clientWidth,dy=stage.getBoundingClientRect().top;
 for(const[h,i,fin]of[['#hA',SEL.a,false],['#hB',SEL.b,true]]){const L=plage(R.ch.el,M[i].s,M[i].e).getClientRects(),b=fin?L[L.length-1]:L[0],x=b?(fin?b.right:b.left):-1,vu=x>=-2&&x<=W+2;$(h).classList.toggle('hide',!vu);if(vu){$(h).style.left=x-24+'px';$(h).style.top=b.bottom-4+'px'}}}
/* Citation : les puces gardent leur tiret, la ponctuation finale suit */
function citation(a,b){const{t,M,L}=carte(R.ch.el),s=M[a].s;let e=M[b].e;e+=t.slice(e).match(/^[.!?…;:]*["”’»)\]]*/)[0].length;let o='',p=s;for(const l of L){if(l.s>=e)break;if(l.s+3<s){continue}const d=Math.max(l.s,s);o+=t.slice(p,d)+(l.li?'- ':'');p=d}return(o+t.slice(p,e)).replace(/ +/g,' ').replace(/ *\n */g,'\n').trim()}
function ficheSel(note){const{a,b}=SEL,q=citation(a,b),W=mots(q),p=phraseDe(a,a);cur=fiche({sent:{text:q},W,sel:W.map((_,i)=>i),force:true,quote:q,note,para:p.all.replace(/\s+/g,' ').trim(),...infos()});finSel();openWord()}
$('#sNote').onclick=()=>ficheSel(true);$('#sTrad').onclick=()=>ficheSel(false);$('#sCop').onclick=()=>{copy(citation(SEL.a,SEL.b));finSel()};$('#sFin').onclick=finSel;
for(const[h,bout]of[['#hA','a'],['#hB','b']]){const el=$(h);let tT=null,at=null,b=bout;
 const bouge=()=>{const k=motA(at[0],at[1]-34,false,b==='b');if(k>=0&&SEL){SEL[b]=k;if(SEL.a>SEL.b){[SEL.a,SEL.b]=[SEL.b,SEL.a];b=b==='a'?'b':'a'}surligner(SEL)}};
 const stop=()=>{clearInterval(tT);tT=null};
 el.onpointerdown=e=>{e.preventDefault();el.setPointerCapture(e.pointerId);b=bout;at=[e.clientX,e.clientY];el.classList.add('pris');$('#selbar').classList.add('loin')};
 el.onpointermove=e=>{if(!at)return;at=[e.clientX,e.clientY];bouge();el.style.left=at[0]-24+'px';el.style.top=at[1]-24+'px';
  // au bord de l'écran, on attend un instant et la page tourne, sans quitter le chapitre
  const W=stage.clientWidth,H=stage.clientHeight,d=at[0]>W-22||at[1]>H-6?1:at[0]<22||at[1]<30?-1:0;if(!d)stop();else if(!tT)tT=setInterval(()=>{const p=R.page+d,c=R.chs.findLast(c=>c.page<=p);if(c===R.ch&&p<R.total){go(p,true);bouge()}else stop()},800)};
 el.onpointerup=el.onpointercancel=()=>{stop();at=null;el.classList.remove('pris');$('#selbar').classList.remove('loin');placer()}}
$('#wAjus').onclick=()=>{const c=cur,{t,M}=carte(R.ch.el);if(c?.s0==null)return;const s=c.s0,e=s+c.sent.text.length;let a=M.findIndex(m=>m.e>s),b=M.findLastIndex(m=>m.s<e);closeSheets();if(a>=0&&b>=a)debutSel(a,b)};

const LONG=6; // au-delà, c'est un passage à traduire et citer, pas une carte
function fiche(c){const marks=[];for(const i of c.sel){const l=marks.at(-1);if(l&&c.sel.includes(i-1))l[1]=c.W[i].e;else marks.push([c.W[i].s,c.W[i].e])}
 return{...c,marks,passage:!!c.force||c.sel.length>LONG,word:marks.map(([a,b])=>c.sent.text.slice(a,b)).join(' ').replace(/\s+/g,' '),info:null,card:null,auto:false,choix:null}}
/* Dans la fiche, toucher un autre mot de la phrase l'ajoute (« fill » … « out », même séparés) */
let tapT;async function toucher(i){const c=cur;let sel;if(c.passage)sel=[i];else if(c.sel.includes(i)){sel=c.sel.filter(k=>k!==i);if(!sel.length)return}else sel=[...c.sel,i].sort((a,b)=>a-b);
 cur=fiche({...c,sel,force:false,quote:null,note:false});if(c.auto&&c.card)await Store.del('cards',c.card.id);openWord(350)}
function ctxNode(el,text,marks){el.textContent='';let o=0;for(const[a,b]of marks||[]){if(a<o||b<=a||b>text.length)continue;const n=document.createElement('b');n.textContent=text.slice(a,b);el.append(text.slice(o,a),n);o=b}el.append(text.slice(o))}
function ctxMots(el,c){el.textContent='';let o=0;c.W.forEach((w,i)=>{const n=document.createElement(!c.quote&&c.sel.includes(i)?'b':'span');n.dataset.w=i;n.textContent=c.sent.text.slice(w.s,w.e);el.append(c.sent.text.slice(o,w.s),n);o=w.e});el.append(c.sent.text.slice(o))}
$('#wCtx').onclick=e=>{const n=e.target.closest('[data-w]');if(n&&cur)toucher(+n.dataset.w)};
function para(t,cls){const p=document.createElement('p');p.textContent=t;if(cls)p.className=cls;return p}
function ligneApi(el,us,reg,mot){if(!us)return;const L=document.createElement('div');L.className='lapi';if(mot){const m=document.createElement('i');m.textContent=mot;L.append(m)}
 const s=document.createElement('span');s.className='syl';us.split(/(?<=[\/\]]) (?=[\/\[])/).forEach((ipa,k)=>{if(k)s.append(' ');const a=accent(ipa);if(!a){s.append(ipa);return}const b=document.createElement('span');b.className='acc';b.textContent=ipa.slice(a[0],a[1]);s.append(ipa.slice(0,a[0]),b,ipa.slice(a[1]))});
 const t=document.createElement('span');t.className='meta';t.textContent=reg||'US';L.append(s,t);el.append(L)}
function pron(el,v){el.textContent='';ligneApi(el,v?.us,v?.reg)}
/* Sur la carte : la base, et la forme lue dans le livre quand elle en diffère (start, started) */
function pronCarte(el,c){el.textContent='';ligneApi(el,c.us,c.reg);if(c.usm&&c.usm!==c.us)ligneApi(el,c.usm,c.regm,c.word)}
/* Cartes créées avant la v4 : on va chercher la prononciation qui manque */
async function completer(c){if(c.usm!=null||!c.word)return false;try{const v=await(/\s/.test(c.word)?chercherExpr(c.word):chercher(c.word));c.us=c.us||v.us;c.reg=c.reg||v.reg;c.usm=v.mot.us||'';c.regm=v.mot.reg||'';if(!Store.all('cards').some(x=>x.id===c.id))return false;await Store.put('cards',c);return true}catch(e){return false}}

function openWord(delai=0){const c=cur,P=c.passage;$('#wWord').textContent=c.note?'Noter':P?'Passage':c.word;$('#nParaL').classList.toggle('hide',!!c.quote);$('#wBody').classList.toggle('hide',!!c.note);$('#wCite').classList.toggle('hide',!!c.note);$('#wPron').textContent='';$('#wNat').textContent='';ctxMots($('#wCtx'),c);
 for(const x of['#wSentOut','#wNote','#nDone'])$(x).classList.add('hide');$('#wAdd').classList.toggle('hide',P);$('#wAjus').classList.toggle('hide',c.s0==null);$('#wSent').classList.toggle('hide',P);$('#noteTxt').value='';$('#nPara').checked=false;$('#wPerso').value='';$('#wPerso').classList.add('hide');$('#wPlus').classList.toggle('hide',P);
 $('#wBody').innerHTML=`<div class="glow" style="margin:22px 0 10px"></div><p class="muted">${P?'Traduction du passage…':'Recherche…'}</p>`;setAdd();openSheet('wd');clearTimeout(tapT);if(c.note){$('#wBody').textContent='';if(S.notes){$('#wNote').classList.remove('hide');pucesTags($('#wTags'),$('#noteTxt'))}return}tapT=setTimeout(()=>{if(c===cur)(P?passage:lookup)(c)},delai)}
const errTrad=e=>navigator.onLine===false?'Tu es hors ligne : la traduction demande du réseau.':e.message==='quota'?'Quota gratuit du jour atteint : la traduction de phrases revient demain.':'La traduction n’a pas abouti.';
async function passage(c){const body=$('#wBody');let t;try{t=await traduire(c.word)}catch(e){t=errTrad(e)}if(c!==cur)return;body.textContent='';body.append(para(t,'sens'))}
async function lookup(c){const body=$('#wBody');
 try{const v=await(c.sel.length>1?chercherExpr(c.word,c.sent.text):chercher(c.word,c.sent.text));if(c!==cur)return;c.info=prete(v);showInfo(c);
  if(S.auto&&!c.card&&!findCard(v)){c.auto=true;await addCard(c)}if(c!==cur){if(c.auto&&c.card)await Store.del('cards',c.card.id);return}setAdd();if(!v.sens[0].fr.length)phraseFr(c)}
 catch(e){if(c!==cur)return;c.info=prete({lemme:c.word,us:'',reg:'',mot:{us:''},sens:[{nature:'',def:'',fr:[]}]});body.textContent='';body.append(para(navigator.onLine===false?'Tu es hors ligne et ce mot n’a pas encore été consulté.':'Introuvable dans le dictionnaire.'),liens(c.word));if(navigator.onLine!==false)phraseFr(c)}}
function liens(w){const r=document.createElement('div');r.className='row';const enc=encodeURIComponent(w.toLowerCase());
 for(const[l,u]of[['WordReference','https://www.wordreference.com/enfr/'+enc],['Merriam-Webster','https://www.merriam-webster.com/dictionary/'+enc]]){const a=document.createElement('a');a.className='lnk';a.href=u;a.target='_blank';a.rel='noopener';a.textContent=l;r.append(a)}return r}
/* Ce qui ira sur la carte : le sens choisi, ses traductions, le mot touché dans la phrase française, ou la tienne */
function retenu(v){const s=v.sens[v.i],ph=v.phrase.map(k=>v.motsFr[k]).join(' '),libre=[ph,v.perso].filter(Boolean),base=v.puces?v.puces:libre.length?[]:s.fr.slice(0,3);v.fr=[...new Set([...base,...libre])];v.nature=s.nature;v.def=s.def}
const prete=v=>{Object.assign(v,{i:0,puces:null,phrase:[],motsFr:[],perso:'',large:false});retenu(v);return v};
async function choisir(c){const v=c.info;retenu(v);if(c===cur){showSens(c);showFr(c)}let k=c.card||findCard(v);if(!k&&S.auto&&v.fr.length){c.auto=true;await addCard(c);k=c.card}else if(k){Object.assign(k,{fr:v.fr.join(' · '),nature:v.nature,def:v.def});await Store.put('cards',k)}if(c===cur)setAdd()}
function showInfo(c){const v=c.info;pron($('#wPron'),v.mot);$('#wNat').textContent=v.lemme.toLowerCase()!==c.word.toLowerCase()?'de « '+v.lemme+' »':'';showSens(c)}
function showSens(c){const v=c.info,body=$('#wBody');body.textContent='';const N=v.large?v.sens.length:3;
 v.sens.forEach((s,i)=>{if(i>=N&&i!==v.i)return;const d=document.createElement('div');d.className='sensg'+(i===v.i?' ok':'');const b=document.createElement('button');b.className='sdef';b.setAttribute('aria-pressed',i===v.i);const n=document.createElement('small');n.textContent=s.nature;b.append(n,' '+s.def);b.onclick=()=>{v.i=i;v.puces=null;choisir(c)};d.append(b);
  if(s.fr.length){const t=document.createElement('div');t.className='trads';for(const w of s.fr){const x=document.createElement('button');x.textContent=w;x.setAttribute('aria-pressed',i===v.i&&v.fr.includes(w));
   x.onclick=()=>{const P=i===v.i&&v.puces?v.puces:[];v.i=i;v.puces=P.includes(w)?P.filter(y=>y!==w):[...P,w];if(!v.puces.length)v.puces=null;choisir(c)};t.append(x)}d.append(t)}
  body.append(d)});
 if(v.sens.length>3||v.large){if(!v.large){const b=document.createElement('button');b.className='lnk plus';b.textContent=`Autres sens (${v.sens.length-3})`;b.onclick=()=>{v.large=true;showSens(c)};body.append(b)}else body.append(liens(v.lemme))}}
/* La phrase traduite : chaque mot français se touche */
async function phraseFr(c){const o=$('#wSentOut'),v=c.info;o.classList.remove('hide');o.textContent='Traduction de la phrase…';let t;
 try{t=await traduire(c.sent.text)}catch(e){if(c===cur)o.textContent=errTrad(e);return}if(c!==cur)return;v.texteFr=t;v.motsFr=mots(t).map(m=>t.slice(m.s,m.e));
 // une traduction du dictionnaire présente dans la phrase désigne le bon sens
 if(!v.touche&&(c.auto||!findCard(v))){const pre=w=>norm(w).slice(0,Math.max(4,w.length-2));for(const[i,s]of v.sens.entries()){const k=v.motsFr.findIndex(m=>s.fr.some(f=>!/\s/.test(f)&&f.length>3&&Math.abs(f.length-m.length)<4&&norm(m).startsWith(pre(f))));if(k>=0){v.i=i;v.puces=[s.fr.find(f=>norm(v.motsFr[k]).startsWith(pre(f)))];return choisir(c)}}}
 showFr(c)}
function showFr(c){const v=c.info,o=$('#wSentOut');if(!v.texteFr)return;o.textContent='';let p=0;mots(v.texteFr).forEach((m,k)=>{const n=document.createElement(v.phrase.includes(k)?'b':'span');n.dataset.k=k;n.textContent=v.texteFr.slice(m.s,m.e);o.append(v.texteFr.slice(p,m.s),n);p=m.e});o.append(v.texteFr.slice(p),para('Touche ici le mot français qui correspond : il ira sur ta carte.','src'))}
$('#wSentOut').onclick=e=>{const n=e.target.closest('[data-k]'),v=cur?.info;if(!n||!v)return;const k=+n.dataset.k;v.touche=true;v.phrase=v.phrase.includes(k)?v.phrase.filter(x=>x!==k):[...v.phrase,k].sort((a,b)=>a-b);v.puces=null;choisir(cur)};
$('#wPlus').onclick=()=>{$('#wPerso').classList.toggle('hide');$('#wPerso').focus()};
$('#wPerso').onchange=e=>{const v=cur?.info;if(!v)return;v.touche=true;v.perso=e.target.value.trim();v.puces=null;choisir(cur)};
const norm=s=>String(s||'').toLowerCase().trim();
function findCard(v){const k=norm(v?.lemme||cur.word);return Store.all('cards').find(c=>norm(c.lemme)===k)}
function setAdd(){const b=$('#wAdd'),ex=cur&&(cur.card||(cur.info&&findCard(cur.info)));b.textContent=ex?'Dans mes mots ✓':'Ajouter aux mots';b.classList.toggle('solid',!ex)}
async function addCard(o=cur){const v=o.info||{lemme:o.word,fr:[]};const c={id:uid(),word:o.word,lemme:v.lemme,us:v.us||'',reg:v.reg||'',usm:v.mot?.us||'',regm:v.mot?.reg||'',nature:v.nature||'',fr:v.fr.join(' · '),def:v.def||'',ctx:o.sent.text,marks:o.marks.map(m=>m.join('-')).join(','),book:o.book,page:o.page,created:Date.now(),due:Date.now(),ivl:0,ease:2.5,reps:0};o.card=c;await Store.put('cards',c)}
$('#wAdd').onclick=async()=>{const ex=cur.card||findCard(cur.info);if(ex){await Store.del('cards',ex.id);cur.card=null;toast('Retiré de tes mots')}else{await addCard();toast('Ajouté à tes mots')}setAdd()};
$('#wSay').onclick=()=>say(cur.info?.lemme&&cur.word.length<2?cur.info.lemme:cur.word);
$('#wSent').onclick=()=>{if(cur?.info)phraseFr(cur)};

/* ---------- mots appris, dorés dans le texte ----------
   Un seul passage sur le chapitre affiché, sans toucher au texte : le navigateur colore des plages. */
function formes(c){const F=new Set([c.word,c.lemme].map(norm)),w=norm(c.lemme),v=/verbe/.test(c.nature),n=/^nom/.test(c.nature);if(w.length<3||/\s/.test(w)||!(v||n))return F;
 F.add(/[^aeiou]y$/.test(w)?w.slice(0,-1)+'ies':/(s|x|z|ch|sh|o)$/.test(w)?w+'es':w+'s');
 if(v){const d=/^[^aeiou]*[aeiou][^aeiouwxy]$/.test(w)?w+w.at(-1):w;F.add(/e$/.test(w)?w+'d':/[^aeiou]y$/.test(w)?w.slice(0,-1)+'ied':d+'ed');F.add(/[^e]e$/.test(w)?w.slice(0,-1)+'ing':d+'ing')}return F}
function dorer(){souligner();if(!window.Highlight||!CSS.highlights)return;if(!S.or||!R.ch){CSS.highlights.delete('su');return}
 const T=new Map();for(const c of Store.all('cards')){const L=norm(c.lemme),k=L.indexOf(' '),F=k<0?[...formes(c)]:[...formes({word:L.slice(0,k),lemme:L.slice(0,k),nature:'verbe'})].map(f=>f+L.slice(k)).concat(norm(c.word));
  for(const f of F){const e=f.replace(/’/g,"'"),j=e.indexOf(' '),t=j<0?e:e.slice(0,j),q=j<0?'':e.slice(j);if(!T.has(t))T.set(t,new Set());T.get(t).add(q)}}
 const out=[];if(T.size){const w=document.createTreeWalker(R.ch.el,NodeFilter.SHOW_TEXT);let n;while(n=w.nextNode()){const t=n.data.toLowerCase().replace(/[’\n]/g,x=>x==='’'?"'":' ');if(t.length!==n.data.length)continue;
  for(const m of t.matchAll(MOTS)){const Q=T.get(m[0])||T.get(m[0].replace(/'s$/,''));if(!Q)continue;const e=m.index+m[0].length;let fin=-1;for(const q of Q)if(!q||(t.startsWith(q,e)&&!/[\p{L}\p{N}]/u.test(t[e+q.length]||'')))fin=Math.max(fin,e+q.length);
   if(fin>0)out.push(new StaticRange({startContainer:n,startOffset:m.index,endContainer:n,endOffset:fin}))}}}
 hl('su',out,1)}

/* ---------- notes ---------- */
$('#wCite').onclick=()=>{$('#wNote').classList.toggle('hide');pucesTags($('#wTags'),$('#noteTxt'));$('#noteTxt').focus()};
async function copy(t){try{await navigator.clipboard.writeText(t);toast('Copié')}catch(e){toast('Copie refusée par le navigateur')}}
$('#nSave').onclick=async()=>{const n={id:uid(),quote:cur.quote?cur.quote:$('#nPara').checked?cur.para:cur.passage?cur.sent.text.slice(cur.marks[0][0],cur.marks.at(-1)[1])+(cur.sent.text.slice(cur.marks.at(-1)[1]).match(/^[.!?…]+["”’)\]]*/)?.[0]||''):cur.sent.text,comment:$('#noteTxt').value.trim(),book:cur.book,author:cur.author,page:cur.page,chap:cur.chap,word:cur.word,bid:R.id,ci:cur.ci,created:Date.now()};
 await Store.put('notes',n);$('#noteTxt').value='';const d=$('#nDone');d.textContent='';d.classList.remove('hide');noteActs(n,d);souligner();toast('Note enregistrée')};

/* ---------- révision ---------- */
let queue=[],shown=false;
function fmtIvl(d){if(d<1/24)return'10 min';if(d<30)return Math.round(d)+' j';if(d<365)return Math.round(d/30)+' mois';return(d/365).toFixed(1)+' an'}
function sched(c,g){const n={...c};if(g===0){n.reps=0;n.ivl=0;n.ease=Math.max(1.3,c.ease-.2);n.due=Date.now()+6e5;return n}
 if(g===1){n.ivl=Math.max(1,(c.ivl||0)*1.2);n.ease=Math.max(1.3,c.ease-.15)}else if(g===2)n.ivl=c.reps===0?1:c.reps===1?3:c.ivl*c.ease;else{n.ivl=c.reps===0?3:Math.max(4,c.ivl*c.ease*1.3);n.ease=c.ease+.15}
 n.ivl=Math.round(n.ivl*10)/10;n.reps=c.reps+1;n.due=Date.now()+n.ivl*D;return n}
function openCards(tab){view('cards');queue=dueCards().sort((a,b)=>a.due-b.due);shown=false;setTab(tab||'rev')}
function setTab(t){$('#tRev').setAttribute('aria-pressed',t==='rev');$('#tAll').setAttribute('aria-pressed',t==='all');$('#rev').classList.toggle('hide',t!=='rev');$('#all').classList.toggle('hide',t!=='all');renderCards()}
$('#tRev').onclick=()=>setTab('rev');$('#tAll').onclick=()=>setTab('all');
function renderCards(){$('#tAll').textContent=`Toutes (${Store.all('cards').length})`;
 const rv=$('#rev'),c=queue[0];
 if(!c){const next=Store.all('cards').filter(x=>x.due>Date.now()).sort((a,b)=>a.due-b.due)[0];rv.innerHTML=`<div class="empty">${Store.all('cards').length?'Tout est revu pour l’instant.'+(next?'<br>Prochain mot dans '+fmtIvl((next.due-Date.now())/D)+'.':''):'Aucun mot encore.<br>Un appui long sur un mot, en lisant.'}</div>`;if(gramAFaire()){const g=gramSuivant(),b=bouton('Point de grammaire : '+g.t,()=>ouvrirGram(g),'pill solid suite');rv.append(b)}}
 else{rv.innerHTML=`<div class="card"><div class="cmeta"><span class="meta">${queue.length} à revoir · ${esc(c.book)}, p. ${c.page}</span><button class="lnk" id="cDel">Retirer</button></div><div class="lem"><b>${esc(c.lemme)}</b><button class="ic tts" id="cSay" aria-label="Écouter la prononciation américaine"><svg viewBox="0 0 24 24"><path d="M4 10v4h4l5 4V6L8 10z"/><path d="M16 9a4 4 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11"/></svg></button></div><div class="pron" id="cPron"></div><p class="ctxq" id="cCtx"></p>
  ${shown?`<div class="ans"><div class="meta">${esc(c.nature)}</div>${c.fr?`<div class="frs">${esc(c.fr)}</div>`:''}${c.sens?`<p class="sens">${esc(c.sens)}</p>`:''}${c.def?`<p class="def">${esc(c.def)}</p>`:''}${c.expr?`<p class="expr">${esc(c.expr)}</p>`:''}</div>
  <div class="grades">${['À revoir','Difficile','Bien','Facile'].map((l,g)=>`<button data-g="${g}">${l}<small>${fmtIvl(g===0?0:sched(c,g).ivl)}</small></button>`).join('')}</div>`:`<button class="pill solid" id="show" style="margin-top:auto;align-self:flex-start">Voir la traduction</button>`}</div>`;
  pronCarte($('#cPron'),c);completer(c).then(ok=>{if(ok&&queue[0]?.id===c.id&&$('#cPron'))pronCarte($('#cPron'),c)});ctxNode($('#cCtx'),c.ctx||'',c.marks?c.marks.split(',').map(m=>m.split('-').map(Number)):c.ws>=0?[[c.ws,c.we]]:[]);
  $('#show')?.addEventListener('click',()=>{shown=true;renderCards()});
  $('#cSay').addEventListener('click',()=>say(c.lemme));
  $('#cDel').addEventListener('click',async e=>{const b=e.currentTarget;if(b.dataset.s!=='1'){b.dataset.s='1';b.textContent='Confirmer ?';setTimeout(()=>{b.dataset.s='';b.textContent='Retirer'},3000);return}
   await Store.del('cards',c.id);queue=queue.filter(x=>x.id!==c.id);shown=false;renderCards();toast('« '+c.lemme+' » retiré')});
  rv.querySelectorAll('[data-g]').forEach(b=>b.onclick=async()=>{const g=+b.dataset.g,n=sched(c,g);queue.shift();if(g===0)queue.push(n);shown=false;await Store.put('cards',n);renderCards()})}
 const all=[...Store.all('cards')].sort((a,b)=>b.created-a.created);
 $('#cList').innerHTML=all.length?all.map(c=>`<div class="it"><div><b>${esc(c.lemme)}</b><span>${esc(c.us||c.api||'')}${c.us||c.api?' · ':''}${esc(c.fr)}</span></div><button class="ic" data-cdel="${esc(c.id)}" aria-label="Supprimer ce mot"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>`).join(''):'<div class="empty">Aucun mot.</div>'}
$('#cList').addEventListener('click',async e=>{const b=e.target.closest('[data-cdel]');if(!b)return;await Store.del('cards',b.dataset.cdel);queue=queue.filter(c=>c.id!==b.dataset.cdel);renderCards()});
const csvQ=s=>'"'+String(s??'').replace(/"/g,'""')+'"';
const csv=()=>['mot;prononciation US;traduction;sens;définition;phrase;livre;page',...Store.all('cards').map(c=>[c.lemme,c.us||c.api,c.fr,c.sens,c.def,c.ctx,c.book,c.page].map(csvQ).join(';'))].join('\n');
function save(filename,data){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([data]));a.download=filename;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),1e4)}
$('#csv').onclick=()=>save('prisme-mots.csv','\ufeff'+csv());$('#csvCp').onclick=()=>copy(csv());
$('#goPoint').onclick=()=>ouvrirGram(gramSuivant());$('#goRev').onclick=()=>openCards('rev');$('#goAll').onclick=()=>openCards(dueCards().length?'rev':'all');

/* ---------- feuilles ---------- */
function openSheet(id){$$('.sheet').forEach(s=>s.classList.toggle('on',s.id===id));$('#scrim').classList.add('on');$('#scrim').classList.toggle('clair',id==='st');toggleTop(false)}
function closeSheets(){$$('.sheet').forEach(s=>s.classList.remove('on'));$('#scrim').classList.remove('on');clearHl();cur=null;dorer()}
$('#scrim').onclick=closeSheets;$$('[data-close]').forEach(b=>b.onclick=closeSheets);
addEventListener('keydown',e=>{if(e.key==='Escape')closeSheets()});
$('#tocB').onclick=()=>{const ici=R.toc.findLast(e=>e.page<=R.page);$('#tocL').innerHTML=R.toc.map((e,i)=>`<a data-i="${i}" class="n${Math.min(e.n,2)}${e===ici?' cur':''}">${esc(e.t)}<span>${e.page+1}</span></a>`).join('');openSheet('tc');const c=$('#tocL .cur');$('#tc').scrollTop=c?c.offsetTop-$('#tc').clientHeight/3:0};
$('#tocL').addEventListener('click',e=>{const a=e.target.closest('[data-i]');if(!a)return;closeSheets();go(R.toc[+a.dataset.i].page)});
function syncSet(){teinte();$('#sSize').value=S.size;$('#oSize').textContent=S.size+' px';$('#sLh').value=S.lh;$('#oLh').textContent=(+S.lh).toFixed(2);$('#sMg').value=S.margin;$('#oMg').textContent=S.margin+' px';
 $$('[data-font]').forEach(b=>b.classList.toggle('on',b.dataset.font===S.font));$('#sAuto').checked=S.auto;$('#sOr').checked=S.or;$('#sGram').checked=S.gram;$('#sIntro').checked=S.intro;$$('[data-arr]').forEach(b=>{b.classList.toggle('on',b.dataset.arr===S.arr);b.setAttribute('aria-pressed',b.dataset.arr===S.arr)});$('#sEveil').checked=S.eveil;$('#sNotes').checked=S.notes;$('#sVault').value=S.vault;$('#sPath').value=S.path;document.body.classList.toggle('notes',!!S.notes)}
$('#setB').onclick=()=>{syncSet();openSheet('st')};
let reT;function setS(k,v){S[k]=v;LS.set('set',S);syncSet();if(['size','lh','margin','font'].includes(k)&&R.id){clearTimeout(reT);const fr=pos(R.id);reT=setTimeout(()=>layout(fr),120)}}
$('#sCt').oninput=e=>setS('ct',+e.target.value);
$('#sSize').oninput=e=>setS('size',+e.target.value);$('#sLh').oninput=e=>setS('lh',+e.target.value);$('#sMg').oninput=e=>setS('margin',+e.target.value);
$$('[data-font]').forEach(b=>b.onclick=()=>setS('font',b.dataset.font));
$('#sEveil').onchange=e=>{setS('eveil',e.target.checked);veiller()};
$('#sIntro').onchange=e=>setS('intro',e.target.checked);$$('[data-arr]').forEach(b=>b.onclick=()=>setS('arr',b.dataset.arr));
$('#sGram').onchange=e=>setS('gram',e.target.checked);
$('#sOr').onchange=e=>setS('or',e.target.checked);
$('#sAuto').onchange=e=>setS('auto',e.target.checked);$('#sNotes').onchange=e=>{setS('notes',e.target.checked);renderHome()};
$('#sVault').onchange=e=>setS('vault',e.target.value.trim());$('#sPath').onchange=e=>setS('path',e.target.value.trim()||'Lectures/{titre}');

/* ---------- sauvegarde ---------- */
$('#bkSave').onclick=()=>save('prisme-sauvegarde.json',JSON.stringify({prisme:1,cards:Store.all('cards'),notes:Store.all('notes'),gram:Gr()},null,1));
function lireCsv(t){const L=[];let r=[''],q=false;t=t.replace(/^\ufeff/,'');for(let i=0;i<t.length;i++){const c=t[i];if(q){if(c==='"'){if(t[i+1]==='"'){r[r.length-1]+='"';i++}else q=false}else r[r.length-1]+=c}else if(c==='"')q=true;else if(c===';')r.push('');else if(c==='\n'){L.push(r);r=['']}else if(c!=='\r')r[r.length-1]+=c}if(r.length>1)L.push(r);return L}
$('#bkLoad').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;try{const t=await f.text();let cards=[],notes=[];
  if(/\.csv$/i.test(f.name)){const[h,...rows]=lireCsv(t),ix=n=>h.indexOf(n);if(ix('mot')<0)throw 0;cards=rows.map(r=>{const g=n=>r[ix(n)]||'';return{id:uid(),word:g('mot'),lemme:g('mot'),us:g('prononciation US'),fr:g('traduction'),def:g('définition'),nature:'',ctx:g('phrase'),ws:-1,we:-1,book:g('livre'),page:+g('page')||1,created:Date.now(),due:Date.now(),ivl:0,ease:2.5,reps:0}})}
  else{const d=JSON.parse(t);if(!d.prisme)throw 0;cards=d.cards||[];notes=d.notes||[];if(d.gram?.p){const g=Gr();for(const[k,v]of Object.entries(d.gram.p))if(GRAM.some(x=>x.id===k)&&!g.p[k])g.p[k]={k:+v.k||0,ok:+v.ok||0,due:+v.due||0};LS.set('gram',g)}}
  let n=0;const ok=o=>o&&typeof o.id==='string';for(const c of cards.filter(ok))if(c.lemme&&!Store.all('cards').some(x=>x.id===c.id||norm(x.lemme)===norm(c.lemme))){await Store.put('cards',c);n++}
  for(const o of notes.filter(ok))if(!Store.all('notes').some(x=>x.id===o.id))await Store.put('notes',o);closeSheets();renderHome();toast(n+' mot'+(n>1?'s':'')+' restauré'+(n>1?'s':''))}catch(err){toast('Ce fichier n’est pas une sauvegarde de Prisme')}};

/* ---------- arrivée : les mots à revoir d'abord ---------- */
syncSet();renderHome();
/* Le choix des Préférences d'abord ; s'il est déjà fait pour aujourd'hui, l'autre. Un raccourci de l'icône y va toujours. */
function arrivee(raccourci){if(raccourci==='mots')return openCards(dueCards().length?'rev':'all');if(raccourci==='gram')return ouvrirGram(gramSuivant());if(S.arr==='home')return;
 const mots=()=>dueCards().length&&(openCards('rev'),true),gram=()=>gramAFaire()&&(S.arr==='gram'||LS.get('last'))&&(ouvrirGram(gramSuivant()),true);S.arr==='gram'?gram()||mots():mots()||gram()}
/* Android garde l'appli ouverte d'un jour à l'autre : au retour, un nouveau jour vaut une nouvelle arrivée */
let jourVu=jour(Date.now()),cache0=0;
document.addEventListener('visibilitychange',()=>{const n=Date.now();if(document.visibilityState==='hidden'){cache0=n;return}if(jour(n)===jourVu||n-cache0<18e5)return;jourVu=jour(n);renderHome();arrivee()});
(async()=>{ // livre reçu par le menu Partager d'Android
 if(location.search.includes('recu')){history.replaceState(null,'','./');try{const c=await caches.open('prisme-recu'),r=await c.match('livre');if(r){const b=await r.blob();await c.delete('livre');return importBook(b)}}catch(e){}}
 const q=location.search.match(/^\?(mots|gram)\b/)?.[1];if(q)history.replaceState(null,'','./');arrivee(q)})();
(async()=>{ // couvertures des livres importés avant cette version
 for(const b of LS.get('books',[]).filter(b=>b.couv==null)){let v='';try{const r=await IDB.get(b.id);if(r?.data)v=await vignette(await parseEpub(r.data))}catch(e){}
  LS.set('books',LS.get('books',[]).map(x=>x.id===b.id?{...x,couv:v}:x));if(v&&$('#home').classList.contains('on'))renderHome()}})();
window.pret=true;navigator.storage?.persist?.(); // demande au navigateur de ne jamais faire le ménage ici
if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
