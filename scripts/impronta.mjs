// Impronta di un nome per src/gruppo-escluso.js (il nome non si scrive nel repository). Uso: node scripts/impronta.mjs "<nome>"
import { impronta, parole } from '../src/gruppo-escluso.js';
for (const n of process.argv.slice(2)) console.log(impronta(parole(n).join('')));
