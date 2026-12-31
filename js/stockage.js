'use strict';
/* Page et scripts doivent être de la même version ; sinon on s'arrête en le disant, sans toucher aux données */
if(document.documentElement.dataset.v!=='18'){const d=document.createElement('div');d.style.cssText='position:fixed;inset:0;z-index:99;background:#090F26;color:#E9E3CC;display:grid;place-content:center;padding:32px;text-align:center;font:18px/1.5 sans-serif';d.textContent='Prisme se met à jour. Rien n’est effacé : tes livres, tes mots et tes notes sont toujours là. Ferme l’appli et rouvre-la dans quelques minutes.';document.body.append(d);throw new Error('version')}
/* Outils communs, réglages, mots et notes (localStorage), livres (IndexedDB) */
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const LS={get(k,d){try{const v=localStorage.getItem('prisme.'+k);return v==null?d:JSON.parse(v)}catch(e){return d}},set(k,v){try{localStorage.setItem('prisme.'+k,JSON.stringify(v))}catch(e){}}};
const S=Object.assign({size:19,lh:1.6,margin:24,font:'rd',auto:true,or:true,gram:true,arr:'mots',intro:true,ton:'auto',ct:100,eveil:true,notes:false,vault:'',path:'Lectures/{titre}'},LS.get('set',{}));
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
let tT;function toast(m){const t=$('#toast');t.textContent=m;t.classList.add('on');clearTimeout(tT);tT=setTimeout(()=>t.classList.remove('on'),1800)}
const D=864e5;

const Store={data:{cards:LS.get('cards',[]),notes:LS.get('notes',[])},
 all(k){return this.data[k]},
 async put(k,o){o.upd=Date.now();const a=this.data[k],i=a.findIndex(x=>x.id===o.id);if(i>=0)a[i]=o;else a.push(o);LS.set(k,a)},
 async del(k,id){this.data[k]=this.data[k].filter(x=>x.id!==id);LS.set(k,this.data[k])}
};

/* ---------- livres (IndexedDB) ---------- */
const IDB={p:null,open(){return this.p??=new Promise((res,rej)=>{const r=indexedDB.open('prisme',1);r.onupgradeneeded=()=>r.result.createObjectStore('books',{keyPath:'id'});r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)})},
 async run(mode,fn){const db=await this.open();return new Promise((res,rej)=>{const t=db.transaction('books',mode);const q=fn(t.objectStore('books'));t.oncomplete=()=>res(q.result);t.onerror=()=>rej(t.error)})},
 get(id){return this.run('readonly',s=>s.get(id))},put(b){return this.run('readwrite',s=>s.put(b))},del(id){return this.run('readwrite',s=>s.delete(id))}};
