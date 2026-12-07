// Giorni come chiavi "AAAA-MM-GG". Il giorno cambia alle 05:00 locali (si studia anche dopo mezzanotte).
// L'aritmetica sulle chiavi usa UTC, così l'ora legale non sposta nulla.

export const ORA_CAMBIO = 5;

const due = (n) => String(n).padStart(2, '0');

function daChiave(k) {
  const [a, m, g] = k.split('-').map(Number);
  return Date.UTC(a, m - 1, g);
}

function aChiave(ms) {
  const d = new Date(ms);
  return `${d.getUTCFullYear()}-${due(d.getUTCMonth() + 1)}-${due(d.getUTCDate())}`;
}

export function aggiungiGiorni(k, n) {
  return aChiave(daChiave(k) + n * 86400000);
}

/** Giorni da `da` ad `a` (a − da). */
export function differenzaGiorni(da, a) {
  return Math.round((daChiave(a) - daChiave(da)) / 86400000);
}

/** Chiave del giorno di studio per un istante (prima delle 05:00 conta il giorno prima). */
export function chiaveGiorno(ora) {
  const k = `${ora.getFullYear()}-${due(ora.getMonth() + 1)}-${due(ora.getDate())}`;
  return ora.getHours() < ORA_CAMBIO ? aggiungiGiorni(k, -1) : k;
}

/** 0 = lunedì … 6 = domenica. */
export function giornoSettimana(k) {
  return (new Date(daChiave(k)).getUTCDay() + 6) % 7;
}

/** Chiave del lunedì della settimana. */
export function lunedi(k) {
  return aggiungiGiorni(k, -giornoSettimana(k));
}

export function giorniDellaSettimana(k) {
  const l = lunedi(k);
  return Array.from({ length: 7 }, (_, i) => aggiungiGiorni(l, i));
}

const INIZIALI = ['L', 'M', 'M', 'G', 'V', 'S', 'D'];
export const inizialeGiorno = (k) => INIZIALI[giornoSettimana(k)];

const MESI = ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio',
  'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'];
export function dataEstesa(k) {
  const [a, m, g] = k.split('-').map(Number);
  return `${g} ${MESI[m - 1]} ${a}`;
}

/** "dicembre 2026" */
export function nomeMese(k) {
  const [a, m] = k.split('-').map(Number);
  return `${MESI[m - 1]} ${a}`;
}
