// Piccolo aiuto per costruire il DOM senza innerHTML (i titoli arrivano dai pacchetti).

export function h(tag, attributi = {}, ...figli) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attributi ?? {})) {
    if (v == null || v === false) continue;
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'class') el.className = v;
    else if (k === 'style') el.style.cssText = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const f of figli.flat(Infinity)) {
    if (f == null || f === false) continue;
    el.append(f instanceof Node ? f : String(f));
  }
  return el;
}

const NS = 'http://www.w3.org/2000/svg';
export function svg(tag, attributi = {}, ...figli) {
  const el = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attributi)) el.setAttribute(k, v);
  el.append(...figli);
  return el;
}

/** Icone a tratto, 24×24. */
const TRATTI = {
  occhio: 'M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6Z',
  occhioChiuso: 'M3 3l18 18 M10.6 5.1A10 10 0 0 1 12 5c6.4 0 10 7 10 7a17 17 0 0 1-3.2 4 M6.6 6.6C3.9 8.4 2 12 2 12s3.6 7 10 7a9.7 9.7 0 0 0 5.4-1.6 M9.9 9.9a3 3 0 0 0 4.2 4.2',
  impostazioni: 'M4 7h10 M18 7h2 M4 17h4 M12 17h8 M16 5v4 M10 15v4',
  torna: 'M15 5l-7 7 7 7',
  meno: 'M5 12h14',
  piu: 'M12 5v14 M5 12h14',
  spunta: 'M5 12.5l4.5 4.5L19 7.5',
  cuore: 'M12 20.3s-7.4-4.5-9.3-9C1.2 7.8 3.3 4.6 6.6 4.6c2.2 0 3.7 1.3 5.4 3.2 1.7-1.9 3.2-3.2 5.4-3.2 3.3 0 5.4 3.2 3.9 6.7-1.9 4.5-9.3 9-9.3 9Z',
  condividi: 'M12 3v12 M8 7l4-4 4 4 M6 11H5v9h14v-9h-1',
  aggiungiHome: 'M7 4h10a3 3 0 0 1 3 3v10a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3V7a3 3 0 0 1 3-3Z M12 8.5v7 M8.5 12h7',
  file: 'M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8l-5-5Z M14 3v5h5',
  luna: 'M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5Z',
};
/** Icona a tratto; `piena` la riempie (per il cuore). */
export function icona(nome, { piena = false } = {}) {
  return svg('svg', { viewBox: '0 0 24 24', class: piena ? 'icona piena' : 'icona', 'aria-hidden': 'true' },
    svg('path', { d: TRATTI[nome] }));
}

/** Testata delle schermate interne: freccia, titolo, spazio a destra. */
export function testataInterna(titolo, torna, etichetta = 'Torna alla home') {
  return h('header', { class: 'testata' },
    h('button', { class: 'tondo', 'aria-label': etichetta, onclick: torna }, icona('torna')),
    h('span', { class: 'titolo' }, titolo),
    h('span', { style: 'width:48px' }));
}

/**
 * Pressione prolungata che accelera, con pointer events.
 * Il primo passo è immediato; poi si ripete sempre più in fretta, e dopo un po' va di 5 in 5.
 */
export function ripetitore(bottone, passo) {
  let timer = null;
  const ferma = () => { clearTimeout(timer); timer = null; };

  bottone.addEventListener('pointerdown', (e) => {
    if (bottone.disabled) return;
    e.preventDefault();
    bottone.setPointerCapture?.(e.pointerId);
    let giri = 0;
    passo(1);
    const giro = () => {
      giri += 1;
      passo(giri > 20 ? 5 : 1);
      if (bottone.disabled) return ferma();
      timer = setTimeout(giro, Math.max(45, 160 - giri * 8));
    };
    timer = setTimeout(giro, 420);
  });
  for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) bottone.addEventListener(ev, ferma);
  bottone.addEventListener('contextmenu', (e) => e.preventDefault());
  bottone.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); passo(1); }
  });
}

export const plurale = (n, uno, molti) => `${n} ${n === 1 ? uno : molti}`;
