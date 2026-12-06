import { h } from './dom.js';

/** Parola segreta, chiesta una volta sola. `entra(parola)` risolve true se è giusta. */
export default function blocco({ entra }) {
  const campo = h('input', { type: 'password', id: 'parola', autocomplete: 'off',
    autocapitalize: 'none', autocorrect: 'off', spellcheck: 'false', enterkeyhint: 'go' });
  const esito = h('p', { class: 'avviso', 'aria-live': 'polite' });
  const bottone = h('button', { class: 'bottone primario', type: 'submit' }, 'Entra');

  async function invia(e) {
    e.preventDefault();
    if (!campo.value.trim()) return;
    bottone.disabled = true;
    bottone.textContent = 'Un momento…';
    esito.textContent = '';
    const giusta = await entra(campo.value);
    if (!giusta) {
      bottone.disabled = false;
      bottone.textContent = 'Entra';
      esito.textContent = 'Non è la parola giusta. Riprova con calma.';
      campo.select();
    }
  }

  return h('div', { class: 'schermata blocco' },
    h('div', { class: 'cima' },
      h('h1', { class: 'nome' }, 'appunti'),
      h('p', { class: 'tenue' }, 'Scrivi la parola segreta. Te la chiederò solo questa volta.')),
    h('form', { class: 'voce', onsubmit: invia },
      h('label', { class: 'etichetta', for: 'parola' }, 'Parola segreta'),
      campo, bottone, esito));
}
