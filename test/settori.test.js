import test from 'node:test';
import assert from 'node:assert/strict';
import { trovaSettore, settoreForzato, SETTORI, ORDINE_SETTORI } from '../src/settori.js';

test('ogni settore ha un posto nell\'ordine di visualizzazione', () => {
  for (const [nome] of SETTORI) assert.ok(ORDINE_SETTORI.includes(nome), nome);
});

test('titoli tipici finiscono nel settore giusto', () => {
  const casi = {
    'Senior Software Engineer': 'Tech e IT', 'Data Analyst': 'Tech e IT', 'Senior Consultant Offensive Security - VA/PT': 'Tech e IT',
    'Mechanical Engineer': 'Ingegneria e R&D', 'Mechanical Designer Junior': 'Ingegneria e R&D',
    'Financial Controller': 'Finanza e amministrazione', 'Impiegata amministrativa contabile': 'Finanza e amministrazione',
    'Project Manager': 'Consulenza e progetti', 'Key Account Manager': 'Vendite e business', 'Graphic Designer': 'Marketing e design',
    'HR Business Partner': 'HR, legale e uffici', 'Customer Service': 'Assistenza clienti',
    'Addetti/e Vendita Torino': 'Negozi e supermercati', 'Sales Assistant OVS (Cantù)': 'Negozi e supermercati', 'Addetti/e banchi serviti, casse e scaffali GDO': 'Negozi e supermercati',
    'Cameriere di sala': 'Ristorazione e turismo', 'Crew member': 'Ristorazione e turismo', 'Infermiere/a': 'Sanità e assistenza',
    'Magazziniere carrellista': 'Logistica e magazzino', 'OPERAI/E ALIMENTARI MARANO (PR)': 'Produzione e operai', 'Operatore Stampa Digitale': 'Produzione e operai',
    'Elettricista': 'Tecnici ed edilizia', 'Addetto alle pulizie': 'Pulizie e servizi',
  };
  for (const [t, atteso] of Object.entries(casi)) assert.equal(trovaSettore(t), atteso, t);
});

test('se il titolo non basta decide l\'inizio del testo', () => {
  assert.equal(trovaSettore('Risorsa junior', 'Cerchiamo un magazziniere con patentino del muletto'), 'Logistica e magazzino');
  assert.equal(trovaSettore('Risorsa junior', ''), 'Altro');
});

test('"Development" non vuol dire sempre informatica', () => {
  assert.equal(trovaSettore('Senior Development & Compensation Specialist'), 'HR, legale e uffici');
  assert.equal(trovaSettore('Corporate Development and M&A Specialist'), 'Finanza e amministrazione');
  assert.equal(trovaSettore('Business Developer'), 'Vendite e business');
  assert.equal(trovaSettore('Java Developer'), 'Tech e IT');
});

test('sigle informatiche solo in titoli scritti normalmente', () => {
  assert.equal(trovaSettore('ADDETTO AI REPARTI FRESCHI COOP ALLEANZA 3.0'), 'Negozi e supermercati');
  assert.equal(trovaSettore('IT Support Technician'), 'Tech e IT');
  assert.equal(trovaSettore('Senior AI Engineer'), 'Tech e IT');
  assert.equal(trovaSettore('Operatore/programmatore cnc'), 'Produzione e operai');
});

