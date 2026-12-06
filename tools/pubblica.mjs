#!/usr/bin/env node
// Cifra i messaggi con la parola segreta e scrive site/data/dati.json (l'unico file pubblicato).
// Legge privato/segreto.txt e, se c'è, privato/messaggi.json. Uso: node tools/pubblica.mjs
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { cifra, daBase64 } from '../site/js/cripto.js';
import { leggiQuando } from '../site/js/messaggi.js';

const radice = new URL('../', import.meta.url).pathname;
const percorso = (p) => radice + p;

if (!existsSync(percorso('privato/segreto.txt'))) {
  console.error('Manca privato/segreto.txt con la parola segreta.');
  process.exit(1);
}
const parola = readFileSync(percorso('privato/segreto.txt'), 'utf8');
const messaggi = existsSync(percorso('privato/messaggi.json'))
  ? JSON.parse(readFileSync(percorso('privato/messaggi.json'), 'utf8'))
  : [];

// Controllo: ogni messaggio deve avere un testo e un "quando" comprensibile.
if (!Array.isArray(messaggi)) {
  console.error('privato/messaggi.json deve essere un elenco: [ {...}, {...} ]');
  process.exit(1);
}
const errori = messaggi.flatMap((m, i) => {
  const dove = `messaggio ${i + 1}`;
  if (typeof m?.testo !== 'string' || !m.testo.trim()) return [`${dove}: manca "testo"`];
  if (!leggiQuando(m.quando)) {
    return [`${dove}: "quando": ${JSON.stringify(m.quando)} non si capisce `
      + '(inizio, metà, fine, vigilia, capitolo N, N%, AAAA-MM-GG)'];
  }
  return [];
});
if (errori.length) {
  console.error(errori.join('\n'));
  process.exit(1);
}

// Stesso sale della volta precedente: la chiave salvata nell'app resta valida.
const uscita = percorso('site/data/dati.json');
const prima = existsSync(uscita) ? JSON.parse(readFileSync(uscita, 'utf8')) : null;
const busta = await cifra({ messaggi, controllo: 'ok' }, parola,
  prima ? { salt: daBase64(prima.salt), iter: prima.iter } : {});
writeFileSync(uscita, `${JSON.stringify(busta)}\n`);
console.log(`Scritto site/data/dati.json: ${messaggi.length} messaggi cifrati.`);
for (const m of messaggi) console.log(`  ${String(m.quando).padEnd(12)} ${m.esame ? `[${m.esame}] ` : ''}${m.testo.slice(0, 50)}`);
