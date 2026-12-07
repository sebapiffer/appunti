// Service worker: prima la rete (così l'app è sempre aggiornata), la copia salvata
// solo senza rete. Percorsi relativi: funziona sotto /appunti/ come in tailnet.
const CACHE = 'appunti';
const ATTESA_RETE = 4000;

// Tutti i file del sito tranne vendor/ (pdfjs, grande, serve solo per aggiungere un esame:
// si salva al primo uso). Un test controlla che la lista sia completa.
const FILE = [
  './',
  'index.html',
  'manifest.webmanifest',
  'css/app.css',
  'data/dati.json',
  'js/archivio.js',
  'js/cripto.js',
  'js/esempio.js',
  'js/giorno.js',
  'js/main.js',
  'js/pacchetti.js',
  'js/pdf.js',
  'js/ricordi.js',
  'js/ritmo.js',
  'js/stato.js',
  'js/titoli.js',
  'js/ui/benvenuta.js',
  'js/ui/blocco.js',
  'js/ui/calendario.js',
  'js/ui/dom.js',
  'js/ui/esami.js',
  'js/ui/fine-giornata.js',
  'js/ui/home.js',
  'js/ui/impostazioni.js',
  'js/ui/ricordi.js',
  'js/ui/nuovo-esame.js',
  'js/ui/selettore.js',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(self.clients.claim());
});

self.addEventListener('fetch', (e) => {
  const richiesta = e.request;
  if (richiesta.method !== 'GET' || new URL(richiesta.url).origin !== location.origin) return;
  e.respondWith(primaLaRete(richiesta));
});

async function primaLaRete(richiesta) {
  const cache = await caches.open(CACHE);
  try {
    const risposta = await Promise.race([
      fetch(richiesta),
      new Promise((_, no) => setTimeout(() => no(new Error('lenta')), ATTESA_RETE)),
    ]);
    if (risposta.ok) cache.put(richiesta, risposta.clone());
    return risposta;
  } catch {
    const salvata = await cache.match(richiesta, { ignoreSearch: true });
    if (salvata) return salvata;
    if (richiesta.mode === 'navigate') return (await cache.match('./')) ?? Response.error();
    return Response.error();
  }
}
