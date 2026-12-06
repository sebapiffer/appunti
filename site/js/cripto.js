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
  return cifraConChiave(oggetto, await derivaChiave(parola, sale, iter), { salt: sale, iter });
}

/** Come `cifra`, con una chiave già derivata (si deriva una volta sola per tutte le foto). */
export async function cifraConChiave(oggetto, chiave, { salt, iter }) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, chiave,
    testo.encode(JSON.stringify(oggetto)));
  return { formato: 1, salt: aBase64(salt), iter, iv: aBase64(iv), ct: aBase64(ct) };
}

/** File binario (una foto) → iv (12 byte) + dati cifrati. */
export async function cifraByte(byte, chiave) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, chiave, byte));
  const uscita = new Uint8Array(12 + ct.length);
  uscita.set(iv);
  uscita.set(ct, 12);
  return uscita;
}

export async function decifraByte(dati, chiave) {
  const b = new Uint8Array(dati);
  return crypto.subtle.decrypt({ name: 'AES-GCM', iv: b.slice(0, 12) }, chiave, b.slice(12));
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
