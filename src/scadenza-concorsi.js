// Scadenza dei concorsi: la usano il giro della notte e il sito, così un concorso scaduto esce da solo.
// "adesso" è l'ora di Roma come "AAAA-MM-GG HH:MM"; senza ora il bando vale fino alla fine del giorno.
export const concorsoScaduto = (scade, ora, adesso) => Boolean(scade) && `${scade} ${ora || '23:59'}` < adesso;
export const adessoRoma = (d = new Date()) => d.toLocaleString('sv-SE', { timeZone: 'Europe/Rome' }).slice(0, 16);
