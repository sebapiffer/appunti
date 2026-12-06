#!/usr/bin/env node
// Uso: node titoli-pdf.mjs <appunti.md> <appunti.pdf> [--capitoli 1] [--argomenti 3]
//        [--json pacchetto.json] [--id privato-2] [--nome "Diritto privato II"]
// Trova la pagina del PDF di ogni titolo: segnalibri, poi testo, poi stima.
import { readFileSync, writeFileSync } from 'node:fs';
import { parseArgs } from 'node:util';
import { leggiPdf } from './pdf.mjs';
import { titoliDaMarkdown, indiceDocumento, trovaPagine, scheletroPacchetto, tabella } from './titoli.mjs';

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    capitoli: { type: 'string', default: '1' },
    argomenti: { type: 'string', default: '3' },
    json: { type: 'string' },
    id: { type: 'string' },
    nome: { type: 'string' },
  },
});
if (positionals.length !== 2) {
  console.error('Uso: node titoli-pdf.mjs <appunti.md> <appunti.pdf> [--capitoli 1] [--argomenti 3] [--json out.json] [--id …] [--nome …]');
  process.exit(2);
}
const [fileMd, filePdf] = positionals;

const md = titoliDaMarkdown(readFileSync(fileMd, 'utf8'),
  { capitoli: Number(values.capitoli), argomenti: Number(values.argomenti) });
if (!md.titoli.length) {
  console.error(`Nessun titolo di livello ${values.capitoli} o ${values.argomenti} in ${fileMd}.`);
  process.exit(1);
}
const pdf = await leggiPdf(readFileSync(filePdf));
const risultati = trovaPagine(md, { indice: indiceDocumento(pdf.pagine), segnalibri: pdf.segnalibri });

console.log(tabella(risultati));
const conta = (m) => risultati.filter((r) => r.metodo === m).length;
const avvisi = risultati.filter((r) => r.avvisi.length).length;
console.log(`\n${risultati.length} titoli, ${pdf.numeroPagine} pagine, ${pdf.segnalibri.length} segnalibri nel PDF · ` +
  `segnalibro ${conta('segnalibro')}, testo ${conta('testo')}, stima ${conta('stima')}` +
  (avvisi ? ` · ⚠ ${avvisi} da controllare` : ''));

if (values.json) {
  const pacchetto = scheletroPacchetto(risultati, { numeroPagine: pdf.numeroPagine, id: values.id, nome: values.nome });
  writeFileSync(values.json, `${JSON.stringify(pacchetto, null, 2)}\n`);
  console.log(`Scheletro del pacchetto scritto in ${values.json} (da completare: id, nome, esame).`);
}
