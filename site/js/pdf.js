// Lettura di un PDF con pdfjs: righe di testo di ogni pagina e segnalibri.
// `pdfjs` è la libreria già caricata (nel sito da vendor/, negli strumenti da node_modules).

/** Con `testo: false` legge solo i segnalibri (molto più veloce): `pagine` resta null. */
export async function leggiPdf(pdfjs, dati, { testo = true } = {}) {
  const doc = await pdfjs.getDocument({ data: new Uint8Array(dati), verbosity: 0, isEvalSupported: false }).promise;
  const pagine = testo ? [] : null;
  for (let n = 1; testo && n <= doc.numPages; n++) {
    const pagina = await doc.getPage(n);
    const { items } = await pagina.getTextContent();
    const righe = [];
    let riga = '';
    for (const it of items) {
      riga += it.str ?? '';
      if (it.hasEOL) { righe.push(riga); riga = ''; }
    }
    if (riga) righe.push(riga);
    pagine.push(righe);
    pagina.cleanup();
  }
  const segnalibri = await leggiSegnalibri(doc);
  const numeroPagine = doc.numPages;
  await doc.destroy();
  return { pagine, segnalibri, numeroPagine };
}

/** Segnalibri appiattiti nell'ordine del documento: [{titolo, pagina, livello}] (livello 0 = radice). */
async function leggiSegnalibri(doc) {
  const radice = await doc.getOutline();
  const voci = [];
  async function visita(nodi, livello) {
    for (const n of nodi ?? []) {
      let pagina = null;
      try {
        const dest = typeof n.dest === 'string' ? await doc.getDestination(n.dest) : n.dest;
        if (Array.isArray(dest) && dest[0] != null) {
          pagina = typeof dest[0] === 'number' ? dest[0] + 1 : (await doc.getPageIndex(dest[0])) + 1;
        }
      } catch { /* destinazione illeggibile: il segnalibro si ignora */ }
      if (pagina) voci.push({ titolo: n.title ?? '', pagina, livello });
      await visita(n.items, livello + 1);
    }
  }
  await visita(radice, 0);
  return voci;
}

/** Carica pdfjs da vendor/ (solo nel browser, solo quando serve). */
export async function caricaPdfjs() {
  const pdfjs = await import('../vendor/pdfjs/pdf.min.mjs');
  pdfjs.GlobalWorkerOptions.workerSrc = new URL('../vendor/pdfjs/pdf.worker.min.mjs', import.meta.url).href;
  return pdfjs;
}
