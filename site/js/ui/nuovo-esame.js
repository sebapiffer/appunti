import { h, icona, testataInterna, ripetitore } from './dom.js';
import { puntini } from './benvenuta.js';
import { campo } from './esami.js';
import { titoliDaMarkdown, indiceDocumento, trovaPagine, risultatiDaSegnalibri, scheletroPacchetto } from '../titoli.js';
import { leggiPdf, caricaPdfjs } from '../pdf.js';
import { valida } from '../pacchetti.js';
import { nuovoEsame, idEsame } from '../stato.js';

/** Nome proposto dal file: "07. Singoli contratti (ridotto).md" → "Singoli contratti". */
export function nomeDaFile(nome) {
  return nome.replace(/\.[^.]+$/, '').replace(/^\s*\d+[.)\s-]+/, '').replace(/\s*\([^)]*\)\s*$/, '').trim();
}

const dataValida = (s) => /^\d{4}-\d{2}-\d{2}$/.test(s);

/** Nuovo esame in quattro passi: appunti → esame → ripasso → capitoli. */
export default function nuovoEsameSchermata(app) {
  const radice = h('div', { class: 'schermata nuovo-esame' });
  let passo = 0;
  let ripasso = 7;
  let pacchetto = null;
  let stimati = new Set();

  // Elementi creati una volta: i valori restano passando da un passo all'altro.
  const fileMd = h('input', { type: 'file', id: 'file-md', class: 'nascosto',
    accept: '.md,.markdown,.txt,text/markdown,text/plain' });
  const filePdf = h('input', { type: 'file', id: 'file-pdf', class: 'nascosto', accept: '.pdf,application/pdf' });
  const nome = h('input', { type: 'text', id: 'nome', autocomplete: 'off' });
  const data = h('input', { type: 'date', id: 'data' });
  const pagine = h('input', { type: 'number', id: 'pagine', inputmode: 'numeric', min: 1 });
  const md = () => fileMd.files?.[0] ?? null;
  const pdf = () => filePdf.files?.[0] ?? null;

  const proponiNome = (file) => { if (file && !nome.value) nome.value = nomeDaFile(file.name); disegna(); };
  fileMd.addEventListener('change', () => proponiNome(md()));
  filePdf.addEventListener('change', () => proponiNome(pdf()));

  const PASSI = [
    { titolo: 'Appunti', corpo: passoFile, pronto: () => Boolean(pdf() || md()), azione: 'Avanti' },
    { titolo: 'Esame', corpo: passoEsame, azione: 'Avanti',
      pronto: () => nome.value.trim() && dataValida(data.value) && (pdf() || Number(pagine.value) >= 1) },
    { titolo: 'Ripasso', corpo: passoRipasso, pronto: () => true, azione: 'Leggi i capitoli' },
    { titolo: 'Capitoli', corpo: passoCapitoli, pronto: () => true, azione: 'Fatto' },
  ];

  let avviso = null;
  const torna = () => {
    if (passo === 0) return app.vai(app.dati.pacchetti.length ? 'esami' : 'home');
    passo -= 1;
    disegna();
  };

  function disegna(errore = '') {
    const p = PASSI[passo];
    const avanti = h('button', { class: 'bottone primario', disabled: !p.pronto(), onclick: () => vai(avanti) },
      passo === 3 ? [icona('cuore', { piena: true }), p.azione] : p.azione);
    const aggiorna = () => { avanti.disabled = !p.pronto(); };
    radice.replaceChildren(
      testataInterna(p.titolo, torna, passo ? 'Passo precedente' : 'Esci'),
      puntini(PASSI.length, passo),
      p.corpo(aggiorna),
      avanti,
      avviso = h('p', { class: 'avviso', 'aria-live': 'polite' }, errore));
  }

  async function vai(bottone) {
    if (passo === 2) return leggi(bottone);
    if (passo === 3) return salva();
    passo += 1;
    disegna();
  }

  function tessera(input, etichetta, file) {
    return h('label', { class: `tessera${file ? ' scelta' : ''}`, for: input.id },
      icona(file ? 'cuore' : 'file', { piena: Boolean(file) }),
      h('span', { class: 'tessera-titolo' }, etichetta),
      file ? h('span', { class: 'tenue' }, file.name) : null);
  }

  function passoFile() {
    return h('div', { class: 'tessere' },
      tessera(filePdf, 'PDF', pdf()), filePdf,
      tessera(fileMd, 'Appunti .md', md()), fileMd);
  }

  function passoEsame(aggiorna) {
    for (const el of [nome, data, pagine]) { el.oninput = aggiorna; el.onchange = aggiorna; }
    return h('section', { class: 'card voce' },
      campo('Nome', nome), campo('Data dell\'esame', data),
      pdf() ? null : campo('Pagine del PDF', pagine));
  }

  function passoRipasso() {
    const numero = h('output', { class: 'numero-grande' }, ripasso);
    const unita = h('p', { class: 'sotto-numero' });
    const meno = h('button', { class: 'passo', 'aria-label': 'Un giorno in meno' }, icona('meno'));
    const piu = h('button', { class: 'passo', 'aria-label': 'Un giorno in più' }, icona('piu'));
    const imposta = (n) => {
      ripasso = Math.min(60, Math.max(0, n));
      numero.textContent = ripasso;
      unita.textContent = ripasso === 1 ? 'giorno di ripasso' : 'giorni di ripasso';
      meno.disabled = ripasso <= 0;
      piu.disabled = ripasso >= 60;
    };
    ripetitore(meno, (k) => imposta(ripasso - k));
    ripetitore(piu, (k) => imposta(ripasso + k));
    imposta(ripasso);
    return h('div', {}, h('div', { class: 'contatore' }, meno, numero, piu), unita);
  }

  async function leggi(bottone) {
    bottone.disabled = true;
    bottone.textContent = '…';
    try {
      // Prima i segnalibri del PDF (pagine esatte); il .md serve solo se mancano.
      let lettura = { pagine: null, segnalibri: [], numeroPagine: Math.round(Number(pagine.value)) };
      let risultati = [];
      if (pdf()) {
        const pdfjs = await caricaPdfjs();
        const dati = await pdf().arrayBuffer();
        lettura = await leggiPdf(pdfjs, dati.slice(0), { testo: false });
        risultati = risultatiDaSegnalibri(lettura.segnalibri);
        if (!risultati.length && md()) lettura = await leggiPdf(pdfjs, dati);
      }
      if (!risultati.length) {
        if (!md()) throw new Error('senza indice');
        const titoli = titoliDaMarkdown(await md().text(), { capitoli: 1, argomenti: 3 });
        if (!titoli.titoli.some((t) => t.livello === 'capitolo')) throw new Error('senza capitoli');
        risultati = trovaPagine(titoli, {
          indice: lettura.pagine ? indiceDocumento(lettura.pagine) : null,
          segnalibri: lettura.segnalibri, numeroPagine: lettura.numeroPagine,
        });
      }
      pacchetto = scheletroPacchetto(risultati,
        { numeroPagine: lettura.numeroPagine, id: idEsame(app.dati, nome.value.trim()), nome: nome.value.trim() });
      pacchetto.esame = data.value;
      pacchetto.ripassoGiorni = ripasso;
      stimati = new Set(risultati.filter((r) => r.livello === 'capitolo' && r.metodo === 'stima').map((r) => r.titolo));
      passo = 3;
      disegna();
    } catch (e) {
      disegna({
        'senza capitoli': 'Negli appunti non trovo titoli con un solo #.',
        'senza indice': 'Questo PDF non ha l\'indice: aggiungi anche gli appunti .md.',
      }[e.message] ?? 'Non riesco a leggere questi file.');
    }
  }

  let campiPagina = [];
  let ultima = null;
  function passoCapitoli() {
    campiPagina = pacchetto.capitoli.map((c, i) =>
      h('input', { type: 'number', inputmode: 'numeric', id: `cap-${i}`, min: 1, max: pacchetto.pagine.ultima,
        value: c.pagina, 'aria-label': `Pagina di ${c.titolo}` }));
    ultima = h('input', { type: 'number', inputmode: 'numeric', id: 'ultima', min: 1, value: pacchetto.pagine.ultima });
    return h('div', { class: 'voce' },
      h('section', { class: 'card' },
        h('ol', { class: 'elenco-capitoli' }, pacchetto.capitoli.map((c, i) =>
          h('li', {},
            h('span', { class: 'testo' }, c.titolo,
              stimati.has(c.titolo) && pdf() ? h('small', { class: 'tenue' }, 'pagina stimata') : null),
            campiPagina[i])))),
      h('section', { class: 'card voce' }, campo('Ultima pagina', ultima)));
  }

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
      avviso.textContent = 'Le pagine vanno in ordine crescente.';
      return;
    }
    app.cambia((d, ora) => nuovoEsame(d, p, ora), { senzaRidisegno: true });
    app.vai(app.dati.pacchetti.find((x) => x.id === p.id).stato === 'attivo' ? 'home' : 'esami');
  }

  disegna();
  return radice;
}
