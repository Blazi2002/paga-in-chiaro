// Una fila sola per piattaforma (Christian, 23/12/2026, 22:54): 29 aziende su teamtailor.com sono 29 indirizzi, ma i server sono gli stessi.
// Il ritmo (una richiesta al secondo), le pause e i blocchi valgono per tutta la piattaforma, non per il singolo indirizzo.
// Le aziende che usano una piattaforma con un dominio proprio (lavoro.leroymerlin.it è Teamtailor, careers.ey.com è SuccessFactors)
// si riconoscono dai nostri elenchi: stanno nella stessa fila.
import { readFileSync } from 'node:fs';

export const PIATTAFORME = {
  teamtailor: ['teamtailor.com'], inrecruiting: ['intervieweb.it', 'inrecruiting.com'], oracle: ['oraclecloud.com'], breezy: ['breezy.hr'], recruitee: ['recruitee.com'],
  greenhouse: ['greenhouse.io'], lever: ['lever.co'], workable: ['workable.com'], ashby: ['ashbyhq.com'], smartrecruiters: ['smartrecruiters.com'], personio: ['personio.de', 'personio.com'],
  allibo: ['allibo.com'], altamira: ['altamiraweb.com'], workday: ['myworkdayjobs.com', 'workday.com', 'myworkdaysite.com'], successfactors: ['successfactors.com', 'successfactors.eu', 'jobs2web.com', 'sapsf.eu', 'sapsf.com'],
  avature: ['avature.net'], ncore: ['ncoreplat.com'], arca24: ['arca24.com'], jibe: ['jibeapply.com', 'jibecdn.com'], phenom: ['phenompeople.com', 'phenom.com'], eightfold: ['eightfold.ai'], icims: ['icims.com'], radancy: ['tmp.com', 'radancy.com'],
  taleo: ['taleo.net'], cornerstone: ['csod.com'], join: ['join.com'], zoho: ['zohorecruit.com', 'zohorecruit.eu'], bamboohr: ['bamboohr.com'], factorial: ['factorialhr.com', 'factorialhr.it'], jobvite: ['jobvite.com'],
};
export const dominioBase = (host) => { const p = String(host).toLowerCase().replace(/:\d+$/, '').split('.'); return p.slice(/^(?:co|com|org|gov)$/.test(p.at(-2)) && p.at(-1).length === 2 ? -3 : -2).join('.'); };
const DI_BASE = new Map(Object.entries(PIATTAFORME).flatMap(([p, basi]) => basi.map((b) => [b, p])));
const DI_HOST = new Map(); // dominio proprio di un'azienda -> piattaforma che c'è dietro
const pulito = (host) => String(host).toLowerCase();
// la piattaforma condivisa di un indirizzo, o null se è il sito di un'azienda sola
export const piattaformaDi = (host) => DI_BASE.get(dominioBase(host)) || DI_HOST.get(pulito(host)) || null;
// il nome della fila: la piattaforma, oppure il dominio base (careers.x.it e www.x.it stanno insieme)
export const filaDi = (host) => piattaformaDi(host) || dominioBase(host);
export function registraHost(host, piattaforma) { if (host && PIATTAFORME[piattaforma] && !DI_BASE.has(dominioBase(host))) DI_HOST.set(pulito(host), piattaforma); }
export const registraUrl = (url, piattaforma) => { try { registraHost(new URL(url).host, piattaforma); } catch { /* indirizzo non valido */ } };
// un rinvio dalla piattaforma al dominio dell'azienda resta nella stessa fila
export const ereditaFila = (da, a) => { const p = piattaformaDi(da); if (p && !piattaformaDi(a)) registraHost(a, p); };

const leggi = (f) => { try { return JSON.parse(readFileSync(new URL(`../${f}`, import.meta.url), 'utf8')); } catch { return null; } };
export function registraFonti(voci) {
  for (const v of voci) {
    const testo = JSON.stringify(v); const p = v.ats && PIATTAFORME[v.ats] ? v.ats : PIATTAFORME[v.fonte] ? v.fonte : /(?:view-job|jobs)\\*\.php/.test(testo) ? 'arca24' : null;
    if (p) for (const m of testo.matchAll(/https?:\/\/[^"\\ ]+/g)) registraUrl(m[0], p);
  }
}
registraFonti([...(leggi('sources/aziende.json')?.aziende || []), ...(leggi('sources/agenzie.json')?.agenzie || [])]);
for (const a of leggi('data/jobs.json')?.annunci || []) registraUrl(a.url, a.fonte);
