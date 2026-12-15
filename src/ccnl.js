// Tabelle dei minimi contrattuali usate per il confronto.
//
// ATTENZIONE: sono valori presi da fonti secondarie pubbliche (siti di settore
// che riportano le tabelle dei sindacati e delle associazioni datoriali).
// Prima del lancio pubblico vanno verificati sul testo ufficiale del CCNL
// (Archivio nazionale dei contratti del CNEL). Ogni contratto riporta le sue
// fonti e la data da cui i minimi valgono.
//
// "mensile" = minimo lordo mensile complessivo per un tempo pieno
// (paga base + contingenza ed elementi fissi, dove previsti).
// Dove due fonti differiscono usiamo la cifra più bassa: così il controllo
// segnala "sotto il minimo" solo quando lo è davvero.

export const CCNL = {
  commercio: {
    id: 'commercio',
    nome: 'CCNL Terziario, Distribuzione e Servizi (Confcommercio)',
    nomeBreve: 'Commercio / Terziario',
    validoDal: '2026-11-01',
    mensilita: 14,
    oreSettimanali: 40,
    divisoreOrario: 168,
    livelli: {
      Q: 3044.98,
      I: 2558.8,
      II: 2280.93,
      III: 2022.31,
      IV: 1816.68,
      V: 1689.63,
      VI: 1568.09,
      VII: 1420.2,
    },
    note: [
      'Le tabelle Confesercenti e di altri contratti del commercio possono differire.',
      'Una fonte riporta 2,07 € in più al mese per ogni livello: usiamo la cifra più bassa.',
    ],
    fonti: [
      'https://www.contratticcnl.it/commercio/tabelle-retributive/',
      'https://www.pmi.it/economia/lavoro/437478/stipendio-ccnl-commercio-tabelle-per-livello-e-aumenti.html',
    ],
  },
  metalmeccanico: {
    id: 'metalmeccanico',
    nome: 'CCNL Metalmeccanica Industria (Federmeccanica-Assistal)',
    nomeBreve: 'Metalmeccanico industria',
    validoDal: '2026-06-01',
    mensilita: 13,
    oreSettimanali: 40,
    divisoreOrario: 173,
    livelli: {
      D1: 1784.94,
      D2: 1979.37,
      C1: 2022.12,
      C2: 2064.88,
      C3: 2211.43,
      B1: 2370.33,
      B2: 2542.98,
      B3: 2838.99,
      A1: 2907.01,
    },
    note: [
      'Minimi conglobati (la contingenza è già inclusa).',
      'Artigianato e piccola industria (Confapi, Unionmeccanica) hanno contratti diversi.',
    ],
    fonti: [
      'https://www.geps.it/ccnl-metalmeccanica-industria-dal-1-giugno-2026-aggiornati-minimi-reperibilita-e-trasferta-14397/',
      'https://www.bustaia.it/guida-ccnl/metalmeccanici',
    ],
  },
};

// Contratti che sappiamo riconoscere per nome ma di cui non abbiamo ancora
// le tabelle. L'ordine conta: i più specifici prima.
export const CCNL_SENZA_TABELLA = [
  { nome: 'Metalmeccanico artigianato', re: /metalmeccanic\w*[^.\n]{0,30}artigian|artigian\w*[^.\n]{0,30}metalmeccanic/i },
  { nome: 'Metalmeccanico piccola e media industria (Confapi/Unionmeccanica)', re: /metalmeccanic\w*[^.\n]{0,40}(confapi|unionmeccanica|piccola)|(confapi|unionmeccanica)[^.\n]{0,40}metalmeccanic/i },
  { nome: 'Commercio (Confesercenti)', re: /confesercenti/i },
  { nome: 'Turismo', re: /ccnl[^.\n]{0,25}turismo|turismo[^.\n]{0,15}ccnl/i },
  { nome: 'Pubblici esercizi', re: /pubblici esercizi/i },
  { nome: 'Telecomunicazioni', re: /ccnl[^.\n]{0,25}telecomunicazion|telecomunicazioni[^.\n]{0,10}ccnl/i },
  { nome: 'Edilizia', re: /ccnl[^.\n]{0,25}edil|edilizia[^.\n]{0,10}ccnl/i },
  { nome: 'Chimico-farmaceutico', re: /ccnl[^.\n]{0,25}chimic/i },
  { nome: 'Alimentare', re: /ccnl[^.\n]{0,25}aliment/i },
  { nome: 'Tessile', re: /ccnl[^.\n]{0,25}tessil/i },
  { nome: 'Logistica, trasporto merci e spedizione', re: /ccnl[^.\n]{0,25}(logistic|trasport|spedizion)/i },
  { nome: 'Multiservizi', re: /multiservizi/i },
  { nome: 'Sanità privata', re: /ccnl[^.\n]{0,25}(sanit|aiop|rsa)/i },
  { nome: 'Studi professionali', re: /studi professionali/i },
  { nome: 'Panificazione', re: /ccnl[^.\n]{0,25}panific/i },
  { nome: 'Cooperative sociali', re: /cooperative sociali/i },
  { nome: 'Gomma e plastica', re: /ccnl[^.\n]{0,25}(gomma|plastic)/i },
  { nome: 'Credito (bancari)', re: /ccnl[^.\n]{0,25}(credito|bancari|abi\b)/i },
  { nome: 'Assicurazioni', re: /ccnl[^.\n]{0,25}assicura/i },
  { nome: 'Energia e petrolio', re: /ccnl[^.\n]{0,25}(energia|petrol|elettric)/i },
  { nome: 'Legno e arredo', re: /ccnl[^.\n]{0,25}legno/i },
  { nome: 'Vigilanza privata', re: /ccnl[^.\n]{0,25}vigilanza/i },
];
