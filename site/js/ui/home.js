import { h, svg, icona, plurale } from './dom.js';
import { cornice } from './ricordi.js';
import { fotoDiEsame } from '../ricordi.js';
import { messaggioFine } from './fine-giornata.js';

export default function home(app) {
  const v = app.vista();
  if (v.tipo === 'nessuno') return senzaEsame(app, v);
  if (v.chiuso) return serata(app, v);

  return h('div', { class: 'schermata home' },
    testata(app),
    cima(app, v),
    cardOggi(app, v),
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

function cima(app, v) {
  // La pill compare con una piccola molla solo quando cambia, non a ogni ritorno in home.
  const pillNuova = app.ultimaPill !== undefined && app.ultimaPill !== v.pill;
  app.ultimaPill = v.pill;
  return h('section', { class: 'cima' },
    anello(app, v.progresso, v.completo),
    h('h1', { class: 'nome' }, v.pacchetto.nome),
    h('p', { class: 'tenue' },
      `${v.capitoliFatti} ${v.capitoliFatti === 1 ? 'capitolo' : 'capitoli'} su ${v.capitoliTotali}`),
    v.pill ? h('span', { class: pillNuova ? 'pill nuova' : 'pill' }, icona('cuore', { piena: true }),
      v.pill === 'anticipo' ? 'Sei in anticipo' : 'Sei in linea') : null);
}

/**
 * Giornata chiusa (fino alle 05:00): la pagina si svuota. Restano solo i progressi
 * e la frase della sera (la dedica, o il fatto del giorno); "Pagine lette" in disparte.
 */
function serata(app, v) {
  return h('div', { class: 'schermata home serata' },
    testata(app),
    h('div', { class: 'centro-sera' },
      cima(app, v),
      h('div', { class: 'frase-sera' },
        h('span', { class: 'battito' }, icona('cuore', { piena: true })),
        h('p', { class: 'dedica' }, v.ricordo?.dedica ?? messaggioFine(v)))),
    puoAggiungere(v)
      ? h('button', { class: 'bottone leggero', onclick: () => app.vai('aggiungi') }, icona('piu'), 'Pagine lette')
      : null);
}

function testata(app) {
  return h('header', { class: 'testata' },
    h('span', { class: 'marchio' }, 'appunti'),
    h('button', { class: 'tondo', 'aria-label': 'Impostazioni', onclick: () => app.vai('impostazioni') },
      icona('impostazioni')));
}

const RAGGIO = 76;
const CIRCONFERENZA = 2 * Math.PI * RAGGIO;

/** Esegue `passo` al prossimo fotogramma utile (dopo che il valore di partenza è stato disegnato). */
const dopoIlDisegno = (passo) => requestAnimationFrame(() => requestAnimationFrame(passo));

const movimentoRidotto = () => globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

/** Conta da `da` ad `a` con la stessa curva dell'anello (uscita morbida), in `durata` ms. */
function conta(el, da, a, durata, formato) {
  el.textContent = formato(da);
  if (da === a || movimentoRidotto()) { el.textContent = formato(a); return; }
  let inizio = null;
  const giro = (t) => {
    inizio ??= t;
    const x = Math.min(1, (t - inizio) / durata);
    const morbida = 1 - (1 - x) ** 5;
    el.textContent = formato(Math.round(da + (a - da) * morbida));
    if (x < 1) requestAnimationFrame(giro);
  };
  dopoIlDisegno(giro);
}

function anello(app, progresso, completo) {
  // Alla prima apertura si riempie da zero; poi parte dal valore mostrato l'ultima volta.
  const da = app.ultimoProgresso ?? 0;
  app.ultimoProgresso = progresso;
  const arco = svg('circle', { class: 'avanzamento', cx: 86, cy: 86, r: RAGGIO, stroke: 'url(#sfumatura)',
    'stroke-dasharray': CIRCONFERENZA, 'stroke-dashoffset': CIRCONFERENZA * (1 - da) });
  dopoIlDisegno(() => arco.setAttribute('stroke-dashoffset', CIRCONFERENZA * (1 - progresso)));

  const percento = Math.floor(progresso * 100);
  const centro = h('div', { class: 'centro' });
  if (completo) centro.append(icona('cuore', { piena: true }));
  else conta(centro, Math.floor(da * 100), percento, 1400, (n) => `${n}%`);
  return h('div', { class: 'anello', role: 'img', 'aria-label': `Programma fatto al ${percento} per cento` },
    svg('svg', { viewBox: '0 0 172 172' },
      svg('defs', {}, svg('linearGradient', { id: 'sfumatura', x1: 0, y1: 0, x2: 1, y2: 1 },
        svg('stop', { offset: '0', class: 'stop-1' }), svg('stop', { offset: '1', class: 'stop-2' }))),
      svg('circle', { class: 'fondo', cx: 86, cy: 86, r: RAGGIO }), arco),
    centro);
}

function cardOggi(app, v) {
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

  // I numeri compaiono solo al tocco, con una dissolvenza breve.
  let aperta = false;
  const dettaglio = h('span', { class: 'dettaglio' });
  const mostra = (classe) => dettaglio.replaceChildren(h('span', { class: classe }, aperta ? numeri : aRiposo()));
  mostra();

  // La barra scorre dal valore mostrato l'ultima volta (da zero alla prima apertura).
  const riempimento = h('span', { style: `width:${Math.min(app.ultimaQuota ?? 0, quota) * 100}%` });
  app.ultimaQuota = quota;
  dopoIlDisegno(() => { riempimento.style.width = `${quota * 100}%`; });

  return h('button', {
    class: 'card oggi',
    onclick: () => { aperta = !aperta; mostra('cambio'); },
  },
    h('span', { class: 'etichetta' }, v.inRipasso ? 'Ripasso' : 'Oggi'),
    h('span', { class: 'argomento' }, argomento?.titolo ?? capitolo.titolo),
    argomento ? h('span', { class: 'tenue' }, capitolo.titolo) : null,
    v.traguardo ? h('span', { class: 'barra' }, riempimento) : null,
    dettaglio,
  );
}

function senzaEsame(app, v) {
  const prossimo = v.prossimi[0];
  // Esame concluso: la sua foto (scelta la prima volta che si vede questa schermata).
  if (v.concluso && fotoDiEsame(app.dati, v.concluso.id, app.ricordi)) app.cambia(() => {}, { senzaRidisegno: true });
  const foto = v.concluso ? app.dati.pacchetti.find((p) => p.id === v.concluso.id)?.ricordo : null;
  return h('div', { class: 'schermata home' },
    testata(app),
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
