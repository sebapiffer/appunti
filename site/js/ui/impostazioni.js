import { h, icona } from './dom.js';
import { dataEstesa } from '../giorno.js';
import { correggiPagina } from '../stato.js';

export default function impostazioni(app) {
  const v = app.vista();
  const sezioni = [];

  if (v.tipo === 'attivo') {
    const { prima, ultima } = v.pacchetto.pagine;
    const campo = h('input', { type: 'number', inputmode: 'numeric', id: 'pagina',
      min: prima - 1, max: ultima, value: v.attuale });
    const esito = h('p', { class: 'avviso', 'aria-live': 'polite' });
    sezioni.push(
      h('section', { class: 'card voce' },
        h('h2', { class: 'etichetta' }, 'Esame'),
        h('p', {}, v.pacchetto.nome),
        h('p', { class: 'tenue' }, `Data dell'esame: ${dataEstesa(v.pacchetto.esame)}`),
        h('p', { class: 'tenue' }, `Pagine del PDF: da ${prima} a ${ultima}`)),
      h('section', { class: 'card voce' },
        h('label', { class: 'etichetta', for: 'pagina' }, 'Ultima pagina letta'),
        h('p', { class: 'tenue' }, 'Se il conto non torna con il PDF, scrivi qui la pagina giusta.'),
        h('div', { class: 'riga' }, campo,
          h('button', { class: 'bottone primario', onclick: () => {
            const n = Number(campo.value);
            if (!Number.isFinite(n) || campo.value === '') return;
            app.cambia((d, ora) => correggiPagina(d, n, ora), { senzaRidisegno: true });
            campo.value = app.vista().attuale;
            esito.textContent = 'Fatto, pagina aggiornata.';
          } }, 'Salva')),
        esito));
  }

  sezioni.push(h('section', { class: 'card voce' },
    h('h2', { class: 'etichetta' }, 'Dati di prova'),
    h('p', { class: 'tenue' }, 'Questa versione usa un esame d\'esempio. Il backup arriverà con la versione definitiva.'),
    h('button', { class: 'bottone secondario', onclick: () => {
      if (confirm('Ricominciare da capo con i dati di prova?')) app.ricomincia();
    } }, 'Ricomincia da capo')));

  return h('div', { class: 'schermata impostazioni' },
    h('header', { class: 'testata' },
      h('button', { class: 'tondo', 'aria-label': 'Torna alla home', onclick: () => app.vai('home') }, icona('torna')),
      h('span', { class: 'titolo' }, 'Impostazioni'),
      h('span', { style: 'width:48px' })),
    sezioni);
}
