// Salvataggio dello stato: un unico oggetto JSON in localStorage. Volutamente semplice.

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
