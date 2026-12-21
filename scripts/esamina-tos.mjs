// Legge i file scaricati da scarica-tos (privato/tos/<ats>-<slug>/) senza aprire nessun sito e prepara,
// per ogni azienda, il materiale per decidere: identità, clausole delle condizioni d'uso, cifre verificate.
// Stampa una riga "ESAME {...}" per azienda. Uso: node scripts/esamina-tos.mjs [slug1,slug2]
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { CARTELLA_TOS } from './privato.mjs';
import { join } from 'node:path';

const solo = process.argv[2] ? new Set(process.argv[2].split(',')) : null;
const DIVIETO = /(vietat|proibit|non (?:è |e' )?(?:consentit|permess|ammess)|è fatto divieto|divieto|prohibit|not (?:be )?permitted|may not|must not|shall not|agree not to|you will not|forbidden|not allowed|interdit|untersagt|se proh[ií]be|no est[aá] permitid)/i;
const AUTOM = /(scrap(?:e|er|ing)|crawl(?:er|ing)|spider|\brobots?\b(?!\.txt)|mezzi automati|strumenti automati|automated (?:means|tools?|systems?|access|queries|process|software|scripts?)|automatic (?:means|devices?|tools?)|data[- ]mining|text and data mining|estrazion\w*|extract(?:ion|ing)?\b|riutilizzazione sistematic|re-?utili[sz]ation|harvest\w*|systematic(?:ally)? (?:download|retriev|collect))/gi;
const RIPRODUZIONE = /(riproduzion\w*|riprodurre|reproduc\w*|copia\w*|copy(?:ing)?\b|duplicat\w*|commercial purposes|fini commerciali|scopi commerciali|uso commerciale|redistribu\w*|derivative works)/gi;

function frasi(t, re, conDivieto) {
  const out = [];
  for (const m of t.matchAll(re)) {
    const f = t.slice(Math.max(0, m.index - 220), m.index + 220).replace(/\s+/g, ' ');
    if (conDivieto && !DIVIETO.test(f)) continue;
    if (!out.some((x) => x.slice(100, 160) === f.slice(100, 160))) out.push(f);
    if (out.length >= 3) break;
  }
  return out;
}
const leggi = (p) => (existsSync(p) ? readFileSync(p, 'utf8') : '');
for (const dir of readdirSync(CARTELLA_TOS).sort()) {
  const cartella = join(CARTELLA_TOS, dir);
  if (!existsSync(join(cartella, 'meta.json'))) continue;
  const meta = JSON.parse(leggi(join(cartella, 'meta.json')));
  if (solo && !solo.has(meta.slug)) continue;
  const legali = readdirSync(cartella).filter((f) => f.startsWith('legale-')).map((f) => {
    const t = leggi(join(cartella, f));
    const url = (t.match(/^URL: (.*)$/m) || [])[1];
    return { url, tipo: /privacy|cookie/i.test(url) ? 'privacy' : 'condizioni', automatico: frasi(t, AUTOM, true), riproduzione: frasi(t, RIPRODUZIONE, true) };
  });
  const ats = leggi(join(cartella, 'ats.txt'));
  const home = leggi(join(cartella, 'home.txt'));
  const sede = (home.match(/(?:sede legale|registered office|P\.? ?IVA|partita iva|VAT)[^\n]{0,160}/i) || [])[0] || '';
  console.log(`ESAME ${JSON.stringify({
    slug: meta.slug, ats: meta.ats, nome: meta.nome, sito: meta.sito, blocchi: meta.blocchi, robots: meta.robots?.length || 0,
    identita: { linkEsterniAts: (ats.match(/^Link esterni: (.*)$/m) || [])[1] || '', titoloHome: home.split('\n').slice(2, 4).join(' ').slice(0, 160), sede: sede.slice(0, 200) },
    legali: legali.map((l) => ({ url: l.url, tipo: l.tipo, automatico: l.automatico, riproduzione: l.riproduzione.slice(0, 2) })),
    soloPrivacy: legali.length > 0 && legali.every((l) => l.tipo === 'privacy'),
    annunci: meta.annunci?.length || 0, cifreTrovate: (meta.annunci || []).filter((a) => a.trovata).length, conRal: meta.conRal,
    daControllare: (meta.annunci || []).filter((a) => !a.trovata).map((a) => `${a.cifra} «${a.dove.slice(-110)}»`),
    settori: Object.entries((meta.annunci || []).reduce((m, a) => ((m[a.area] = (m[a.area] || 0) + 1), m), {})),
  })}`);
}
