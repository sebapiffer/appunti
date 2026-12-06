// Lettura del PDF con pdfjs-dist: righe di testo di ogni pagina e segnalibri.
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';

export async function leggiPdf(dati) {
  const doc = await getDocument({ data: new Uint8Array(dati), verbosity: 0, isEvalSupported: false }).promise;
  const pagine = [];
  for (let n = 1; n <= doc.numPages; n++) {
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

/** Segnalibri appiattiti nell'ordine del documento: [{titolo, pagina}]. */
async function leggiSegnalibri(doc) {
  const radice = await doc.getOutline();
  const voci = [];
  async function visita(nodi) {
    for (const n of nodi ?? []) {
      let pagina = null;
      try {
        const dest = typeof n.dest === 'string' ? await doc.getDestination(n.dest) : n.dest;
        if (Array.isArray(dest) && dest[0]) {
          pagina = typeof dest[0] === 'number' ? dest[0] + 1 : (await doc.getPageIndex(dest[0])) + 1;
        }
      } catch { /* destinazione illeggibile: il segnalibro si ignora */ }
      if (pagina) voci.push({ titolo: n.title ?? '', pagina });
      await visita(n.items);
    }
  }
  await visita(radice);
  return voci;
}
