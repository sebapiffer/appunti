import { h, icona, testataInterna } from './dom.js';
import { messaggiPerVista, segnaLetto, messaggiLetti } from '../messaggi.js';
import { dataEstesa } from '../giorno.js';

/** Card della home: un messaggio da aprire, o quello che arriverà. null se non ce ne sono. */
export function cardMessaggio(app, v) {
  const { daLeggere, prossimo } = messaggiPerVista(app.dati, app.messaggi ?? [], v);
  if (daLeggere.length) {
    return h('button', { class: 'card messaggio pronto', onclick: () => app.vai('messaggio') },
      icona('cuore', { piena: true }),
      h('span', { class: 'testo' }, daLeggere.length > 1 ? 'Ci sono messaggi per te' : 'C\'è un messaggio per te'));
  }
  if (!prossimo) return null;
  return h('section', { class: 'card messaggio' },
    icona('cuore'),
    h('span', { class: 'testo' }, 'Un messaggio ti aspetta',
      h('small', { class: 'tenue' }, prossimo.quando)));
}

/** #messaggio: apre il primo messaggio non letto e lo segna come letto. */
export default function messaggio(app) {
  const v = app.vista();
  const [m] = messaggiPerVista(app.dati, app.messaggi ?? [], v).daLeggere;
  if (!m) {
    queueMicrotask(() => app.vai('home'));
    return h('div', { class: 'schermata' });
  }
  app.cambia((d) => segnaLetto(d, m, v.oggi), { senzaRidisegno: true });
  return h('div', { class: 'schermata benvenuta lettera' },
    h('div', { class: 'diapositiva' },
      h('div', { class: 'cuore-grande' }, icona('cuore', { piena: true })),
      h('p', { class: 'testo-messaggio' }, m.testo)),
    h('button', { class: 'bottone primario', onclick: () => app.vai('home') }, icona('cuore', { piena: true }), 'Grazie'));
}

/** #messaggi: quelli già letti, da rileggere. */
export function rileggi(app) {
  const letti = messaggiLetti(app.dati, app.messaggi ?? []);
  return h('div', { class: 'schermata messaggi' },
    testataInterna('Messaggi', () => app.vai('impostazioni'), 'Torna alle impostazioni'),
    letti.map((m) => h('section', { class: 'card' },
      h('p', { class: 'testo-messaggio' }, m.testo),
      h('small', { class: 'tenue' }, dataEstesa(m.letto)))));
}
