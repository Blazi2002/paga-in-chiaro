// Lettori delle fonti di annunci. Ogni lettore riceve la voce di
// sources/aziende.json e restituisce annunci "grezzi" in un formato comune:
//
//   { fonte, idEsterno, titolo, azienda, luogo, testo, url, pubblicato,
//     retribuzione?: { da, a, periodo: 'anno'|'mese'|'ora', valuta },
//     remoto?: boolean, ibrido?: boolean }
//
// Usiamo solo pagine e API pubbliche che gli ATS mettono a disposizione
// proprio per mostrare gli annunci altrove. Niente scraping di bacheche.

import { htmlInTesto } from '../src/extract.js';

const UA = 'PagaInChiaro/0.1 (+https://github.com/Blazi2002/paga-in-chiaro)';
const pausa = (ms) => new Promise((r) => setTimeout(r, ms));

async function getJson(url, opzioni = {}) {
  const res = await fetch(url, {
    ...opzioni,
    headers: { 'User-Agent': UA, Accept: 'application/json', ...(opzioni.headers || {}) },
    signal: AbortSignal.timeout(25000),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status} su ${url}`);
  return res.json();
}

function periodoDa(stringa) {
  const s = String(stringa || '').toLowerCase();
  if (/hour|ora/.test(s)) return 'ora';
  if (/month|mese/.test(s)) return 'mese';
  return 'anno';
}

function retribuzione(da, a, periodo, valuta) {
  if (valuta && String(valuta).toUpperCase() !== 'EUR') return null;
  const min = Number(da) || null;
  const max = Number(a) || null;
  if (!min && !max) return null;
  return { da: min ?? max, a: max ?? min, periodo, valuta: 'EUR' };
}

// --- Greenhouse -------------------------------------------------------------
export async function greenhouse(az) {
  const base = az.eu ? 'https://boards-api.eu.greenhouse.io' : 'https://boards-api.greenhouse.io';
  const dati = await getJson(`${base}/v1/boards/${az.slug}/jobs?content=true&pay_transparency=true`);
  return (dati.jobs || []).map((j) => {
    const r = (j.pay_input_ranges || []).find((p) => p.currency_type === 'EUR');
    return {
      fonte: 'greenhouse',
      idEsterno: String(j.id),
      titolo: j.title,
      azienda: az.nome || j.company_name,
      luogo: [j.location?.name, ...(j.offices || []).map((o) => o.location || o.name)].filter(Boolean).join(' | '),
      testo: htmlInTesto(j.content),
      url: j.absolute_url,
      pubblicato: j.first_published || j.updated_at,
      retribuzione: r ? retribuzione(r.min_cents / 100, r.max_cents / 100, 'anno', r.currency_type) : null,
    };
  });
}

// --- Lever ------------------------------------------------------------------
export async function lever(az) {
  const base = az.eu ? 'https://api.eu.lever.co' : 'https://api.lever.co';
  const dati = await getJson(`${base}/v0/postings/${az.slug}?mode=json`);
  return (dati || []).map((j) => {
    const testo = [j.openingPlain, j.descriptionPlain, ...(j.lists || []).map((l) => `${l.text}\n${htmlInTesto(l.content)}`), j.additionalPlain].filter(Boolean).join('\n');
    const s = j.salaryRange;
    return {
      fonte: 'lever',
      idEsterno: j.id,
      titolo: j.text,
      azienda: az.nome,
      luogo: [j.categories?.location, ...(j.categories?.allLocations || []), j.country].filter(Boolean).join(' | '),
      testo,
      url: j.hostedUrl,
      pubblicato: j.createdAt ? new Date(j.createdAt).toISOString() : null,
      retribuzione: s ? retribuzione(s.min, s.max, periodoDa(s.interval), s.currency) : null,
      remoto: j.workplaceType === 'remote',
      ibrido: j.workplaceType === 'hybrid',
    };
  });
}

// --- Ashby ------------------------------------------------------------------
export async function ashby(az) {
  const dati = await getJson(`https://api.ashbyhq.com/posting-api/job-board/${az.slug}?includeCompensation=true`);
  return (dati.jobs || []).filter((j) => j.isListed !== false).map((j) => {
    const c = (j.compensation?.summaryComponents || []).find((x) => x.compensationType === 'Salary');
    const indirizzo = j.address?.postalAddress || {};
    return {
      fonte: 'ashby',
      idEsterno: j.id,
      titolo: j.title,
      azienda: az.nome,
      luogo: [j.location, ...(j.secondaryLocations || []).map((l) => l.location), indirizzo.addressLocality, indirizzo.addressCountry].filter(Boolean).join(' | '),
      testo: j.descriptionPlain || htmlInTesto(j.descriptionHtml),
      url: j.jobUrl,
      pubblicato: j.publishedAt,
      retribuzione: c ? retribuzione(c.minValue, c.maxValue, periodoDa(c.interval), c.currencyCode) : null,
      remoto: j.isRemote === true || j.workplaceType === 'Remote',
      ibrido: j.workplaceType === 'Hybrid',
    };
  });
}

// --- Workable ---------------------------------------------------------------
export async function workable(az, { maxDettagli = 150 } = {}) {
  const elenco = [];
  let token;
  for (let pagina = 0; pagina < 10; pagina++) {
    const corpo = { query: '', location: [], department: [], worktype: [], remote: [] };
    if (token) corpo.token = token;
    const d = await getJson(`https://apply.workable.com/api/v3/accounts/${az.slug}/jobs`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(corpo),
    });
    elenco.push(...(d.results || []));
    token = d.nextPage;
    if (!token) break;
  }
  if (maxDettagli === 0) {
    return elenco.map((j) => ({ fonte: 'workable', idEsterno: j.shortcode, titolo: j.title, azienda: az.nome, luogo: [j.location?.city, j.location?.country, ...(j.locations || []).map((l) => `${l.city || ''} ${l.country || ''}`)].filter(Boolean).join(' | '), testo: '', url: `https://apply.workable.com/${az.slug}/j/${j.shortcode}/` }));
  }
  const out = [];
  for (const j of elenco.slice(0, maxDettagli)) {
    const loc = j.location || {};
    let testo = '';
    try {
      const det = await getJson(`https://apply.workable.com/api/v2/accounts/${az.slug}/jobs/${j.shortcode}`);
      testo = [det.description, det.requirements, det.benefits].map(htmlInTesto).filter(Boolean).join('\n');
    } catch {
      // senza dettaglio l'annuncio resta senza testo e verrà scartato se non ha RAL
    }
    out.push({
      fonte: 'workable',
      idEsterno: j.shortcode,
      titolo: j.title,
      azienda: az.nome,
      luogo: [loc.city, loc.region, loc.country, loc.countryCode, ...(j.locations || []).map((l) => `${l.city || ''} ${l.country || ''}`)].filter(Boolean).join(' | '),
      testo,
      url: `https://apply.workable.com/${az.slug}/j/${j.shortcode}/`,
      pubblicato: j.published,
      remoto: j.remote === true || j.workplace === 'remote',
      ibrido: j.workplace === 'hybrid',
    });
    await pausa(250);
  }
  return out;
}

