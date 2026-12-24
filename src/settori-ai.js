// Classificazione del settore con un modello AI (sistema misto deciso il 20/12).
// Ordine nel giro: regole forzate (casi noti) → reparto dichiarato dall'ATS → AI; se la confidenza è bassa vale
// comunque la sua risposta (dal 22/12) e l'annuncio va nella lista da guardare a mano. Al modello arrivano SOLO il titolo e le prime 500 battute della descrizione
// dell'annuncio, ripulite da email, telefoni, indirizzi web e nomi di referenti: nessun dato personale.
// La chiave sta solo nei secret di GitHub (ANTHROPIC_API_KEY). Ogni titolo normalizzato si classifica una volta (cache).

import { ORDINE_SETTORI } from './settori.js';

// modello in produzione: sources/regole.json → modelloSettori (default il più economico)
export const MODELLO = 'claude-haiku-5-5';
export const PREZZI = { // $ per milione di token, prompt sotto i 100.000 token (pagina prezzi Anthropic, 21/12/2026)
  'claude-haiku-5-5': { in: 0.10, out: 0.50, letto: 0.01, scritto: 0.125 },
  'claude-sonnet-5-5': { in: 2, out: 10, letto: 0.10, scritto: 2.5 },
  'claude-opus-5-5': { in: 4, out: 20, letto: 0.20, scritto: 5 },
};
// versione delle definizioni: se cambiano, i titoli si riclassificano
export function versioneDefinizioni(testo) {
  let h = 5381; for (const c of String(testo)) h = ((h * 33) ^ c.charCodeAt(0)) >>> 0;
  return h.toString(36);
}
export const SETTORI_AI = ORDINE_SETTORI; // 17 settori + "Altro"

