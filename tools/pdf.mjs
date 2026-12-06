// Lettura del PDF negli strumenti: pdfjs da node_modules, logica condivisa col sito.
import * as pdfjs from 'pdfjs-dist/legacy/build/pdf.mjs';
import { leggiPdf as leggi } from '../site/js/pdf.js';

export const leggiPdf = (dati) => leggi(pdfjs, dati);
