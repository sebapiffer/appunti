import { test } from 'node:test';
import assert from 'node:assert/strict';
import { chiaveGiorno, lunedi, aggiungiGiorni, differenzaGiorni, giornoSettimana } from '../site/js/giorno.js';

test('il giorno cambia alle 05:00', () => {
  assert.equal(chiaveGiorno(new Date(2026, 11, 7, 4, 59)), '2026-12-06');
  assert.equal(chiaveGiorno(new Date(2026, 11, 7, 5, 0)), '2026-12-07');
  assert.equal(chiaveGiorno(new Date(2027, 0, 1, 4, 30)), '2026-12-31');
});

test('settimana lunedì–domenica', () => {
  assert.equal(giornoSettimana('2026-12-07'), 0); // lunedì
  assert.equal(giornoSettimana('2026-12-13'), 6); // domenica
  assert.equal(lunedi('2026-12-13'), '2026-12-07');
  assert.equal(lunedi('2026-12-07'), '2026-12-07');
});

test('aritmetica sui giorni attraverso l\'ora legale', () => {
  assert.equal(aggiungiGiorni('2027-03-27', 2), '2027-03-29');
  assert.equal(differenzaGiorni('2027-03-27', '2027-03-29'), 2);
  assert.equal(differenzaGiorni('2026-12-31', '2027-01-01'), 1);
});
