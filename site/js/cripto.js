// Parola segreta: PBKDF2-SHA256 → chiave AES-GCM. Stesso codice nel browser e in Node.
const ITERAZIONI = 600000;
const testo = new TextEncoder();

/** Spazi e maiuscole non contano (la tastiera di iOS mette la maiuscola da sola). */
export const pulisciParola = (p) => p.normalize('NFC').trim().toLowerCase();

export function aBase64(byte) {
  let s = '';
  for (const b of new Uint8Array(byte)) s += String.fromCharCode(b);
  return btoa(s);
}
export const daBase64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

export async function derivaChiave(parola, salt, iter = ITERAZIONI) {
  const base = await crypto.subtle.importKey('raw', testo.encode(pulisciParola(parola)), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: iter },
    base, { name: 'AES-GCM', length: 256 }, true, ['encrypt', 'decrypt']);
}

/** Cifra un oggetto. `salt` facoltativo: riusarlo tiene valida la chiave già salvata nell'app. */
export async function cifra(oggetto, parola, { salt = null, iter = ITERAZIONI } = {}) {
  const sale = salt ?? crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const chiave = await derivaChiave(parola, sale, iter);
  const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, chiave,
    testo.encode(JSON.stringify(oggetto)));
  return { formato: 1, salt: aBase64(sale), iter, iv: aBase64(iv), ct: aBase64(ct) };
}

export const chiaveDaParola = (busta, parola) => derivaChiave(parola, daBase64(busta.salt), busta.iter);

/** Decifra con una chiave; lancia un errore se la chiave non è quella giusta. */
export async function decifra(busta, chiave) {
  const chiaro = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: daBase64(busta.iv) }, chiave, daBase64(busta.ct));
  const dati = JSON.parse(new TextDecoder().decode(chiaro));
  if (dati.controllo !== 'ok') throw new Error('contenuto inatteso');
  return dati;
}

export const esportaChiave = async (chiave) => aBase64(await crypto.subtle.exportKey('raw', chiave));
export const importaChiave = (b64) =>
  crypto.subtle.importKey('raw', daBase64(b64), 'AES-GCM', true, ['encrypt', 'decrypt']);
