import { test } from 'node:test';
import assert from 'node:assert/strict';
import { nuovoStato, aggiungiPacchetto, attivaPacchetto, preparaGiorno, aggiungiPagine,
  correggiPagina, chiudiGiorno, vista, paginaAttuale, pacchettoAttivo } from '../site/js/stato.js';

const pacchetto = {
  formato: 1, id: 'prova', versione: 1, nome: 'Prova', esame: '2027-01-17',
  pagine: { prima: 1, ultima: 100 }, ripassoGiorni: 7,
  capitoli: [
    { titolo: 'Uno', pagina: 1, argomenti: [{ titolo: 'A', pagina: 1 }, { titolo: 'B', pagina: 20 }] },
    { titolo: 'Due', pagina: 41, argomenti: [] },
    { titolo: 'Tre', pagina: 71, argomenti: [] },
  ],
};
const alle = (g, h = 10) => { const [a, m, d] = g.split('-').map(Number); return new Date(a, m - 1, d, h); };

function avvia(giorno) {
  const dati = nuovoStato(alle(giorno));
  aggiungiPacchetto(dati, structuredClone(pacchetto));
  attivaPacchetto(dati, 'prova', alle(giorno));
  preparaGiorno(dati, alle(giorno));
  return dati;
}

test('prima apertura di lunedì: ritmo su tutti i giorni di studio', () => {
  const dati = avvia('2026-12-07'); // fine studio 2027-01-10 → 34 giorni
  assert.equal(dati.settimane[0].ritmo, 3);
  assert.equal(vista(dati, alle('2026-12-07')).traguardo, 3);
  assert.equal(vista(dati, alle('2026-12-07')).pill, 'linea');
});

test('il traguardo resta fisso per tutta la giornata', () => {
  const dati = avvia('2026-12-07');
  aggiungiPagine(dati, 10, alle('2026-12-07', 11));
  preparaGiorno(dati, alle('2026-12-07', 20));
  const v = vista(dati, alle('2026-12-07', 20));
  assert.equal(v.traguardo, 3);
  assert.equal(v.fatteOggi, 10);
  assert.equal(v.raggiunto, true);
  assert.equal(v.pill, 'anticipo');
});

test('le pagine dopo mezzanotte contano per il giorno prima', () => {
  const dati = avvia('2026-12-07');
  aggiungiPagine(dati, 4, alle('2026-12-08', 1));
  assert.equal(dati.voci[0].giorno, '2026-12-07');
});

test('settimana saltata: il nuovo ritmo sale al massimo del 20 %', () => {
  const dati = avvia('2026-12-07');
  preparaGiorno(dati, alle('2026-12-21')); // nessuna pagina in due settimane
  const s = dati.settimane.find((x) => x.settimana === '2026-12-21');
  assert.equal(s.ritmo, 4); // ceil(3 × 1,2) = 4, non ceil(100/20) = 5
});

test('inizio a metà settimana', () => {
  const dati = avvia('2026-12-10');
  assert.equal(dati.settimane[0].settimana, '2026-12-07');
  assert.equal(dati.settimane[0].inizio, '2026-12-10');
  assert.equal(vista(dati, alle('2026-12-10')).pill, 'linea');
});

test('in ripasso il residuo diventa il traguardo, senza pill', () => {
  const dati = avvia('2026-12-07');
  correggiPagina(dati, 80, alle('2026-12-07'));
  preparaGiorno(dati, alle('2027-01-13')); // 4 giorni all'esame, 20 pagine
  const v = vista(dati, alle('2027-01-13'));
  assert.equal(v.inRipasso, true);
  assert.equal(v.traguardo, 5);
  assert.equal(v.pill, null);
});

test('le pagine non superano la fine del programma', () => {
  const dati = avvia('2026-12-07');
  aggiungiPagine(dati, 150, alle('2026-12-07'));
  const v = vista(dati, alle('2026-12-07'));
  assert.equal(v.attuale, 100);
  assert.equal(v.completo, true);
  assert.equal(v.capitoliFatti, 3);
  assert.equal(v.pill, null);
});

test('la correzione porta a un valore assoluto', () => {
  const dati = avvia('2026-12-07');
  aggiungiPagine(dati, 30, alle('2026-12-07', 10));
  correggiPagina(dati, 25, alle('2026-12-07', 11));
  aggiungiPagine(dati, 5, alle('2026-12-07', 12));
  assert.equal(paginaAttuale(dati, pacchettoAttivo(dati)), 30);
});

test('capitoli e argomento corrente', () => {
  const dati = avvia('2026-12-07');
  aggiungiPagine(dati, 40, alle('2026-12-07'));
  const v = vista(dati, alle('2026-12-07'));
  assert.equal(v.capitoliFatti, 1);
  assert.deepEqual(v.percorso.map((c) => c.stato), ['fatto', 'corrente', 'dopo']);
  assert.equal(v.qui.capitolo.titolo, 'Due');
});

test('chiusura del giorno con nota', () => {
  const dati = avvia('2026-12-07');
  chiudiGiorno(dati, '  il contratto  ', alle('2026-12-07'));
  const v = vista(dati, alle('2026-12-07'));
  assert.equal(v.chiuso, true);
  assert.equal(v.nota, 'il contratto');
});

test('esame passato: pacchetto concluso', () => {
  const dati = avvia('2026-12-07');
  preparaGiorno(dati, alle('2027-01-18'));
  assert.equal(pacchettoAttivo(dati), null);
  assert.equal(vista(dati, alle('2027-01-18')).tipo, 'nessuno');
});

test('esami aggiunti dall\'app: il primo diventa quello in corso', async () => {
  const { nuovoEsame, idEsame } = await import('../site/js/stato.js');
  const dati = nuovoStato(alle('2026-12-07'));
  const id = idEsame(dati, 'Diritto Privato II');
  assert.equal(id, 'diritto-privato-ii');
  nuovoEsame(dati, { ...structuredClone(pacchetto), id }, alle('2026-12-07'));
  nuovoEsame(dati, { ...structuredClone(pacchetto), id: idEsame(dati, 'Diritto privato II') }, alle('2026-12-07'));
  assert.deepEqual(dati.pacchetti.map((p) => [p.id, p.stato]),
    [['diritto-privato-ii', 'attivo'], ['diritto-privato-ii-2', 'in_arrivo']]);
});

test('modifica ed eliminazione di un esame', async () => {
  const { modificaEsame, eliminaEsame } = await import('../site/js/stato.js');
  const dati = avvia('2026-12-07');
  aggiungiPagine(dati, 10, alle('2026-12-07'));
  modificaEsame(dati, 'prova', { ripassoGiorni: 3, esame: '2027-01-30' });
  assert.equal(pacchettoAttivo(dati).dati.ripassoGiorni, 3);
  assert.equal(vista(dati, alle('2026-12-07')).traguardo, 3); // oggi resta com'era
  eliminaEsame(dati, 'prova');
  assert.equal(dati.pacchetti.length, 0);
  assert.equal(dati.voci.length + dati.giorni.length + dati.settimane.length, 0);
});
