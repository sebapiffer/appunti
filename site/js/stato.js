// Stato dell'app e azioni: funzioni pure sull'oggetto `dati` (vedi CLAUDE.md, "Dati").
// Nessun DOM, nessuno storage.
import { chiaveGiorno, differenzaGiorni, giorniDellaSettimana, giornoSettimana, aggiungiGiorni, nomeMese } from './giorno.js';
import { fineStudio, paginePerGiorno, traguardoGiorno } from './ritmo.js';
import { posizione, progresso, capitoliCompletati, percorso } from './pacchetti.js';

export const SCHEMA = 1;

export function nuovoStato(ora) {
  return {
    meta: { schema: SCHEMA, creato: ora.toISOString() },
    pacchetti: [], voci: [], giorni: [], ricordiVisti: { foto: [], dediche: [] },
    impostazioni: { ultimoPasso: 5 },
  };
}

export const pacchettoAttivo = (dati) => dati.pacchetti.find((p) => p.stato === 'attivo') ?? null;

export function aggiungiPacchetto(dati, contenuto) {
  if (dati.pacchetti.some((p) => p.id === contenuto.id)) return;
  dati.pacchetti.push({ id: contenuto.id, versione: contenuto.versione, dati: contenuto,
    stato: 'in_arrivo', iniziato: null });
}

export function attivaPacchetto(dati, id, ora) {
  for (const p of dati.pacchetti) if (p.stato === 'attivo') p.stato = 'in_arrivo';
  const p = dati.pacchetti.find((x) => x.id === id);
  p.stato = 'attivo';
  p.iniziato ??= chiaveGiorno(ora);
}

/**
 * Nuovo esame aggiunto dall'app: diventa quello in corso se non ce n'è un altro.
 */
export function nuovoEsame(dati, contenuto, ora) {
  aggiungiPacchetto(dati, contenuto);
  if (!pacchettoAttivo(dati)) attivaPacchetto(dati, contenuto.id, ora);
}

/** Cambia nome, data d'esame o giorni di ripasso. Il traguardo di oggi resta com'è. */
export function modificaEsame(dati, id, { nome, esame, ripassoGiorni }) {
  const p = dati.pacchetti.find((x) => x.id === id);
  if (nome != null) p.dati.nome = nome;
  if (esame != null) p.dati.esame = esame;
  if (ripassoGiorni != null) p.dati.ripassoGiorni = ripassoGiorni;
  p.versione = p.dati.versione = (p.dati.versione ?? 1) + 1;
  // Un esame concluso a cui si sposta la data in avanti torna disponibile.
  if (p.stato === 'concluso' && esame) p.stato = 'in_arrivo';
}

export function eliminaEsame(dati, id) {
  dati.pacchetti = dati.pacchetti.filter((p) => p.id !== id);
  for (const store of ['voci', 'giorni']) {
    dati[store] = dati[store].filter((x) => x.pacchetto !== id);
  }
}

/** Identificativo stabile per un nuovo esame, dal nome. */
export function idEsame(dati, nome) {
  const base = nome.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase()
    .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'esame';
  let id = base;
  for (let n = 2; dati.pacchetti.some((p) => p.id === id); n++) id = `${base}-${n}`;
  return id;
}

/** Pacchetti ancora da iniziare, esame più vicino prima. */
export function prossimi(dati, oggi) {
  return dati.pacchetti
    .filter((p) => p.stato === 'in_arrivo' && p.dati.esame >= oggi)
    .sort((a, b) => a.dati.esame.localeCompare(b.dati.esame));
}

/** Pagina attuale (ultima letta) considerando solo le voci con giorno < `primaDi`, se dato. */
export function paginaAttuale(dati, pacchetto, primaDi = null) {
  let pagina = pacchetto.dati.pagine.prima - 1;
  const voci = dati.voci
    .filter((v) => v.pacchetto === pacchetto.id && (!primaDi || v.giorno < primaDi))
    .sort((a, b) => a.ora.localeCompare(b.ora));
  for (const v of voci) pagina = v.tipo === 'correzione' ? v.a : pagina + v.pagine;
  return Math.min(pacchetto.dati.pagine.ultima, pagina);
}

const trova = (lista, pacchetto, campo, valore) =>
  lista.find((x) => x.pacchetto === pacchetto && x[campo] === valore);

/**
 * Prepara il giorno alla prima apertura: chiude il pacchetto se l'esame è passato,
 * fissa il traguardo del giorno con le pagine rimaste a inizio giornata (poi non cambia più).
 */
export function preparaGiorno(dati, ora) {
  const oggi = chiaveGiorno(ora);
  const p = pacchettoAttivo(dati);
  if (!p) return;
  const { esame, ripassoGiorni = 7 } = p.dati;
  if (oggi > esame) { p.stato = 'concluso'; return; }

  if (!trova(dati.giorni, p.id, 'giorno', oggi)) {
    const rimanenti = p.dati.pagine.ultima - paginaAttuale(dati, p, oggi);
    dati.giorni.push({ pacchetto: p.id, giorno: oggi, chiuso: false, nota: '',
      traguardo: traguardoGiorno({ rimanenti, oggi, esame, ripassoGiorni }) });
  }
}

