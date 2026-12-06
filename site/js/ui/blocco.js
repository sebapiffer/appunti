import { h, icona } from './dom.js';

/** Parola segreta, chiesta una volta sola. `entra(parola)` risolve true se è giusta. */
export default function blocco({ entra }) {
  const campo = h('input', { type: 'password', id: 'parola', autocomplete: 'off', placeholder: 'Parola segreta',
    'aria-label': 'Parola segreta', autocapitalize: 'none', autocorrect: 'off', spellcheck: 'false', enterkeyhint: 'go' });
  const esito = h('p', { class: 'avviso', 'aria-live': 'polite' });
  const bottone = h('button', { class: 'bottone primario', type: 'submit' }, 'Entra');

  async function invia(e) {
    e.preventDefault();
    if (!campo.value.trim()) return;
    bottone.disabled = true;
    bottone.textContent = '…';
    esito.textContent = '';
    if (!(await entra(campo.value))) {
      bottone.disabled = false;
      bottone.textContent = 'Entra';
      esito.textContent = 'Non è questa. Riprova.';
      campo.select();
    }
  }

  return h('div', { class: 'schermata benvenuta' },
    h('div', { class: 'diapositiva' },
      h('div', { class: 'cuore-grande' }, icona('cuore', { piena: true })),
      h('h1', {}, 'appunti')),
    h('form', { class: 'voce', onsubmit: invia }, campo, bottone, esito));
}
