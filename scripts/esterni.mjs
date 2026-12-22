// Cosa carica una pagina da server che non sono il nostro. Un link da cliccare non conta: non parte nessuna richiesta.
// Usato dal test del sito e da controlla-cloudflare.mjs (22/12/2026, regola "nessuna richiesta verso server esterni").
const ESTERNO = /^\s*(?:https?:)?\/\//i;
export function esterniIn(html) {
  const h = String(html); const v = [];
  for (const [tag] of h.matchAll(/<(?:script|img|iframe|source|video|audio|embed|object|link|input|track|use|image)\b[^>]*>/gi)) {
    if (/^<link/i.test(tag) && /\brel=["']?(?:canonical|alternate)\b/i.test(tag)) continue;
    for (const m of tag.matchAll(/\s(?:src|href|data|poster|srcset|xlink:href)=(?:"([^"]*)"|'([^']*)'|([^\s>]+))/gi)) for (const u of (m[1] ?? m[2] ?? m[3]).split(/,\s+/)) if (ESTERNO.test(u)) v.push(u.trim());
  }
  for (const m of h.matchAll(/(?:url\(\s*["']?|@import\s+["'])([^"')\s]+)/gi)) if (ESTERNO.test(m[1])) v.push(m[1]);
  return v;
}
export function politica(html) {
  const m = String(html).match(/<meta http-equiv="Content-Security-Policy" content="([^"]+)">/);
  return m && Object.fromEntries(m[1].split(';').map((x) => x.trim()).filter(Boolean).map((x) => [x.split(' ')[0], x.split(' ').slice(1).join(' ')]));
}
