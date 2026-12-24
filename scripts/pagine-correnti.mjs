// Le pagine piene di oggi, sezione per sezione (solo quelle accese), con quello che serve a riscriverle vuote.
import { readFileSync } from 'node:fs';
import { decodifica } from '../src/formato.js';
import { perAzienda, riassunto, MIN_PAGINA } from '../src/aziende.js';
import { pagineLavoro, pagineStipendi } from '../src/pagine.js';
import { sezioni } from './sezione.mjs';

export function pagineCorrenti({ elenco = 'data/elenco.json', accese = sezioni() } = {}) {
  const annunci = decodifica(JSON.parse(readFileSync(elenco, 'utf8'))).annunci; const out = {};
  if (accese.aziende) out.aziende = Object.fromEntries(perAzienda(annunci, JSON.parse(readFileSync('sources/aziende-nomi.json', 'utf8'))).map((x) => riassunto(x, annunci)).filter((r) => r.n >= MIN_PAGINA).map((r) => [r.slug, { nome: r.nome }]));
  if (accese['pagine-google']) {
    out.lavoro = Object.fromEntries(pagineLavoro(annunci).map((p) => [p.slug, { tipo: p.tipo, luogo: p.luogo, area: p.area }]));
    out.stipendi = Object.fromEntries(pagineStipendi(annunci).map((p) => [p.slug, { tipo: p.tipo, nome: p.nome }]));
  }
  return out;
}
