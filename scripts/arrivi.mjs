// Indirizzi brevi per canale (Christian, 22/12/2026, 21:25): /da/reddit, /da/linkedin… da sources/arrivi.json.
// Ogni pagina ha titolo, descrizione e immagine della home (presi da index.html, così restano uguali), canonical verso la home e
// rinvio immediato senza JavaScript. Sta nel file da/<nome>.html: GitHub Pages e Cloudflare Pages lo servono su /da/<nome>.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';

export function canali(f = 'sources/arrivi.json') {
  const l = JSON.parse(readFileSync(f, 'utf8')).canali;
  for (const c of l) if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(c)) throw new Error(`sources/arrivi.json: "${c}" non va bene, solo minuscole, numeri e trattini`);
  if (new Set(l).size !== l.length) throw new Error('sources/arrivi.json: un nome è ripetuto');
  return l;
}
export function paginaArrivo(home) {
  const testa = [...home.matchAll(/<title>[^<]*<\/title>|<meta (?:name="(?:description|twitter:card)"|property="og:[a-z:_]+"|http-equiv="Content-Security-Policy")[^>]*>|<link rel="(?:canonical|icon|apple-touch-icon)"[^>]*>/g)].map((m) => m[0].replace(/href="(?!https?:|\/)/, 'href="/'));
  return `<!doctype html>
<html lang="it">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="refresh" content="0; url=/">
${testa.join('\n')}
</head>
<body>
<p><a href="/">Vai a Paga in chiaro</a></p>
</body>
</html>
`;
}
export function scriviArrivi(dest, home = readFileSync('index.html', 'utf8'), lista = canali()) {
  mkdirSync(join(dest, 'da'), { recursive: true });
  for (const c of lista) writeFileSync(join(dest, 'da', `${c}.html`), paginaArrivo(home));
  return lista.length;
}
