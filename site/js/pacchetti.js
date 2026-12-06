// Pacchetti esame: validazione e posizione nel programma. Puro.

export function valida(p) {
  const errori = [];
  if (!p || typeof p !== 'object') return ['pacchetto mancante'];
  if (p.formato !== 1) errori.push('formato non supportato');
  if (!p.id) errori.push('id mancante');
  if (!Number.isInteger(p.versione)) errori.push('versione mancante');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(p.esame ?? '')) errori.push('data esame non valida');
  const { prima, ultima } = p.pagine ?? {};
  if (!Number.isInteger(prima) || !Number.isInteger(ultima) || prima < 1 || ultima < prima) {
    errori.push('pagine non valide');
  }
  if (!Array.isArray(p.capitoli) || p.capitoli.length === 0) errori.push('nessun capitolo');
  else {
    let prec = prima;
    for (const c of p.capitoli) {
      if (!(c.pagina >= prec && c.pagina <= ultima)) errori.push(`pagina fuori ordine: ${c.titolo}`);
      prec = c.pagina;
      let precA = c.pagina;
      for (const a of c.argomenti ?? []) {
        if (!(a.pagina >= precA && a.pagina <= ultima)) errori.push(`pagina fuori ordine: ${a.titolo}`);
        precA = a.pagina;
      }
    }
  }
  return errori;
}

export const totalePagine = (p) => p.pagine.ultima - p.pagine.prima + 1;

/** Frazione del programma fatta, 0…1. */
export function progresso(p, attuale) {
  return Math.min(1, Math.max(0, (attuale - p.pagine.prima + 1) / totalePagine(p)));
}

/** Ultima pagina di ogni capitolo. */
function fineCapitolo(p, i) {
  const c = p.capitoli[i];
  const succ = p.capitoli[i + 1];
  return succ ? Math.max(c.pagina, succ.pagina - 1) : p.pagine.ultima;
}

export function capitoliCompletati(p, attuale) {
  return p.capitoli.filter((_, i) => attuale >= fineCapitolo(p, i)).length;
}

/** Capitolo e argomento che contengono una pagina. */
export function posizione(p, pagina) {
  let ci = 0;
  p.capitoli.forEach((c, i) => { if (c.pagina <= pagina) ci = i; });
  const capitolo = p.capitoli[ci];
  let argomento = null;
  for (const a of capitolo.argomenti ?? []) if (a.pagina <= pagina) argomento = a;
  return { indiceCapitolo: ci, capitolo, argomento };
}

/** Stato di ogni capitolo per il percorso: 'fatto' | 'corrente' | 'dopo'. */
export function percorso(p, attuale) {
  const fatti = capitoliCompletati(p, attuale);
  return p.capitoli.map((c, i) => ({
    titolo: c.titolo,
    stato: attuale >= fineCapitolo(p, i) ? 'fatto' : i === fatti ? 'corrente' : 'dopo',
  }));
}