// --- Recruitee --------------------------------------------------------------
export async function recruitee(az) {
  const dati = await getJson(`https://${az.slug}.recruitee.com/api/offers/`);
  return (dati.offers || []).map((j) => ({
    fonte: 'recruitee',
    idEsterno: String(j.id),
    titolo: j.title,
    azienda: az.nome || j.company_name,
    luogo: [j.location, j.city, j.country, j.country_code].filter(Boolean).join(' | '),
    testo: [htmlInTesto(j.description), htmlInTesto(j.requirements)].filter(Boolean).join('\n'),
    url: j.careers_url,
    pubblicato: j.published_at || j.created_at,
    retribuzione: j.salary ? retribuzione(j.salary.min, j.salary.max, periodoDa(j.salary.period), j.salary.currency) : null,
    remoto: j.remote === true,
    ibrido: j.hybrid === true,
  }));
}

// --- SmartRecruiters --------------------------------------------------------
export async function smartrecruiters(az, { maxDettagli = 60 } = {}) {
  const d = await getJson(`https://api.smartrecruiters.com/v1/companies/${az.slug}/postings?country=it&limit=100`);
  if (maxDettagli === 0) {
    return (d.content || []).map((j) => ({ fonte: 'smartrecruiters', idEsterno: j.id, titolo: j.name, azienda: az.nome, luogo: [j.location?.city, j.location?.country].filter(Boolean).join(' | '), testo: '', url: `https://jobs.smartrecruiters.com/${az.slug}/${j.id}` }));
  }
  const out = [];
  for (const j of (d.content || []).slice(0, maxDettagli)) {
    let testo = '';
    try {
      const det = await getJson(j.ref || `https://api.smartrecruiters.com/v1/companies/${az.slug}/postings/${j.id}`);
      const s = det.jobAd?.sections || {};
      testo = ['jobDescription', 'qualifications', 'additionalInformation'].map((k) => htmlInTesto(s[k]?.text)).filter(Boolean).join('\n');
    } catch {
      // vedi Workable
    }
    out.push({
      fonte: 'smartrecruiters',
      idEsterno: j.id,
      titolo: j.name,
      azienda: az.nome || j.company?.name,
      luogo: [j.location?.city, j.location?.region, j.location?.country].filter(Boolean).join(' | '),
      testo,
      url: `https://jobs.smartrecruiters.com/${az.slug}/${j.id}`,
      pubblicato: j.releasedDate,
      remoto: j.location?.remote === true,
    });
    await pausa(250);
  }
  return out;
}

