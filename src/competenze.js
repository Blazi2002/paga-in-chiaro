// Competenze riconosciute negli annunci e nei CV, con i loro nomi in italiano e inglese.
// Le stesse regole si usano per gli annunci (nel giro notturno) e per il CV (nel browser),
// così il confronto è alla pari. Ogni voce: [id, etichetta, alternative].
// Le alternative sono testi semplici; "*" alla fine vuol dire "e qualsiasi finale" (es. "saldat*").

const VOCI = [
  // --- informatica e dati
  ['python', 'Python', ['python']], ['java', 'Java', ['java']], ['javascript', 'JavaScript', ['javascript', 'node.js', 'nodejs', 'ecmascript']],
  ['typescript', 'TypeScript', ['typescript']], ['csharp', 'C#', ['c#', 'c sharp']], ['dotnet', '.NET', ['.net', 'dotnet', 'asp.net']],
  ['cpp', 'C++', ['c++']], ['php', 'PHP', ['php']], ['golang', 'Go', ['golang']], ['kotlin', 'Kotlin', ['kotlin']], ['swift', 'Swift', ['swift']],
  ['ruby', 'Ruby', ['ruby on rails', 'ruby']], ['rust', 'Rust', ['rust']], ['cobol', 'COBOL', ['cobol']], ['abap', 'ABAP', ['abap']],
  ['sql', 'SQL', ['sql', 'mysql', 'postgresql', 'postgres', 'oracle db', 'pl/sql', 't-sql', 'sql server']], ['nosql', 'NoSQL', ['nosql', 'mongodb', 'mongo', 'cassandra', 'redis']],
  ['react', 'React', ['react', 'react.js', 'reactjs', 'next.js', 'nextjs']], ['angular', 'Angular', ['angular']], ['vue', 'Vue', ['vue', 'vue.js', 'vuejs']],
  ['node', 'Node.js', ['node.js', 'nodejs']], ['spring', 'Spring', ['spring boot', 'spring framework']], ['django', 'Django', ['django', 'flask', 'fastapi']],
  ['html', 'HTML e CSS', ['html', 'css', 'html5', 'css3']], ['android', 'Android', ['android']], ['ios', 'iOS', ['ios']],
  ['aws', 'AWS', ['aws', 'amazon web services']], ['azure', 'Azure', ['azure']], ['gcp', 'Google Cloud', ['gcp', 'google cloud']],
  ['docker', 'Docker', ['docker', 'containerizzazion*', 'containerization']], ['kubernetes', 'Kubernetes', ['kubernetes', 'k8s', 'openshift']], ['terraform', 'Terraform', ['terraform', 'ansible']],
  ['cicd', 'CI/CD', ['ci/cd', 'jenkins', 'gitlab ci', 'github actions', 'devops']], ['git', 'Git', ['git', 'github', 'gitlab', 'bitbucket']],
  ['linux', 'Linux', ['linux', 'unix', 'bash', 'shell scripting']], ['windows-server', 'Windows Server', ['windows server', 'active directory', 'vmware', 'virtualizzazion*']],
  ['networking', 'Reti', ['networking', 'reti lan', 'lan/wan', 'tcp/ip', 'cisco', 'ccna', 'routing', 'switching', 'firewall']],
  ['cybersecurity', 'Sicurezza informatica', ['cybersecurity', 'cyber security', 'sicurezza informatica', 'penetration test*', 'siem', 'soc', 'iso 27001', 'vulnerability']],
  ['ml', 'Machine learning', ['machine learning', 'deep learning', 'tensorflow', 'pytorch', 'scikit-learn', 'intelligenza artificiale', 'artificial intelligence', 'llm', 'genai', 'generative ai']],
  ['data-analysis', 'Analisi dati', ['data analysis', 'analisi dei dati', 'analisi dati', 'data analytics', 'pandas', 'statistica', 'statistics']],
  ['powerbi', 'Power BI', ['power bi', 'powerbi']], ['tableau', 'Tableau', ['tableau', 'qlik', 'looker']], ['bigdata', 'Big data', ['big data', 'spark', 'hadoop', 'databricks', 'snowflake', 'data warehouse', 'etl']],
  ['sap', 'SAP', ['sap', 's/4hana', 's4hana', 'sap fi', 'sap mm', 'sap sd']], ['salesforce', 'Salesforce', ['salesforce']], ['dynamics', 'Microsoft Dynamics', ['dynamics 365', 'microsoft dynamics', 'navision']],
  ['servicenow', 'ServiceNow', ['servicenow']], ['agile', 'Agile e Scrum', ['metodologia agile', 'metodologie agili', 'agile methodolog*', 'scrum', 'kanban', 'jira']], ['itil', 'ITIL', ['itil']],
  ['helpdesk', 'Help desk', ['help desk', 'helpdesk', 'service desk', 'supporto tecnico', 'technical support', 'assistenza informatica']],
  ['testing', 'Test del software', ['testing', 'test automation', 'selenium', 'cypress', 'quality assurance', 'qa']], ['api', 'API e microservizi', ['api', 'rest', 'microservic*', 'microservizi']],
  ['plc', 'PLC e automazione', ['plc', 'siemens tia', 'tia portal', 'step 7', 'scada', 'hmi', 'automazione industriale', 'industrial automation']],
  ['embedded', 'Sistemi embedded', ['embedded', 'firmware', 'microcontroll*', 'rtos']],
  // --- progettazione e ingegneria
  ['autocad', 'AutoCAD', ['autocad', 'cad 2d']], ['solidworks', 'SolidWorks', ['solidworks', 'solid works']], ['catia', 'CATIA', ['catia']], ['inventor', 'Inventor', ['inventor', 'creo', 'nx siemens', 'siemens nx']],
  ['revit', 'Revit e BIM', ['revit', 'bim']], ['matlab', 'MATLAB', ['matlab', 'simulink']], ['fem', 'Calcolo strutturale', ['fem', 'fea', 'ansys', 'abaqus', 'calcolo strutturale', 'strutturist*']],
  ['disegno', 'Lettura del disegno tecnico', ['disegno tecnico', 'disegni tecnici', 'lettura del disegno', 'technical drawing*', 'tolleranze', 'gd&t']],
  ['qualita', 'Qualità e ISO 9001', ['iso 9001', 'controllo qualit*', 'quality control', 'quality assurance', 'non conformit*', 'iatf', '8d', 'fmea', 'spc', 'ppap']],
  ['lean', 'Lean e miglioramento continuo', ['lean', 'kaizen', '5s', 'six sigma', 'miglioramento continuo', 'continuous improvement', 'tpm']],
  ['hse', 'Sicurezza sul lavoro', ['hse', 'rspp', 'aspp', 'd.lgs 81', 'dlgs 81', '81/08', 'sicurezza sul lavoro', 'health and safety', 'health & safety', 'iso 45001', 'iso 14001']],
  ['elettronica', 'Elettronica', ['progettazione elettronica', 'elettronica analogica', 'elettronica digitale', 'electronics', 'schede elettroniche', 'pcb', 'perito elettronico']], ['elettrotecnica', 'Impianti elettrici', ['impianti elettrici', 'quadri elettrici', 'cablaggio', 'schemi elettrici', 'elettrotecnic*', 'pes pav', 'pes/pav', 'cei 11-27']],
  ['termoidraulica', 'Impianti termoidraulici', ['termoidraulic*', 'idraulic*', 'impianti termici', 'climatizzazione', 'hvac', 'caldaie', 'frigorist*', 'f-gas', 'fgas']],
  ['meccanica', 'Meccanica', ['meccanica', 'mechanical', 'oleodinamic*', 'pneumatic*']], ['chimica', 'Chimica e laboratorio', ['chimica', 'laboratorio', 'hplc', 'gmp', 'gc-ms', 'analisi chimiche']],
  ['regolatorio', 'Affari regolatori', ['regulatory affairs', 'affari regolatori', 'gxp', 'farmacovigilanza', 'pharmacovigilance']],
  ['projectmgmt', 'Gestione progetti', ['project management', 'gestione progett*', 'pmp', 'prince2', 'project manager']],
  ['edilizia', 'Edilizia e cantiere', ['cantiere', 'edilizia', 'computo metrico', 'computi metrici', 'direzione lavori', 'primus', 'stima lavori']],
  ['topografia', 'Topografia', ['topografia', 'rilievi topografici', 'stazione totale', 'gps topografico']],
  // --- produzione e officina
  ['saldatura', 'Saldatura', ['saldatura', 'saldat*', 'tig', 'mig', 'mag', 'welding', 'elettrodo']], ['cnc', 'Macchine CNC', ['cnc', 'controllo numerico', 'fanuc', 'heidenhain', 'centro di lavoro', 'centri di lavoro']],
  ['tornio', 'Tornio e fresa', ['tornio', 'fresa', 'fresatrice', 'tornitura', 'fresatura', 'rettifica']], ['carpenteria', 'Carpenteria metallica', ['carpenteria', 'lamiera', 'piegatrice', 'taglio laser', 'presse']],
  ['strumenti-misura', 'Strumenti di misura', ['calibro', 'micrometro', 'comparatore', 'strumenti di misura', 'metrologia', 'cmm', 'tridimensionale']],
  ['assemblaggio', 'Assemblaggio', ['assemblaggio', 'montaggio', 'assembly']], ['manutenzione', 'Manutenzione', ['manutenzione', 'maintenance', 'manutentore']],
  ['stampaggio', 'Stampaggio plastica', ['stampaggio', 'presse a iniezione', 'injection molding', 'estrusion*']], ['verniciatura', 'Verniciatura', ['verniciatura', 'verniciat*', 'carrozzeria']],
  ['alimentare', 'Produzione alimentare', ['industria alimentare', 'settore alimentare', 'food production', 'confezionamento alimentar*']],
  // --- logistica e trasporti
  ['muletto', 'Patentino del muletto', ['patentino muletto', 'patentino del muletto', 'patentino carrellista', 'carrellista', 'carrello elevatore', 'carrelli elevatori', 'muletto', 'forklift', 'retrattile', 'mulettista']],
  ['patente-b', 'Patente B', ['patente b', 'automunit*', 'driving licence', "driver's license"]], ['patente-c', 'Patente C/CE', ['patente c', 'patente ce', 'patente c+e', 'patente c/ce']],
  ['cqc', 'CQC', ['cqc', 'carta di qualificazione']], ['adr', 'ADR', ['patentino adr', 'adr']], ['carroponte', 'Carroponte', ['carroponte', 'gru', 'piattaforme aeree', 'ple']],
  ['magazzino', 'Gestione magazzino', ['gestione magazzino', 'gestione del magazzino', 'warehouse', 'inventari*', 'stoccaggio', 'wms', 'carico e scarico', 'carico/scarico', 'ricevimento merci']],
  ['picking', 'Picking', ['picking', 'picker', 'preparazione ordini', 'allestimento ordini', 'terminalino', 'barcode']],
  ['spedizioni', 'Spedizioni e dogane', ['spedizioni', 'doganal*', 'incoterms', 'trasporti internazionali', 'freight forwarding', 'bolle doganali']],
  ['supplychain', 'Supply chain e acquisti', ['supply chain', 'acquisti', 'procurement', 'purchasing', 'approvvigionament*', 'pianificazione della produzione', 'mrp', 'demand planning']],
  // --- amministrazione e finanza
  ['contabilita', 'Contabilità', ['contabilit*', 'accounting', 'prima nota', 'partita doppia', 'registrazioni contabili', 'scritture contabili']],
  ['bilancio', 'Bilancio', ['bilancio', 'bilanci', 'financial statements', 'chiusure contabili', 'consolidato', 'ifrs', 'oic', 'us gaap']],
  ['controllo-gestione', 'Controllo di gestione', ['controllo di gestione', 'controlling', 'budgeting', 'forecast', 'analisi degli scostamenti', 'reporting finanziario', 'financial reporting']],
  ['fiscale', 'Fisco e adempimenti', ['adempimenti fiscali', 'dichiarazioni fiscali', 'liquidazioni iva', 'liquidazione iva', 'f24', 'dichiarativi', 'tax', 'tributar*', 'modello 730', 'redditi']],
  ['paghe', 'Paghe e contributi', ['paghe', 'payroll', 'buste paga', 'cedolini', 'elaborazione paghe', 'adempimenti contributivi']],
  ['fatturazione', 'Fatturazione', ['fatturazione', 'fatture', 'invoicing', 'ciclo attivo', 'ciclo passivo', 'accounts payable', 'accounts receivable', 'gestione crediti', 'recupero crediti']],
  ['tesoreria', 'Tesoreria', ['tesoreria', 'treasury', 'cash management', 'riconciliazioni bancarie']], ['audit', 'Revisione e audit', ['audit', 'revisione contabile', 'internal audit', 'revisore']],
  ['finanza', 'Finanza e investimenti', ['corporate finance', 'm&a', 'valutazioni d\'azienda', 'financial modeling', 'modelli finanziari', 'investment', 'asset management', 'private equity']],
  ['banca', 'Banca e credito', ['settore bancario', 'operatività bancaria', 'istruttoria fidi', 'mutui', 'fidi', 'antiriciclaggio', 'aml', 'kyc', 'sportello bancario']], ['assicurazioni', 'Assicurazioni', ['assicurativ*', 'polizze', 'sinistri', 'insurance', 'ivass']],
  ['compliance', 'Compliance e rischi', ['compliance', 'risk management', 'gestione dei rischi', 'gestione del rischio', '231/01', 'modello 231']],
  ['gestionali', 'Gestionali aziendali', ['zucchetti', 'teamsystem', 'team system', 'gestionali aziendali', 'gestionale aziendale', 'erp', 'as400', 'as/400']],
  // --- vendite, marketing, clienti
  ['vendita-b2b', 'Vendita B2B', ['b2b', 'vendita a aziende', 'key account', 'business development', 'sviluppo commerciale', 'portafoglio clienti', 'gestione clienti']],
  ['vendita-b2c', 'Vendita al pubblico', ['b2c', 'vendita al dettaglio', 'vendita assistita', 'retail', 'punto vendita', 'negozio', 'customer experience']],
  ['negoziazione', 'Trattativa commerciale', ['negoziazione', 'trattativa', 'trattative', 'negotiation', 'chiusura contratti', 'offerte commerciali', 'preventivi']],
  ['crm', 'CRM', ['crm', 'hubspot', 'zoho']], ['seo', 'SEO e SEM', ['seo', 'sem', 'google ads', 'search engine']], ['social', 'Social media', ['social media', 'instagram', 'facebook ads', 'meta ads', 'tiktok', 'linkedin ads', 'community management']],
  ['contenuti', 'Contenuti e copywriting', ['copywriting', 'copywriter', 'content marketing', 'content creation', 'storytelling']], ['ecommerce', 'E-commerce', ['e-commerce', 'ecommerce', 'shopify', 'woocommerce', 'magento', 'marketplace', 'amazon seller']],
  ['grafica', 'Grafica', ['photoshop', 'illustrator', 'indesign', 'adobe creative', 'canva', 'grafica']], ['figma', 'Figma e UX/UI', ['figma', 'sketch', 'adobe xd', 'ux', 'ui', 'user experience', 'user interface']],
  ['video', 'Video', ['premiere', 'after effects', 'final cut', 'montaggio video', 'video editing', 'davinci']],
  ['analytics', 'Web analytics', ['google analytics', 'ga4', 'analytics', 'tag manager']], ['customer-service', 'Assistenza clienti', ['customer service', 'customer care', 'assistenza clienti', 'servizio clienti', 'call center', 'contact center', 'help desk clienti', 'telemarketing', 'teleselling']],
  ['cassa', 'Cassa', ['cassa', 'cassiere', 'cassiera', 'registratore di cassa', 'pos', 'chiusura cassa']], ['visual', 'Visual merchandising', ['visual merchandising', 'allestimento vetrine', 'vetrinistica', 'esposizione merce']],
  // --- persone, legale, ufficio
  ['selezione', 'Ricerca e selezione', ['ricerca e selezione', 'selezione del personale', 'recruiting', 'recruitment', 'talent acquisition', 'colloqui']],
  ['hr-admin', 'Amministrazione del personale', ['amministrazione del personale', 'gestione del personale', 'hr administration', 'rilevazione presenze']],
  ['formazione', 'Formazione e docenza', ['docenza', 'docente', 'formatore', 'formatrice', 'e-learning', 'progettazione formativa']], ['legale', 'Diritto e contratti', ['contrattualistica', 'diritto commerciale', 'diritto del lavoro', 'legal counsel', 'contenzioso', 'giurisprudenza', 'diritto societario', 'avvocato']],
  ['gare', 'Gare d\'appalto', ['gare d\'appalto', 'gare pubbliche', 'appalti', 'tender', 'bandi']],
  ['office', 'Pacchetto Office', ['pacchetto office', 'microsoft office', 'ms office', 'office 365', 'microsoft word', 'powerpoint', 'outlook', 'suite office']],
  ['excel', 'Excel', ['excel', 'fogli di calcolo', 'spreadsheet', 'pivot', 'vba', 'cerca.vert', 'vlookup']],
  ['segreteria', 'Segreteria', ['segreteria', 'agenda', 'centralino', 'accoglienza', 'front office', 'back office', 'data entry', 'archiviazione', 'protocollo']],
  // --- sanità e assistenza
  ['oss', 'Qualifica OSS', ['oss', 'operatore socio sanitario', 'operatrice socio sanitaria', 'qualifica oss', 'asa', 'ausiliario socio assistenziale']],
  ['infermieristica', 'Laurea in infermieristica', ['infermieristic*', 'iscrizione opi', 'opi', 'albo infermieri', 'infermiere', 'infermiera']],
  ['bls', 'BLS e primo soccorso', ['bls', 'blsd', 'primo soccorso', 'first aid', 'rianimazione']], ['farmacia', 'Farmacia', ['farmacia', 'farmacista', 'farmaco', 'farmaci', 'dispensazione']],
  ['fisioterapia', 'Fisioterapia e riabilitazione', ['fisioterapi*', 'riabilitazione', 'logopedi*', 'terapia occupazionale']], ['educazione', 'Educazione e infanzia', ['educatore', 'educatrice', 'scienze dell\'educazione', 'asilo nido', 'prima infanzia', 'servizi educativi']],
  ['anziani', 'Assistenza anziani', ['rsa', 'anziani', 'non autosufficient*', 'assistenza domiciliare', 'badante']],
  // --- ristorazione, turismo, servizi
  ['haccp', 'HACCP', ['haccp', 'igiene alimentare', 'attestato alimentarista', 'sab']], ['cucina', 'Cucina', ['cucina', 'cuoco', 'cuoca', 'chef', 'linea di cucina', 'preparazioni', 'pasticceria', 'pizzeria', 'pizzaiolo']],
  ['sala', 'Servizio in sala', ['servizio in sala', 'cameriere', 'cameriera', 'sala', 'banqueting', 'mise en place', 'sommelier']], ['bar', 'Bar e caffetteria', ['barista', 'caffetteria', 'bar', 'cocktail', 'mixology', 'bartender']],
  ['ricevimento', 'Ricevimento e accoglienza hotel', ['reception', 'receptionist', 'ricevimento', 'check-in', 'check in', 'booking', 'opera pms', 'pms']],
  ['pulizie', 'Pulizie', ['pulizie', 'pulizia', 'sanificazione', 'igienizzazione', 'housekeeping', 'cleaning']], ['vigilanza', 'Vigilanza e sicurezza', ['vigilanza', 'portierato', 'guardia giurata', 'servizi fiduciari', 'addetto antincendio', 'rischio incendio elevato']],
  // --- lingue
  ['inglese', 'Inglese', ['inglese', 'english', 'lingua inglese', 'toefl', 'ielts', 'cambridge', 'fce', 'cae']], ['francese', 'Francese', ['francese', 'french', 'delf', 'dalf']],
  ['tedesco', 'Tedesco', ['tedesco', 'german', 'deutsch', 'goethe']], ['spagnolo', 'Spagnolo', ['spagnolo', 'spanish', 'español', 'dele']], ['cinese', 'Cinese', ['cinese', 'chinese', 'mandarino', 'mandarin']],
  ['arabo', 'Arabo', ['lingua araba', 'arabo', 'arabic']], ['russo', 'Russo', ['lingua russa', 'russian']], ['portoghese', 'Portoghese', ['portoghese', 'portuguese']],
];

const escRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
function regola(alt) {
  const parti = alt.map((a) => (a.endsWith("*") ? `${escRe(a.slice(0, -1))}[a-zà-ù]*` : escRe(a)));
  // confini "morbidi": niente lettera o cifra prima e dopo (funziona anche con c++, .net, c#)
  return new RegExp(`(?<![a-z0-9à-ù])(?:${parti.join('|')})(?![a-z0-9à-ù+#])`, 'i');
}
export const COMPETENZE = VOCI.map(([id, nome, alt]) => ({ id, nome, re: regola(alt) }));
const PER_ID = Object.fromEntries(COMPETENZE.map((c) => [c.id, c]));
export const nomeCompetenza = (id) => PER_ID[id]?.nome || id;

// Parole che in un testo lungo dicono poco (es. "sala riunioni", "banca ore", "cassa integrazione"):
// negli annunci valgono solo se sono nel titolo, nei CV non valgono.
const AMBIGUE = new Set(['sala', 'bar', 'cassa', 'agenda', 'ui', 'ux', 'qa', 'soc', 'pos', 'opi', 'asa', 'mag', 'tig', 'mig', 'gru', 'ple', 'rest', 'api', 'laboratorio', 'acquisti', 'retail', 'negozio', 'punto vendita', 'meccanica', 'cucina', 'preparazioni', 'accoglienza', 'protocollo', 'archiviazione', 'contributi', 'montaggio', 'manutenzione', 'tax', 'erp', 'git', 'swift', 'rust', 'react', 'analytics', 'barcode', 'gestione clienti', 'b2c', 'b2b', 'export', 'security', 'training', 'reception']);
const STRETTE = Object.fromEntries(VOCI.map(([id, , alt]) => {
  const forti = alt.filter((a) => !AMBIGUE.has(a.replace('*', '')));
  return [id, forti.length ? regola(forti) : null];
}));

