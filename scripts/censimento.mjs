// Per ogni grande azienda: la pagina carriere risponde? Che sistema usa? Quel sistema è leggibile?
// Uso: node scripts/censimento.mjs  -> stampa una tabella e scrive data/censimento.json
import { readFileSync, writeFileSync } from 'node:fs';
const UA = 'PagaInChiaro/0.1 (+https://github.com/Blazi2002/paga-in-chiaro)';
const { aziende } = JSON.parse(readFileSync('sources/grandi-aziende.json', 'utf8'));
const FIRME = [
  ['workday', /([a-z0-9-]+)\.wd\d+\.myworkdayjobs\.com/i],
  ['successfactors', /successfactors\.(?:eu|com)|jobs2web|career\d*\.successfactors|\/sfcareer\//i],
  ['phenom', /phenom|ph-page|phApp/i],
  ['oracle', /oraclecloud\.com\/hcmUI|fa-[a-z0-9]+\.fa\.[a-z0-9]+\.oraclecloud/i],
  ['taleo', /taleo\.net/i],
  ['avature', /avature\.net|avature/i],
  ['eightfold', /eightfold\.ai/i],
  ['smartrecruiters', /smartrecruiters\.com/i],
  ['greenhouse', /greenhouse\.io/i],
  ['lever', /jobs\.lever\.co/i],
  ['workable', /workable\.com/i],
  ['teamtailor', /teamtailor/i],
  ['inrecruiting', /inrecruiting|intervieweb/i],
  ['icims', /icims\.com/i],
  ['cornerstone', /csod\.com|cornerstoneondemand/i],
  ['recruitee', /recruitee\.com/i],
  ['personio', /personio\.(?:de|com)/i],
];
async function prova(url) {
  try {
    const r = await fetch(url, { headers: { 'User-Agent': UA, Accept: 'text/html,*/*' }, redirect: 'follow', signal: AbortSignal.timeout(20000) });
    const t = await r.text();
    const bloccato = r.status === 403 || r.status === 429 || /cf-chl|challenge-platform|Just a moment|Access Denied|captcha/i.test(t.slice(0, 20000)) && t.length < 60000;
    return { stato: r.status, finale: r.url, server: r.headers.get('server') || '', testo: t, bloccato };
  } catch (e) {
    return { stato: 0, errore: e.message.slice(0, 60), testo: '' };
  }
}
const risultati = [];
let i = 0;
async function lavora() {
  while (i < aziende.length) {
    const az = aziende[i++];
    const p = await prova(az.carriere);
    const sistemi = FIRME.filter(([, re]) => re.test(p.testo) || re.test(p.finale || '')).map(([n]) => n);
    const link = (p.testo.match(/https?:\/\/[^"'\s<>]*(?:myworkdayjobs|successfactors|jobs2web|oraclecloud|taleo\.net|avature|eightfold|smartrecruiters|greenhouse\.io|lever\.co|workable|teamtailor|inrecruiting|intervieweb|icims|csod\.com|recruitee|personio)[^"'\s<>]*/i) || [])[0];
    let atsStato = null;
    if (link) atsStato = (await prova(link.replace(/&amp;/g, '&'))).stato;
    const r = { nome: az.nome, pagina: p.stato, bloccata: !!p.bloccato, sistemi, link: link || null, atsStato, jsonld: /"JobPosting"/.test(p.testo), errore: p.errore };
    risultati.push(r);
    console.log(`AZ ${az.nome.padEnd(26)} pagina=${p.stato}${p.bloccato ? ' BLOCCATA' : ''} sistemi=${sistemi.join('+') || '-'} ats=${atsStato ?? '-'} ${link ? link.slice(0, 90) : ''}${p.errore ? ' ERR ' + p.errore : ''}`);
  }
}
await Promise.all(Array.from({ length: 6 }, lavora));
risultati.sort((a, b) => a.nome.localeCompare(b.nome));
writeFileSync('data/censimento.json', JSON.stringify(risultati, null, 1) + '\n');