// --- Adzuna (serve una chiave gratuita: ADZUNA_APP_ID e ADZUNA_APP_KEY) -----
// "ricerche" è una lista di { where?, company?, what?, pagine }. Ci fermiamo a maxChiamate
// per restare nei limiti del piano gratuito.
export async function adzuna({ appId, appKey, ricerche = [{ pagine: 5 }], maxChiamate = 75 }) {
  const out = [];
  let chiamate = 0;
  for (const r of ricerche) {
    for (let p = 1; p <= (r.pagine || 1); p++) {
      if (chiamate >= maxChiamate) return { annunci: out, chiamate };
      const q = new URLSearchParams({ app_id: appId, app_key: appKey, results_per_page: '50', salary_include_unknown: '0', sort_by: 'date', 'content-type': 'application/json' });
      for (const k of ['where', 'company', 'what']) if (r[k]) q.set(k, r[k]);
      chiamate++;
      let d;
      let soloAzienda = null;
      try {
        d = await getJson(`https://api.adzuna.com/v1/api/jobs/it/search/${p}?${q}`);
      } catch (e) {
        // il filtro "company" vuole il nome esatto: se non lo riconosce, cerchiamo il nome come parola
        if (r.company && /HTTP 400/.test(e.message) && chiamate < maxChiamate) {
          q.delete('company');
          q.set('what', r.company);
          chiamate++;
          try {
            d = await getJson(`https://api.adzuna.com/v1/api/jobs/it/search/${p}?${q}`);
            soloAzienda = r.company.toLowerCase().split(/\s+/)[0];
          } catch (e2) {
            console.warn(`  Adzuna ${JSON.stringify(r)} p${p}: ${e2.message}`);
            break;
          }
        } else {
          console.warn(`  Adzuna ${JSON.stringify(r)} p${p}: ${e.message}`);
          break;
        }
      }
      for (const j of d.results || []) {
        if (soloAzienda && !String(j.company?.display_name || '').toLowerCase().includes(soloAzienda)) continue;
        if (String(j.salary_is_predicted) === '1') continue; // solo cifre scritte dall'azienda
        out.push({
          fonte: 'adzuna',
          idEsterno: String(j.id),
          titolo: j.title?.replace(/<[^>]+>/g, ''),
          azienda: j.company?.display_name,
          luogo: `${j.location?.display_name || ''} | ${(j.location?.area || []).join(' | ')} | Italia`,
          testo: htmlInTesto(j.description || ''),
          url: j.redirect_url,
          pubblicato: j.created,
          retribuzione: retribuzione(j.salary_min, j.salary_max, 'anno', 'EUR'),
          daVerificare: true,
        });
      }
      if ((d.results || []).length < 50) break;
      await pausa(2500); // massimo circa 25 chiamate al minuto
    }
  }
  return { annunci: out, chiamate };
}

// Controlla che il link di un annuncio risponda ancora. Torna false solo se
// la pagina dice chiaramente che non esiste più (404 o 410).
export async function linkAperto(url) {
  try {
    const res = await fetch(url, { redirect: 'follow', headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(12000) });
    if (res.status === 404 || res.status === 410) return false;
    if (res.ok) {
      const t = (await res.text()).slice(0, 200000).toLowerCase();
      if (/(annuncio|offerta|posizione) (non è più disponibile|scadut|chius)|job (is )?no longer available|this job has expired|position (has been )?(filled|closed)/.test(t)) return false;
    }
    return true;
  } catch {
    return true; // nel dubbio lo teniamo: un errore di rete non vuol dire chiuso
  }
}

// --- Bacheca pubblica di Workable: tutti gli annunci in Italia di tutte le aziende che usano Workable
export async function workableBacheca({ pagineMax = 200 } = {}) {
  const out = [];
  let token = '';
  for (let p = 0; p < pagineMax; p++) {
    const q = new URLSearchParams({ location: 'Italy' });
    if (token) q.set('pageToken', token);
    const d = await getJson(`https://jobs.workable.com/api/v1/jobs?${q}`);
    for (const j of d.jobs || []) {
      const loc = j.location || {};
      out.push({
        fonte: 'workable',
        idEsterno: j.id,
        titolo: j.title,
        azienda: j.company?.title,
        luogo: [loc.city, loc.subregion, loc.countryName, ...(j.locations || [])].filter(Boolean).join(' | '),
        testo: [j.description, j.requirementsSection, j.benefitsSection].map(htmlInTesto).filter(Boolean).join('\n'),
        url: j.url,
        pubblicato: j.created,
        remoto: j.workplace === 'remote',
        ibrido: j.workplace === 'hybrid',
      });
    }
    token = d.nextPageToken;
    if (!token || !(d.jobs || []).length) break;
    await pausa(300);
  }
  return out;
}

