import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fineStudio, paginePerGiorno, traguardoGiorno } from '../site/js/ritmo.js';

test('fine dello studio = esame − giorni di ripasso', () => {
  assert.equal(fineStudio('2027-02-10', 7), '2027-02-03');
});

test('pagine al giorno = rimaste / (giorni all\'esame − ripasso)', () => {
  // esame 13 gennaio, ripasso 7 → studio fino al 5 gennaio: dal 7 dicembre sono 30 giorni
  const r = { oggi: '2026-12-07', esame: '2027-01-13', ripassoGiorni: 7 };
  assert.equal(paginePerGiorno({ ...r, rimanenti: 300 }), 10);
  assert.equal(paginePerGiorno({ ...r, rimanenti: 301 }), 11);
  assert.equal(paginePerGiorno({ ...r, rimanenti: 0 }), null);
  assert.equal(paginePerGiorno({ ...r, oggi: '2027-01-06', rimanenti: 50 }), null);
});

const base = { esame: '2027-02-10', ripassoGiorni: 7 };
test('traguardo = pagine al giorno, mai oltre le rimaste', () => {
  // dal 10 gennaio al 2 febbraio: 24 giorni di studio
  assert.equal(traguardoGiorno({ ...base, rimanenti: 240, oggi: '2027-01-10' }), 10);
  assert.equal(traguardoGiorno({ ...base, rimanenti: 5, oggi: '2027-01-10' }), 1);
  assert.equal(traguardoGiorno({ ...base, rimanenti: 0, oggi: '2027-01-10' }), null);
});

test('in ripasso il residuo si divide sui giorni rimasti', () => {
  assert.equal(traguardoGiorno({ ...base, rimanenti: 20, oggi: '2027-02-06' }), 5);
  assert.equal(traguardoGiorno({ ...base, rimanenti: 20, oggi: '2027-02-10' }), null);
});
