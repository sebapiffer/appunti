import { test } from 'node:test';
import assert from 'node:assert/strict';
import { risultatiDaSegnalibri, scheletroPacchetto } from '../site/js/titoli.js';
import { valida } from '../site/js/pacchetti.js';

test('piano dai soli segnalibri del PDF', () => {
  const r = risultatiDaSegnalibri([
    { titolo: 'Capitolo uno', pagina: 1, livello: 0 },
    { titolo: '1. Primo', pagina: 1, livello: 1 },
    { titolo: 'Sottotitolo', pagina: 2, livello: 2 },     // troppo profondo
    { titolo: 'A) NOZIONI GENERALI', pagina: 2, livello: 1 }, // raggruppamento
    { titolo: '2. Secondo', pagina: 3, livello: 1 },
    { titolo: 'Capitolo due', pagina: 2, livello: 0 },    // fuori ordine: portato a 3
    { titolo: '3. Terzo', pagina: 5, livello: 1 },
  ]);
  assert.deepEqual(r.map((x) => [x.livello, x.titolo, x.pagina]), [
    ['capitolo', 'Capitolo uno', 1], ['argomento', '1. Primo', 1], ['argomento', '2. Secondo', 3],
    ['capitolo', 'Capitolo due', 3], ['argomento', '3. Terzo', 5],
  ]);
  assert.deepEqual(r[3].avvisi, ['pagina fuori ordine']);
  const p = scheletroPacchetto(r, { numeroPagine: 8, id: 'x', nome: 'X' });
  p.esame = '2027-01-01';
  assert.deepEqual(valida(p), []);
  assert.equal(p.capitoli.length, 2);
});

test('senza segnalibri di primo livello nessun piano', () => {
  assert.deepEqual(risultatiDaSegnalibri([]), []);
  assert.deepEqual(risultatiDaSegnalibri([{ titolo: '1. Solo', pagina: 1, livello: 1 }]), []);
});