// "Software Engineer (m/f/d) - Milano" e "software engineer m/w/d" sono lo stesso titolo
// Riclassificazioni mirate (decisione del 21/12): quando cambiano le definizioni si rifanno solo i titoli
// dei settori toccati. Il file si divide in blocchi (righe della tabella, regole numerate, punti elenco, paragrafi);
// per ogni blocco aggiunto, tolto o cambiato si guardano i settori che nomina. Se un blocco cambiato non nomina
// nessun settore (istruzioni generali), si rifà tutto: è l'unico modo affidabile.
const NOMI_SETTORI = [
  ['Tech e IT', /\bTech\b/], ['Ingegneria e R&D', /\bIngegneria\b/], ['Finanza e amministrazione', /\bFinanza\b/],
  ['Consulenza e progetti', /\bConsulenza\b/], ['Vendite e business', /\bVendite\b/], ['Marketing e design', /\bMarketing\b/],
  ['HR e paghe', /\bHR\b/], ['Legale e compliance', /\bLegale\b/], ['Segreteria e uffici', /\bSegreteria\b/], ['HR, legale e uffici', /HR, legale e uffici/], ['Assistenza clienti', /\bAssistenza clienti\b/], ['Negozi e supermercati', /\bNegozi\b/],
  ['Ristorazione e turismo', /\bRistorazione\b/], ['Sanità e assistenza', /\bSanità\b/], ['Logistica e magazzino', /\bLogistica\b/],
  ['Produzione e operai', /\bProduzione\b/], ['Tecnici ed edilizia', /\bTecnici\b/], ['Pulizie e servizi', /\bPulizie\b/], ['Altro', /\bAltro\b/],
];
export function blocchiDefinizioni(testo) {
  const blocchi = [];
  let cur = null;
  for (const riga of String(testo).split('\n')) {
    const r = riga.trim();
    if (!r) { cur = null; continue; }
    if (!cur || /^(\||- |\d+\.\s|#|\*\*)/.test(r)) { cur = { testo: r }; blocchi.push(cur); } else cur.testo += ' ' + r;
  }
  return blocchi.map((b) => ({ h: versioneDefinizioni(b.testo), settori: NOMI_SETTORI.filter(([, re]) => re.test(b.testo)).map(([n]) => n) }));
}
// settori toccati passando dai blocchi vecchi ai nuovi: un insieme di nomi, oppure 'tutti'
export function settoriToccati(vecchi, nuovi) {
  if (!vecchi) return 'tutti';
  const conta = (l) => l.reduce((m, b) => m.set(b.h, (m.get(b.h) || 0) + 1), new Map());
  const cv = conta(vecchi); const cn = conta(nuovi);
  const cambiati = [...vecchi.filter((b) => (cn.get(b.h) || 0) < cv.get(b.h)), ...nuovi.filter((b) => (cv.get(b.h) || 0) < cn.get(b.h))];
  if (cambiati.some((b) => !b.settori.length)) return 'tutti';
  return new Set(cambiati.flatMap((b) => b.settori));
}
// una risposta in cache va rifatta? (stesso modello richiesto; con definizioni vecchie solo se il suo settore è toccato)
export function daRifare(voce, { modello, versione, versioni }) {
  if (!voce) return true;
  if (voce.modello !== modello) return true;
  if (voce.versione === versione) return false;
  const t = settoriToccati(versioni[voce.versione], versioni[versione]);
  return t === 'tutti' || t.has(voce.settore) || voce.settore === 'Altro' || voce.confidenza === 'bassa';
}

export function normalizzaTitolo(t) {
  return String(t || '').toLowerCase()
    .replace(/\((?:[mfwdxnb]{1,2}\s*[/|,]\s*)+[mfwdxnb]{1,2}\)|\b(?:[mfwdx]\s*\/\s*){1,3}[mfwdx]\b|\bm\/f\b|\b(?:he|she|they)\/\w+\b/g, ' ')
    .replace(/\([^)]*\)|\[[^\]]*\]/g, ' ')
    .replace(/[^\p{L}\p{N}&+#. ]+/gu, ' ')
    .replace(/\s+/g, ' ').trim();
}

// Chiave della cache (decisione del 21/12): lo stesso titolo può essere lavori diversi.
// - annunci di agenzia: titolo + azienda cliente, o settore del cliente dichiarato nel testo ("operante nel settore ristorativo");
//   se il testo non lo dice, titolo + annuncio (ognuno classificato a sé: il cliente cambia da annuncio ad annuncio);
// - titoli generici di aziende dirette ("Store manager", "Responsabile", "Addetto"…): titolo + azienda.
// Gli altri titoli restano per titolo, come prima.
const GENERICI = new Set(('store manager responsabile responsabili addetto addetta addetti addette addetto/a impiegato impiegata impiegati impiegate '
  + 'operatore operatrice operatori operaio operaia operai tecnico tecnica tecnici consulente consulenti manager assistant assistente assistenti '
  + 'specialista specialist coordinatore coordinatrice capo team area shift vice junior senior stage stagista tirocinio tirocinante intern internship '
  + 'collaboratore collaboratrice figura figure profilo profili risorsa risorse supervisor supervisore direttore direttrice').split(' '));
export function titoloGenerico(k) {
  const p = String(k || '').split(' ').filter(Boolean);
  return p.length > 0 && p.length <= 3 && GENERICI.has(p[0]);
}
const VUOTE = new Set(['in', 'di', 'e', 'ed', 'con', 'per', 'che', 'a', 'ad', 'da', 'è', 'il', 'lo', 'la', 'i', 'gli', 'le', 'un', 'una', 'uno', 'of', 'the', 'and']);
export function settoreCliente(descrizione) {
  const m = String(descrizione || '').slice(0, 800).match(/\b(?:nel|nello|nella|del|dello|della|al|di)\s+(?:settore|comparto|mercato)\s+(?:del(?:la|lo|le|l'|l’)?\s*|dei\s+|degli\s+)?([\p{L}&'’-]+(?:\s+[\p{L}&'’-]+)?)/iu);
  if (!m) return null;
  const parole = m[1].toLowerCase().split(/\s+/).filter((w) => !VUOTE.has(w));
  while (parole.length && VUOTE.has(parole[parole.length - 1])) parole.pop();
  return parole.length && parole[0].length >= 3 ? parole.join(' ') : null;
}
// risposta dell'AI per un annuncio: prima la chiave nuova, poi (finché non è rifatta) quella vecchia per solo titolo
export function rispostaAI(cache, a, descrizione = '') {
  return cache[chiaveCache(a, descrizione)] || cache[normalizzaTitolo(a.titolo)];
}
export function chiaveCache(a, descrizione = '') {
  const k = normalizzaTitolo(a.titolo);
  if (!k) return k;
  if (a.tramite) {
    // azienda cliente dichiarata, poi settore del cliente già letto dal giro (normalizza), poi dal testo, infine l'annuncio
    if (a.cliente) return `${k} | ${normalizzaTitolo(a.cliente)}`;
    const s = a.settoreCliente ? String(a.settoreCliente).toLowerCase() : settoreCliente(descrizione);
    return s ? `${k} | settore ${s}` : `${k} | annuncio ${a.id}`;
  }
  if (titoloGenerico(k)) return `${k} | ${normalizzaTitolo(a.azienda)}`;
  return k;
}

// nessun dato personale verso il modello: via email, telefoni, link e le righe con referenti o contatti
// Il modello legge solo i primi 500 caratteri: se la pagina comincia con cookie, menu e "Chi siamo", si parte da dove c'è scritto il lavoro (BDO, 23/12).
const INIZIO_LAVORO = /\b(?:cosa farai|di cosa ti occuperai|ti occuperai d|si occuperà d|(?:principali|le tue) (?:attività|responsabilità|mansioni)|(?:attività|responsabilità|mansioni)(?: principali)?\s*:|responsabilità\s*[\n-]|(?:key |main |your )?responsibilities|what you(?:['’]ll| will) (?:do|be doing)|chi cerchiamo)/i;
export function dalLavoro(testo) {
  const t = String(testo || ''); const i = t.search(INIZIO_LAVORO); return i > 300 ? t.slice(i) : t;
}
// Il modello aveva letto cookie, menu o "Chi siamo" al posto delle mansioni? (24/12: si rifanno solo questi titoli)
// Sì se nei 500 caratteri di allora il lavoro non era ancora cominciato, oppure c'erano cookie o menu; e solo se ora il testo giusto c'è.
const CORNICE = /\bcookies?\b|accetta tutti|skip to (?:main )?content|vai al contenuto|privacy policy|abilita javascript|enable javascript|torna (?:alla|all['’]) (?:home|elenco)/i;
export function lettoMale(testo) {
  const allora = pulisciDescrizione(testo); const ora = pulisciDescrizione(dalLavoro(testo)); if (ora.length < 80 || ora === allora) return null;
  const inizio = allora.search(INIZIO_LAVORO); if (inizio >= 0 && inizio < 350 && !CORNICE.test(allora)) return null;
  return { allora, ora, perche: CORNICE.test(allora) ? 'cookie o menu' : 'presentazione' };
}
export function pulisciDescrizione(testo, max = 500) {
  return String(testo || '')
    .replace(/[\w.+-]+@[\w-]+\.[\w.]+/g, ' ')
    .replace(/https?:\/\/\S+|www\.\S+/g, ' ')
    .replace(/(?:\+?\d[\d\s./-]{7,}\d)/g, ' ')
    .replace(/[^\n.]*(?:referente|recruiter|contatt|per informazioni|inviare (?:il )?cv|send (?:your )?cv|contact person|hiring manager:)[^\n.]*[.\n]?/gi, ' ')
    .replace(/\s+/g, ' ').trim().slice(0, max);
}

const STRUMENTO = {
  name: 'classifica',
  description: 'Assegna a ogni annuncio uno dei settori, con la confidenza.',
  input_schema: {
    type: 'object',
    properties: {
      risultati: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            n: { type: 'integer', description: 'numero dell\'annuncio' },
            settore: { type: 'string', enum: SETTORI_AI },
            confidenza: { type: 'string', enum: ['alta', 'media', 'bassa'] },
          },
          required: ['n', 'settore', 'confidenza'],
        },
      },
    },
    required: ['risultati'],
  },
};

export function istruzioni(definizioni) {
  return `Classifichi annunci di lavoro italiani in uno dei settori di Paga in chiaro.
Il settore descrive il lavoro che la persona fa, non il settore dell'azienda.
Usa esattamente queste definizioni e i casi di confine, nell'ordine:

${definizioni}

Per ogni annuncio rispondi con il settore e la confidenza:
- "alta": il titolo (o la descrizione) dice il lavoro senza dubbi;
- "media": probabile, ma un altro settore è plausibile;
- "bassa": il testo non dice il lavoro, o due settori sono ugualmente plausibili.
Rispondi solo con lo strumento "classifica".`;
}

export const STRUMENTO_OBBLIGATO = (modello) => /haiku/.test(modello);

// Stabilità (decisione del 21/12): stesse risposte per lo stesso titolo. La cache (data/settori-ai.json,
// chiave titolo + azienda/cliente) fa sì che un titolo già classificato non si richieda più; la temperatura 0 toglie
// la casualità quando si chiede. Se un modello rifiutasse il parametro, si riprova una volta senza e lo si segnala.
export function richiesta(definizioni, voci, modello = MODELLO, { senzaTemperatura = false } = {}) {
  return {
    model: modello,
    ...(senzaTemperatura ? {} : { temperature: 0 }),
    // senza strumento obbligato il modello può ragionare prima di rispondere: più spazio (si paga solo quello usato)
    max_tokens: STRUMENTO_OBBLIGATO(modello) ? 60 + 40 * voci.length : 8000,
    system: [{ type: 'text', text: istruzioni(definizioni), cache_control: { type: 'ephemeral' } }],
    tools: [STRUMENTO],
    // Sonnet e Opus 5.5 rifiutano lo strumento obbligato (errore 400): lì "auto", e le istruzioni chiedono di rispondere solo con lo strumento
    tool_choice: STRUMENTO_OBBLIGATO(modello) ? { type: 'tool', name: 'classifica' } : { type: 'auto' },
    messages: [{ role: 'user', content: voci.map((v, i) => `${i + 1}. Titolo: ${v.titolo}\nDescrizione: ${v.descrizione || '(non disponibile)'}`).join('\n\n') }],
  };
}

// Una chiamata per un gruppo di annunci (20-25): ritorna [{ settore, confidenza }] nello stesso ordine, e l'uso di token.
export const avvisiStabilita = [];
export async function classificaGruppo(definizioni, voci, { chiave, fetchFn = fetch, modello = MODELLO } = {}) {
  const chiedi = (opz) => fetchFn('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: { 'x-api-key': chiave, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
    body: JSON.stringify(richiesta(definizioni, voci, modello, opz)),
  });
  let r = await chiedi();
  let corpo = null;
  if (!r.ok) {
    // il corpo dell'errore dice il motivo (modello, parametro): lo teniamo, senza mai stampare la chiave
    corpo = await r.text().catch(() => '');
    if (r.status === 400 && /temperature/i.test(corpo)) {
      if (!avvisiStabilita.length) avvisiStabilita.push(`${modello} non accetta temperature 0: risposte stabili solo grazie alla cache`);
      r = await chiedi({ senzaTemperatura: true });
      corpo = r.ok ? null : await r.text().catch(() => '');
    }
  }
  if (!r.ok) {
    // credito finito: Anthropic risponde 400 "credit balance is too low" (vale per tutti i modelli dello stesso conto)
    throw Object.assign(new Error(`API ${r.status} ${corpo.slice(0, 300)}`), { status: r.status, creditoFinito: /credit balance/i.test(corpo) });
  }
  const d = await r.json();
  const uso = d.usage || {};
  const blocco = (d.content || []).find((c) => c.type === 'tool_use');
  const per = new Map((blocco?.input?.risultati || []).map((x) => [x.n, x]));
  return {
    risultati: voci.map((_, i) => {
      const x = per.get(i + 1);
      return x && SETTORI_AI.includes(x.settore) ? { settore: x.settore, confidenza: x.confidenza } : { settore: 'Altro', confidenza: 'bassa' };
    }),
    uso,
  };
}

// Spesa cumulata (decisione del 21/12): somma dei costi calcolati dai token restituiti dall'API,
// da confrontare col credito caricato (sources/regole.json → creditoAI). Avviso ⚠️ oltre la soglia, per ricaricare in tempo.
export function spesaCumulata(storico = []) {
  return Number(storico.reduce((t, x) => t + (x.costoDollari || 0), 0).toFixed(4));
}
// quanto si può ancora spendere stanotte: il tetto vale per tutti i giri della stessa giornata, rilanci compresi (0,30 $, 24/12)
export const restaStanotte = (tetto, storico = [], oggi = new Date().toISOString().slice(0, 10)) => Math.max(0, Number((tetto - spesaCumulata(storico.filter((x) => String(x.il).slice(0, 10) === oggi && x.notte))).toFixed(4)));
export function riepilogoSpesa(storico = [], credito = {}, stanotte = null) {
  const totale = spesaCumulata(storico);
  const caricato = credito.caricato ?? 10;
  const soglia = credito.avvisoOltre ?? caricato * 0.7;
  const finito = storico.length > 0 && storico[storico.length - 1].creditoFinito === true;
  const avviso = finito || totale > soglia;
  const fmt = (x) => x.toFixed(2).replace('.', ',');
  const righe = ['### Spesa AI (settori)',
    `- Spesa stimata dai token: **${fmt(totale)} $** su ${fmt(caricato)} $ caricati (resta circa ${fmt(Math.max(0, caricato - totale))} $)`];
  if (stanotte) righe.push(`- Stanotte: ${stanotte.titoli} titoli, ${fmt(stanotte.costoDollari)} $ (${stanotte.modello})`);
  if (finito) righe.push('- ⚠️ **Credito finito**: il giro continua con le risposte già in cache; i titoli nuovi prendono il settore dalle regole e quelli dubbi restano sospesi. Ricaricare e aggiornare creditoAI.caricato.');
  else if (totale > soglia) righe.push(`- ⚠️ **Spesa oltre ${fmt(soglia)} $**: ricaricare prima che il credito finisca, poi aggiornare creditoAI.caricato in sources/regole.json.`);
  return { testo: righe.join('\n'), totale, avviso, finito };
}

// costo in dollari dall'uso di token restituito dall'API
export function costo(uso = {}, modello = MODELLO) {
  const p = PREZZI[modello] || PREZZI[MODELLO];
  return ((uso.input_tokens || 0) * p.in + (uso.output_tokens || 0) * p.out + (uso.cache_read_input_tokens || 0) * p.letto + (uso.cache_creation_input_tokens || 0) * p.scritto) / 1e6;
}

// Il reparto dichiarato dall'ATS vale solo per gli annunci delle aziende: per le agenzie è il reparto di chi seleziona,
// non del lavoro (Tailor&Fox mette un data analyst sotto "Supply Chain") — decisione del 21/12
export const repartoUtile = (a) => (a.tramite ? null : a.reparto);

// settore finale col sistema misto: forzato → titolo letto dal modello, se è sicuro → reparto → AI (con confidenza bassa: da guardare)
// Se il titolo non è ancora stato classificato dall'AI (API ferma, credito finito) valgono le regole.
export function settoreMisto({ forzato, daReparto, ai, regole = null, dalTitolo = null }) {
  if (forzato) return { settore: forzato, metodo: 'regola' };
  // modifica B (22/12 08:00): se il titolo dice chiaramente il mestiere vale più del reparto scritto dall'azienda
  // ("Contabile" nel reparto "Security Services"). Il titolo lo legge il modello, non le regole a parole: su 65 casi
  // discordanti etichettati alla cieca le regole creavano 17 errori nuovi, il modello nessuno. Con confidenza bassa vale il reparto.
  if (daReparto && ai && ai.confidenza !== 'bassa' && ai.settore !== 'Altro' && ai.settore !== daReparto) return { settore: ai.settore, metodo: 'ai-titolo' };
  if (daReparto) return { settore: daReparto, metodo: 'reparto' };
  if (ai && ai.confidenza !== 'bassa') return { settore: ai.settore, metodo: 'ai' };
  // modifica A (22/12 08:00): se il modello è incerto si usa comunque la sua risposta, non "Altro"; resta nella lista da guardare
  if (ai) return { settore: ai.settore, metodo: 'ai-bassa', daGuardare: true };
  // senza la risposta dell'AI (credito finito, tetto della notte raggiunto, API ferma) decidono le regole, ma solo se basta il titolo;
  // i titoli dubbi aspettano fuori dal sito (24/12). Il giro non si ferma mai per questo
  if (dalTitolo && dalTitolo !== 'Altro') return { settore: regole || dalTitolo, metodo: 'regole', daGuardare: true };
  return { settore: regole || 'Altro', metodo: regole ? 'regole' : 'nessuno', daGuardare: true, ...(dalTitolo ? { sospeso: true } : {}) };
}
