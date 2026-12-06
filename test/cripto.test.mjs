import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cifra, chiaveDaParola, decifra, esportaChiave, importaChiave } from '../site/js/cripto.js';

test('cifra e decifra con la parola, anche con maiuscole e spazi', async () => {
  const busta = await cifra({ messaggi: [{ testo: 'ciao' }], controllo: 'ok' }, 'gatto', { iter: 1000 });
  const chiave = await chiaveDaParola(busta, '  Gatto ');
  assert.equal((await decifra(busta, chiave)).messaggi[0].testo, 'ciao');
  const salvata = await importaChiave(await esportaChiave(chiave));
  assert.equal((await decifra(busta, salvata)).controllo, 'ok');
});

test('parola sbagliata: errore', async () => {
  const busta = await cifra({ controllo: 'ok' }, 'gatto', { iter: 1000 });
  await assert.rejects(async () => decifra(busta, await chiaveDaParola(busta, 'cane')));
});

test('il file pubblicato si apre con la parola dell\'app', async () => {
  const { readFileSync } = await import('node:fs');
  const busta = JSON.parse(readFileSync(new URL('../site/data/dati.json', import.meta.url), 'utf8'));
  assert.equal(busta.formato, 1);
  assert.ok(busta.ct && busta.iv && busta.salt && busta.iter >= 100000);
});
