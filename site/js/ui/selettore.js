import { h, icona, plurale, ripetitore, testataInterna } from './dom.js';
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
    testataInterna('Pagine lette', () => app.vai('home')),
    h('div', { class: 'contatore' }, meno, numero, piu),
    unita,
    h('div', { class: 'scorciatoie' }, scorciatoie),
    anteprima,
    conferma,
  );
}
