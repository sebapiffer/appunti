// Avvio, schermate (hash) e collegamento tra stato e salvataggio.
import { carica, salva, cancella } from './archivio.js';
import { nuovoStato, aggiungiPacchetto, attivaPacchetto, preparaGiorno, vista } from './stato.js';
import { chiaveGiorno } from './giorno.js';
import { pacchettoEsempio } from './esempio.js';
import home from './ui/home.js';
import selettore from './ui/selettore.js';
import fineGiornata from './ui/fine-giornata.js';
import impostazioni from './ui/impostazioni.js';

const SCHERMATE = { '': home, aggiungi: selettore, fine: fineGiornata, impostazioni };
const radice = document.getElementById('app');

// Solo per le prove a mano: ?oggi=AAAA-MM-GG finge che sia quel giorno.
const dataProva = new URLSearchParams(location.search).get('oggi');
function ora() {
  const adesso = new Date();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dataProva ?? '')) return adesso;
  const [a, m, g] = dataProva.split('-').map(Number);
  return new Date(a, m - 1, g, Math.max(adesso.getHours(), 4), adesso.getMinutes());
}

function datiIniziali() {
  const adesso = ora();
  const dati = nuovoStato(adesso);
  aggiungiPacchetto(dati, pacchettoEsempio(chiaveGiorno(adesso)));
  attivaPacchetto(dati, 'esempio', adesso);
  return dati;
}

// Su iPhone i dati di Safari e quelli dell'app sulla Home sono separati:
// in Safari si suggerisce (con discrezione) di aggiungerla alla Home.
const installata = navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;
const suIos = /iPhone|iPad|iPod/.test(navigator.userAgent)
  || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

const app = {
  dati: null,
  suggerisciHome: suIos && !installata,
  ultimoProgresso: null,
  vista: () => vista(app.dati, ora()),
  vai(nome) {
    const hash = nome === 'home' ? '' : nome;
    if (location.hash.slice(1) === hash) mostra();
    else location.hash = hash;
  },
  /** Applica una modifica allo stato, salva e ridisegna. */
  cambia(modifica, { senzaRidisegno = false } = {}) {
    modifica(app.dati, ora());
    salva(app.dati);
    if (!senzaRidisegno) mostra();
  },
  attiva(id) {
    app.cambia((d, adesso) => attivaPacchetto(d, id, adesso));
  },
  async ricomincia() {
    await cancella();
    app.dati = datiIniziali();
    app.ultimoProgresso = null;
    app.vai('home');
  },
};

function mostra() {
  preparaGiorno(app.dati, ora());
  salva(app.dati);
  const schermata = SCHERMATE[location.hash.slice(1)] ?? home;
  radice.replaceChildren(schermata(app));
  window.scrollTo(0, 0);
}

async function avvia() {
  app.dati = (await carica()) ?? datiIniziali();
  window.addEventListener('hashchange', mostra);
  // Al ritorno nell'app (anche dopo le 04:00) il giorno si aggiorna.
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') mostra();
  });
  mostra();
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
}

avvia();
