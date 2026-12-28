'use strict';
/* Carnet de notes : un livre = une fiche. Étiquettes (#mot dans le commentaire), recherche, retour au passage, exports. */
const NV={livre:null,liste:false,q:'',tag:'',ouverte:null};
const tagsDe=n=>[...new Set([...(n.comment||'').matchAll(/(?:^|\s)#(\p{L}[\p{L}\p{N}_/-]*)/gu)].map(m=>m[1].toLowerCase()))];
const comptes=ns=>Object.entries(ns.flatMap(tagsDe).reduce((o,t)=>(o[t]=(o[t]||0)+1,o),Object.create(null))).sort((a,b)=>b[1]-a[1]);
const parLivre=ns=>{const m=new Map();for(const n of ns){if(!m.has(n.book))m.set(n.book,[]);m.get(n.book).push(n)}return m};
const ordre=(a,b)=>(a.ci??0)-(b.ci??0)||a.page-b.page||a.created-b.created;
const jour=t=>{const d=new Date(t);return`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`};
const el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e};
const bouton=(x,f,c='lnk')=>{const b=el('button',c,x);b.onclick=f;return b};

/* ---------- Markdown, Obsidian ---------- */
const md=n=>`> ${n.quote.replace(/\n/g,'\n> ')}\n> — *${n.book}*${n.author?', '+n.author:''}, p. ${n.page}${n.chap?' ('+n.chap+')':''}\n${n.comment?'\n'+n.comment+'\n':''}\n`;
const fichier=t=>t.replace(/[\\/:*?"<>|#^[\]]/g,' ').replace(/\s+/g,' ').trim();
const notePath=t=>(S.path||'Lectures/{titre}').replace('{titre}',fichier(t));
const obsUrl=(livre,txt)=>'obsidian://new?'+(S.vault?'vault='+encodeURIComponent(S.vault)+'&':'')+'file='+encodeURIComponent(notePath(livre))+'&content='+encodeURIComponent('\n'+txt)+'&append=true';
const envoyer=ns=>{for(const n of ns){n.env=Date.now();Store.put('notes',n)}};
function lienObs(ns,texte,apres){const a=el('a','pill aobs',texte);a.href=obsUrl(ns[0].book,ns.map(md).join('\n'));a.onclick=()=>{envoyer(ns);if(apres)setTimeout(apres,600)};return a}
function noteActs(n,box){box.append(lienObs([n],n.env?'Renvoyer à Obsidian':'Envoyer à Obsidian'),bouton('Copier en Markdown',()=>copy(md(n))))}
/* Une fiche complète par livre, avec les propriétés lues par Obsidian */
function ficheMd(ns){ns=[...ns].sort(ordre);const b=ns[0],y=s=>JSON.stringify(String(s||'')),T=comptes(ns).map(t=>t[0]);let o=`---\ntitre: ${y(b.book)}\nauteur: ${y(b.author)}\ntype: lecture\nnotes: ${ns.length}\ndernière: ${jour(Math.max(...ns.map(n=>n.created)))}\n${T.length?'tags:\n'+T.map(t=>'  - '+t).join('\n')+'\n':''}---\n\n# ${b.book}\n`,ch=null;
 for(const n of ns){if(n.chap!==ch){ch=n.chap;o+=`\n## ${ch||'Sans chapitre'}\n`}o+=`\n> ${n.quote.replace(/\n/g,'\n> ')}\n> — p. ${n.page}\n${n.comment?'\n'+n.comment+'\n':''}`}return o}
const csvNotes=ns=>'\ufeff'+['livre;auteur;chapitre;page;citation;commentaire;étiquettes;date',...ns.map(n=>[n.book,n.author,n.chap,n.page,n.quote,n.comment,tagsDe(n).join(' '),jour(n.created)].map(csvQ).join(';'))].join('\n');

/* ---------- retrouver un passage dans le livre ---------- */
function trouver(ch,quote){const re=quote.replace(/^- /gm,'').trim().split(/\s+/).map(w=>w.replace(/[.*+?^${}()|[\]\\]/g,'\\$&').replace(/(\p{L})(\d{1,3})(?=\P{L}*$)/u,'$1(?:$2)?')).join('\\s+');const m=carte(ch).t.match(new RegExp(re));return m?plage(ch,m.index,m.index+m[0].length):null}
const notesDuLivre=()=>Store.all('notes').filter(n=>n.bid?n.bid===R.id:n.book===R.title);
function souligner(){if(!window.Highlight||!CSS.highlights)return;if(!S.notes||!R.id||!R.ch){CSS.highlights.delete('cite');return}hl('cite',notesDuLivre().map(n=>trouver(R.ch.el,n.quote)).filter(Boolean),0)}
async function voir(n){const b=books().find(b=>b.id===n.bid)||books().find(b=>b.title===n.book);if(!b)return toast('Ce livre n’est plus sur le téléphone');
 if(R.id!==b.id)await openBook(b.id);else view('rd');if(R.id!==b.id)return;const C=R.chs,L=[C[n.ci],...C].filter(Boolean);for(const c of L){const p=trouver(c.el,n.quote);if(p)return saut(p)}toast('Passage introuvable dans ce livre')}

/* ---------- écran ---------- */
function pucesTags(box,zone){box.textContent='';for(const[t]of comptes(Store.all('notes')).slice(0,8))box.append(bouton('#'+t,()=>{if(!tagsDe({comment:zone.value}).includes(t))zone.value=(zone.value.trimEnd()+' #'+t).trimStart();zone.focus()},'tag'))}
function ouvrirNotes(livre){NV.livre=livre;NV.liste=livre==null;NV.q=NV.tag='';NV.ouverte=null;$('#nQ').value='';view('notes');renderNotes()}
$('#goNotes').onclick=()=>ouvrirNotes(null);$('#ntB').onclick=()=>ouvrirNotes(R.title);
$('#nQ').oninput=e=>{NV.q=e.target.value;renderNotes()};
function renderNotes(){const tout=Store.all('notes'),L=$('#nList'),seul=NV.livre!=null,base=seul?tout.filter(n=>n.book===NV.livre):tout;L.textContent='';
 $('#nTitre').textContent=seul?NV.livre:'Notes';$('#nTous').classList.toggle('hide',!seul||NV.liste);$('#nQ').classList.toggle('hide',!base.length);$('#nExp').classList.toggle('hide',!base.length);
 const T=$('#nTags');T.textContent='';for(const[t,k]of comptes(base).slice(0,14)){const b=bouton(`#${t} ${k}`,()=>{NV.tag=NV.tag===t?'':t;renderNotes()},'tag');b.setAttribute('aria-pressed',NV.tag===t);T.append(b)}
 if(!base.length){L.innerHTML='<div class="empty">Aucune note'+(seul?' dans ce livre':'')+'.<br>En lisant : appui long, puis « Citer ».</div>';return}
 const plat=s=>String(s||'').normalize('NFD').replace(/\p{M}/gu,'').toLowerCase(),Q=plat(NV.q).split(/\s+/).filter(Boolean),ns=base.filter(n=>(!NV.tag||tagsDe(n).includes(NV.tag))&&Q.every(q=>plat([n.quote,n.comment,n.book,n.author,n.chap].join(' ')).includes(q)));
 if(!ns.length){L.append(el('div','empty','Aucune note ne correspond.'));return}
 const G=[...parLivre(ns)].sort((a,b)=>Math.max(...b[1].map(n=>n.created))-Math.max(...a[1].map(n=>n.created)));
 if(!seul&&!Q.length&&!NV.tag){for(const[t,g]of G){const b=el('button','nliv'),bk=books().find(x=>x.title===t);b.innerHTML=bk?couv(bk):'';const x=el('span','tx');x.append(el('span','t',t),el('span','a',[g[0].author,g.length+' note'+(g.length>1?'s':'')].filter(Boolean).join(' · ')));b.append(x);b.onclick=()=>{NV.livre=t;renderNotes();$('#notes').scrollTop=0};L.append(b)}return}
 for(const[t,g]of G){if(!seul)L.append(el('h3','sec',t));g.sort(ordre);
  if(seul){const neuves=[];let n0=0;for(const n of g.filter(n=>!n.env)){n0+=encodeURIComponent(md(n)).length;if(n0>6000&&neuves.length)break;neuves.push(n)}if(neuves.length)L.append(lienObs(neuves,neuves.length>1?`Envoyer ${neuves.length} notes à Obsidian`:'Envoyer la nouvelle note à Obsidian',renderNotes))}
  let ch=null;for(const n of g){if(n.chap!==ch){ch=n.chap;if(ch)L.append(el('h4','nch',ch))}L.append(carteNote(n))}}}
function carteNote(n){const d=el('div','note'),b=el('button','ncorps');b.append(el('q','',n.quote));if(n.comment)b.append(el('span','c',n.comment));b.append(el('span','m',`p. ${n.page} · ${jour(n.created)}${n.env?' · dans Obsidian':''}`));b.onclick=()=>{NV.ouverte=NV.ouverte===n.id?null:n.id;d.replaceWith(carteNote(n))};d.append(b);if(NV.ouverte!==n.id)return d;
 const r=el('div','row');r.append(bouton('Voir dans le livre',()=>voir(n),'pill'),bouton('Modifier',()=>modifier(n,d)));noteActs(n,r);
 const x=bouton('Supprimer',async()=>{if(x.dataset.s!=='1'){x.dataset.s='1';x.textContent='Confirmer ?';return}await Store.del('notes',n.id);renderNotes()});r.append(x);d.append(r);return d}
function modifier(n,d){const z=el('textarea');z.value=n.comment||'';z.setAttribute('aria-label','Commentaire');const t=el('div','tags');pucesTags(t,z);const r=el('div','row');r.append(bouton('Enregistrer',async()=>{const v=z.value.trim();if(v!==n.comment){n.comment=v;delete n.env;await Store.put('notes',n)}NV.ouverte=null;renderNotes()},'pill solid'),bouton('Annuler',renderNotes));d.querySelector('.row').replaceWith(z,t,r);z.focus()}
const choisies=()=>NV.livre!=null?Store.all('notes').filter(n=>n.book===NV.livre):Store.all('notes');
$('#mdAll').onclick=()=>{const ns=choisies();save((NV.livre!=null?fichier(NV.livre):'prisme-notes')+'.md',[...parLivre(ns).values()].map(ficheMd).join('\n\n'))};
$('#csvN').onclick=()=>save('prisme-notes.csv',csvNotes([...parLivre(choisies()).values()].flatMap(g=>g.sort(ordre))));
$('#nTous').onclick=()=>ouvrirNotes(null);
