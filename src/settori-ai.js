// Classificazione del settore con un modello AI (sistema misto deciso da Christian il 20/12).
// Ordine nel giro: regole forzate (casi noti) → reparto dichiarato dall'ATS → AI → se la confidenza è bassa, "Altro"
// e lista da guardare a mano. Al modello arrivano SOLO il titolo e le prime 500 battute della descrizione
// dell'annuncio, ripulite da email, telefoni, indirizzi web e nomi di referenti: nessun dato personale.
// La chiave sta solo nei secret di GitHub (ANTHROPIC_API_KEY). Ogni titolo normalizzato si classifica una volta (cache).

import { ORDINE_SETTORI } from './settori.js';

export const MODELLO = 'claude-haiku-5-5';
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

export function richiesta(definizioni, voci) {
  return {
    model: MODELLO,
    max_tokens: 60 + 40 * voci.length,
    system: [{ type: 'text', text: istruzioni(definizioni), cache_control: { type: 'ephemeral' } }],
    tools: [STRUMENTO],
    tool_choice: { type: 'tool', name: 'classifica' },
    messages: [{ role: 'user', content: voci.map((v, i) => `${i + 1}. Titolo: ${v.titolo}\nDescrizione: ${v.descrizione || '(non disponibile)'}`).join('\n\n') }],
  };
}

// Una chiamata per un gruppo di annunci (20-25): ritorna [{ settore, confidenza }] nello stesso ordine, e l'uso di token.
export async function classificaGruppo(definizioni, voci, { chiave, fetchFn = fetch } = {}) {
  const r = await fetchFn('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: { 'x-api-key': chiave, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
    body: JSON.stringify(richiesta(definizioni, voci)),
  });
  if (!r.ok) throw Object.assign(new Error(`API ${r.status}`), { status: r.status });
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

// costo in dollari (Haiku 5.5, prompt sotto i 100.000 token: 0,10 $/MTok in ingresso, 0,50 $ in uscita, cache 0,01 $ letta, 0,125 $ scritta)
export function costo(uso = {}) {
  return ((uso.input_tokens || 0) * 0.10 + (uso.output_tokens || 0) * 0.50 + (uso.cache_read_input_tokens || 0) * 0.01 + (uso.cache_creation_input_tokens || 0) * 0.125) / 1e6;
}

// settore finale col sistema misto: forzato → reparto → AI (confidenza alta/media) → Altro (da guardare)
export function settoreMisto({ forzato, daReparto, ai }) {
  if (forzato) return { settore: forzato, metodo: 'regola' };
  if (daReparto) return { settore: daReparto, metodo: 'reparto' };
  if (ai && ai.confidenza !== 'bassa') return { settore: ai.settore, metodo: 'ai' };
  return { settore: 'Altro', metodo: ai ? 'ai-bassa' : 'nessuno', daGuardare: true };
}
