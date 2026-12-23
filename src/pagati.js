// Stipendi PAGATI: solo statistiche ufficiali, lette sul documento originale il 23/12/2026. Mai mescolate con gli stipendi offerti negli annunci.
const ISTAT = { nome: 'ISTAT, La struttura delle retribuzioni in Italia', anno: 'ottobre 2022, pubblicato a gennaio 2025', link: 'https://www.istat.it/wp-content/uploads/2025/01/REPORT_STRUTTURA_RETRIBUZIONI_2022.pdf' };
const INPS = { nome: 'INPS, Osservatorio sui lavoratori dipendenti privati', anno: '2025, pubblicato il 24 novembre 2026', link: 'https://www.inps.it/it/it/inps-comunica/notizie/dettaglio-news-page.news.2026.11.online-l-osservatorio-sui-lavoratori-del-settore-privato-non-agricolo.html' };
export const PAGATI = [
  { cosa: 'Tutti i dipendenti privati, media', cifra: '25.176 € lordi l’anno', nota: 'Conta anche chi fa part-time o ha lavorato solo una parte dell’anno: in media 247 giornate pagate. Senza operai agricoli e domestici.', fonte: INPS },
  { cosa: 'Tutti i dipendenti, stipendio tipico (mediana)', cifra: '13,35 € lordi l’ora', nota: 'Media 16,4 €. Il 10% che guadagna meno sta sotto 8,8 €, il 10% che guadagna di più supera 26,6 €. Aziende ed enti con almeno 10 dipendenti.', fonte: ISTAT },
  { cosa: 'Dirigenti, media', cifra: '34,5 € l’ora le donne, 49,8 € gli uomini', fonte: ISTAT },
  { cosa: 'Professioni intellettuali e scientifiche, media', cifra: '23,4 € l’ora le donne, 25,5 € gli uomini', fonte: ISTAT },
  { cosa: 'Artigiani e operai specializzati, media', cifra: '10,6 € l’ora le donne, 12,8 € gli uomini', fonte: ISTAT },
  { cosa: 'Professioni non qualificate, media', cifra: '10 € l’ora le donne, 11 € gli uomini', fonte: ISTAT },
  { cosa: 'Tecnici, impiegati, addetti al commercio, conduttori di impianti', cifra: null, nota: 'Nel documento ISTAT ci sono solo in un grafico, senza il numero.', fonte: ISTAT },
];