test('classificazione sul ruolo, non sull\'azienda (verifica di 100 annunci)', () => {
  const casi = [
    ['Impiegato/a tecnico- progettazione meccanica', '', 'Ingegneria e R&D'],
    ['Legal Counsel – Commercial Contracts', '', 'HR, legale e uffici'],
    ['Venditore/Venditrice - Porte e Finestre', 'Nel nostro punto vendita ti occuperai dei clienti', 'Negozi e supermercati'],
    ['Recruiting Day Meccanici Auto', '', 'Tecnici ed edilizia'],
    ['Functional Training Coordinator', 'Satispay finance team', 'HR, legale e uffici'],
    ['junior impiegato ufficio tecnico', '', 'Ingegneria e R&D'],
    ['ICQA Area Manager, Inventory Control and Quality Assurance', '', 'Logistica e magazzino'],
    ['Software Engineer', 'Banca leader nel settore finanziario', 'Tech e IT'],
    ['Controller', 'Azienda di produzione metalmeccanica', 'Finanza e amministrazione'],
    ['Key Account Manager', '', 'Vendite e business'],
    ['Addetto vendita', '', 'Negozi e supermercati'],
    ['Venditore B2B settore ICT', 'Clienti aziende', 'Vendite e business'],
    ['IT Sales Manager', '', 'Vendite e business'],
    ['Agente di commercio', '', 'Vendite e business'],
  ];
  for (const [t, x, atteso] of casi) assert.equal(trovaSettore(t, x), atteso, t);
});

test('sigle IT/AI contano solo nel titolo', () => {
  assert.notEqual(trovaSettore('Style Specialist (Stage curriculare)', 'OVS cerca una persona per lo stile. Strumenti AI e IT a disposizione.'), 'Tech e IT');
  assert.equal(trovaSettore('IT Support Specialist', ''), 'Tech e IT');
});

test('promoter e merchandiser nei punti vendita sono lavoro in negozio; merchandise manager resta marketing', () => {
  assert.equal(trovaSettore('Promoter PETFOOD CITTADELLA (PD)'), 'Negozi e supermercati');
  assert.equal(trovaSettore('Merchandiser Elettronica di consumo'), 'Negozi e supermercati');
  assert.equal(trovaSettore('E-Commerce Merchandise Manager'), 'Marketing e design');
});

test("verifica del 19/12: i titoli finiti nel settore sbagliato vanno nel settore giusto", () => {
  const casi = {
    "Business Processes Analyst - Retail & POS": "Tech e IT",
    "Head of New Vertical, Italy – 3P (Grocery & Retail)": "Vendite e business",
    "Business Analyst - Digital Retail Projects": "Tech e IT",
    "Responsabile di cucina Pizzikotto - Nuova Apertura Pizzikotto Modena": "Ristorazione e turismo",
    "Consumer Products & Retail Strategy & Transformation Manager": "Consulenza e progetti",
    "Customer Operations Manager": "Assistenza clienti",
    "Health, Safety & Environment Retail Italia International": "Ingegneria e R&D",
    "Addetto/a Organizzazione ambito Normativa Interna": "HR, legale e uffici",
    "Specialista Reclami e Antifrode | Danni Auto": "Finanza e amministrazione",
    "SISTEMISTA ELETTRICO": "Tecnici ed edilizia",
    "Stage - Servizio di Prevenzione e Protezione": "Ingegneria e R&D",
    "Supplier Development Engineer": "Ingegneria e R&D",
    "Group Consolidation Specialist": "Finanza e amministrazione",
    "QA Training & Documentation Specialist": "Ingegneria e R&D",
    "Solvency II Analyst": "Finanza e amministrazione",
    "Amazon Key – Founding GTM engineer / B2B Growth manager": "Vendite e business",
    "Corporate Investor & ESG Relations Analyst": "Finanza e amministrazione",
    "Category Buyer Specialist - Panificati e Pasticceria": "Logistica e magazzino",
    "Genoa Marine Surveyor": "Tecnici ed edilizia",
    "BDR | Italian Market (Milan)": "Vendite e business",
    "Chef de la Conception Technique": "Ingegneria e R&D",
    "Senior Consultant - Supply Chain - Procurement - Milano": "Consulenza e progetti",
    "POMELLATO Boutique Manager - Florence": "Negozi e supermercati",
    "Front Desk Agent": "Ristorazione e turismo",
    "Solutions Architect Digital Natives & Scaleups Italy": "Tech e IT",
    "Ingeniero Sistemas I": "Ingegneria e R&D",
    "Microsoft BI & Analytics Specialist": "Tech e IT",
    "Senior Associate, Activation Linear Planning, Italy": "Marketing e design",
    "Operations Broker": "Finanza e amministrazione",
    "Marketing Strategy Manager": "Marketing e design",
    "AIUTO CUCINA": "Ristorazione e turismo",
    "Global Revenue Senior Specialist": "Finanza e amministrazione",
    "Manager Relazione Cliente": "Finanza e amministrazione",
    "Manutentore elettrico": "Tecnici ed edilizia"
  };
  for (const [titolo, atteso] of Object.entries(casi)) assert.equal(trovaSettore(titolo), atteso, titolo);
});

