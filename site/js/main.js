// Avvio: parola segreta, schermate (hash) e collegamento tra stato e salvataggio.
import { carica, salva } from './archivio.js';
import { nuovoStato, aggiungiPacchetto, attivaPacchetto, preparaGiorno, vista } from './stato.js';
import { chiaveGiorno, ORA_CAMBIO } from './giorno.js';
import { pacchettoEsempio } from './esempio.js';
import { chiaveDaParola, decifra, esportaChiave, importaChiave } from './cripto.js';
import home from './ui/home.js';
import selettore from './ui/selettore.js';
import fineGiornata from './ui/fine-giornata.js';
import impostazioni from './ui/impostazioni.js';
import esami from './ui/esami.js';
import nuovoEsame from './ui/nuovo-esame.js';
import blocco from './ui/blocco.js';
import benvenuta, { installa } from './ui/benvenuta.js';
import ricordi, { precarica } from './ui/ricordi.js';
import calendario from './ui/calendario.js';
import { prepara } from './ricordi.js';

const SCHERMATE = {
  '': home, aggiungi: selettore, fine: fineGiornata, impostazioni, esami, 'nuovo-esame': nuovoEsame, benvenuta,
  ricordi, calendario,
};
const radice = document.getElementById('app');
const parametri = new URLSearchParams(location.search);

// Solo per le prove a mano: ?oggi=AAAA-MM-GG finge che sia quel giorno;
// ?esempio, al primo avvio, carica un esame di prova.
const dataProva = parametri.get('oggi');
function ora() {
  const adesso = new Date();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dataProva ?? '')) return adesso;
  const [a, m, g] = dataProva.split('-').map(Number);
  return new Date(a, m - 1, g, Math.max(adesso.getHours(), ORA_CAMBIO), adesso.getMinutes());
}

function datiIniziali() {
  const adesso = ora();
  const dati = nuovoStato(adesso);
  if (parametri.has('esempio')) {
    aggiungiPacchetto(dati, pacchettoEsempio(chiaveGiorno(adesso)));
    attivaPacchetto(dati, 'esempio', adesso);
  }
  return dati;
}

// Su iPhone i dati di Safari e quelli dell'app sulla Home sono separati:
// in Safari, prima di tutto, si mostra come aggiungerla alla Home.
const installata = navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;
const suIos = /iPhone|iPad|iPod/.test(navigator.userAgent)
  || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

const app = {
  dati: null,
  segreti: null, // contenuto cifrato del sito, dopo la parola segreta
  chiave: null, // per decifrare le foto
  ricordi: { foto: [], dediche: [] },
  suggerisciHome: suIos && !installata,
  ultimoProgresso: null,
  giornoMostrato: null,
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
};

// Profondità delle schermate: scendendo la nuova entra da destra, risalendo da sinistra.
const PROFONDITA = { '': 0, benvenuta: 0, aggiungi: 1, fine: 1, impostazioni: 1, esami: 2, ricordi: 2, calendario: 2,
  'nuovo-esame': 3 };
const movimentoRidotto = matchMedia('(prefers-reduced-motion: reduce)');
let mostrata = null;

function mostra() {
  preparaGiorno(app.dati, ora());
  salva(app.dati);
  app.giornoMostrato = chiaveGiorno(ora());
  const nome = Object.hasOwn(SCHERMATE, location.hash.slice(1)) ? location.hash.slice(1) : '';
  const disegna = () => {
    radice.replaceChildren(SCHERMATE[nome](app));
    window.scrollTo(0, 0);
  };
  const prima = mostrata;
  mostrata = nome;
  // Primo disegno, o browser senza View Transitions: la schermata affiora da sola (CSS).
  if (prima === null || !document.startViewTransition || movimentoRidotto.matches) return disegna();

  const verso = PROFONDITA[nome] > PROFONDITA[prima] ? 'avanti'
    : PROFONDITA[nome] < PROFONDITA[prima] ? 'ritorno' : 'stessa';
  const html = document.documentElement;
  html.dataset.passaggio = verso;
  const passaggio = document.startViewTransition(disegna);
  passaggio.finished.finally(() => {
    if (html.dataset.passaggio === verso) delete html.dataset.passaggio;
  });
}

// --- Parola segreta: chiesta una volta, poi si ricorda la chiave. ---
const CHIAVE = 'appunti:chiave';

async function leggiBusta() {
  try {
    const r = await fetch('data/dati.json', { cache: 'no-cache' });
    return r.ok ? await r.json() : null;
  } catch {
    return null;
  }
}

/** true se si può entrare. Senza rete, con una chiave già salvata, si entra comunque. */
async function sblocca(busta) {
  const salvata = localStorage.getItem(CHIAVE);
  if (!salvata) return false;
  try {
    app.chiave = await importaChiave(salvata);
    if (!busta) return true;
    app.segreti = await decifra(busta, app.chiave);
    return true;
  } catch {
    localStorage.removeItem(CHIAVE); // parola cambiata: si richiede
    return false;
  }
}

async function avvia() {
  app.dati = (await carica()) ?? datiIniziali();
  if (app.suggerisciHome && !sessionStorage.getItem('appunti:browser')) {
    await new Promise((fatto) => radice.replaceChildren(installa(() => {
      sessionStorage.setItem('appunti:browser', '1');
      fatto();
    })));
  }
  const busta = await leggiBusta();
  if (!(await sblocca(busta))) {
    await new Promise((fatto) => {
      radice.replaceChildren(blocco({
        async entra(parola) {
          if (!busta) return false;
          try {
            const chiave = await chiaveDaParola(busta, parola);
            app.segreti = await decifra(busta, chiave);
            app.chiave = chiave;
            localStorage.setItem(CHIAVE, await esportaChiave(chiave));
            fatto();
            return true;
          } catch {
            return false;
          }
        },
      }));
    });
  }

  app.ricordi = prepara(app.segreti?.ricordi);
  setTimeout(() => precarica(app.ricordi), 3000);

  // Prima volta: accoglienza, poi il primo esame.
  if (!app.dati.impostazioni.benvenuta && app.dati.pacchetti.length === 0) {
    history.replaceState(null, '', '#benvenuta');
  }
  window.addEventListener('hashchange', mostra);
  // Al ritorno nell'app ridisegna solo se nel frattempo è cambiato il giorno (dopo le 05:00).
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && chiaveGiorno(ora()) !== app.giornoMostrato) mostra();
  });
  mostra();
}

// Su iOS lo stato :active (la pressione dei bottoni) si vede solo con un ascoltatore di tocco.
document.addEventListener('touchstart', () => {}, { passive: true });

avvia();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
