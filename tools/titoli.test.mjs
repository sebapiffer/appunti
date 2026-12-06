import { test } from 'node:test';
import assert from 'node:assert/strict';
import { pulisciTitolo, compatta, titoliDaMarkdown, indiceDocumento, trovaPagine, scheletroPacchetto } from './titoli.mjs';
import { leggiPdf } from './pdf.mjs';
import { creaPdf } from './pdf-prova.mjs';

test('pulizia dei titoli di Obsidian', () => {
  assert.equal(pulisciTitolo('<font color="#4f81bd"><u>367. Definizione</u></font>'), '367. Definizione');
  assert.equal(pulisciTitolo('**La** _vendita_ [[Nota|a rate]]'), 'La vendita a rate');
});

test('normalizzazione tollerante', () => {
  assert.equal(compatta('L’appalto — «Responsabilità»'), compatta("L'appalto - \"responsabilita\""));
  assert.equal(compatta('ﬁdeiussione'), 'fideiussione');
  assert.equal(compatta('contrat-\nto  di  tra­sporto'), 'contrattoditrasporto');
});

const MD = `---
tags: [prova]
---
<center><u>TITOLO</u></center>

*Capitolo 1*
# <font color="#4f81bd">La compravendita</font>
### <font><u>1. Definizione</u></font>
${'Testo della definizione. '.repeat(40)}
> [!tip] NB: un callout.
### <font><u>2. Un titolo molto lungo che va a capo nel PDF e continua ancora</u></font>
${'Altro testo. '.repeat(40)}
***
*Capitolo 2*
# La permuta
### 3. L'efficacia della permuta
${'Testo. '.repeat(60)}
### 4. Titolo che nel PDF non si trova
${'Testo. '.repeat(60)}
### 5. Effetti
Fine.
`;

const PAGINE = [
  ['TITOLO', 'In questo libro si parla di la compravendita e di altro.'],
  ['Capitolo 1', 'La compravendita', '1. Definizione', 'Testo della definizione.'],
  ['Testo della definizione.', '2. Un titolo molto lungo che va a ca-', 'po nel PDF e continua ancora', 'Altro testo.'],
  ['Capitolo 2', 'La permuta', '3. L’efficacia della permuta', 'Testo.'],
  ['Testo senza titoli.', 'Altro.'],
  ['Testo.', '5. Effetti', 'Fine.'],
];

test('titoli dal Markdown, con i due livelli scelti', () => {
  const { titoli } = titoliDaMarkdown(MD, { capitoli: 1, argomenti: 3 });
  assert.deepEqual(titoli.map((t) => [t.livello[0], t.titolo]), [
    ['c', 'La compravendita'], ['a', '1. Definizione'],
    ['a', '2. Un titolo molto lungo che va a capo nel PDF e continua ancora'],
    ['c', 'La permuta'], ['a', "3. L'efficacia della permuta"],
    ['a', '4. Titolo che nel PDF non si trova'], ['a', '5. Effetti'],
  ]);
});

test('PDF vero (pdfjs): testo, sillabazione, apostrofi, stima', async () => {
  const pdf = await leggiPdf(creaPdf(PAGINE));
  assert.equal(pdf.numeroPagine, 6);
  const r = trovaPagine(titoliDaMarkdown(MD), { indice: indiceDocumento(pdf.pagine), segnalibri: pdf.segnalibri });
  assert.deepEqual(r.map((x) => x.pagina), [2, 2, 3, 4, 4, 5, 6]);
  assert.deepEqual(r.map((x) => x.metodo), ['testo', 'testo', 'testo', 'testo', 'testo', 'stima', 'testo']);
  assert.deepEqual(r[5].avvisi, ['pagina stimata']);
  assert.ok(r.filter((x) => x.metodo === 'testo').every((x) => x.avvisi.length === 0));
});

test('segnalibri del PDF prima del testo', async () => {
  const segnalibri = [
    { titolo: 'La compravendita', pagina: 2 }, { titolo: '1. Definizione', pagina: 2 },
    { titolo: 'La permuta', pagina: 4 }, { titolo: '4. Titolo che nel PDF non si trova', pagina: 5 },
  ];
  const pdf = await leggiPdf(creaPdf(PAGINE, segnalibri));
  assert.equal(pdf.segnalibri.length, 4);
  const r = trovaPagine(titoliDaMarkdown(MD), { indice: indiceDocumento(pdf.pagine), segnalibri: pdf.segnalibri });
  assert.deepEqual(r.map((x) => x.pagina), [2, 2, 3, 4, 4, 5, 6]);
  assert.deepEqual(r.map((x) => x.metodo), ['segnalibro', 'segnalibro', 'testo', 'segnalibro', 'testo', 'segnalibro', 'testo']);
});

test('senza nulla nel PDF: stima proporzionale e monotona', () => {
  const md = titoliDaMarkdown(MD);
  const vuoto = indiceDocumento(Array.from({ length: 10 }, () => ['…']));
  const r = trovaPagine(md, { indice: vuoto });
  assert.ok(r.every((x) => x.metodo === 'stima'));
  const pagine = r.map((x) => x.pagina);
  assert.deepEqual(pagine, [...pagine].sort((a, b) => a - b));
  assert.ok(pagine[0] >= 1 && pagine.at(-1) <= 10);
});

test('scheletro del pacchetto', () => {
  const r = [
    { livello: 'capitolo', titolo: 'A', pagina: 3 }, { livello: 'argomento', titolo: '1. x', pagina: 3 },
    { livello: 'capitolo', titolo: 'B', pagina: 9 },
  ];
  const p = scheletroPacchetto(r, { numeroPagine: 20, id: 'prova' });
  assert.equal(p.id, 'prova');
  assert.deepEqual(p.pagine, { prima: 3, ultima: 20 });
  assert.equal(p.capitoli[0].argomenti.length, 1);
});
