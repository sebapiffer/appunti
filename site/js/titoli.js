// Titoli degli appunti: Markdown → titoli, normalizzazione, ricerca nel PDF, stima.
// Puro e senza dipendenze: lo usano l'app (aggiunta di un esame) e tools/titoli-pdf.mjs.
// La lettura del PDF sta in pdf.js.

/** Testo leggibile di un titolo Markdown/HTML di Obsidian. */
export function pulisciTitolo(s) {
  return s
    .replace(/<[^>]*>/g, '')           // <font …>, <u>, <center>…
    .replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
    .replace(/\[\[([^\]|]*\|)?([^\]]*)\]\]/g, '$2') // [[link|testo]]
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')        // [testo](url)
    .replace(/[*_`=~]+/g, '')           // enfasi, evidenziato, codice
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Forma compatta per il confronto: NFKD (scioglie anche le legature), senza accenti,
 * minuscolo, solo lettere e cifre. Togliendo spazi, punteggiatura, apostrofi e trattini
 * tipografici, la sillabazione a fine riga ("contrat-\nto") non conta più.
 */
export function compatta(s) {
  return s
    .normalize('NFKD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/ß/g, 'ss')
    .replace(/[^\p{L}\p{N}]/gu, '');
}

/** Titoli dei due livelli scelti, con la lunghezza del testo che li precede (per la stima). */
export function titoliDaMarkdown(md, { capitoli = 1, argomenti = 3 } = {}) {
  const righe = md.replace(/\r\n?/g, '\n').split('\n');
  let i = 0;
  if (righe[0]?.trim() === '---') { // frontmatter
    const fine = righe.indexOf('---', 1);
    if (fine > 0) i = fine + 1;
  }
  const titoli = [];
  let offset = 0;
  let codice = false;
  for (; i < righe.length; i++) {
    const riga = righe[i];
    if (/^\s*(```|~~~)/.test(riga)) { codice = !codice; continue; }
    const m = !codice && /^(#{1,6})\s+(.*)$/.exec(riga);
    if (m && (m[1].length === capitoli || m[1].length === argomenti)) {
      const titolo = pulisciTitolo(m[2].replace(/\s#+\s*$/, ''));
      if (titolo) {
        titoli.push({ livello: m[1].length === capitoli ? 'capitolo' : 'argomento', titolo, offset });
      }
    }
    offset += compatta(pulisciTitolo(riga.replace(/^>\s*\[![^\]]*\]/, ''))).length;
  }
  return { titoli, lunghezza: offset };
}

/**
 * Indice del documento: testo compatto di tutte le pagine, inizio di ogni pagina
 * e inizi di riga (un titolo vero di solito comincia una riga).
 * `pagine`: array di array di righe (testo grezzo), una voce per pagina del PDF.
 */
export function indiceDocumento(pagine) {
  let testo = '';
  const inizioPagina = [];
  const iniziRiga = new Set();
  for (const righe of pagine) {
    inizioPagina.push(testo.length);
    for (const riga of righe) {
      const c = compatta(riga);
      if (!c) continue;
      iniziRiga.add(testo.length);
      testo += c;
    }
  }
  return { testo, inizioPagina, iniziRiga, numeroPagine: pagine.length };
}

export function paginaDaPosizione(indice, pos) {
  let p = 0;
  while (p + 1 < indice.inizioPagina.length && indice.inizioPagina[p + 1] <= pos) p++;
  return p + 1; // 1-based
}

const PREFISSO = 40;

/**
 * Cerca un titolo dopo la posizione `da`. Preferisce un'occorrenza a inizio riga;
 * per i titoli lunghi, se non trova il testo intero, prova con l'inizio.
 */
export function cercaTitolo(indice, titolo, da = 0) {
  const intero = compatta(titolo);
  if (!intero) return null;
  const tentativi = [{ ago: intero, prefisso: false }];
  if (intero.length > PREFISSO) tentativi.push({ ago: intero.slice(0, PREFISSO), prefisso: true });
  for (const { ago, prefisso } of tentativi) {
    let primo = -1;
    for (let pos = indice.testo.indexOf(ago, da); pos >= 0; pos = indice.testo.indexOf(ago, pos + 1)) {
      if (primo < 0) primo = pos;
      if (indice.iniziRiga.has(pos)) return { pos, fine: pos + ago.length, prefisso, inizioRiga: true };
    }
    if (primo >= 0) return { pos: primo, fine: primo + ago.length, prefisso, inizioRiga: false };
  }
  return null;
}

/**
 * Pagine dai segnalibri: `segnalibri` = [{titolo, pagina}] nell'ordine del PDF.
 * Abbina in ordine (ricerca monotona) per testo compatto uguale o con lo stesso inizio.
 */
export function abbinaSegnalibri(titoli, segnalibri) {
  const voci = segnalibri.map((s) => ({ ...s, c: compatta(s.titolo) })).filter((s) => s.c);
  let j = 0;
  return titoli.map((t) => {
    const c = compatta(t.titolo);
    for (let k = j; k < voci.length; k++) {
      const v = voci[k];
      const uguale = v.c === c || (c.length > PREFISSO && v.c.startsWith(c.slice(0, PREFISSO)))
        || (v.c.length > PREFISSO && c.startsWith(v.c.slice(0, PREFISSO)));
      if (uguale) { j = k + 1; return v.pagina; }
    }
    return null;
  });
}

/**
 * Pagina di ogni titolo: (a) segnalibri, (b) testo con ricerca monotona, (c) stima.
 * Restituisce [{livello, titolo, pagina, metodo, avvisi[]}].
 */
