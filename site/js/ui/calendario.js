import { h, icona, plurale, testataInterna } from './dom.js';
import { dataEstesa, aggiungiGiorni } from '../giorno.js';
import { calendario } from '../stato.js';

const INIZIALI = ['L', 'M', 'M', 'G', 'V', 'S', 'D'];

/** Calendario (da Impostazioni): pagine al giorno da oggi e pagine fatte ogni giorno. */
export default function calendarioSchermata(app) {
  const v = app.vista();
  if (v.tipo !== 'attivo') { app.vai('home'); return h('div'); }

  return h('div', { class: 'schermata calendario-pagine' },
    testataInterna('Calendario', () => app.vai('impostazioni'), 'Torna alle impostazioni'),
    h('section', { class: 'card ritmo' }, ...ritmo(v)),
    // A mezzogiorno del giorno di studio: lo stesso giorno della vista, anche dopo mezzanotte.
    calendario(app.dati, new Date(`${v.oggi}T12:00`)).map(mese));
}

function ritmo(v) {
  if (v.completo) return [h('p', { class: 'grande' }, 'Hai completato tutto il programma.')];
  if (v.inRipasso || v.perGiorno == null) return [h('p', { class: 'grande' }, 'Giorni di ripasso')];
  return [
    h('p', { class: 'grande' }, `${plurale(v.perGiorno, 'pagina', 'pagine')} al giorno da oggi`),
    h('p', { class: 'tenue' }, `fino al ${dataEstesa(aggiungiGiorni(v.fineStudio, -1))}, poi ripasso`),
  ];
}

function mese(m) {
  return h('section', { class: 'card mese' },
    h('h2', {}, m.titolo),
    h('div', { class: 'griglia' },
      INIZIALI.map((l) => h('span', { class: 'iniziale', 'aria-hidden': 'true' }, l)),
      Array.from({ length: m.vuoti }, () => h('span')),
      m.giorni.map((g) => h('div', {
        class: ['cella', g.fatte && 'letto', g.oggi && 'oggi', g.prima && 'prima'].filter(Boolean).join(' '),
        'aria-label': g.fatte ? `${g.numero}: ${plurale(g.fatte, 'pagina', 'pagine')}` : String(g.numero),
      },
      h('span', {}, g.numero),
      g.fatte ? h('strong', {}, icona('cuore', { piena: true }), g.fatte) : null))));
}
