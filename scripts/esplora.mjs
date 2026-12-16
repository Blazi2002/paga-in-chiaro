// Esplorazione dei siti carriere delle grandi aziende: parte dalla pagina carriere (e dalla home),
// segue i link "posizioni aperte / jobs / candidati" e riconosce il sistema che pubblica gli annunci.
// Uso: node scripts/esplora.mjs [nome1,nome2,...]   -> righe "RIS {...}" nel log
import { readFileSync } from 'node:fs';
const UA = 'PagaInChiaroBot/0.1 (+https://github.com/Blazi2002/paga-in-chiaro)';
const { aziende } = JSON.parse(readFileSync('sources/grandi-aziende.json', 'utf8'));
const solo = process.argv[2] ? new Set(process.argv[2].split(',')) : null;

export const FIRME = [
  ['workday', /[a-z0-9-]+\.wd\d+\.myworkday(?:jobs|site)\.com[^"'\s<>]*/i],
  ['successfactors', /(?:career\d*\.successfactors\.(?:eu|com)|career\d*\.sapsf\.(?:eu|com)|jobs\.sap\.com|rmkcdn\.successfactors\.com|jobs2web)[^"'\s<>]*/i],
  ['avature', /[a-z0-9-]+\.avature\.net[^"'\s<>]*|\/careers\/(?:JobDetail|SearchJobs)[^"'\s<>]*/i],
  ['phenom', /cdn\.phenompeople\.com|phenompeople|"phApp"|ph-page/i],
  ['oracle', /[a-z0-9-]+\.fa\.[a-z0-9]+\.oraclecloud\.com\/hcmUI\/CandidateExperience[^"'\s<>]*|https?:\/\/[a-z0-9.-]+\/(?:[a-z]{2}\/)?sites\/CX_\d+[^"'\s<>]*/i],
  ['taleo', /[a-z0-9-]+\.taleo\.net[^"'\s<>]*/i],
  ['eightfold', /[a-z0-9-]+\.eightfold\.ai[^"'\s<>]*|eightfold/i],
  ['smartrecruiters', /(?:careers|jobs)\.smartrecruiters\.com\/[A-Za-z0-9_-]+/i],
  ['greenhouse', /(?:boards|job-boards)(?:\.eu)?\.greenhouse\.io\/[a-z0-9_-]+/i],
  ['lever', /jobs\.(?:eu\.)?lever\.co\/[a-z0-9_-]+/i],
  ['workable', /apply\.workable\.com\/[a-z0-9_-]+/i],
  ['teamtailor', /[a-z0-9-]+\.teamtailor\.com/i],
  ['recruitee', /[a-z0-9-]+\.recruitee\.com/i],
  ['personio', /[a-z0-9-]+\.jobs\.personio\.(?:de|com)/i],
  ['inrecruiting', /[a-z0-9-]+\.inrecruiting\.com[^"'\s<>]*|intervieweb\.it[^"'\s<>]*/i],
  ['icims', /[a-z0-9-]+\.icims\.com[^"'\s<>]*/i],
  ['cornerstone', /[a-z0-9-]+\.csod\.com[^"'\s<>]*/i],
  ['jobvite', /jobs\.jobvite\.com\/[a-z0-9_-]+/i],
  ['brassring', /[a-z0-9-]*\.?brassring\.com[^"'\s<>]*/i],
  ['altamira', /[a-z0-9-]+\.altamirahrm\.com[^"'\s<>]*|altamira-?recruiting/i],
  ['talentsoft', /[a-z0-9-]+\.talent-soft\.com[^"'\s<>]*|cegid\.com\/[^"'\s<>]*recruit/i],
  ['softgarden', /[a-z0-9-]+\.softgarden\.io/i],
  ['radancy', /tmpwebeng\.com|radancy/i],
  ['adp', /recruiting\.adp\.com[^"'\s<>]*|myjobs\.adp\.com[^"'\s<>]*/i],
  ['dayforce', /jobs\.dayforcehcm\.com[^"'\s<>]*/i],
  ['zucchetti', /zucchetti[^"'\s<>]*(?:recruit|selezione|candidat)[^"'\s<>]*/i],
  ['join', /join\.com\/companies\/[a-z0-9_-]+/i],
  ['factorial', /[a-z0-9-]+\.factorialhr\.[a-z]+/i],
  ['pinpoint', /[a-z0-9-]+\.pinpointhq\.com/i],
];
const CHIAVI = /posizion|opportunit|lavora|career|carrier|\bjobs?\b|job-|vacanc|candidat|annunc|\bcerca|(?<!re)search|join-?us|selezion|recruit|talent|persone|people/i;
const NO = /research|ricerca-e-|investor|press|news|offerta-|offerte-treno|prodott|product|shop|store|\/media\//i;

async function scarica(url) {
  try {
    const r = await fetch(url, { headers: { 'User-Agent': UA, Accept: 'text/html,application/xhtml+xml,*/*;q=0.8', 'Accept-Language': 'it-IT,it;q=0.9,en;q=0.8' }, redirect: 'follow', signal: AbortSignal.timeout(15000) });
    const t = await r.text();
    return { stato: r.status, finale: r.url, testo: t.slice(0, 2_000_000) };
  } catch (e) {
    return { stato: 0, finale: url, testo: '', errore: e.message.slice(0, 50) };
  }
}
const dominio = (u) => { try { return new URL(u).hostname.split('.').slice(-2).join('.'); } catch { return ''; } };
function link(html, base) {
  const out = [];
  for (const m of html.matchAll(/<a\b[^>]*href=["']([^"'#]+)["'][^>]*>([\s\S]{0,300}?)<\/a>/gi)) {
    try { out.push({ url: new URL(m[1].replace(/&amp;/g, '&'), base).href, testo: m[2].replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 80) }); } catch {}
  }
  return out;
}
function protezione(p) {
  return [403, 429, 503].includes(p.stato) || /_Incapsula_Resource|cf-chl|challenge-platform|Just a moment\.\.\.|Access Denied|captcha|window\.location\.reload\(\)/i.test(p.testo.slice(0, 6000));
}

async function esplora(az) {
  const inizio = [az.carriere, ...(az.altri || [])];
  try { inizio.push(new URL(az.carriere).origin + '/'); } catch {}
  const coda = inizio.map((u) => ({ url: u, peso: 10 }));
  const visti = new Set();
  const dom = new Set(inizio.map(dominio));
  const pagine = [];
  const ats = new Map();
  let jsonld = 0;
  while (coda.length && visti.size < 22) {
    coda.sort((a, b) => b.peso - a.peso);
    const { url } = coda.shift();
    if (visti.has(url)) continue;
    visti.add(url);
    const p = await scarica(url);
    pagine.push(`${p.stato}${protezione(p) ? '!' : ''} ${p.finale.slice(0, 110)}`);
    if (!p.testo) continue;
    jsonld += (p.testo.match(/"JobPosting"/g) || []).length;
    for (const [nome, re] of FIRME) {
      const m = (p.finale.match(re) || p.testo.match(re));
      if (m && !ats.has(nome)) ats.set(nome, m[0].slice(0, 140));
    }
    for (const l of link(p.testo, p.finale)) {
      if (visti.has(l.url) || /\.(pdf|jpg|png|zip|docx?)(\?|$)/i.test(l.url) || NO.test(l.url)) continue;
      const suAts = FIRME.some(([, re]) => re.test(l.url));
      const stessoDom = dom.has(dominio(l.url));
      const chiave = CHIAVI.test(l.url) || CHIAVI.test(l.testo);
      if (suAts) coda.push({ url: l.url, peso: 9 });
      else if (stessoDom && chiave) coda.push({ url: l.url, peso: /posizioni|open|offert|jobs|search|cerca|vacanc/i.test(l.url + ' ' + l.testo) ? 6 : 3 });
      else if (chiave && /^(jobs|careers?|carriere|lavora|lavoro|recruiting|talent)\./i.test(new URL(l.url).hostname)) coda.push({ url: l.url, peso: 7 });
    }
  }
  return { nome: az.nome, ats: Object.fromEntries(ats), jsonld, pagine };
}

const lista = aziende.filter((a) => !solo || solo.has(a.nome));
let i = 0;
await Promise.all(Array.from({ length: 8 }, async () => {
  while (i < lista.length) {
    const r = await esplora(lista[i++]);
    console.log('RIS ' + JSON.stringify(r));
  }
}));