export function trovaPagine({ titoli, lunghezza }, { indice, segnalibri = [], numeroPagine = null }) {
  const daSegnalibri = abbinaSegnalibri(titoli, segnalibri);
  const risultati = [];
  let pos = 0;
  let paginaPrec = 1;
  titoli.forEach((t, i) => {
    const r = { livello: t.livello, titolo: t.titolo, offset: t.offset, pagina: null, metodo: null, avvisi: [] };
    const s = daSegnalibri[i];
    if (s != null && s >= paginaPrec) {
      r.pagina = s; r.metodo = 'segnalibro';
      // Allinea la ricerca nel testo per i titoli successivi.
      if (indice) {
        const inizio = indice.inizioPagina[s - 1] ?? pos;
        const f = cercaTitolo(indice, t.titolo, Math.max(pos, inizio));
        if (f && paginaDaPosizione(indice, f.pos) === s) pos = f.fine;
        else pos = Math.max(pos, inizio);
      }
    } else if (indice) {
      const f = cercaTitolo(indice, t.titolo, pos);
      if (f) {
        r.pagina = paginaDaPosizione(indice, f.pos);
        r.metodo = 'testo';
        if (f.prefisso) r.avvisi.push('trovato solo l\'inizio del titolo');
        if (!f.inizioRiga) r.avvisi.push('non a inizio riga');
        pos = f.fine;
      }
    }
    if (r.pagina != null) paginaPrec = r.pagina;
    risultati.push(r);
  });

  // (c) Stima per interpolazione sulla lunghezza del testo tra i titoli trovati.
  const ultima = indice?.numeroPagine ?? numeroPagine ?? Math.max(1, ...risultati.map((r) => r.pagina ?? 1));
  risultati.forEach((r, i) => {
    if (r.pagina != null) return;
    let a = { pagina: 1, offset: 0 };
    for (let k = i - 1; k >= 0; k--) if (risultati[k].metodo && risultati[k].metodo !== 'stima') { a = risultati[k]; break; }
    let b = { pagina: ultima, offset: lunghezza };
    for (let k = i + 1; k < risultati.length; k++) if (risultati[k].pagina != null) { b = risultati[k]; break; }
    const quota = b.offset > a.offset ? (r.offset - a.offset) / (b.offset - a.offset) : 0;
    r.pagina = Math.round(a.pagina + (b.pagina - a.pagina) * quota);
    r.metodo = 'stima';
    r.avvisi.push('pagina stimata');
  });

  // Anomalie: un capitolo deve stare sulla pagina del suo primo argomento o prima.
  risultati.forEach((r, i) => {
    const succ = risultati[i + 1];
    if (r.livello === 'capitolo' && succ?.livello === 'argomento' && succ.pagina < r.pagina) {
      r.avvisi.push('dopo il suo primo argomento');
    }
  });
  return risultati.map(({ offset, ...r }) => r);
}

/** Scheletro del pacchetto esame (da completare a mano: id, nome, esame). */
export function scheletroPacchetto(risultati, { numeroPagine, id = 'nuovo', nome = 'Nuovo esame' }) {
  const capitoli = [];
  for (const r of risultati) {
    if (r.livello === 'capitolo') capitoli.push({ titolo: r.titolo, pagina: r.pagina, argomenti: [] });
    else {
      if (!capitoli.length) capitoli.push({ titolo: '(inizio)', pagina: r.pagina, argomenti: [] });
      capitoli.at(-1).argomenti.push({ titolo: r.titolo, pagina: r.pagina });
    }
  }
  return {
    formato: 1, id, versione: 1, nome, esame: 'AAAA-MM-GG',
    pagine: { prima: capitoli[0]?.pagina ?? 1, ultima: numeroPagine },
    ripassoGiorni: 7, capitoli,
  };
}

/**
 * Piano dal solo PDF: segnalibri di primo livello = capitoli, di secondo = argomenti
 * (i livelli più profondi e i raggruppamenti in maiuscolo si ignorano). Stesso formato di `trovaPagine`.
 * Le pagine non scendono mai sotto quella precedente.
 */
export function risultatiDaSegnalibri(segnalibri) {
  const risultati = [];
  let prec = 1;
  for (const s of segnalibri) {
    if (s.livello > 1 || !pulisciTitolo(s.titolo)) continue;
    // "A) NOZIONI GENERALI": raggruppamento tutto maiuscolo, non un argomento da leggere.
    if (s.livello === 1 && !/\p{Ll}/u.test(s.titolo)) continue;
    const pagina = Math.max(prec, s.pagina);
    risultati.push({ livello: s.livello === 0 ? 'capitolo' : 'argomento', titolo: pulisciTitolo(s.titolo),
      pagina, metodo: 'segnalibro', avvisi: pagina !== s.pagina ? ['pagina fuori ordine'] : [] });
    prec = pagina;
  }
  return risultati.some((r) => r.livello === 'capitolo') ? risultati : [];
}

/** Tabella leggibile in terminale. */
export function tabella(risultati) {
  const ICONA = { segnalibro: 'segnalibro', testo: 'testo', stima: 'stima' };
  const righe = risultati.map((r) => {
    const rientro = r.livello === 'capitolo' ? '' : '   ';
    const avviso = r.avvisi.length ? `⚠ ${r.avvisi.join(', ')}` : '';
    const titolo = r.titolo.length > 60 ? `${r.titolo.slice(0, 59)}…` : r.titolo;
    return `${String(r.pagina).padStart(5)}  ${ICONA[r.metodo].padEnd(10)}  ${rientro}${titolo}${avviso ? `   ${avviso}` : ''}`;
  });
  return [' pag.  metodo      titolo', ...righe].join('\n');
}
