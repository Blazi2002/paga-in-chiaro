// Classificazione del settore con un modello AI (sistema misto deciso da Christian il 20/12).
// Ordine nel giro: regole forzate (casi noti) → reparto dichiarato dall'ATS → AI → se la confidenza è bassa, "Altro"
// e lista da guardare a mano. Al modello arrivano SOLO il titolo e le prime 500 battute della descrizione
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
export const SETTORI_AI = ORDINE_SETTORI; // 15 settori + "Altro"

// "Software Engineer (m/f/d) - Milano" e "software engineer m/w/d" sono lo stesso titolo
export function normalizzaTitolo(t) {
  return String(t || '').toLowerCase()
    .replace(/\((?:[mfwdxnb]{1,2}\s*[/|,]\s*)+[mfwdxnb]{1,2}\)|\b(?:[mfwdx]\s*\/\s*){1,3}[mfwdx]\b|\bm\/f\b|\b(?:he|she|they)\/\w+\b/g, ' ')
    .replace(/\([^)]*\)|\[[^\]]*\]/g, ' ')
    .replace(/[^\p{L}\p{N}&+#. ]+/gu, ' ')
    .replace(/\s+/g, ' ').trim();
}

// nessun dato personale verso il modello: via email, telefoni, link e le righe con referenti o contatti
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

export function richiesta(definizioni, voci, modello = MODELLO) {
  return {
    model: modello,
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
export async function classificaGruppo(definizioni, voci, { chiave, fetchFn = fetch, modello = MODELLO } = {}) {
  const r = await fetchFn('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: { 'x-api-key': chiave, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
    body: JSON.stringify(richiesta(definizioni, voci, modello)),
  });
  if (!r.ok) {
    // il corpo dell'errore dice il motivo (modello, parametro): lo teniamo, senza mai stampare la chiave
    const corpo = await r.text().catch(() => '');
    throw Object.assign(new Error(`API ${r.status} ${corpo.slice(0, 300)}`), { status: r.status });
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

// costo in dollari dall'uso di token restituito dall'API
export function costo(uso = {}, modello = MODELLO) {
  const p = PREZZI[modello] || PREZZI[MODELLO];
  return ((uso.input_tokens || 0) * p.in + (uso.output_tokens || 0) * p.out + (uso.cache_read_input_tokens || 0) * p.letto + (uso.cache_creation_input_tokens || 0) * p.scritto) / 1e6;
}

// Il reparto dichiarato dall'ATS vale solo per gli annunci delle aziende: per le agenzie è il reparto di chi seleziona,
// non del lavoro (Tailor&Fox mette un data analyst sotto "Supply Chain") — decisione di Christian del 21/12
export const repartoUtile = (a) => (a.tramite ? null : a.reparto);

// settore finale col sistema misto: forzato → reparto → AI (confidenza alta/media) → Altro (da guardare)
// Se il titolo non è ancora stato classificato dall'AI (API ferma, credito finito) valgono le regole: "Altro" solo per confidenza bassa.
export function settoreMisto({ forzato, daReparto, ai, regole = null }) {
  if (forzato) return { settore: forzato, metodo: 'regola' };
  if (daReparto) return { settore: daReparto, metodo: 'reparto' };
  if (ai && ai.confidenza !== 'bassa') return { settore: ai.settore, metodo: 'ai' };
  if (ai) return { settore: 'Altro', metodo: 'ai-bassa', daGuardare: true };
  if (regole) return { settore: regole, metodo: 'regole', daGuardare: true };
  return { settore: 'Altro', metodo: 'nessuno', daGuardare: true };
}
