// Cerca le aziende di sources/candidati.json sulle piattaforme dove ogni azienda ha un indirizzo suo, e scrive chi ha annunci in Italia
// in data/scoperta/lunedi.json. È un elenco da guardare, non accende niente: per andare online serve il controllo di qualità di sempre.
// Fino al 24/12 scriveva in sources/aziende.json e provava anche i lettori di un'azienda sola: quello di Amazon rispondeva a qualsiasi nome, e il
// 21/12 decine di aziende risultavano con i 172 annunci di Amazon. Non sono andate online solo perché il salvataggio era fallito.
// Workable e SmartRecruiters restano fuori: il primo si ferma dopo poche richieste e serve al giro della notte, il secondo lo vieta in robots.txt.
// Uso: node scripts/scopri.mjs
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { inItalia } from '../src/extract.js';
import { delGruppoEscluso } from '../src/gruppo-escluso.js';

export const PIATTAFORME_CON_NOME = ['greenhouse', 'lever', 'ashby', 'recruitee', 'teamtailor', 'personio', 'breezy', 'inrecruiting'];
export const slugDi = (nome) => {
  const b = nome.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  return [...new Set([b.replace(/[^a-z0-9]+/g, ''), b.replace(/[^a-z0-9]+/g, '-'), b.replace(/[^a-z0-9]+/g, '_')])];
};
// lettori: { piattaforma: funzione }. Le piattaforme vanno insieme (siti diversi), ognuna al suo ritmo; la prima che risponde con annunci italiani vince
export async function cerca(nomi, config, lettori, salva = () => {}) {
  const noti = new Set(config.map((a) => `${a.ats}:${a.slug}`.toLowerCase())); const nomiNoti = new Set(config.map((a) => a.nome.toLowerCase())); const trovate = [];
  await Promise.all(PIATTAFORME_CON_NOME.map(async (ats) => {
    for (const nome of nomi) {
      if (nomiNoti.has(nome.toLowerCase()) || delGruppoEscluso(nome) || trovate.some((t) => t.nome === nome)) continue;
      for (const slug of slugDi(nome)) for (const eu of ats === 'greenhouse' || ats === 'lever' ? [false, true] : [false]) {
        if (noti.has(`${ats}:${slug}`) || trovate.some((t) => t.nome === nome)) continue;
        try {
          const italia = (await lettori[ats]({ nome, slug, eu }, { maxDettagli: 0 })).filter((g) => inItalia(g.luogo));
          if (italia.length && !trovate.some((t) => t.nome === nome)) { trovate.push({ nome, ats, slug, ...(eu ? { eu: true } : {}), italia: italia.length, titoli: italia.slice(0, 3).map((g) => g.titolo) }); console.log(`+ ${nome}: ${ats} "${slug}", ${italia.length} annunci in Italia`); salva(trovate); }
        } catch (e) { if (e.bloccata || e.rallentata || e.ferma) { console.log(`${ats}: ${e.message}. Piattaforma ferma.`); return; } /* altrimenti: non è su questa piattaforma */ }
      }
    }
  }));
  return trovate;
}
if (process.argv[1]?.endsWith('scopri.mjs')) {
  const { LETTORI } = await import('./fonti.mjs'); mkdirSync('data/scoperta', { recursive: true });
  const scrivi = (l) => writeFileSync('data/scoperta/lunedi.json', JSON.stringify({ nota: 'Da guardare a mano: niente va online da qui. Il nome può essere di un\'altra azienda.', il: new Date().toISOString().slice(0, 10), aziende: l }, null, 1) + '\n');
  const l = await cerca(JSON.parse(readFileSync('sources/candidati.json', 'utf8')).nomi, JSON.parse(readFileSync('sources/aziende.json', 'utf8')).aziende, LETTORI, scrivi); scrivi(l);
  console.log(`\nTrovate ${l.length} aziende da guardare.`); process.exit(0);
}
