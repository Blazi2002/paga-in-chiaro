// /quanto-paga/: la pagina ha già i mestieri e gli stipendi scritti dentro; qui si accende la ricerca sugli annunci di oggi
import { decodifica } from './formato.js';
import { initQuantoPaga } from './quanto-paga.js';
fetch('/data/elenco.json').then((r) => r.json()).then(decodifica).then(initQuantoPaga).catch(() => { /* senza rete restano le cifre già scritte */ });
