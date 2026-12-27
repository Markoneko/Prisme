'use strict';
/* Dictionnaire (Wiktionary, via freedictionaryapi.com), traduction de phrases (MyMemory), voix du téléphone */
const NAT={verb:'verbe',noun:'nom',adjective:'adjectif',adverb:'adverbe',preposition:'préposition',conjunction:'conjonction',pronoun:'pronom',determiner:'déterminant',interjection:'interjection',phrase:'locution',particle:'particule','proper noun':'nom propre',numeral:'nombre',contraction:'contraction'};
const VIEUX=/obsolete|archaic|rare|dated|dialectal/;
const FORME=/\b(?:of|for) ["“]?([A-Za-z][A-Za-z'’-]*)["”]?\.?$/;
async function json(u){const r=await fetch(u);if(!r.ok)throw new Error('http '+r.status);return r.json()}
const entrees=async w=>((await json('https://freedictionaryapi.com/api/v1/entries/en/'+encodeURIComponent(w)+'?translations=true')).entries||[]).filter(e=>!e.language||e.language.code==='en');
const plats=s=>[s,...(s.subsenses||[]).flatMap(plats)];
const estForme=s=>(s.tags||[]).some(t=>/form.of/.test(t))&&FORME.test(s.definition||'');

/* Prononciation : américaine d'abord, et on dit quand ce n'en est pas une */
function phon(es){const P=es.flatMap(e=>e.pronunciations||[]).filter(p=>p.type==='ipa'&&p.text),t=p=>(p.tags||[]).join(' ');
 const us=P.find(p=>/General American|\bUS\b|GenAm|North America/i.test(t(p)));if(us)return{us:us.text,reg:'US'};
 const n=P.find(p=>!(p.tags||[]).length);if(n)return{us:n.text,reg:'anglais'};return P[0]?{us:P[0].text,reg:/Received|UK/.test(t(P[0]))?'UK':t(P[0])}:{us:'',reg:''}}
/* Bornes de la syllabe accentuée dans l'API ; rien pour un mot d'une syllabe */
const VOY='aeiouyæɑɒɔəɚɛɜɝɪʊʌɐɵɨʉ';
function accent(ipa){const i=ipa.indexOf('ˈ');if(i<0||(ipa.match(new RegExp('['+VOY+'][ː\\u0303\\u032f'+VOY+']*','g'))||[]).length<2)return null;
 const m=ipa.slice(i+1).match(new RegExp('^[^'+VOY+'.ˌ/\\]]*['+VOY+'][ː˞\\u0303\\u032f'+VOY+']*'));return m?[i,i+1+m[0].length]:null}

/* Les sens, classés selon la phrase lue : mots communs avec la définition, mot d'avant (« to cue », « the cue »),
   sens courants d'abord, sens de métier ensuite. Chaque traduction reste attachée à SON sens. */
