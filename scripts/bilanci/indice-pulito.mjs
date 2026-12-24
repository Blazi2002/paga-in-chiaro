// Stampa l'elenco preparato da indice-cc.py senza chi è escluso e senza i documenti che non sono bilanci di aziende
import { readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { delGruppoEscluso } from '../../src/gruppo-escluso.js';
import { stampa } from './rete.mjs';
const NO = /preventiv|prevision|variazion|assestament|comune\\.|comunedi|scuola|\\.edu\\.it|\\.gov\\.it|semestr|trimestr|bando|determin|delibera|curricul|tesi|slide|present/i;
const l = JSON.parse(readFileSync('/tmp/indice.json', 'utf8')).filter((u) => { try { const x = new URL(u); return !delGruppoEscluso(x.host, decodeURIComponent(x.pathname)) && !NO.test(decodeURIComponent(u)); } catch { return false; } });
console.log('puliti', l.length); stampa(l, gzipSync);
