// Messaggi dell'autore: quando si aprono e cosa mostrare in home. Funzioni pure, senza DOM.
// Sorgente (cifrata in data/dati.json): [{ quando, esame?, testo }], con quando =
// "inizio" | "metà" | "fine" | "vigilia" | "capitolo N" | "N%" | "AAAA-MM-GG".
import { compatta } from './titoli.js';
import { dataEstesa } from './giorno.js';

/** Interpreta `quando`; null se non si capisce. */
export function leggiQuando(testo) {
  const s = String(testo ?? '').trim().toLowerCase();
  if (s === 'inizio') return { tipo: 'inizio' };
  if (s === 'metà' || s === 'meta') return { tipo: 'percentuale', valore: 50 };
  if (s === 'fine') return { tipo: 'fine' };
  if (s === 'vigilia') return { tipo: 'vigilia' };
  let m = /^capitolo\s+(\d+)$/.exec(s);
  if (m && Number(m[1]) >= 1) return { tipo: 'capitolo', numero: Number(m[1]) };
  m = /^(\d{1,3})\s*%$/.exec(s);
  if (m && Number(m[1]) >= 1 && Number(m[1]) <= 100) return { tipo: 'percentuale', valore: Number(m[1]) };
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return { tipo: 'data', giorno: s };
  return null;
}

/** Piccola impronta stabile del messaggio (cambia solo se cambia il messaggio). */
function impronta(s) {
  let h = 5381;
  for (const c of s) h = ((h * 33) ^ c.codePointAt(0)) >>> 0;
  return h.toString(36);
}

/** Messaggi validi, con `id` e `quando` interpretato; gli altri si scartano in silenzio. */
export function prepara(sorgente) {
  if (!Array.isArray(sorgente)) return [];
  return sorgente.flatMap((m) => {
    const quando = leggiQuando(m?.quando);
    const testo = typeof m?.testo === 'string' ? m.testo.trim() : '';
    if (!quando || !testo) return [];
    const esame = typeof m.esame === 'string' && m.esame.trim() ? m.esame.trim() : null;
    return [{ id: m.id ? String(m.id) : impronta(`${m.quando}|${esame ?? ''}|${testo}`), quando, esame, testo }];
  });
}

/** I messaggi con una data valgono una volta sola; gli altri una volta per esame. */
const chiave = (m, pacchettoId) => (m.quando.tipo === 'data' ? m.id : `${m.id}@${pacchettoId}`);

function riguarda(m, v) {
  if (m.esame && compatta(m.esame) !== compatta(v.pacchetto.nome)) return false;
  if (m.quando.tipo === 'capitolo' && m.quando.numero > v.capitoliTotali) return false;
  return true;
}

function aperto(m, v) {
  const q = m.quando;
  switch (q.tipo) {
    case 'inizio': return true;
    case 'capitolo': return v.capitoliFatti >= q.numero;
    case 'percentuale': return v.progresso * 100 >= q.valore;
    case 'fine': return v.completo;
    case 'vigilia': return v.giorniAllEsame <= 1;
    case 'data': return v.oggi >= q.giorno;
    default: return false;
  }
}

/** "si apre quando…": mai numeri se sono nascosti. */
export function quandoSiApre(m, v) {
  const q = m.quando;
  const nascondi = v.impostazioni?.nascondiNumeri;
  switch (q.tipo) {
    case 'capitolo': return `si apre quando finisci «${v.pacchetto.capitoli[q.numero - 1].titolo}»`;
    case 'percentuale':
      if (q.valore === 50) return 'si apre a metà programma';
      return nascondi ? 'si apre più avanti' : `si apre al ${q.valore}% del programma`;
    case 'fine': return 'si apre a programma finito';
    case 'vigilia': return 'si apre il giorno prima dell\'esame';
    case 'data': return `si apre il ${dataEstesa(q.giorno)}`;
    default: return '';
  }
}

const letti = (dati) => new Set((dati.messaggiStato ?? []).map((s) => s.id));

/**
 * Cosa mostrare in home per l'esame in corso:
 * { daLeggere: [messaggi aperti e non ancora letti], prossimo: {messaggio, quando} | null }.
 * Il prossimo è il primo ancora chiuso nell'ordine del file.
 */
export function messaggiPerVista(dati, messaggi, v) {
  if (v.tipo !== 'attivo') return { daLeggere: [], prossimo: null };
  const giaLetti = letti(dati);
  const daLeggere = [];
  let prossimo = null;
  for (const m of messaggi) {
    if (!riguarda(m, v) || giaLetti.has(chiave(m, v.pacchetto.id))) continue;
    if (aperto(m, v)) daLeggere.push({ ...m, chiave: chiave(m, v.pacchetto.id) });
    else if (!prossimo) prossimo = { messaggio: m, quando: quandoSiApre(m, v) };
  }
  return { daLeggere, prossimo };
}

/** Segna un messaggio come letto (una volta sola). */
export function segnaLetto(dati, m, oggi) {
  dati.messaggiStato ??= [];
  if (dati.messaggiStato.some((s) => s.id === m.chiave)) return;
  dati.messaggiStato.push({ id: m.chiave, messaggio: m.id, letto: oggi });
}

/** Messaggi già letti, dal più recente, per rileggerli. */
export function messaggiLetti(dati, messaggi) {
  const perId = new Map(messaggi.map((m) => [m.id, m]));
  return (dati.messaggiStato ?? []).slice().reverse()
    .filter((s) => perId.has(s.messaggio))
    .map((s) => ({ testo: perId.get(s.messaggio).testo, letto: s.letto }));
}
