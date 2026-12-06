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
};
export function icona(nome) {
  return svg('svg', { viewBox: '0 0 24 24', class: 'icona', 'aria-hidden': 'true' },
    svg('path', { d: TRATTI[nome] }));
}

export const plurale = (n, uno, molti) => `${n} ${n === 1 ? uno : molti}`;
