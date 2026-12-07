// Ricordi: dediche (una a sera, quando si chiude la giornata) e foto (una per ogni esame
// concluso). Cifrati in data/: { foto: [{ file, dedica? }], dediche: [testo] }. Funzioni pure.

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

/** La dedica della sera: { dedica } o null se non ce ne sono. Si sceglie a "Chiudi per oggi". */
export function scegliRicordo(dati, ricordi, caso = Math.random) {
  const dediche = ricordi?.dediche ?? [];
  if (!dediche.length) return null;
  dati.ricordiVisti ??= { foto: [], dediche: [] };
  return { dedica: pesca(dediche, dati.ricordiVisti.dediche, caso) };
}

/**
 * La foto di un esame concluso, scelta una volta sola e salvata nel pacchetto (`ricordo`).
 * Restituisce true se l'ha appena scelta (allora va salvato lo stato).
 */
export function fotoDiEsame(dati, id, ricordi, caso = Math.random) {
  const p = dati.pacchetti.find((x) => x.id === id);
  const foto = ricordi?.foto ?? [];
  if (!p || p.ricordo || !foto.length) return false;
  dati.ricordiVisti ??= { foto: [], dediche: [] };
  const file = pesca(foto.map((x) => x.file), dati.ricordiVisti.foto, caso);
  p.ricordo = { foto: file, dedica: foto.find((x) => x.file === file).dedica };
  return true;
}

/** Album: le sere (dediche) e gli esami conclusi (foto), dal più recente. */
export function album(dati) {
  const visti = new Set();
  const sere = dati.giorni
    .filter((g) => g.ricordo?.dedica)
    .filter((g) => !visti.has(g.giorno) && visti.add(g.giorno))
    .map((g) => ({ giorno: g.giorno, dedica: g.ricordo.dedica, foto: null }));
  const esami = dati.pacchetti.filter((p) => p.ricordo?.foto)
    .map((p) => ({ giorno: p.dati.esame, foto: p.ricordo.foto, dedica: p.ricordo.dedica, esame: p.dati.nome }));
  return [...sere, ...esami].sort((a, b) => (a.giorno < b.giorno ? 1 : -1));
}
