import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fineStudio, ritmoSettimana, traguardoGiorno, pill } from '../site/js/ritmo.js';

test('fine dello studio = esame − giorni di ripasso', () => {
  assert.equal(fineStudio('2027-02-10', 7), '2027-02-03');
});

test('ritmo costante: pagine rimanenti / giorni di studio', () => {
  assert.equal(ritmoSettimana({ rimanenti: 300, oggi: '2026-12-07', fineStudio: '2027-01-06' }), 10);
  assert.equal(ritmoSettimana({ rimanenti: 301, oggi: '2026-12-07', fineStudio: '2027-01-06' }), 11);
});

test('il ritmo sale al massimo del 20 %', () => {
  assert.equal(ritmoSettimana({ rimanenti: 300, oggi: '2026-12-07', fineStudio: '2026-12-17', ritmoPrecedente: 10 }), 12);
});

test('il ritmo può scendere liberamente', () => {
  assert.equal(ritmoSettimana({ rimanenti: 50, oggi: '2026-12-07', fineStudio: '2026-12-17', ritmoPrecedente: 20 }), 5);
});

test('niente ritmo in ripasso o a programma finito', () => {
  assert.equal(ritmoSettimana({ rimanenti: 50, oggi: '2027-02-04', fineStudio: '2027-02-03' }), null);
  assert.equal(ritmoSettimana({ rimanenti: 0, oggi: '2026-12-07', fineStudio: '2027-02-03' }), null);
});

const base = { esame: '2027-02-10', fineStudio: '2027-02-03' };
test('traguardo = min(ritmo, rimanenti)', () => {
  assert.equal(traguardoGiorno({ ...base, ritmo: 12, rimanenti: 100, oggi: '2027-01-10' }), 12);
  assert.equal(traguardoGiorno({ ...base, ritmo: 12, rimanenti: 5, oggi: '2027-01-10' }), 5);
  assert.equal(traguardoGiorno({ ...base, ritmo: 12, rimanenti: 0, oggi: '2027-01-10' }), null);
});

test('in ripasso il residuo si divide sui giorni rimasti', () => {
  assert.equal(traguardoGiorno({ ...base, ritmo: null, rimanenti: 20, oggi: '2027-02-06' }), 5);
  assert.equal(traguardoGiorno({ ...base, ritmo: null, rimanenti: 20, oggi: '2027-02-10' }), null);
});

test('pill', () => {
  const r = { ritmo: 10, inRipasso: false };
  assert.equal(pill({ ...r, fatteSettimana: 0, giorniTrascorsi: 0, traguardoRaggiunto: false }), 'linea');
  assert.equal(pill({ ...r, fatteSettimana: 15, giorniTrascorsi: 2, traguardoRaggiunto: false }), null);
  assert.equal(pill({ ...r, fatteSettimana: 20, giorniTrascorsi: 2, traguardoRaggiunto: false }), 'linea');
  assert.equal(pill({ ...r, fatteSettimana: 30, giorniTrascorsi: 2, traguardoRaggiunto: false }), 'anticipo');
  assert.equal(pill({ ...r, fatteSettimana: 30, giorniTrascorsi: 2, traguardoRaggiunto: true }), 'linea');
  assert.equal(pill({ ...r, fatteSettimana: 99, giorniTrascorsi: 2, traguardoRaggiunto: true, inRipasso: true }), null);
});