export function aggiungiPagine(dati, n, ora) {
  const p = pacchettoAttivo(dati);
  const spazio = p.dati.pagine.ultima - paginaAttuale(dati, p);
  const pagine = Math.min(n, spazio);
  if (pagine <= 0) return;
  dati.voci.push({ id: idNuovo(ora), pacchetto: p.id, giorno: chiaveGiorno(ora), pagine,
    ora: ora.toISOString(), tipo: 'aggiunta' });
  dati.impostazioni.ultimoPasso = n;
}

/** Porta la pagina attuale a un valore assoluto (Impostazioni). */
export function correggiPagina(dati, pagina, ora) {
  const p = pacchettoAttivo(dati);
  const { prima, ultima } = p.dati.pagine;
  const a = Math.min(ultima, Math.max(prima - 1, Math.round(pagina)));
  dati.voci.push({ id: idNuovo(ora), pacchetto: p.id, giorno: chiaveGiorno(ora),
    pagine: a - paginaAttuale(dati, p), a, ora: ora.toISOString(), tipo: 'correzione' });
}

/** `scegli` (facoltativa) dà il ricordo della sera: si sceglie una volta sola per giorno. */
export function chiudiGiorno(dati, nota, ora, scegli = null) {
  const p = pacchettoAttivo(dati);
  const g = trova(dati.giorni, p.id, 'giorno', chiaveGiorno(ora));
  g.chiuso = true;
  g.nota = (nota ?? '').trim();
  if (!g.ricordo && scegli) g.ricordo = scegli();
}

let contatore = 0;
const idNuovo = (ora) => `${ora.getTime().toString(36)}-${(contatore++).toString(36)}`;

/** Tutto ciò che serve alle schermate, calcolato in un punto solo. */
export function vista(dati, ora) {
  const oggi = chiaveGiorno(ora);
  const p = pacchettoAttivo(dati);
  if (!p) {
    const concluso = dati.pacchetti.filter((x) => x.stato === 'concluso').at(-1) ?? null;
    return { tipo: 'nessuno', oggi, concluso, prossimi: prossimi(dati, oggi), impostazioni: dati.impostazioni };
  }
  const pk = p.dati;
  const attuale = paginaAttuale(dati, p);
  const inizioOggi = paginaAttuale(dati, p, oggi);
  const giorno = trova(dati.giorni, p.id, 'giorno', oggi);
  const traguardo = giorno?.traguardo ?? null;
  const fatteOggi = Math.max(0, attuale - inizioOggi);
  const raggiunto = traguardo != null && fatteOggi >= traguardo;
  const completo = attuale >= pk.pagine.ultima;
  const inRipasso = oggi >= fineStudio(pk.esame, pk.ripassoGiorni ?? 7);

  const prossimaPagina = Math.min(pk.pagine.ultima, Math.max(pk.pagine.prima, attuale + 1));
  const settimana = giorniDellaSettimana(oggi).map((k) => ({
    giorno: k,
    letto: dati.voci.some((v) => v.pacchetto === p.id && v.giorno === k && v.tipo === 'aggiunta'),
    oggi: k === oggi,
    futuro: k > oggi,
  }));

  return {
    tipo: 'attivo', oggi, pacchetto: pk, attuale, fatteOggi, traguardo, raggiunto, completo,
    inRipasso, giornoEsame: oggi === pk.esame,
    chiuso: giorno?.chiuso ?? false, nota: giorno?.nota ?? '', ricordo: giorno?.ricordo ?? null,
    rimanenti: pk.pagine.ultima - attuale,
    progresso: progresso(pk, attuale),
    capitoliFatti: capitoliCompletati(pk, attuale),
    capitoliTotali: pk.capitoli.length,
    percorso: percorso(pk, attuale),
    qui: posizione(pk, prossimaPagina),
    giorniAllEsame: differenzaGiorni(oggi, pk.esame),
    perGiorno: paginePerGiorno({ rimanenti: pk.pagine.ultima - inizioOggi, oggi, esame: pk.esame,
      ripassoGiorni: pk.ripassoGiorni ?? 7 }),
    fineStudio: fineStudio(pk.esame, pk.ripassoGiorni ?? 7),
    settimana,
    impostazioni: dati.impostazioni,
  };
}

/**
 * Calendario delle pagine fatte: un blocco per mese, dal giorno d'inizio a oggi (il più recente prima).
 * `fatte` conta solo le pagine aggiunte (le correzioni non sono letture).
 */
export function calendario(dati, ora) {
  const oggi = chiaveGiorno(ora);
  const p = pacchettoAttivo(dati);
  if (!p) return [];
  const fatte = new Map();
  for (const v of dati.voci) {
    if (v.pacchetto === p.id && v.tipo === 'aggiunta') fatte.set(v.giorno, (fatte.get(v.giorno) ?? 0) + v.pagine);
  }
  const primoLetto = [...fatte.keys()].sort()[0];
  const inizio = [p.iniziato ?? oggi, primoLetto ?? oggi].sort()[0];
  const mesi = [];
  for (let k = `${inizio.slice(0, 7)}-01`; k <= oggi; k = aggiungiGiorni(k, 1)) {
    if (k.endsWith('-01')) mesi.push({ titolo: nomeMese(k), vuoti: giornoSettimana(k), giorni: [] });
    mesi.at(-1).giorni.push({ giorno: k, numero: Number(k.slice(8)), fatte: fatte.get(k) ?? 0,
      oggi: k === oggi, prima: k < inizio });
  }
  return mesi.reverse();
}
