import { h, icona, testataInterna } from './dom.js';
import { dataEstesa } from '../giorno.js';
import { attivaPacchetto, modificaEsame, eliminaEsame } from '../stato.js';

const STATO = { attivo: 'In corso', in_arrivo: 'Più avanti', concluso: 'Concluso' };

export default function esami(app) {
  const pacchetti = [...app.dati.pacchetti].sort((a, b) =>
    (a.stato === 'attivo' ? -1 : b.stato === 'attivo' ? 1 : 0) || a.dati.esame.localeCompare(b.dati.esame));

  return h('div', { class: 'schermata esami' },
    testataInterna('Esami', () => app.vai('home')),
    pacchetti.map((p) => schedaEsame(app, p)),
    h('button', { class: 'bottone primario', onclick: () => app.vai('nuovo-esame') }, icona('piu'), 'Nuovo esame'));
}

function schedaEsame(app, p) {
  const { nome, esame, ripassoGiorni = 7 } = p.dati;
  const modulo = moduloModifica(app, p);
  modulo.hidden = true;
  const { oggi } = app.vista();

  return h('section', { class: 'card voce' },
    h('span', { class: 'etichetta' }, STATO[p.stato]),
    h('h2', { class: 'nome-esame' }, nome),
    h('p', { class: 'tenue' }, `${dataEstesa(esame)} · ripasso ${ripassoGiorni} ${ripassoGiorni === 1 ? 'giorno' : 'giorni'}`),
    h('div', { class: 'riga-bottoni' },
      h('button', { class: 'bottone secondario', onclick: () => { modulo.hidden = !modulo.hidden; } }, 'Modifica'),
      p.stato === 'in_arrivo' && esame >= oggi
        ? h('button', { class: 'bottone secondario', onclick: () => {
          const inCorso = app.dati.pacchetti.find((x) => x.stato === 'attivo');
          if (inCorso && !confirm(`Iniziare «${nome}»? «${inCorso.dati.nome}» resta salvato.`)) return;
          app.cambia((d, ora) => attivaPacchetto(d, p.id, ora));
        } }, 'Inizia')
        : null),
    modulo);
}

function moduloModifica(app, p) {
  const nome = h('input', { type: 'text', value: p.dati.nome, id: `nome-${p.id}` });
  const data = h('input', { type: 'date', value: p.dati.esame, id: `data-${p.id}` });
  const ripasso = h('input', { type: 'number', inputmode: 'numeric', min: 0, max: 60,
    value: p.dati.ripassoGiorni ?? 7, id: `ripasso-${p.id}` });
  const esito = h('p', { class: 'avviso', 'aria-live': 'polite' });

  return h('div', { class: 'voce modifica' },
    campo('Nome', nome), campo('Data dell\'esame', data), campo('Giorni di ripasso', ripasso),
    h('button', { class: 'bottone primario', onclick: () => {
      const giorni = Number(ripasso.value);
      if (!nome.value.trim() || !/^\d{4}-\d{2}-\d{2}$/.test(data.value) || !(giorni >= 0 && giorni <= 60)) {
        esito.textContent = 'Controlla i campi.';
        return;
      }
      app.cambia((d) => modificaEsame(d, p.id,
        { nome: nome.value.trim(), esame: data.value, ripassoGiorni: Math.round(giorni) }));
    } }, 'Salva'),
    esito,
    h('button', { class: 'bottone leggero', onclick: () => {
      if (confirm(`Eliminare «${p.dati.nome}» e i suoi progressi?`)) app.cambia((d) => eliminaEsame(d, p.id));
    } }, 'Elimina'));
}

export function campo(etichetta, input) {
  return h('label', { class: 'campo', for: input.id }, h('span', { class: 'etichetta' }, etichetta), input);
}
