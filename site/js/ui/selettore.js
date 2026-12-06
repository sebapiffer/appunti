import { h, icona, plurale } from './dom.js';
import { posizione } from '../pacchetti.js';
import { aggiungiPagine } from '../stato.js';

export default function selettore(app) {
  const v = app.vista();
  if (v.tipo !== 'attivo' || v.rimanenti <= 0) { app.vai('home'); return h('div'); }

  const max = v.rimanenti;
  const limita = (n) => Math.min(max, Math.max(1, n));
  let valore = limita(v.impostazioni.ultimoPasso ?? 5);

  const numero = h('output', { class: 'numero-grande', 'aria-live': 'polite' });
  const unita = h('p', { class: 'sotto-numero' });
  const anteprima = h('p', { class: 'anteprima' });
  const meno = h('button', { class: 'passo', 'aria-label': 'Una pagina in meno' }, icona('meno'));
  const piu = h('button', { class: 'passo', 'aria-label': 'Una pagina in più' }, icona('piu'));
  const scorciatoie = [5, 10, 20].map((n) =>
    h('button', { onclick: () => imposta(valore + n) }, `+${n}`));
  const conferma = h('button', { class: 'bottone primario',
    onclick: () => { app.cambia((d, ora) => aggiungiPagine(d, valore, ora), { senzaRidisegno: true }); app.vai('home'); } });

  function imposta(n) {
    valore = limita(n);
    numero.textContent = valore;
    unita.textContent = valore === 1 ? 'pagina' : 'pagine';
    const arrivo = v.attuale + valore;
    const { capitolo, argomento } = posizione(v.pacchetto, arrivo);
    const titolo = h('strong', {}, argomento?.titolo ?? capitolo.titolo);
    anteprima.replaceChildren(...(v.impostazioni.nascondiNumeri
      ? ['Arrivi a ', titolo]
      : [`Arrivi a pagina ${arrivo}, `, titolo]));
    meno.disabled = valore <= 1;
    piu.disabled = valore >= max;
    scorciatoie.forEach((b) => { b.disabled = valore >= max; });
    conferma.textContent = `Aggiungi ${plurale(valore, 'pagina', 'pagine')}`;
  }

  ripetitore(meno, (passo) => imposta(valore - passo));
  ripetitore(piu, (passo) => imposta(valore + passo));
  imposta(valore);

  return h('div', { class: 'schermata selettore' },
    h('header', { class: 'testata' },
      h('button', { class: 'tondo', 'aria-label': 'Torna alla home', onclick: () => app.vai('home') }, icona('torna')),
      h('span', { class: 'titolo' }, 'Aggiungi pagine'),
      h('span', { style: 'width:48px' })),
    h('div', { class: 'contatore' }, meno, numero, piu),
    unita,
    h('div', { class: 'scorciatoie' }, scorciatoie),
    anteprima,
    conferma,
  );
}

/**
 * Pressione prolungata che accelera, con pointer events.
 * Il primo passo è immediato; poi si ripete sempre più in fretta, e dopo un po' va di 5 in 5.
 */
function ripetitore(bottone, passo) {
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
