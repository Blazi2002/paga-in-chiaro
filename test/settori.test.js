import test from 'node:test';
import assert from 'node:assert/strict';
import { trovaSettore, SETTORI, ORDINE_SETTORI } from '../src/settori.js';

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
