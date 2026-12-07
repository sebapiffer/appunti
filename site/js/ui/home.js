import { h, svg, icona, plurale } from './dom.js';
import { cornice } from './ricordi.js';
import { fotoDiEsame } from '../ricordi.js';
import { messaggioFine } from './fine-giornata.js';

export default function home(app) {
  const v = app.vista();
  if (v.tipo === 'nessuno') return senzaEsame(app, v);
  const nascondi = v.impostazioni.nascondiNumeri;
  if (v.chiuso) return serata(app, v, nascondi);

  return h('div', { class: 'schermata home' },
    testata(app, nascondi),
    cima(app, v, nascondi),
    cardOggi(v, nascondi),
    h('div', { class: 'azioni' },
      puoAggiungere(v)
        ? h('button', { class: 'bottone primario', onclick: () => app.vai('aggiungi') }, icona('piu'), 'Pagine lette')
        : null,
      h('button', { class: 'bottone secondario', onclick: () => app.vai('fine') }, icona('luna'), 'Chiudi per oggi'),
    ),
    h('section', { class: 'card' },
      h('ol', { class: 'percorso' }, v.percorso.map((c) =>
        h('li', { class: c.stato },
          h('span', { class: 'punto' }, c.stato === 'fatto' ? icona('cuore', { piena: true }) : null),
          h('span', { class: 'testo' }, c.titolo)))),
    ),
  );
}

const puoAggiungere = (v) => v.rimanenti > 0 && !v.giornoEsame;

function cima(app, v, nascondi) {
  return h('section', { class: 'cima' },
    anello(app, v.progresso, v.completo, nascondi),
    h('h1', { class: 'nome' }, v.pacchetto.nome),
    nascondi ? null : h('p', { class: 'tenue' },
      `${v.capitoliFatti} ${v.capitoliFatti === 1 ? 'capitolo' : 'capitoli'} su ${v.capitoliTotali}`),
    v.pill ? h('span', { class: 'pill' }, icona('cuore', { piena: true }),
      v.pill === 'anticipo' ? 'Sei in anticipo' : 'Sei in linea') : null);
}

/**
 * Giornata chiusa (fino alle 05:00): la pagina si svuota. Restano solo i progressi
 * e la frase della sera (la dedica, o il fatto del giorno); "Pagine lette" in disparte.
 */
function serata(app, v, nascondi) {
  return h('div', { class: 'schermata home serata' },
    testata(app, nascondi),
    h('div', { class: 'centro-sera' },
      cima(app, v, nascondi),
      h('div', { class: 'frase-sera' },
        h('span', { class: 'battito' }, icona('cuore', { piena: true })),
        h('p', { class: 'dedica' }, v.ricordo?.dedica ?? messaggioFine(v)))),
    puoAggiungere(v)
      ? h('button', { class: 'bottone leggero', onclick: () => app.vai('aggiungi') }, icona('piu'), 'Pagine lette')
      : null);
}

function testata(app, nascondi) {
  return h('header', { class: 'testata' },
    h('span', { class: 'marchio' }, 'appunti'),
    h('div', { class: 'gruppo' },
      h('button', {
        class: 'tondo', 'aria-pressed': String(nascondi),
        'aria-label': nascondi ? 'Mostra i numeri' : 'Nascondi i numeri',
        onclick: () => app.cambia((d) => { d.impostazioni.nascondiNumeri = !d.impostazioni.nascondiNumeri; }),
      }, icona(nascondi ? 'occhioChiuso' : 'occhio')),
      h('button', { class: 'tondo', 'aria-label': 'Impostazioni', onclick: () => app.vai('impostazioni') },
        icona('impostazioni')),
    ));
}

const RAGGIO = 76;
const CIRCONFERENZA = 2 * Math.PI * RAGGIO;

