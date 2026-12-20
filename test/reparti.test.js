import test from 'node:test';
import assert from 'node:assert/strict';
import { settoreDaReparto } from '../src/reparti.js';

test('reparto ATS → settore solo quando non ci sono dubbi', () => {
  const casi = {
    Finance: 'Finanza e amministrazione', 'Finance / Accounting': 'Finanza e amministrazione', Sales: 'Vendite e business',
    'People & Culture': 'HR, legale e uffici', Legal: 'HR, legale e uffici', 'Customer Success': 'Assistenza clienti',
    'Customer Service / Operations': 'Assistenza clienti', 'Data Science': 'Tech e IT', IT: 'Tech e IT', 'Supply Chain': 'Logistica e magazzino',
    Marketing: 'Marketing e design', 'Research & Development': 'Ingegneria e R&D', Manufacturing: 'Produzione e operai',
    'Food & Beverage': 'Ristorazione e turismo', Stores: 'Negozi e supermercati', Maintenance: 'Tecnici ed edilizia',
  };
  for (const [r, s] of Object.entries(casi)) assert.equal(settoreDaReparto(r), s, r);
  for (const r of ['Engineering', 'Product', 'Operations', 'Retail', 'Design', 'Technology', 'Retail Marketing', 'Sales / Engineering', 'General', '', null]) assert.equal(settoreDaReparto(r), null, String(r));
});
