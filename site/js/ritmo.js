// Algoritmo del ritmo: puro, senza DOM. Vedi CLAUDE.md, "Algoritmo del ritmo".
import { aggiungiGiorni, differenzaGiorni } from './giorno.js';

export const AUMENTO_MASSIMO = 1.2;

/** Primo giorno di ripasso (i giorni di studio finiscono il giorno prima). */
export function fineStudio(esame, ripassoGiorni = 7) {
  return aggiungiGiorni(esame, -ripassoGiorni);
}

/**
 * Ritmo della settimana, calcolato alla prima apertura della settimana.
 * null se non restano giorni di studio o pagine.
 */
export function ritmoSettimana({ rimanenti, oggi, fineStudio, ritmoPrecedente = null }) {
  const giorni = differenzaGiorni(oggi, fineStudio);
  if (giorni <= 0 || rimanenti <= 0) return null;
  let ritmo = Math.ceil(rimanenti / giorni);
  if (ritmoPrecedente) ritmo = Math.min(ritmo, Math.ceil(ritmoPrecedente * AUMENTO_MASSIMO));
  return Math.max(1, ritmo);
}

/**
 * Traguardo del giorno, fissato alla prima apertura del giorno.
 * null: programma completo, giorno d'esame o esame passato.
 */
export function traguardoGiorno({ ritmo, rimanenti, oggi, esame, fineStudio }) {
  if (rimanenti <= 0 || oggi >= esame) return null;
  if (oggi >= fineStudio) {
    // Ripasso: l'eventuale residuo si distribuisce sui giorni rimasti, in silenzio.
    return Math.ceil(rimanenti / differenzaGiorni(oggi, esame));
  }
  return ritmo ? Math.min(ritmo, rimanenti) : null;
}

/**
 * Pill della settimana: 'anticipo' | 'linea' | null (sotto soglia nessuna pill).
 * `giorniTrascorsi`: giorni della settimana di ritmo già passati, oggi escluso.
 * Oggi conta solo quando il traguardo è raggiunto.
 */
export function pill({ ritmo, fatteSettimana, giorniTrascorsi, traguardoRaggiunto, inRipasso }) {
  if (!ritmo || inRipasso) return null;
  const base = giorniTrascorsi + (traguardoRaggiunto ? 1 : 0);
  if (fatteSettimana >= ritmo * (base + 1)) return 'anticipo';
  if (fatteSettimana >= ritmo * base) return 'linea';
  return null;
}
