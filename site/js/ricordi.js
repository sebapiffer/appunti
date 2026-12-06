// Ricordi: foto e dediche (cifrate in data/), uno a sera quando si chiude la giornata.
// Nel contenuto cifrato: { foto: [{ file, dedica? }], dediche: [testo] }. Funzioni pure.

/** Ricordi validi; quelli malformati si scartano in silenzio. */
export function prepara(r) {
  const testo = (x) => (typeof x === 'string' && x.trim() ? x.trim() : null);
  const foto = (Array.isArray(r?.foto) ? r.foto : [])
    .filter((f) => /^[\w-]+\.bin$/.test(f?.file ?? ''))
    .map((f) => ({ file: f.file, dedica: testo(f.dedica) }));
  const dediche = (Array.isArray(r?.dediche) ? r.dediche : []).map(testo).filter(Boolean);
  return { foto, dediche };
}

/** Uno a caso tra quelli non ancora visti; finiti tutti, si ricomincia. */
function pesca(elenco, visti, caso) {
  if (!elenco.length) return null;
  let liberi = elenco.filter((x) => !visti.includes(x));
  if (!liberi.length) {
    visti.length = 0;
    liberi = elenco;
  }
  const scelto = liberi[Math.floor(caso() * liberi.length)];
  visti.push(scelto);
  return scelto;
}

/**
 * Il ricordo della sera: { foto: file | null, dedica: testo | null }, o null se non ce ne sono.
 * Una foto con la sua dedica la porta con sé; altrimenti la dedica si pesca a caso.
 */
export function scegliRicordo(dati, ricordi, caso = Math.random) {
  const { foto, dediche } = ricordi ?? { foto: [], dediche: [] };
  if (!foto.length && !dediche.length) return null;
  dati.ricordiVisti ??= { foto: [], dediche: [] };
  const f = pesca(foto.map((x) => x.file), dati.ricordiVisti.foto, caso);
  const propria = foto.find((x) => x.file === f)?.dedica;
  const dedica = propria ?? pesca(dediche, dati.ricordiVisti.dediche, caso);
  return { foto: f, dedica };
}

/** Le sere passate con un ricordo, dalla più recente (una per giorno). */
export function album(dati) {
  const visti = new Set();
  return dati.giorni
    .filter((g) => g.ricordo && (g.ricordo.foto || g.ricordo.dedica))
    .sort((a, b) => (a.giorno < b.giorno ? 1 : -1))
    .filter((g) => !visti.has(g.giorno) && visti.add(g.giorno))
    .map((g) => ({ giorno: g.giorno, ...g.ricordo }));
}
