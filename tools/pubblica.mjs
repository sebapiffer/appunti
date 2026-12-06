#!/usr/bin/env node
// Cifra foto e dediche con la parola segreta e scrive site/data/ (l'unica parte pubblicata).
// Legge privato/segreto.txt, privato/ricordi.json (facoltativo) e le foto in privato/ricordi/.
// Le foto si riducono (1200 px), si raddrizzano e perdono i metadati (anche il GPS) con
// ImageMagick, poi si cifrano una per una in site/data/ricordi/<impronta>.bin.
// Uso: node tools/pubblica.mjs
import { readFileSync, writeFileSync, existsSync, readdirSync, mkdirSync, unlinkSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { derivaChiave, cifraConChiave, cifraByte, daBase64 } from '../site/js/cripto.js';

const radice = new URL('../', import.meta.url).pathname;
const percorso = (p) => radice + p;
const esci = (testo) => { console.error(testo); process.exit(1); };
const riga = (t) => t.replace(/\s*\n\s*/g, ' / ').slice(0, 60);

if (!existsSync(percorso('privato/segreto.txt'))) esci('Manca privato/segreto.txt con la parola segreta.');
const parola = readFileSync(percorso('privato/segreto.txt'), 'utf8');

// --- Sorgente: { "dediche": [...], "foto": ["mare.jpg", { "file": "roma.heic", "dedica": "..." }] }.
// Senza "foto" si prendono tutte le immagini di privato/ricordi/.
const IMMAGINE = /\.(jpe?g|png|heic|heif|webp)$/i;
const cartella = percorso('privato/ricordi/');
const sorgente = existsSync(percorso('privato/ricordi.json'))
  ? JSON.parse(readFileSync(percorso('privato/ricordi.json'), 'utf8'))
  : {};
const elencoFoto = sorgente.foto
  ?? (existsSync(cartella) ? readdirSync(cartella).filter((f) => IMMAGINE.test(f)).sort() : []);
const dediche = sorgente.dediche ?? [];

const errori = [];
if (!Array.isArray(elencoFoto)) errori.push('"foto" deve essere un elenco');
if (!Array.isArray(dediche) || dediche.some((d) => typeof d !== 'string' || !d.trim())) {
  errori.push('"dediche" deve essere un elenco di testi');
}
const foto = (Array.isArray(elencoFoto) ? elencoFoto : []).map((f, i) => {
  const voce = typeof f === 'string' ? { file: f } : f;
  if (typeof voce?.file !== 'string') errori.push(`foto ${i + 1}: manca "file"`);
  else if (!existsSync(cartella + voce.file)) errori.push(`foto ${i + 1}: non trovo privato/ricordi/${voce.file}`);
  if (voce?.dedica != null && typeof voce.dedica !== 'string') errori.push(`foto ${i + 1}: "dedica" deve essere un testo`);
  return voce;
});
if (errori.length) esci(errori.join('\n'));

// --- Chiave: stesso sale della volta precedente, così quella salvata nell'app resta valida.
const uscita = percorso('site/data/dati.json');
const prima = existsSync(uscita) ? JSON.parse(readFileSync(uscita, 'utf8')) : null;
const salt = prima ? daBase64(prima.salt) : crypto.getRandomValues(new Uint8Array(16));
const iter = prima?.iter ?? 600000;
const chiave = await derivaChiave(parola, salt, iter);

// --- Foto: nome = impronta (con il sale) della foto ridotta; se c'è già non si ricifra.
const dirFoto = percorso('site/data/ricordi/');
mkdirSync(dirFoto, { recursive: true });
const usati = new Set();
let byte = 0;
const pubblicate = [];
for (const f of foto) {
  let ridotta;
  try {
    ridotta = execFileSync('convert', [`${cartella + f.file}[0]`, '-auto-orient', '-resize', '1200x1200>',
      '-strip', '-quality', '82', 'jpg:-'], { maxBuffer: 64 << 20 });
  } catch (e) {
    esci(e.code === 'ENOENT'
      ? 'Serve ImageMagick (comando convert) per ridurre le foto.'
      : `Non riesco a leggere privato/ricordi/${f.file}`);
  }
  const nome = `${createHash('sha256').update(salt).update(ridotta).digest('hex').slice(0, 20)}.bin`;
  if (!existsSync(dirFoto + nome)) writeFileSync(dirFoto + nome, await cifraByte(ridotta, chiave));
  usati.add(nome);
  byte += ridotta.length;
  pubblicate.push({ file: nome, ...(f.dedica?.trim() ? { dedica: f.dedica.trim() } : {}) });
  console.log(`  foto   ${f.file} (${Math.round(ridotta.length / 1024)} kB)${f.dedica ? ` · ${riga(f.dedica)}` : ''}`);
}
// Foto tolte dall'elenco: si cancellano anche dal sito.
for (const vecchio of readdirSync(dirFoto)) if (!usati.has(vecchio)) unlinkSync(dirFoto + vecchio);

const busta = await cifraConChiave(
  { ricordi: { foto: pubblicate, dediche: dediche.map((d) => d.trim()) }, controllo: 'ok' }, chiave, { salt, iter });
writeFileSync(uscita, `${JSON.stringify(busta)}\n`);
for (const d of dediche) console.log(`  dedica ${riga(d)}`);
console.log(`Scritto site/data/: ${pubblicate.length} foto (${Math.round(byte / 1024)} kB), ${dediche.length} dediche, tutto cifrato.`);