const METIER=/^\([^)]*\b(sports?|games?|billiards|chess|cricket|baseball|golf|computing|programming|electronics|nautical|medicine|law|military|music|heraldry|botany|zoology|anatomy|chemistry|physics|mathematics|finance|linguistics|grammar|slang|vulgar|historical|Christianity|theater)\b/i;
const VIDES=new Set('that this these those with from into onto over under their there them they then than have having been being were what when which while whom whose will would could should about after before some such only other also very more most just your ours used use one something someone somebody especially'.split(' '));
const racine=w=>w.replace(/(?:ies|y)$/,'i').replace(/(?:ing|ed|es|s|e|al|ally|ly)$/,'');
const cles=t=>new Set((t.toLowerCase().match(/[a-z]{4,}/g)||[]).filter(w=>!VIDES.has(w)).map(racine));
function lesSens(es,phrase,brut){const P=cles(phrase||''),mot=brut.toLowerCase();P.delete(racine(mot));const av=((phrase||'').toLowerCase().replace(/’/g,"'").split(mot)[0].match(/[a-z']+(?=\s*$)/)||[''])[0];
 const verbe=/^(to|will|would|can|could|may|might|must|should|shall|i|you|he|she|it|we|they|don't|didn't|doesn't)$/.test(av),nom=/^(the|a|an|my|your|his|her|its|our|their|this|that|these|those|of|by|with|some|any|no|every|each)$/.test(av),out=[];
 for(const e of es){const S=(e.senses||[]).flatMap(plats).filter(s=>s.definition&&!estForme(s)&&!(s.tags||[]).some(t=>VIEUX.test(t))),poids=Math.min(2,S.reduce((n,s)=>n+(s.translations||[]).length,0)/4);
  S.forEach((s,k)=>{const fr=[...new Set((s.translations||[]).filter(t=>t.language?.code==='fr'&&t.word).map(t=>t.word))].slice(0,6),D=cles(s.definition+' '+(s.examples||[]).join(' '));let n=0;for(const w of D)if(P.has(w))n++;
   out.push({nature:NAT[e.partOfSpeech]||e.partOfSpeech||'',fr,def:s.definition,note:poids+3*Math.min(n,2)-.3*Math.min(k,6)-(METIER.test(s.definition)?2.5:0)+(fr.length?.2:0)+(verbe&&e.partOfSpeech==='verb'||nom&&e.partOfSpeech==='noun'?1:0)})})}
 return out.sort((a,b)=>b.note-a.note)}

/* Expression : telle quelle, puis avec le premier mot ramené à sa base (filled out → fill out), sinon traduction */
/* Sans prononciation propre à l'expression : celle de chaque mot, sans inventer l'accent de l'ensemble */
async function motAMot(x){const P=[];for(const w of x.split(' ')){let p;try{p=phon(await entrees(w))}catch(e){}if(!p?.us)return{us:'',reg:''};P.push(p)}return{us:P.map(p=>p.us).join(' '),reg:(P.every(p=>p.reg==='US')?'US, ':'')+'mot à mot'}}
async function chercherExpr(brut,phrase){const v=await exprBrute(brut,phrase);if(!v.us)Object.assign(v,await motAMot(v.lemme));v.mot=v.lemme.toLowerCase()===brut.toLowerCase()?{us:v.us,reg:v.reg}:await motAMot(brut.toLowerCase().replace(/’/g,"'"));return v}
async function exprBrute(brut,phrase){const e=brut.toLowerCase().replace(/’/g,"'"),k=e.indexOf(' ');
 const essai=async x=>{try{return await chercher(x,phrase)}catch(err){if(err instanceof TypeError)throw err}};
 let v=await essai(e),base=e;if(!v){const p=await essai(e.slice(0,k));if(p&&p.lemme.toLowerCase()!==e.slice(0,k)){base=p.lemme+e.slice(k);v=await essai(base)}}
 if(v)return v;const t=await traduire(base);return{lemme:base,us:'',reg:'',mot:{us:''},sens:[{nature:'expression',fr:[t],def:''}]}}

async function chercher(brut,phrase){let w=brut.replace(/’/g,"'").replace(/'s$/i,''),es=[];
 try{es=await entrees(w.toLowerCase())}catch(e){if(e instanceof TypeError)throw e}
 if(!es.length&&w!==w.toLowerCase())es=await entrees(w);if(!es.length)throw new Error('absent');
 const mot=phon(es);let lemme=w.toLowerCase(),tous=es,lp=mot;
 const f=es.flatMap(e=>e.senses||[]).find(estForme);
 if(f){const l=((/ /.test(lemme)&&f.definition.match(/\b(?:of|for) ([a-z][a-z' -]*?)\.?$/i))||f.definition.match(FORME))[1];if(l.toLowerCase()!==lemme)try{const b=await entrees(l);if(b.length){tous=[...b,...es];lemme=l;lp=phon(b)}}catch(e){}}
 const G=lesSens(tous,phrase,brut);if(!G.length)throw new Error('absent');
 if(!lp.us)lp=mot;return{lemme,...lp,mot:mot.us?mot:lp,sens:G}}

/* 500 octets au plus par demande : on découpe aux espaces */
async function traduire(t){const taille=s=>new TextEncoder().encode(s).length,M=[''];for(const m of t.split(' ')){const s=(M.at(-1)+' '+m).trim();if(taille(s)>450)M.push(m);else M[M.length-1]=s}
 const out=[];for(const m of M){const r=await json('https://api.mymemory.translated.net/get?langpair=en%7Cfr&q='+encodeURIComponent(m));if(r.quotaFinished||+r.responseStatus===429)throw new Error('quota');if(+r.responseStatus!==200)throw new Error('trad');
  const d=document.createElement('textarea');d.innerHTML=r.responseData.translatedText;out.push(d.value)}return out.join(' ')}

function say(w){const s=window.speechSynthesis;if(!s||!w)return toast('Pas de voix sur ce téléphone');s.cancel();const u=new SpeechSynthesisUtterance(w);u.lang='en-US';u.rate=.9;const v=s.getVoices().find(v=>/en[-_]US/i.test(v.lang));if(v)u.voice=v;s.speak(u)}