function anello(app, progresso, completo, nascondi) {
  // Parte dal valore mostrato l'ultima volta e scorre morbido fino a quello nuovo.
  const da = app.ultimoProgresso ?? progresso;
  app.ultimoProgresso = progresso;
  const arco = svg('circle', { class: 'avanzamento', cx: 86, cy: 86, r: RAGGIO, stroke: 'url(#sfumatura)',
    'stroke-dasharray': CIRCONFERENZA, 'stroke-dashoffset': CIRCONFERENZA * (1 - da) });
  requestAnimationFrame(() => requestAnimationFrame(() =>
    arco.setAttribute('stroke-dashoffset', CIRCONFERENZA * (1 - progresso))));

  const percento = Math.floor(progresso * 100);
  return h('div', { class: 'anello', role: 'img',
    'aria-label': nascondi ? 'Avanzamento del programma' : `Programma fatto al ${percento} per cento` },
    svg('svg', { viewBox: '0 0 172 172' },
      svg('defs', {}, svg('linearGradient', { id: 'sfumatura', x1: 0, y1: 0, x2: 1, y2: 1 },
        svg('stop', { offset: '0', class: 'stop-1' }), svg('stop', { offset: '1', class: 'stop-2' }))),
      svg('circle', { class: 'fondo', cx: 86, cy: 86, r: RAGGIO }), arco),
    h('div', { class: 'centro' },
      completo || nascondi ? icona('cuore', { piena: true }) : `${percento}%`));
}

function cardOggi(v, nascondi) {
  if (v.completo || v.giornoEsame) {
    return h('section', { class: 'card oggi' },
      h('p', { class: 'argomento' }, v.completo ? 'Hai completato tutto il programma.' : 'In bocca al lupo, oggi.'));
  }

  const { capitolo, argomento } = v.qui;
  const quota = v.traguardo ? Math.min(1, v.fatteOggi / v.traguardo) : 0;
  const numeri = v.traguardo
    ? `${plurale(v.fatteOggi, 'pagina', 'pagine')} su ${v.traguardo}`
    : plurale(v.fatteOggi, 'pagina', 'pagine');
  const aRiposo = () => (v.raggiunto
    ? h('span', { class: 'raggiunto' }, icona('cuore', { piena: true }), 'Fatto per oggi')
    : v.chiuso ? 'A domani' : '');

  // I numeri compaiono solo al tocco (e mai con l'occhio chiuso).
  let aperta = false;
  const dettaglio = h('span', { class: 'dettaglio' });
  const mostra = () => dettaglio.replaceChildren(aperta ? numeri : aRiposo());
  mostra();

  return h('button', {
    class: 'card oggi', disabled: nascondi,
    onclick: () => { aperta = !aperta; mostra(); },
  },
    h('span', { class: 'etichetta' }, v.inRipasso ? 'Ripasso' : 'Oggi'),
    h('span', { class: 'argomento' }, argomento?.titolo ?? capitolo.titolo),
    argomento ? h('span', { class: 'tenue' }, capitolo.titolo) : null,
    v.traguardo ? h('span', { class: 'barra' }, h('span', { style: `width:${quota * 100}%` })) : null,
    dettaglio,
  );
}

function senzaEsame(app, v) {
  const prossimo = v.prossimi[0];
  // Esame concluso: la sua foto (scelta la prima volta che si vede questa schermata).
  if (v.concluso && fotoDiEsame(app.dati, v.concluso.id, app.ricordi)) app.cambia(() => {}, { senzaRidisegno: true });
  const foto = v.concluso ? app.dati.pacchetti.find((p) => p.id === v.concluso.id)?.ricordo : null;
  return h('div', { class: 'schermata home' },
    testata(app, v.impostazioni?.nascondiNumeri ?? false),
    h('section', { class: 'cima vuota' },
      foto?.foto ? cornice(app, foto.foto) : h('div', { class: 'cuore-grande' }, icona('cuore', { piena: true })),
      v.concluso ? h('p', { class: 'nome' }, `${v.concluso.dati.nome}: fatto.`) : null,
      foto?.dedica ? h('p', { class: 'dedica' }, foto.dedica) : null),
    h('div', { class: 'azioni' },
      prossimo
        ? h('button', { class: 'bottone primario', onclick: () => app.attiva(prossimo.id) },
          `Inizia ${prossimo.dati.nome}`)
        : null,
      h('button', { class: prossimo ? 'bottone secondario' : 'bottone primario', onclick: () => app.vai('nuovo-esame') },
        icona('piu'), 'Nuovo esame')));
}