// Competenze di un testo. Negli annunci passa anche il titolo: le parole ambigue contano solo lì.
// "falsi amici": frasi che contengono la parola di una competenza ma parlano d'altro
const FALSI_AMICI = [
  /pulizia (?:dei |del |delle )?(?:dat\w*|codice|database)|data cleaning/g, // non sono pulizie
  /inventari\w* (?:dei |degli |delle )?(?:dati|asset|applicativ\w*|sistemi|processi)/g, // non è magazzino
  /rettific\w* (?:contabil\w*|di bilancio|di fine anno|di valore|fiscal\w*)|scritture di rettifica/g, // non è il tornio
  // Mai dagli indirizzi, dal codice della pagina o dalla firma del nostro stesso robot (Christian, 23/12): "php" veniva da view-job.php
  // (186 annunci su 192, OVS e Ducati), "git" dal nostro User-Agent scritto nella pagina (OVS 160), "javascript" dagli avvisi per i
  // lettori di schermo (Humanitas, Chiesi), "html" dal codice (Esselunga), i "job segment" sono etichette automatiche (EssilorLuxottica)
  /(?:https?:\/\/|www\.)[^\s'"<>)]+/g, /\b[\w.-]+\.(?:php|html?|aspx?|jsp|js|css)\b(?:\?[^\s'"]*)?/g, /pagainchiarobot\S*[^\n]{0,160}/g,
  /(?:please )?(?:enable|abilita(?:re)?|attiva(?:re)?|requires?|richiede) javascript[^.\n]{0,80}|javascript (?:is |è )?(?:disabled|disattivat\w*|required)/g,
  /\.(?:html|css)\(/g, /job segment:[^\n]*/g, /\$\([^\n]*/g, /'[a-z_]+': '[^']*'/g,
  // il beneficio e l'annuncio stesso: assicurazione sanitaria, colloqui di feedback, corsi per i dipendenti, "embedded sustainability"
  /(?:health|medical|life|dental|private|accident|travel)[- ](?:\w+ )?insurance|insurance (?:coverage|benefit)|(?:polizz\w|copertur\w|assicurazion\w) (?:sanitari\w|assicurativ\w|vita|infortuni|medic\w|integrativ\w)/g,
  /colloqui (?:di feedback|individuali|conoscitiv\w)|recruit(?:ing|ment) process[^.\n]*|(?:corsi|percorsi|piattaforma|accesso)[^.\n]{0,60}e-learning|embedded (?!systems?|software|firmware|linux|developer|engineer|c\b)/g,
  /[^.\n]*(?:aut\.?\s*min\.?|autorizzazione ministeriale|agenzia per il lavoro|iscritta all'albo)[^.\n]*/g, // firma delle agenzie
];
// La presentazione dell'azienda si ripete uguale in annunci di mestieri diversi e non dice che cosa sa fare chi cerca lavoro
// ("ci occupiamo di consulenza legale, tributaria…": EY; "leading e-commerce platforms": EssilorLuxottica).
const pezzi = (t) => String(t || '').split(/[.\n;•!?]+|\s[-–]\s/).map((x) => x.replace(/\s+/g, ' ').trim()).filter((x) => x.length >= 12);
const chiavePezzo = (x) => x.toLowerCase().replace(/[^a-zà-ù]+/g, '');
const titoloBase = (t) => String(t || '').toLowerCase().split(/\s[-–|]\s|[|(]/)[0].replace(/[^a-zà-ù]+/g, ' ').trim();
export function frasiRicorrenti(annunci) {
  const titoli = new Set(); const per = new Map();
  for (const { titolo, testo } of annunci) { const b = titoloBase(titolo); titoli.add(b); for (const k of new Set(pezzi(testo).map(chiavePezzo))) { if (!per.has(k)) per.set(k, new Set()); per.get(k).add(b); } }
  const minimo = Math.max(4, Math.ceil(titoli.size * 0.25));
  return new Set([...per].filter(([, t]) => t.size >= minimo).map(([k]) => k));
}
export const senzaFrasi = (testo, ricorrenti) => (ricorrenti.size ? pezzi(testo).filter((x) => !ricorrenti.has(chiavePezzo(x))).join('.\n') : testo);

export function trovaCompetenze(testo, { titolo = '' } = {}) {
  let t = String(testo || '').toLowerCase();
  for (const re of FALSI_AMICI) t = t.replace(re, ' ');
  const ti = String(titolo || '').toLowerCase();
  const trovate = [];
  for (const c of COMPETENZE) {
    const stretta = STRETTE[c.id];
    if ((stretta && stretta.test(t)) || (ti && c.re.test(ti))) trovate.push(c.id);
  }
  return trovate;
}

// Livello richiesto dall'annuncio, dal titolo prima di tutto
export function livelloRichiesto(titolo = '', testo = '') {
  const t = String(titolo);
  if (/\b(stage|stagista|tirocin|internship|intern|curricular|apprendist)/i.test(t)) return 'stage';
  if (/\b(chief|ceo|cto|cfo|coo|direttor|director|head of|general manager|vp\b|vice president)/i.test(t)) return 'dirigente';
  if (/\b(senior|sr\.?|lead|principal|esperto|esperta|expert|capo|responsabile|manager)\b/i.test(t)) return 'senior';
  if (/\b(junior|jr\.?|neolaureat|neodiplomat|entry[- ]level|graduate|primo impiego|prima esperienza|anche senza esperienza)\b/i.test(t)) return 'junior';
  const x = String(testo).slice(0, 4000);
  if (/\b(neolaureat|neodiplomat|anche senza esperienza|prima esperienza|entry[- ]level|non è richiesta esperienza|no experience required)\b/i.test(x)) return 'junior';
  return null;
}

// Anni di esperienza minimi chiesti ("almeno 3 anni", "3+ anni", "minimum 5 years", "2-3 anni di esperienza")
export function anniRichiesti(testo = '') {
  const t = String(testo).toLowerCase().replace(/\s+/g, ' ');
  const parole = { un: 1, uno: 1, due: 2, tre: 3, quattro: 4, cinque: 5, sei: 6, sette: 7, otto: 8, dieci: 10, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, ten: 10 };
  const num = '(\\d{1,2}|un|uno|due|tre|quattro|cinque|sei|sette|otto|dieci|one|two|three|four|five|six|seven|eight|ten)';
  const re = new RegExp(`(?:almeno|minimo|minima|min\\.?|at least|minimum|oltre|più di|over)?\\s*${num}\\s*(?:\\+|-\\s*\\d{1,2}|o più|or more)?\\s*(?:anni|anno|years?|yrs)\\b[^.\\n]{0,40}?(?:esperienza|experience|nel ruolo|nella mansione|nel settore|in a similar)`, 'i');
  const m = t.match(re);
  if (!m) return null;
  const n = Number(m[1]) || parole[m[1]];
  return n && n <= 25 ? n : null;
}

// Titolo di studio chiesto
export function studioRichiesto(testo = '') {
  const t = String(testo).toLowerCase();
  if (/\b(laurea|laureat[oaie]|degree|bachelor|master'?s|msc|bsc|phd|dottorato)\b/.test(t) && !/\b(laurea|degree) (?:non (?:è )?(?:richiesta|necessaria)|not required)/.test(t)) return 'laurea';
  if (/\b(diploma|diplomat[oaie]|maturità|high school)\b/.test(t)) return 'diploma';
  return null;
}
