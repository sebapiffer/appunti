import { h, icona } from './dom.js';

/** Copia non interattiva di un bottone della home, per riconoscerlo poi. */
const finto = (classe, nome, testo) =>
  h('span', { class: `bottone ${classe} finto`, 'aria-hidden': 'true' }, icona(nome), testo);

const PASSI = [
  { figura: () => h('div', { class: 'cuore-grande' }, icona('cuore', { piena: true })),
    titolo: 'Benvenuta', testo: 'Le pagine le conto io. Tu pensa a studiare.' },
  { figura: () => finto('primario', 'piu', 'Pagine lette'),
    titolo: 'Hai letto?', testo: 'Segna quante pagine.' },
  { figura: () => finto('secondario', 'luna', 'Chiudi per oggi'),
    titolo: 'A fine giornata', testo: 'Chiudi i libri. Al resto penso io.' },
  { figura: () => h('span', { class: 'tondo finto grande', 'aria-hidden': 'true' }, icona('occhio')),
    titolo: 'Niente numeri?', testo: 'Tocca l\'occhio e spariscono.' },
];

/** Prima apertura: quattro schermate brevi, poi il primo esame. */
export default function benvenuta(app) {
  let i = 0;
  const radice = h('div', { class: 'schermata benvenuta' });

  function disegna() {
    const passo = PASSI[i];
    const ultimo = i === PASSI.length - 1;
    radice.replaceChildren(
      h('div', { class: 'diapositiva' },
        h('div', { class: 'figura' }, passo.figura()),
        h('h1', {}, passo.titolo),
        h('p', { class: 'tenue' }, passo.testo)),
      puntini(PASSI.length, i),
      h('button', { class: 'bottone primario', onclick: () => {
        if (!ultimo) { i += 1; disegna(); return; }
        app.cambia((d) => { d.impostazioni.benvenuta = true; }, { senzaRidisegno: true });
        app.vai('nuovo-esame');
      } }, ultimo ? 'Iniziamo' : 'Avanti'));
  }
  disegna();
  return radice;
}

export function puntini(totale, attivo) {
  return h('div', { class: 'puntini', 'aria-hidden': 'true' },
    Array.from({ length: totale }, (_, k) => h('span', { class: k === attivo ? 'attivo' : null })));
}

/** iPhone in Safari: prima si aggiunge alla Home (lì l'app tiene i suoi dati). */
export function installa(continua) {
  const passo = (nome, testo) => h('li', {}, h('span', { class: 'tondo finto' }, icona(nome)), testo);
  return h('div', { class: 'schermata benvenuta' },
    h('div', { class: 'diapositiva' },
      h('div', { class: 'cuore-grande' }, icona('cuore', { piena: true })),
      h('h1', {}, 'appunti'),
      h('ol', { class: 'passi' },
        passo('condividi', 'Tocca Condividi'),
        passo('aggiungiHome', 'Aggiungi alla schermata Home'),
        passo('cuore', 'Aprila dall\'icona'))),
    h('button', { class: 'bottone leggero', onclick: continua }, 'Continua nel browser'));
}
