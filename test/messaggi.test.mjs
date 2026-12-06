import { test } from 'node:test';
import assert from 'node:assert/strict';
import { leggiQuando, prepara, messaggiPerVista, segnaLetto, messaggiLetti, quandoSiApre } from '../site/js/messaggi.js';
import { nuovoStato, aggiungiPacchetto, attivaPacchetto, aggiungiPagine, vista } from '../site/js/stato.js';
import { pacchettoEsempio } from '../site/js/esempio.js';

test('leggiQuando', () => {
  assert.deepEqual(leggiQuando('inizio'), { tipo: 'inizio' });
  assert.deepEqual(leggiQuando('Metà'), { tipo: 'percentuale', valore: 50 });
  assert.deepEqual(leggiQuando('meta'), { tipo: 'percentuale', valore: 50 });
  assert.deepEqual(leggiQuando('capitolo 3'), { tipo: 'capitolo', numero: 3 });
  assert.deepEqual(leggiQuando('75%'), { tipo: 'percentuale', valore: 75 });
  assert.deepEqual(leggiQuando('2027-01-15'), { tipo: 'data', giorno: '2027-01-15' });
  for (const x of ['', 'domani', 'capitolo 0', '0%', '150%', null]) assert.equal(leggiQuando(x), null, x);
});

test('prepara: id stabili, scarta i messaggi non validi', () => {
  const a = prepara([{ quando: 'fine', testo: 'Ciao' }, { quando: 'boh', testo: 'x' }, { quando: 'fine' }]);
  assert.equal(a.length, 1);
  assert.equal(prepara([{ quando: 'fine', testo: 'Ciao' }])[0].id, a[0].id);
  assert.notEqual(prepara([{ quando: 'fine', testo: 'Ciao!' }])[0].id, a[0].id);
  assert.deepEqual(prepara(undefined), []);
});

function scena() {
  const adesso = new Date(2026, 11, 7, 10);
  const dati = nuovoStato(adesso);
  aggiungiPacchetto(dati, pacchettoEsempio('2026-12-07'));
  attivaPacchetto(dati, 'esempio', adesso);
  return { dati, adesso, v: () => vista(dati, adesso) };
}

test('sblocco, prossimo, lettura e rilettura', () => {
  const { dati, adesso, v } = scena();
  const msg = prepara([
    { quando: 'inizio', testo: 'Primo giorno' },
    { quando: 'capitolo 1', testo: 'Primo capitolo' },
    { quando: 'metà', testo: 'Metà' },
    { quando: 'fine', esame: 'Altro esame', testo: 'Non per questo' },
    { quando: 'capitolo 99', testo: 'Capitolo che non c\'è' },
  ]);
  let r = messaggiPerVista(dati, msg, v());
  assert.deepEqual(r.daLeggere.map((m) => m.testo), ['Primo giorno']);
  assert.match(r.prossimo.quando, /^si apre quando finisci «.+»$/);

  segnaLetto(dati, r.daLeggere[0], '2026-12-07');
  segnaLetto(dati, r.daLeggere[0], '2026-12-07'); // una volta sola
  assert.equal(dati.messaggiStato.length, 1);
  r = messaggiPerVista(dati, msg, v());
  assert.deepEqual(r.daLeggere, []);

  aggiungiPagine(dati, 130, adesso); // oltre metà dei 240
  r = messaggiPerVista(dati, msg, v());
  assert.deepEqual(r.daLeggere.map((m) => m.testo), ['Primo capitolo', 'Metà']);
  assert.equal(r.prossimo, null);
  assert.deepEqual(messaggiLetti(dati, msg).map((m) => m.testo), ['Primo giorno']);
});

test('nome dell\'esame confrontato senza maiuscole né punteggiatura', () => {
  const { dati, v } = scena();
  const msg = prepara([{ quando: 'inizio', esame: 'esame di PROVA', testo: 'Sì' }]);
  assert.equal(messaggiPerVista(dati, msg, v()).daLeggere.length, 1);
});

test('quandoSiApre: niente numeri con l\'occhio chiuso', () => {
  const { dati, v } = scena();
  const [m] = prepara([{ quando: '75%', testo: 'x' }]);
  assert.equal(quandoSiApre(m, v()), 'si apre al 75% del programma');
  dati.impostazioni.nascondiNumeri = true;
  assert.equal(quandoSiApre(m, v()), 'si apre più avanti');
  const [d] = prepara([{ quando: '2027-01-15', testo: 'x' }]);
  assert.equal(quandoSiApre(d, v()), 'si apre il 15 gennaio 2027');
});
