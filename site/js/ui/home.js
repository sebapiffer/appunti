import { h, svg, icona, plurale } from './dom.js';

export default function home(app) {
  const v = app.vista();
  if (v.tipo === 'nessuno') return senzaEsame(app, v);
  const nascondi = v.impostazioni.nascondiNumeri;

  return h('div', { class: 'schermata home' },
    testata(app, nascondi),
    app.suggerisciHome ? suggerimentoHome() : null,
    h('section', { class: 'cima' },
      anello(app, v.progresso, v.completo, nascondi),
      h('h1', { class: 'nome' }, v.pacchetto.nome),
      nascondi ? null : h('p', { class: 'tenue' },
        `${v.capitoliFatti} ${v.capitoliFatti === 1 ? 'capitolo' : 'capitoli'} su ${v.capitoliTotali} completati`),
      v.pill ? h('span', { class: 'pill' }, v.pill === 'anticipo' ? 'Sei in anticipo' : 'Sei in linea') : null,
    ),
    cardOggi(v, nascondi),
    h('div', { class: 'azioni' },
      v.rimanenti > 0 && !v.giornoEsame
        ? h('button', { class: 'bottone primario', onclick: () => app.vai('aggiungi') }, 'Aggiungi pagine')
        : null,
      h('button', { class: 'bottone secondario', onclick: () => app.vai('fine') }, 'Chiudi per oggi'),
    ),
    h('section', { class: 'card' },
      h('h2', { class: 'etichetta' }, 'Il percorso'),
      h('ol', { class: 'percorso' }, v.percorso.map((c) =>
        h('li', { class: c.stato },
          h('span', { class: 'punto' }, c.stato === 'fatto' ? icona('spunta') : null),
          h('span', { class: 'testo' }, c.titolo)))),
    ),
  );
}

function suggerimentoHome() {
  return h('section', { class: 'card suggerimento' },
    h('p', {}, 'Per averla come app: tocca ', h('strong', {}, 'Condividi'), ', poi ',
      h('strong', {}, 'Aggiungi alla schermata Home'), '.'),
    h('p', { class: 'tenue' }, 'Aprila sempre dall\'icona: è lì che tiene i tuoi progressi.'));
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
  const arco = svg('circle', { class: 'avanzamento', cx: 86, cy: 86, r: RAGGIO,
    'stroke-dasharray': CIRCONFERENZA, 'stroke-dashoffset': CIRCONFERENZA * (1 - da) });
  requestAnimationFrame(() => requestAnimationFrame(() =>
    arco.setAttribute('stroke-dashoffset', CIRCONFERENZA * (1 - progresso))));

  const percento = Math.floor(progresso * 100);
  return h('div', { class: 'anello', role: 'img',
    'aria-label': nascondi ? 'Avanzamento del programma' : `Programma fatto al ${percento} per cento` },
    svg('svg', { viewBox: '0 0 172 172' },
      svg('circle', { class: 'fondo', cx: 86, cy: 86, r: RAGGIO }), arco),
    h('div', { class: 'centro' },
      completo ? icona('spunta')
        : nascondi ? null
          : h('div', {}, `${percento}%`, h('small', {}, 'del programma'))));
}

function cardOggi(v, nascondi) {
  if (v.completo) {
    return h('section', { class: 'card oggi' },
      h('span', { class: 'etichetta' }, 'Oggi'),
      h('p', { class: 'argomento' }, 'Hai completato tutto il programma.'),
      h('p', { class: 'tenue' }, 'Ora c\'è spazio per ripassare con calma.'));
  }
  if (v.giornoEsame) {
    return h('section', { class: 'card oggi' },
      h('span', { class: 'etichetta' }, 'Oggi'),
      h('p', { class: 'argomento' }, 'Oggi è il giorno dell\'esame.'),
      h('p', { class: 'tenue' }, 'In bocca al lupo.'));
  }

  const { capitolo, argomento } = v.qui;
  const quota = v.traguardo ? Math.min(1, v.fatteOggi / v.traguardo) : 0;
  const numeri = v.traguardo
    ? `Oggi ${plurale(v.fatteOggi, 'pagina', 'pagine')} · traguardo ${v.traguardo}`
    : `Oggi ${plurale(v.fatteOggi, 'pagina', 'pagine')}`;
  const aRiposo = () => (v.raggiunto
    ? h('span', { class: 'raggiunto' }, icona('spunta'), 'Traguardo di oggi raggiunto')
    : v.chiuso ? 'Giornata chiusa. A domani.' : '');

  // I numeri compaiono solo al tocco (e mai con l'occhio chiuso).
  let aperta = false;
  const dettaglio = h('span', { class: 'dettaglio' });
  const mostra = () => dettaglio.replaceChildren(aperta ? numeri : aRiposo());
  mostra();

  return h('button', {
    class: 'card oggi', disabled: nascondi,
    onclick: () => { aperta = !aperta; mostra(); },
  },
    h('span', { class: 'etichetta' }, v.inRipasso ? 'Settimana di ripasso' : 'Oggi'),
    h('span', { class: 'argomento' }, argomento?.titolo ?? capitolo.titolo),
    argomento ? h('span', { class: 'tenue' }, capitolo.titolo) : null,
    v.traguardo ? h('span', { class: 'barra' }, h('span', { style: `width:${quota * 100}%` })) : null,
    dettaglio,
  );
}

function senzaEsame(app, v) {
  const prossimo = v.prossimi[0];
  const primaVolta = app.dati.pacchetti.length === 0;
  return h('div', { class: 'schermata home' },
    testata(app, v.impostazioni?.nascondiNumeri ?? false),
    app.suggerisciHome ? suggerimentoHome() : null,
    h('section', { class: 'card oggi' },
      primaVolta
        ? [h('span', { class: 'etichetta' }, 'Benvenuta'),
          h('p', { class: 'argomento' }, 'Per cominciare, aggiungi il tuo esame.'),
          h('p', { class: 'tenue' }, 'Servono gli appunti esportati da Obsidian (.md) e il loro PDF.')]
        : v.concluso
          ? [h('span', { class: 'etichetta' }, 'Esame concluso'),
            h('p', { class: 'argomento' }, v.concluso.dati.nome),
            h('p', { class: 'tenue' }, 'Questo percorso è completo.')]
          : h('p', { class: 'argomento' }, 'Nessun esame in corso.')),
    h('div', { class: 'azioni' },
      prossimo
        ? h('button', { class: 'bottone primario', onclick: () => app.attiva(prossimo.id) },
          `Inizia ${prossimo.dati.nome}`)
        : null,
      h('button', { class: prossimo ? 'bottone secondario' : 'bottone primario', onclick: () => app.vai('nuovo-esame') },
        'Aggiungi un esame')));
}