// --- piccoli aiuti per XML/RSS, senza dipendenze
async function getTesto(url) {
  const res = await fetch(url, { headers: { 'User-Agent': UA, Accept: 'application/xml, text/xml, application/rss+xml, */*' }, signal: AbortSignal.timeout(25000) });
  if (!res.ok) throw new Error(`HTTP ${res.status} su ${url}`);
  return res.text();
}
const blocchi = (xml, tag) => [...xml.matchAll(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)</${tag}>`, 'g'))].map((m) => m[1]);
const campo = (xml, tag) => {
  const m = xml.match(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)</${tag}>`));
  return m ? m[1].replace(/^<!\[CDATA\[([\s\S]*)\]\]>$/, '$1').trim() : '';
};

// --- Teamtailor (feed RSS pubblico della pagina carriere)
export async function teamtailor(az) {
  const base = az.url || `https://${az.slug}.teamtailor.com`;
  const xml = await getTesto(`${base.replace(/\/$/, '')}/jobs.rss`);
  return blocchi(xml, 'item').map((it) => {
    const luoghi = [...it.matchAll(/<tt:(?:city|country|name|address)[^>]*>([^<]*)<\/tt:[a-z]+>/g)].map((m) => m[1]);
    return {
      fonte: 'teamtailor',
      idEsterno: campo(it, 'guid') || campo(it, 'link'),
      titolo: htmlInTesto(campo(it, 'title')),
      azienda: az.nome,
      luogo: [...luoghi, campo(it, 'tt:location')].filter(Boolean).join(' | '),
      testo: htmlInTesto(campo(it, 'description')),
      url: campo(it, 'link'),
      pubblicato: campo(it, 'pubDate') ? new Date(campo(it, 'pubDate')).toISOString() : null,
      remoto: /<remoteStatus>fully|remote_status[^>]*>fully/i.test(it),
      ibrido: /<remoteStatus>hybrid|remote_status[^>]*>hybrid/i.test(it),
    };
  });
}

// --- Personio (feed XML pubblico)
export async function personio(az) {
  const dominio = az.dominio || 'de';
  const xml = await getTesto(`https://${az.slug}.jobs.personio.${dominio}/xml?language=it`);
  return blocchi(xml, 'position').map((p) => {
    const id = campo(p, 'id');
    const descr = blocchi(p, 'jobDescription').map((d) => `${campo(d, 'name')}\n${htmlInTesto(campo(d, 'value'))}`).join('\n');
    return {
      fonte: 'personio',
      idEsterno: id,
      titolo: htmlInTesto(campo(p, 'name')),
      azienda: az.nome || htmlInTesto(campo(p, 'subcompany')),
      luogo: [campo(p, 'office'), ...blocchi(p, 'office')].filter(Boolean).join(' | '),
      testo: `${descr}\n${campo(p, 'employmentType')} ${campo(p, 'schedule')}`,
      url: campo(p, 'applyUrl') || `https://${az.slug}.jobs.personio.${dominio}/job/${id}`,
      pubblicato: campo(p, 'createdAt'),
    };
  });
}

// --- Breezy HR (JSON pubblico, con campo stipendio testuale)
export async function breezy(az) {
  const dati = await getJson(`https://${az.slug}.breezy.hr/json`);
  return (dati || []).map((j) => ({
    fonte: 'breezy',
    idEsterno: j.id,
    titolo: j.name,
    azienda: az.nome || j.company?.name,
    luogo: [j.location?.city, j.location?.state?.name, j.location?.country?.name, j.location?.country?.id].filter(Boolean).join(' | '),
    testo: j.salary ? `Retribuzione: ${String(j.salary).replace(/\/\s*year/i, 'lordi all’anno').replace(/\/\s*month/i, 'al mese').replace(/\/\s*hour/i, 'all’ora')}` : '',
    url: j.url,
    pubblicato: j.published_date,
    remoto: j.location?.is_remote === true,
  }));
}

export const LETTORI = { greenhouse, lever, ashby, workable, recruitee, smartrecruiters, teamtailor, personio, breezy };
