import { h, icona, plurale } from './dom.js';
import { inizialeGiorno } from '../giorno.js';
import { chiudiGiorno } from '../stato.js';

export function messaggioFine(v) {
  if (v.completo) return 'Hai completato tutto il programma.';
  if (v.raggiunto) return 'Per oggi hai fatto la tua parte. Puoi chiudere i libri.';
  if (v.fatteOggi > 0) {
    return v.impostazioni.nascondiNumeri
      ? 'Oggi hai portato avanti lo studio.'
      : `Oggi hai letto ${plurale(v.fatteOggi, 'pagina', 'pagine')}.`;
  }
  return 'Oggi nessuna pagina nuova: anche le pause fanno parte dello studio.';
}

export default function fineGiornata(app) {
  const v = app.vista();
  if (v.tipo !== 'attivo') { app.vai('home'); return h('div'); }

  const nota = h('textarea', { id: 'nota', placeholder: 'Facoltativo', rows: 4 });
  nota.value = v.nota;

  return h('div', { class: 'schermata fine' },
    h('header', { class: 'testata' },
      h('button', { class: 'tondo', 'aria-label': 'Torna alla home', onclick: () => app.vai('home') }, icona('torna')),
      h('span', { class: 'titolo' }, 'Fine giornata'),
      h('span', { style: 'width:48px' })),
    h('p', { class: 'messaggio' }, messaggioFine(v)),
    h('label', { class: 'campo', for: 'nota' },
      h('span', { class: 'etichetta' }, 'Cosa hai capito oggi?'), nota),
    h('section', { class: 'card' },
      h('h2', { class: 'etichetta', style: 'margin-bottom:14px' }, 'Questa settimana'),
      h('div', { class: 'calendario' }, v.settimana.map((g) =>
        h('div', { class: ['giorno', g.letto && 'letto', g.oggi && 'oggi'].filter(Boolean).join(' ') },
          h('span', {}, inizialeGiorno(g.giorno)),
          h('span', { class: 'segno', 'aria-hidden': 'true' }))))),
    h('button', { class: 'bottone primario',
      onclick: () => { app.cambia((d, ora) => chiudiGiorno(d, nota.value, ora), { senzaRidisegno: true }); app.vai('home'); } },
    'Chiudi per oggi'),
  );
}
