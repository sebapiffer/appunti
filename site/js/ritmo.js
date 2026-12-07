// Algoritmo del ritmo: puro, senza DOM. Vedi CLAUDE.md, "Algoritmo del ritmo".
import { aggiungiGiorni, differenzaGiorni } from './giorno.js';

/** Primo giorno di ripasso (i giorni di studio finiscono il giorno prima). */
export function fineStudio(esame, ripassoGiorni = 7) {
  return aggiungiGiorni(esame, -ripassoGiorni);
}

/**
 * Pagine al giorno da oggi: pagine rimaste ÷ (giorni all'esame − giorni di ripasso), oggi compreso.
 * null se non restano giorni di studio o pagine.
 */
export function paginePerGiorno({ rimanenti, oggi, esame, ripassoGiorni = 7 }) {
  const giorni = differenzaGiorni(oggi, fineStudio(esame, ripassoGiorni));
  if (giorni <= 0 || rimanenti <= 0) return null;
  return Math.ceil(rimanenti / giorni);
}

/**
 * Traguardo del giorno, fissato alla prima apertura del giorno (con le pagine rimaste a inizio giornata).
 * null: programma completo, giorno d'esame o esame passato.
 */
export function traguardoGiorno({ rimanenti, oggi, esame, ripassoGiorni = 7 }) {
  if (rimanenti <= 0 || oggi >= esame) return null;
  if (oggi >= fineStudio(esame, ripassoGiorni)) {
    // Ripasso: l'eventuale residuo si distribuisce sui giorni rimasti, in silenzio.
    return Math.ceil(rimanenti / differenzaGiorni(oggi, esame));
  }
  return paginePerGiorno({ rimanenti, oggi, esame, ripassoGiorni });
}
