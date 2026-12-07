import { test } from 'node:test';
import assert from 'node:assert/strict';
import { prepara, scegliRicordo, fotoDiEsame, album } from '../site/js/ricordi.js';
import { nuovoStato, aggiungiPacchetto, attivaPacchetto, preparaGiorno, chiudiGiorno, vista } from '../site/js/stato.js';
import { pacchettoEsempio } from '../site/js/esempio.js';
import { cifra, chiaveDaParola, cifraByte, decifraByte, derivaChiave } from '../site/js/cripto.js';

test('prepara scarta ciò che non va', () => {
  const r = prepara({ foto: [{ file: 'abc.bin' }, { file: '../x.bin' }, { file: 'd.bin', dedica: ' Ciao ' }, null],
    dediche: ['Uno', '', 3, ' Due '] });
  assert.deepEqual(r, { foto: [{ file: 'abc.bin', dedica: null }, { file: 'd.bin', dedica: 'Ciao' }],
    dediche: ['Uno', 'Due'] });
  assert.deepEqual(prepara(undefined), { foto: [], dediche: [] });
});

test('dediche della sera: nessuna ripetizione finché non si sono viste tutte', () => {
  const dati = {};
  const r = prepara({ foto: [{ file: 'a.bin' }], dediche: ['x', 'y', 'z'] });
  const viste = [0, 1, 2].map(() => scegliRicordo(dati, r));
  assert.deepEqual(viste.map((v) => v.dedica).sort(), ['x', 'y', 'z']);
  assert.ok(viste.every((v) => !v.foto)); // la sera solo dediche
  assert.ok(scegliRicordo(dati, r).dedica); // finito il giro, si ricomincia
  assert.equal(dati.ricordiVisti.dediche.length, 1);
  assert.equal(scegliRicordo({}, prepara({ foto: [{ file: 'a.bin' }] })), null);
});

test('foto a esame concluso: una volta sola per esame, senza ripetizioni', () => {
  const dati = { pacchetti: [{ id: 'a', dati: { nome: 'A', esame: '2027-01-10' } },
    { id: 'b', dati: { nome: 'B', esame: '2027-02-10' } }], giorni: [] };
  const r = prepara({ foto: [{ file: 'f1.bin' }, { file: 'f2.bin', dedica: 'Brava' }] });
  assert.equal(fotoDiEsame(dati, 'a', r), true);
  const prima = dati.pacchetti[0].ricordo;
  assert.equal(fotoDiEsame(dati, 'a', r), false); // già scelta
  assert.deepEqual(dati.pacchetti[0].ricordo, prima);
  fotoDiEsame(dati, 'b', r);
  assert.notEqual(dati.pacchetti[1].ricordo.foto, prima.foto);
  assert.equal(fotoDiEsame(dati, 'c', r), false);
  assert.equal(fotoDiEsame(dati, 'a', prepara({})), false);
  assert.deepEqual(album(dati).map((x) => x.esame), ['B', 'A']);
});

test('chiudere la giornata sceglie il ricordo una volta sola; album', () => {
  const adesso = new Date(2026, 11, 7, 21);
  const dati = nuovoStato(adesso);
  aggiungiPacchetto(dati, pacchettoEsempio('2026-12-07'));
  attivaPacchetto(dati, 'esempio', adesso);
  preparaGiorno(dati, adesso);
  const r = prepara({ dediche: ['uno', 'due', 'tre'] });
  chiudiGiorno(dati, '', adesso, () => scegliRicordo(dati, r));
  const prima = vista(dati, adesso).ricordo;
  chiudiGiorno(dati, 'nota', adesso, () => scegliRicordo(dati, r)); // richiusa: stesso ricordo
  assert.deepEqual(vista(dati, adesso).ricordo, prima);
  assert.deepEqual(album(dati), [{ giorno: '2026-12-07', dedica: prima.dedica, foto: null }]);
});

test('foto: cifratura binaria con la chiave del bundle', async () => {
  const busta = await cifra({ controllo: 'ok' }, 'parola', { iter: 1000 });
  const chiave = await chiaveDaParola(busta, ' Parola ');
  const foto = new Uint8Array([0xff, 0xd8, 1, 2, 3, 0xff, 0xd9]);
  const cifrata = await cifraByte(foto, chiave);
  assert.equal(cifrata.length, foto.length + 12 + 16);
  assert.deepEqual(new Uint8Array(await decifraByte(cifrata.buffer, chiave)), foto);
  const altra = await derivaChiave('altra', new Uint8Array(16), 1000);
  await assert.rejects(decifraByte(cifrata.buffer, altra));
});
