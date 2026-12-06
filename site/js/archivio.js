// Salvataggio dello stato. PROVVISORIO (fase 3): localStorage con dati di prova.
// Nella fase 4 diventa IndexedDB (db.js) con schema versionato e backup,
// mantenendo la stessa interfaccia carica()/salva().

const CHIAVE = 'appunti:prova';

export async function carica() {
  try {
    const testo = localStorage.getItem(CHIAVE);
    return testo ? JSON.parse(testo) : null;
  } catch {
    return null;
  }
}

export async function salva(dati) {
  localStorage.setItem(CHIAVE, JSON.stringify(dati));
}

export async function cancella() {
  localStorage.removeItem(CHIAVE);
}