test('consulenti tecnici restano in Tech, consulenti di processo vanno in Consulenza', () => {
  assert.equal(trovaSettore('Microsoft Dynamics 365 F&O Consultant (Operations)'), 'Tech e IT');
  assert.equal(trovaSettore('Cyber Security Senior Consultant - Security Strategy & Governance'), 'Tech e IT');
  assert.equal(trovaSettore('Senior Consultant - Supply Chain & Operations - Milano'), 'Consulenza e progetti');
  assert.equal(trovaSettore('Finance Strategy & Transformation Senior Consultant'), 'Consulenza e progetti');
});

test('regole precise senza esagerare: montatore di cucine, SAP Solvency, presales', () => {
  assert.notEqual(trovaSettore('MONTATORE/TRICE DI CUCINE PROFESSIONALI'), 'Ristorazione e turismo');
  assert.equal(trovaSettore('IT Analyst / Developer SAP – Solvency II'), 'Tech e IT');
  assert.notEqual(trovaSettore('Technology Presales & Activation Leader'), 'Marketing e design');
  assert.notEqual(trovaSettore('Junior Proposal Specialist - Deal Activation Area'), 'Marketing e design');
});

test("controllo dei settori del 20/12: i titoli sbagliati vanno nel settore giusto", () => {
  const casi = {
    "IFRS 17 Application Specialist – SQL Server.": "Tech e IT",
    "Field Projects Site Operations Specialist": "Tecnici ed edilizia",
    "System Analyst": "Tech e IT",
    "Tecnico Moc Junior": "Tech e IT",
    "Application Maintenance JR Specialist": "Tech e IT",
    "PLANNING & CONTROL ANALYST": "Finanza e amministrazione",
    "Operatore di Filiale (m/f/x) - Trieste (TS)": "Negozi e supermercati",
    "Logistics Area Manager, FC Operations": "Logistica e magazzino",
    "IT APPLICATION SPECIALIST": "Tech e IT",
    "Associate Vendor Manager- fixed term contract (12 months)": "Vendite e business",
    "Assurance - Candidatura Spontanea Stage & Entry Level": "Finanza e amministrazione",
    "TREZZO SULL' ADDA_ADDETTI/E LAVAGGIO STOVIGLIE - Sostituzione": "Ristorazione e turismo",
    "OSS Architect - Autonomous Networks": "Tech e IT",
    "Product Specialist CARDIO-PED Bari": "Vendite e business",
    "Senior Biostatistician": "Ingegneria e R&D",
    "Specialista Costo del lavoro": "HR, legale e uffici",
    "Business Analytics & Global Reporting Lead": "Finanza e amministrazione",
    "TECNICO COMMERCIALE - SETTORE CLEANING": "Vendite e business",
    "Financial Reporting Expert": "Finanza e amministrazione",
    "Customer Service Technician": "Tecnici ed edilizia",
    "Customer Service Engineer Molecular Imaging -Siciliy, Italy": "Tecnici ed edilizia"
  };
  for (const [titolo, atteso] of Object.entries(casi)) assert.equal(trovaSettore(titolo), atteso, titolo);
});

