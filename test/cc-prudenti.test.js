import { test } from 'node:test';
import assert from 'node:assert/strict';
import { daRiprovareCC, PRUDENTI } from '../scripts/cc-scoperta.mjs';

test('Common Crawl, domenica: si riprovano una alla volta solo le aziende di Workable, Personio e Recruitee bloccate al primo giro', () => {
  assert.deepEqual([...PRUDENTI].sort(), ['personio', 'recruitee', 'workable']);
  assert.equal(daRiprovareCC('personio', 'bloccata: acme.jobs.personio.de (HTTP 429)'), true);
  assert.equal(daRiprovareCC('workable', 'bloccata: apply.workable.com (HTTP 403)'), true);
  assert.equal(daRiprovareCC('recruitee', 'HTTP 404 su https://acme.recruitee.com/api/offers'), false); // non esiste: non si riprova
  assert.equal(daRiprovareCC('greenhouse', 'bloccata: job-boards.greenhouse.io (HTTP 429)'), false); // altri ATS: niente riprove
  assert.equal(daRiprovareCC('personio', undefined), false);
});
