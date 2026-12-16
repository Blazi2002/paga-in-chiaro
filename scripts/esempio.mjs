// Genera data/jobs.json con annunci INVENTATI, per vedere il sito prima
// del primo aggiornamento reale. Le aziende non esistono.
// Uso: node scripts/esempio.mjs
import { scriviDatiSito } from './dati-sito.mjs';
import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { normalizza } from '../src/normalizza.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

const E = [
  ['Backend Developer (Go)', 'Nuvolapay', 'Milano, Italia', 'Contratto a tempo indeterminato, CCNL Commercio. RAL 42.000 - 52.000 €. Lavoro ibrido con 2 giorni in ufficio. Buoni pasto da 8 €, assicurazione sanitaria integrativa, budget formazione di 1.500 € l’anno, stock option.', '2026-12-14'],
  ['Data Analyst', 'Orbita Analytics', 'Bologna, Italia', 'Tempo indeterminato. RAL 32-38k. Full remote dall’Italia. Welfare aziendale, orario flessibile, supporto psicologico.', '2026-12-13'],
  ['Addetto/a magazzino', 'Logistica Adriatica', 'Ancona, Italia', 'Contratto a tempo determinato di 12 mesi con possibilità di proroga, CCNL Commercio IV livello, full time 40 ore settimanali. RAL 26.000 €. Mensa aziendale.', '2026-12-13'],
  ['Product Designer', 'Atelier Brera', 'Milano, Italia', 'Tempo indeterminato. RAL 38.000 – 46.000 €. Smart working 3 giorni a settimana. Buoni pasto, welfare, ferie aggiuntive, MacBook.', '2026-12-12'],
  ['Infermiere/a', 'Clinica Villa dei Tigli', 'Torino, Italia', 'Contratto a tempo indeterminato. Retribuzione lorda mensile di 1.950 € per 14 mensilità. Turni su 5 giorni, mensa aziendale, assicurazione sanitaria.', '2026-12-12'],
  ['Account Executive', 'Fenice Software', 'Roma, Italia', 'Tempo indeterminato. RAL 40.000 € + bonus annuale legato ai risultati. Auto aziendale, ibrido, assicurazione sanitaria.', '2026-12-11'],
  ['Operaio/a CNC', 'Meccanica Valtrompia', 'Brescia, Italia', 'Inquadramento CCNL Metalmeccanico industria, livello C2, tempo indeterminato. RAL 28.500 €. Premio di risultato, mensa aziendale.', '2026-12-11'],
  ['Chef de partie', 'Osteria del Ponte', 'Firenze, Italia', 'Contratto stagionale a tempo determinato. Stipendio 1.800 € lordi al mese. Vitto e alloggio inclusi.', '2026-12-10'],
  ['Frontend Engineer (React)', 'Lumen Health', 'Milano, Italia', 'Tempo indeterminato. RAL 45.000 - 58.000 €, fully remote in Italia. Settimana corta di 4 giorni a settimana, stock option, budget formazione, palestra.', '2026-12-10'],
  ['Contabile', 'Studio Ferri & Associati', 'Padova, Italia', 'Contratto a tempo indeterminato, CCNL Commercio, III livello. RAL 30.000 - 33.000 €. Orario flessibile, buoni pasto.', '2026-12-09'],
  ['Customer Care Specialist', 'Viaggi Corallo', 'Napoli, Italia', 'Tempo determinato 6 mesi. RAL 24.000 €. Lavoro ibrido, welfare aziendale, buoni pasto.', '2026-12-09'],
  ['HR Generalist', 'Gruppo Vela', 'Verona, Italia', 'Tempo indeterminato. RAL 34.000 - 40.000 €. Ibrido, welfare, assicurazione sanitaria, orario flessibile.', '2026-12-08'],
  ['DevOps Engineer', 'Nuvolapay', 'Torino, Italia', 'Contratto a tempo indeterminato. RAL 50.000 - 62.000 €. Ibrido. Buoni pasto, assicurazione sanitaria, stock option, budget formazione.', '2026-12-08'],
  ['Marketing Specialist', 'Terra Bio', 'Bologna, Italia', 'Tempo indeterminato. RAL 31.000 - 36.000 €. Smart working, buoni pasto, supporto psicologico.', '2026-12-07'],
  ['Commesso/a part-time', 'Libreria Il Faro', 'Genova, Italia', 'Contratto part time 24 ore settimanali, CCNL Commercio V livello. 1.050 € lordi al mese per 14 mensilità.', '2026-12-06'],
  ['Tecnico manutentore', 'Energia Sud', 'Bari, Italia', 'Tempo indeterminato. RAL 29.000 - 34.000 €. Auto aziendale, premio di produzione, assicurazione sanitaria.', '2026-12-05'],
];

const annunci = E.map(([titolo, azienda, luogo, testo, pubblicato], i) => normalizza({
  fonte: 'esempio', idEsterno: String(i), titolo, azienda, luogo, testo, url: '#esempio', pubblicato,
})).map((r) => {
  if (r.scarto) throw new Error(`Esempio scartato: ${r.scarto}`);
  return r.annuncio;
});

mkdirSync(join(root, 'data'), { recursive: true });
writeFileSync(join(root, 'data/jobs.json'), JSON.stringify({ aggiornato: '2026-12-15', esempio: true, annunci }, null, 1) + '\n');
scriviDatiSito({ aggiornato: '2026-12-15', esempio: true, annunci });
writeFileSync(join(root, 'data/stats.json'), JSON.stringify({ aggiornato: '2026-12-15', esempio: true, letti: 0, inItalia: 0, conRal: annunci.length, quotaConRal: null, scarti: {}, fonti: [] }, null, 1) + '\n');
console.log(`${annunci.length} annunci di esempio scritti in data/jobs.json`);