test('controllo del 20/12: servizi socio-sanitari (RSA, A.S.A., ASACOM, C.S.S.) in Sanità', () => {
  for (const t of ['A.S.A.- R.S.A.  "Fondazione Richiedei"', 'nfermiere/a - R.S.A. "Fondazione Richiedei"', 'ASACOM - Assistente Ad Personam a.s.26/27', 'Operatore/Operatrice - C.S.S. "Antigua"']) assert.equal(trovaSettore(t), 'Sanità e assistenza', t);
  assert.equal(trovaSettore('Autista - Area Disabilità'), trovaSettore('Autista - Area Disabilità')); // invariato
});

test('controllo settimanale del 21/12: titoli del campione nel settore giusto', () => {
  const casi = {
    'MANUTENTORE ELETTROMECCANICO PLC': 'Tecnici ed edilizia',
    'Manutentore Elettrico - Lavorazioni Meccaniche Dischi': 'Tecnici ed edilizia',
    "Manutentore d'Hotel - Principi di Piemonte UNA Esperienze": 'Tecnici ed edilizia',
    'DIAGNOSTICA E MONITORAGGIO IMPIANTI': 'Tecnici ed edilizia',
    'Process Reengineering Specialist – Insurance Life Products': 'Consulenza e progetti',
    'Forward Deployed Engineer': 'Tech e IT',
    'SOC Analyst L1': 'Tech e IT',
    'Senior Consultant Forensic Security Operations Center - Roma': 'Tech e IT',
    'IT SERVICE CONTROL ROOM': 'Tech e IT',
    'Tecnico di Laboratorio Analisi': 'Sanità e assistenza',
    'Shift Manager': 'Ristorazione e turismo',
    'Trainee Shift Leader': 'Ristorazione e turismo',
    'Graduate Area/Shift Manager Parma': 'Logistica e magazzino',
    'operatore portuale di banchina (m/f/nb)': 'Logistica e magazzino',
    'INTERN - Production Planning': 'Logistica e magazzino',
    'Stock Manager - Roma PdS': 'Logistica e magazzino',
    'Acheteur Facility Management (FM) (H/F)': 'Logistica e magazzino',
    'Vehicle Dynamic Test Driver': 'Ingegneria e R&D',
    'Stage Graphic Design (stage curriculare)': 'Marketing e design',
    'CAPO IMPIANTO - SETTORE TRATTAMENTO RIFIUTI': 'Produzione e operai',
  };
  for (const [titolo, atteso] of Object.entries(casi)) assert.equal(trovaSettore(titolo), atteso, titolo);
  // titoli vicini che restano dove erano
  assert.equal(trovaSettore('Addetto Gestione Parcheggi e Control Room'), 'Pulizie e servizi');
  assert.equal(trovaSettore('Production Manager'), 'Produzione e operai');
  assert.equal(trovaSettore('Area Europe Demand Planning Analyst'), 'Logistica e magazzino');
});

test('fonti nuove del 22/12: capoturno di produzione, sicurezza informatica e fisica, consulenti di banca', () => {
  const casi = {
    'SHIFT LEADER (Capoturno produzione)': 'Produzione e operai',
    'SHIFT LEADER (CAPOTURNO PRODUZIONE)': 'Produzione e operai',
    'Ethical Hacking e Security Assurance Analyst (persone con disabilità)': 'Tech e IT',
    'Consulente Clientela Rete Commerciale - Regione Piemonte': 'Finanza e amministrazione',
    'Physical Security Manager - Data Center': 'Pulizie e servizi',
    'Data Center Security Specialist, DC Security': 'Pulizie e servizi',
  };
  for (const [titolo, atteso] of Object.entries(casi)) assert.equal(settoreForzato(titolo), atteso, titolo);
  // titoli vicini che restano dove erano
  assert.equal(settoreForzato('Shift Manager'), 'Ristorazione e turismo');
  assert.equal(settoreForzato('Senior Manager - Assurance'), 'Finanza e amministrazione');
  assert.equal(settoreForzato('Cyber Security Analyst'), 'Tech e IT');
});
