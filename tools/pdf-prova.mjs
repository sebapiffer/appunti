// PDF minimale per i test: pagine di righe di testo (Helvetica, WinAnsi) e segnalibri.
const WIN = { '’': 0x92, '‘': 0x91, '“': 0x93, '”': 0x94, '–': 0x96, '—': 0x97, '­': 0xad };

function stringaPdf(s) {
  const byte = [...s].map((c) => WIN[c] ?? (c.charCodeAt(0) < 256 ? c.charCodeAt(0) : 0x3f));
  return '(' + byte.map((b) => (b === 0x28 || b === 0x29 || b === 0x5c ? '\\' : '') + String.fromCharCode(b)).join('') + ')';
}
const testoUnicode = (s) => '<FEFF' + [...s].map((c) => c.charCodeAt(0).toString(16).padStart(4, '0')).join('') + '>';

/** pagine: [[riga, …], …]; segnalibri: [{titolo, pagina}] (pagina 1-based). Restituisce un Buffer. */
export function creaPdf(pagine, segnalibri = []) {
  const oggetti = []; // testo di ogni oggetto, numerati da 1
  const nuovo = (testo) => { oggetti.push(testo); return oggetti.length; };
  const catalogo = nuovo(null);
  const albero = nuovo(null);
  const font = nuovo('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>');
  const idPagine = pagine.map((righe) => {
    const flusso = righe.map((r, i) => `BT /F1 11 Tf 50 ${800 - i * 16} Td ${stringaPdf(r)} Tj ET`).join('\n');
    const contenuto = nuovo(`<< /Length ${Buffer.byteLength(flusso, 'latin1')} >>\nstream\n${flusso}\nendstream`);
    return nuovo(`<< /Type /Page /Parent ${albero} 0 R /MediaBox [0 0 595 842] ` +
      `/Resources << /Font << /F1 ${font} 0 R >> >> /Contents ${contenuto} 0 R >>`);
  });
  oggetti[albero - 1] = `<< /Type /Pages /Kids [${idPagine.map((n) => `${n} 0 R`).join(' ')}] /Count ${idPagine.length} >>`;

  let outline = '';
  if (segnalibri.length) {
    const radice = nuovo(null);
    const ids = segnalibri.map(() => nuovo(null));
    segnalibri.forEach((s, i) => {
      oggetti[ids[i] - 1] = `<< /Title ${testoUnicode(s.titolo)} /Parent ${radice} 0 R ` +
        (i > 0 ? `/Prev ${ids[i - 1]} 0 R ` : '') + (i < ids.length - 1 ? `/Next ${ids[i + 1]} 0 R ` : '') +
        `/Dest [${idPagine[s.pagina - 1]} 0 R /Fit] >>`;
    });
    oggetti[radice - 1] = `<< /Type /Outlines /First ${ids[0]} 0 R /Last ${ids.at(-1)} 0 R /Count ${ids.length} >>`;
    outline = ` /Outlines ${radice} 0 R`;
  }
  oggetti[catalogo - 1] = `<< /Type /Catalog /Pages ${albero} 0 R${outline} >>`;

  let pdf = '%PDF-1.4\n';
  const posizioni = oggetti.map((o, i) => {
    const pos = Buffer.byteLength(pdf, 'latin1');
    pdf += `${i + 1} 0 obj\n${o}\nendobj\n`;
    return pos;
  });
  const xref = Buffer.byteLength(pdf, 'latin1');
  pdf += `xref\n0 ${oggetti.length + 1}\n0000000000 65535 f \n` +
    posizioni.map((p) => `${String(p).padStart(10, '0')} 00000 n \n`).join('') +
    `trailer\n<< /Size ${oggetti.length + 1} /Root ${catalogo} 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  return Buffer.from(pdf, 'latin1');
}
