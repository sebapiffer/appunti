// Controlli su tutto ciò che viene pubblicato in site/.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, extname } from 'node:path';

const radice = new URL('../site/', import.meta.url).pathname;
function file(dir = radice) {
  return readdirSync(dir).flatMap((n) => {
    const p = join(dir, n);
    return statSync(p).isDirectory() ? (n === 'vendor' || n === 'ricordi' ? [] : file(p)) : [p];
  }).filter((p) => ['.html', '.js', '.css', '.webmanifest', '.json', '.png', '.svg'].includes(extname(p)));
}

test('lessico vietato assente', () => {
  const vietato = /ti manca|indietro|\bdevi\b|ritardo|recuper/i;
  for (const f of file()) {
    const riga = readFileSync(f, 'utf8').split('\n').find((r) => vietato.test(r));
    assert.equal(riga, undefined, `${f}: ${riga}`);
  }
});

test('nessun URL assoluto né richiesta a terzi', () => {
  const assoluto = /(https?:)?\/\/[a-z0-9.-]+\.[a-z]{2,}|(src|href|url)\s*[=(]\s*["']?\//i;
  for (const f of file()) {
    const riga = readFileSync(f, 'utf8').split('\n')
      .find((r) => assoluto.test(r) && !r.includes('www.w3.org/2000/svg'));
    assert.equal(riga, undefined, `${f}: ${riga}`);
  }
});

test('il service worker conosce tutti i file del sito', () => {
  const sw = readFileSync(join(radice, 'sw.js'), 'utf8');
  const lista = [...sw.slice(sw.indexOf('const FILE')).split('];')[0].matchAll(/'([^']+)'/g)].map((m) => m[1]);
  const presenti = file().map((f) => f.slice(radice.length)).filter((f) => f !== 'sw.js').sort();
  assert.deepEqual(lista.filter((f) => f !== './').sort(), presenti);
  assert.ok(lista.includes('./'));
});
