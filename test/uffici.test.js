// "HR, legale e uffici" in tre voci e tetto alle agenzie del 20% per HR e Legale (23/12, 12:55)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { voceUffici, forzaUffici, HR, LEGALE, UFFICI, VECCHIO } from '../src/uffici.js';
import { ORDINE_SETTORI, SETTORI, trovaSettore, settoreForzato } from '../src/settori.js';
import { settoreDefinitivo } from '../scripts/settore-definitivo.mjs';
import { applicaTettoConTotale, quotaDi } from '../scripts/tetto.mjs';
const regole = JSON.parse(readFileSync('sources/regole.json', 'utf8')); const F = 'Finanza e amministrazione';

test('ogni mestiere nella sua voce (annunci veri del 23/12)', () => {
  const casi = { [HR]: ['Italy Payroll Specialist', 'HR Business Partner - Nord Ovest Italia', 'Total Rewards & Mobility Policies Expert', 'Director, Organization Design & Development', 'Senior Professional Incentive Systems', 'CONSULENTE DEL LAVORO', 'Stage Employer Branding (m/f/x)', 'Specialista Amministrazione del Personale', 'Learning & Development Manager'],
    [LEGALE]: ['Senior Legal Counsel - Milan', 'Paralegal - Milano', 'Data Protection Intern', 'Compliance Specialist', 'Addetto/a alla Segreteria Societaria - Milano', 'Specialista in conformità commerciale', 'Intellectual Property Counsel', 'Experienced – Ethics & Compliance Specialist Life Sciences'],
    [UFFICI]: ['Receptionist Tax&Legal (part-time) - Varese', 'Executive Assistant', 'Facility Manager', 'Addetto/a Data Entry - Comando di Polizia Locale', 'Back Office Specialist - Vimercate', 'Addetto Hospitality - Milano'] };
  for (const [voce, l] of Object.entries(casi)) for (const t of l) assert.equal(voceUffici(t), voce, t);
});

test('compliance contabile o fiscale va in Finanza, quella tecnica resta tecnica', () => {
  for (const t of ['International and Compliance Tax Manager', 'Senior Accountant - Accounting Compliance & Reporting | Milano', 'JUNIOR CONSULTANT – Accounting & Compliance', 'Technical Accounting & Compliance Expert']) { assert.equal(settoreForzato(t), F, t); assert.equal(trovaSettore(t), F, t); }
  for (const t of ['Compliance Officer', 'AML Specialist - Idealista Mediazione Creditizia', 'Contract Manager', 'Giurista d\'impresa', 'Privacy Specialist']) assert.equal(settoreForzato(t), LEGALE, t);
  for (const t of ['Internal Audit Specialist - AML', 'ICT Compliance Specialist', 'Validation & Equipment Compliance Manager', 'Quality & Compliance System Senior Specialist', 'Senior Software Engineer - Afc & Digital Compliance', 'HR Controller', 'Receptionist Tax&Legal']) assert.notEqual(forzaUffici(t), LEGALE, t);
});

test('la voce vecchia non esiste più, e le risposte vecchie del modello si dividono da sole', () => {
  assert.ok(!ORDINE_SETTORI.includes(VECCHIO)); assert.ok(SETTORI.every(([n]) => n !== VECCHIO)); assert.ok(!regole.settoriQualificati.includes(VECCHIO));
  assert.deepEqual(ORDINE_SETTORI.slice(1, 3), [HR, LEGALE]); // in vista, subito dopo Tech
  const ai = { 'hr generalist': { settore: VECCHIO, confidenza: 'alta' }, 'office coordinator': { settore: VECCHIO, confidenza: 'media' } };
  assert.equal(settoreDefinitivo({ titolo: 'HR Generalist', area: 'Altro' }, { metodo: 'misto', ai }).settore, HR); assert.equal(settoreDefinitivo({ titolo: 'Office Coordinator', area: 'Altro' }, { metodo: 'misto', ai }).settore, UFFICI);
  for (const v of [HR, LEGALE, UFFICI]) assert.match(readFileSync('docs/settori-definizioni.md', 'utf8'), new RegExp(`\\| \\*\\*${v}\\*\\* \\|`));
});

test('agenzie: 20% in HR e Legale, 5% in Segreteria e negli altri qualificati, 15% nel resto, 10% in tutto', () => {
  // il 20% parte dopo il sì di Christian ai numeri (12:55, punto 5): fino ad allora la voce si chiama quotaPerSettore_in_attesa_del_si
  const q = quotaDi({ ...regole, quotaPerSettore: regole.quotaPerSettore || regole.quotaPerSettore_in_attesa_del_si }); assert.deepEqual([HR, LEGALE, UFFICI, 'Tech e IT', 'Negozi e supermercati'].map(q), [0.2, 0.2, 0.05, 0.05, 0.15]); assert.equal(regole.quotaAgenzieTotale, 0.1);
  const l = []; for (const [area, az, ag] of [[HR, 40, 30], [UFFICI, 40, 30], ['Negozi e supermercati', 400, 0]]) { for (let i = 0; i < az; i++) l.push({ id: `${area}a${i}`, area, azienda: `A${i}` }); for (let i = 0; i < ag; i++) l.push({ id: `${area}g${i}`, area, azienda: 'Ag', tramite: 'Ag', ral: { da: 1, a: 1 } }); }
  applicaTettoConTotale(l, q, 0.1, new Set(regole.settoriQualificati)); const n = (x) => l.filter((a) => a.tramite && a.area === x).length; assert.deepEqual([n(HR), n(UFFICI)], [10, 2]);
});

test('la formazione offerta non è un mestiere da HR', async () => {
  const { voceUffici: v, ruoloChiaro: r, HR: H, UFFICI: U } = await import('../src/uffici.js');
  assert.equal(v('ADDETTI/E AMMINISTRATIVI/E | PREVISTA FORMAZIONE GRATUITA E RETRIBUITA'), U); assert.equal(r('ADDETTI/E AMMINISTRATIVI/E | PREVISTA FORMAZIONE GRATUITA E RETRIBUITA', H), false);
  assert.equal(v('Specialista Formazione e Sviluppo'), H); assert.equal(r('ADDETTO/A ALLA FORMAZIONE', H), true);
});
