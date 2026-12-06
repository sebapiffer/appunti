import { h, icona, plurale } from './dom.js';
import { campo } from './esami.js';
import { titoliDaMarkdown, indiceDocumento, trovaPagine, scheletroPacchetto } from '../titoli.js';
import { leggiPdf, caricaPdfjs } from '../pdf.js';
import { valida } from '../pacchetti.js';
import { nuovoEsame, idEsame } from '../stato.js';

/** Nome proposto dal file: "07. Singoli contratti (ridotto).md" → "Singoli contratti". */
export function nomeDaFile(nome) {
  return nome.replace(/\.[^.]+$/, '').replace(/^\s*\d+[.)\s-]+/, '').replace(/\s*\([^)]*\)\s*$/, '').trim();
}

export default function nuovoEsameSchermata(app) {
  const radice = h('div', { class: 'schermata nuovo-esame' });
  const testata = h('header', { class: 'testata' },
    h('button', { class: 'tondo', 'aria-label': 'Torna agli esami', onclick: () => app.vai('esami') }, icona('torna')),
    h('span', { class: 'titolo' }, 'Nuovo esame'),
    h('span', { style: 'width:48px' }));

  // --- Modulo ---
  const fileMd = h('input', { type: 'file', id: 'file-md', class: 'nascosto',
    accept: '.md,.markdown,.txt,text/markdown,text/plain' });
  const filePdf = h('input', { type: 'file', id: 'file-pdf', class: 'nascosto', accept: '.pdf,application/pdf' });
  const nomeMd = h('span', { class: 'tenue' }, 'Nessun file scelto');
  const nomePdf = h('span', { class: 'tenue' }, 'Nessun file scelto');
  const nome = h('input', { type: 'text', id: 'nome', autocomplete: 'off' });
  const data = h('input', { type: 'date', id: 'data' });
  const ripasso = h('input', { type: 'number', id: 'ripasso', inputmode: 'numeric', min: 0, max: 60, value: 7 });
  const pagine = h('input', { type: 'number', id: 'pagine', inputmode: 'numeric', min: 1 });
  const campoPagine = campo('Quante pagine ha il PDF?', pagine);
  const esito = h('p', { class: 'avviso', 'aria-live': 'polite' });
  const leggi = h('button', { class: 'bottone primario', onclick: () => analizza() }, 'Leggi i capitoli');

  fileMd.addEventListener('change', () => {
    const f = fileMd.files?.[0];
    nomeMd.textContent = f ? f.name : 'Nessun file scelto';
    if (f && !nome.value) nome.value = nomeDaFile(f.name);
  });
  filePdf.addEventListener('change', () => {
    const f = filePdf.files?.[0];
    nomePdf.textContent = f ? f.name : 'Nessun file scelto';
    campoPagine.hidden = Boolean(f);
  });

  const modulo = h('div', { class: 'schermata' }, testata,
    h('p', { class: 'tenue' }, 'Scegli gli appunti esportati da Obsidian e il loro PDF: i capitoli e le pagine li trovo io.'),
    h('section', { class: 'card voce' },
      h('span', { class: 'etichetta' }, 'Appunti (.md)'),
      h('label', { class: 'bottone secondario scelta', for: 'file-md' }, 'Scegli il file degli appunti'),
      fileMd, nomeMd,
      h('span', { class: 'etichetta' }, 'PDF degli appunti'),
      h('label', { class: 'bottone secondario scelta', for: 'file-pdf' }, 'Scegli il PDF'),
      filePdf, nomePdf),
    h('section', { class: 'card voce' },
      campo('Nome dell\'esame', nome), campo('Data dell\'esame', data),
      campo('Giorni di ripasso prima dell\'esame', ripasso), campoPagine),
    leggi, esito);

  async function analizza() {
    esito.textContent = '';
    const md = fileMd.files?.[0];
    const pdf = filePdf.files?.[0];
    const giorni = Number(ripasso.value);
    if (!md) return void (esito.textContent = 'Scegli il file degli appunti (.md).');
    if (!nome.value.trim()) return void (esito.textContent = 'Scrivi il nome dell\'esame.');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(data.value)) return void (esito.textContent = 'Scegli la data dell\'esame.');
    if (!(giorni >= 0 && giorni <= 60)) return void (esito.textContent = 'I giorni di ripasso vanno da 0 a 60.');
    if (!pdf && !(Number(pagine.value) >= 1)) return void (esito.textContent = 'Senza PDF mi serve il numero di pagine.');

    leggi.disabled = true;
    leggi.textContent = pdf ? 'Leggo il PDF…' : 'Leggo gli appunti…';
    try {
      const titoli = titoliDaMarkdown(await md.text(), { capitoli: 1, argomenti: 3 });
      if (!titoli.titoli.some((t) => t.livello === 'capitolo')) {
        throw new Error('Negli appunti non ho trovato capitoli (titoli che iniziano con un solo #).');
      }
      let lettura = { pagine: null, segnalibri: [], numeroPagine: Math.round(Number(pagine.value)) };
      if (pdf) lettura = await leggiPdf(await caricaPdfjs(), await pdf.arrayBuffer());
      const risultati = trovaPagine(titoli, {
        indice: lettura.pagine ? indiceDocumento(lettura.pagine) : null,
        segnalibri: lettura.segnalibri, numeroPagine: lettura.numeroPagine,
      });
      const id = idEsame(app.dati, nome.value.trim());
      const pacchetto = scheletroPacchetto(risultati, { numeroPagine: lettura.numeroPagine, id, nome: nome.value.trim() });
      pacchetto.esame = data.value;
      pacchetto.ripassoGiorni = Math.round(giorni);
      const stimati = new Set(risultati.filter((r) => r.livello === 'capitolo' && r.metodo === 'stima').map((r) => r.titolo));
      radice.replaceChildren(anteprima(pacchetto, stimati, Boolean(pdf)));
    } catch (e) {
      esito.textContent = e.message?.startsWith('Negli appunti') ? e.message
        : 'Non riesco a leggere i file. Controlla che siano gli appunti (.md) e il loro PDF.';
      leggi.disabled = false;
      leggi.textContent = 'Leggi i capitoli';
    }
  }

  function anteprima(pacchetto, stimati, conPdf) {
    const campiPagina = pacchetto.capitoli.map((c, i) =>
      h('input', { type: 'number', inputmode: 'numeric', class: 'pagina-capitolo', id: `cap-${i}`,
        min: 1, max: pacchetto.pagine.ultima, value: c.pagina, 'aria-label': `Pagina di ${c.titolo}` }));
    const ultima = h('input', { type: 'number', inputmode: 'numeric', id: 'ultima', min: 1, value: pacchetto.pagine.ultima });
    const avviso = h('p', { class: 'avviso', 'aria-live': 'polite' });

    function salva() {
      const p = structuredClone(pacchetto);
      p.pagine.ultima = Math.round(Number(ultima.value));
      p.capitoli.forEach((c, i) => {
        c.pagina = Math.round(Number(campiPagina[i].value));
        const fine = p.capitoli[i + 1] ? Number(campiPagina[i + 1].value) : p.pagine.ultima;
        let prec = c.pagina;
        for (const a of c.argomenti) { a.pagina = Math.min(Math.max(a.pagina, prec), Math.max(prec, fine)); prec = a.pagina; }
      });
      p.pagine.prima = p.capitoli[0].pagina;
      if (valida(p).length) {
        avviso.textContent = 'Le pagine dei capitoli vanno in ordine crescente, entro l\'ultima pagina.';
        return;
      }
      app.cambia((d, ora) => nuovoEsame(d, p, ora), { senzaRidisegno: true });
      app.vai(app.dati.pacchetti.find((x) => x.id === p.id).stato === 'attivo' ? 'home' : 'esami');
    }

    return h('div', { class: 'schermata' },
      h('header', { class: 'testata' },
        h('button', { class: 'tondo', 'aria-label': 'Torna al modulo', onclick: () => radice.replaceChildren(modulo) }, icona('torna')),
        h('span', { class: 'titolo' }, pacchetto.nome),
        h('span', { style: 'width:48px' })),
      h('p', { class: 'tenue' }, `Ho trovato ${plurale(pacchetto.capitoli.length, 'capitolo', 'capitoli')}. ` +
        (conPdf ? 'Controlla le pagine e correggi quelle che non tornano.'
          : 'Senza PDF le pagine sono stimate: correggile se le conosci.')),
      h('section', { class: 'card' },
        h('ol', { class: 'elenco-capitoli' }, pacchetto.capitoli.map((c, i) =>
          h('li', {},
            h('span', { class: 'testo' }, c.titolo,
              stimati.has(c.titolo) && conPdf ? h('small', { class: 'tenue' }, 'pagina stimata') : null),
            campiPagina[i])))),
      h('section', { class: 'card voce' }, campo('Ultima pagina del programma', ultima)),
      h('button', { class: 'bottone primario', onclick: salva }, 'Salva l\'esame'),
      avviso);
  }

  radice.replaceChildren(modulo);
  return radice;
}
