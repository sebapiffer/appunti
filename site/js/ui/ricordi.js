import { h, icona, testataInterna } from './dom.js';
import { decifraByte } from '../cripto.js';
import { album } from '../ricordi.js';
import { dataEstesa } from '../giorno.js';

// Foto cifrate: si scaricano, si decifrano con la chiave salvata e si mostrano da un blob.
const indirizzi = new Map();
function apri(app, file) {
  if (!app.chiave) return Promise.resolve(null);
  if (!indirizzi.has(file)) {
    indirizzi.set(file, (async () => {
      try {
        const r = await fetch(`data/ricordi/${file}`);
        if (!r.ok) return null;
        const chiaro = await decifraByte(await r.arrayBuffer(), app.chiave);
        return URL.createObjectURL(new Blob([chiaro], { type: 'image/jpeg' }));
      } catch {
        return null;
      }
    })());
  }
  return indirizzi.get(file);
}

/** Scarica in sottofondo tutte le foto, così ci sono anche senza rete (le salva il service worker). */
export async function precarica(ricordi) {
  for (const f of ricordi.foto) {
    try { await fetch(`data/ricordi/${f.file}`); } catch { return; }
  }
}

/** Cornice con la foto; finché non c'è (o senza rete) un cuore. */
export function cornice(app, file) {
  const riquadro = h('div', { class: 'cornice' },
    h('div', { class: 'cuore-grande' }, icona('cuore', { piena: true })));
  if (file) {
    apri(app, file).then((url) => {
      if (!url) return;
      const img = h('img', { alt: '', src: url });
      img.addEventListener('load', () => img.setAttribute('class', 'pronta'));
      riquadro.replaceChildren(img);
    });
  }
  return riquadro;
}

/** La dedica della sera, dopo "Chiudi per oggi". */
export function sera(app, ricordo) {
  return h('div', { class: 'schermata sera' },
    testataInterna('', () => app.vai('home')),
    h('div', { class: 'cuore-grande battito' }, icona('cuore', { piena: true })),
    ricordo?.dedica ? h('p', { class: 'dedica' }, ricordo.dedica) : null,
    h('button', { class: 'bottone primario', onclick: () => app.vai('home') }, icona('luna'), 'A domani'));
}

/** #ricordi: le sere passate. */
export default function ricordi(app) {
  return h('div', { class: 'schermata ricordi' },
    testataInterna('Ricordi', () => app.vai('impostazioni'), 'Torna alle impostazioni'),
    album(app.dati).map((r) => h('section', { class: 'card ricordo' },
      r.esame ? h('p', { class: 'nome' }, `${r.esame}: fatto.`) : null,
      r.foto ? cornice(app, r.foto) : null,
      r.dedica ? h('p', { class: 'dedica' }, r.dedica) : null,
      h('small', { class: 'tenue' }, dataEstesa(r.giorno)))));
}
