import { h, icona, testataInterna } from './dom.js';
import { correggiPagina } from '../stato.js';
import { album } from '../ricordi.js';

export default function impostazioni(app) {
  const v = app.vista();
  const sezioni = [];

  if (v.tipo === 'attivo') {
    const { prima, ultima } = v.pacchetto.pagine;
    const campo = h('input', { type: 'number', inputmode: 'numeric', id: 'pagina',
      min: prima - 1, max: ultima, value: v.attuale });
    const esito = h('p', { class: 'avviso', 'aria-live': 'polite' });
    sezioni.push(h('section', { class: 'card voce' },
      h('label', { class: 'etichetta', for: 'pagina' }, 'Sei arrivata a pagina'),
      h('div', { class: 'riga' }, campo,
        h('button', { class: 'bottone primario', onclick: () => {
          const n = Number(campo.value);
          if (!Number.isFinite(n) || campo.value === '') return;
          app.cambia((d, ora) => correggiPagina(d, n, ora), { senzaRidisegno: true });
          campo.value = app.vista().attuale;
          esito.textContent = 'Fatto.';
        } }, 'Salva')),
      esito));
  }

  if (v.tipo === 'attivo') {
    sezioni.push(h('button', { class: 'bottone secondario', onclick: () => app.vai('calendario') },
      icona('calendario'), 'Calendario'));
  }
  sezioni.push(h('button', { class: 'bottone secondario', onclick: () => app.vai('esami') }, 'Esami'));
  if (album(app.dati).length) {
    sezioni.push(h('button', { class: 'bottone secondario', onclick: () => app.vai('ricordi') },
      icona('cuore'), 'Ricordi'));
  }

  return h('div', { class: 'schermata impostazioni' },
    testataInterna('Impostazioni', () => app.vai('home')),
    sezioni);
}
