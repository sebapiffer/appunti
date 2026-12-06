import { test } from 'node:test';
import assert from 'node:assert/strict';
import { prepara, scegliRicordo, album } from '../site/js/ricordi.js';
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

test('nessuna ripetizione finché non si sono visti tutti', () => {
  const dati = { ricordiVisti: { foto: [], dediche: [] } };
  const r = prepara({ foto: [{ file: 'a.bin' }, { file: 'b.bin' }, { file: 'c.bin', dedica: 'Sua' }],
    dediche: ['x', 'y'] });
  const viste = [0, 1, 2].map(() => scegliRicordo(dati, r));
  assert.deepEqual(viste.map((v) => v.foto).sort(), ['a.bin', 'b.bin', 'c.bin']);
  assert.equal(viste.find((v) => v.foto === 'c.bin').dedica, 'Sua'); // la foto porta la sua dedica
  assert.deepEqual(viste.filter((v) => v.foto !== 'c.bin').map((v) => v.dedica).sort(), ['x', 'y']);
  assert.ok(scegliRicordo(dati, r).foto); // finito il giro, si ricomincia
  assert.equal(dati.ricordiVisti.foto.length, 1);
});

test('solo dediche, o niente', () => {
  assert.deepEqual(scegliRicordo({}, prepara({ dediche: ['Ciao'] })), { foto: null, dedica: 'Ciao' });
  assert.equal(scegliRicordo({}, prepara({})), null);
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
  assert.deepEqual(album(dati), [{ giorno: '2026-12-07', ...prima }]);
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
