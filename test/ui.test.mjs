// Test di fumo delle schermate con un DOM finto minimo (nel container non c'è un browser).
import { test } from 'node:test';
import assert from 'node:assert/strict';

class Nodo {
  constructor(tag) { this.tag = tag; this.figli = []; this.attr = {}; this.eventi = {}; this.style = {}; this.className = ''; this._testo = null; this.disabled = false; this.value = ''; }
  append(...f) { for (const x of f) this.figli.push(typeof x === 'string' ? new Testo(x) : x); }
  replaceChildren(...f) { this.figli = []; this._testo = null; this.append(...f); }
  setAttribute(k, v) { this.attr[k] = String(v); if (k === 'disabled' || k === 'hidden') this[k] = true; }
  addEventListener(e, fn) { (this.eventi[e] ??= []).push(fn); }
  set textContent(t) { this.figli = [new Testo(String(t))]; }
  get textContent() { return this.figli.map((f) => f.textContent).join(''); }
  clic() { for (const fn of this.eventi.click ?? []) fn({ preventDefault() {} }); }
  *tutti() { yield this; for (const f of this.figli) if (f instanceof Nodo) yield* f.tutti(); }
  trova(testo) { return [...this.tutti()].find((n) => n.tag === 'button' && n.textContent.includes(testo)); }
}
class Testo { constructor(t) { this.textContent = t; } }
globalThis.Node = Nodo;
globalThis.document = { createElement: (t) => new Nodo(t), createElementNS: (_, t) => new Nodo(t) };
globalThis.requestAnimationFrame = () => {};

const { nuovoStato, aggiungiPacchetto, attivaPacchetto, preparaGiorno, vista } = await import('../site/js/stato.js');
const { pacchettoEsempio } = await import('../site/js/esempio.js');
const { default: home } = await import('../site/js/ui/home.js');
const { default: selettore } = await import('../site/js/ui/selettore.js');
const { default: fineGiornata } = await import('../site/js/ui/fine-giornata.js');
const { default: impostazioni } = await import('../site/js/ui/impostazioni.js');
const { valida } = await import('../site/js/pacchetti.js');

function finta(giorno = '2026-12-07') {
  const [a, m, g] = giorno.split('-').map(Number);
  let adesso = new Date(a, m - 1, g, 10);
  const dati = nuovoStato(adesso);
  aggiungiPacchetto(dati, pacchettoEsempio(giorno));
  attivaPacchetto(dati, 'esempio', adesso);
  preparaGiorno(dati, adesso);
  const app = { dati, andato: null, ricordi: { foto: [], dediche: [] },
    vista: () => vista(dati, adesso),
    vai(n) { this.andato = n; },
    cambia(fn) { fn(dati, adesso); },
    impostaOra(d) { adesso = d; preparaGiorno(dati, adesso); } };
  return app;
}
const testo = (n) => n.textContent;

test('il pacchetto d\'esempio è valido', () => {
  assert.deepEqual(valida(pacchettoEsempio('2026-12-07')), []);
});

test('home: nome, capitoli, percorso, niente pill', () => {
  const app = finta();
  const t = testo(home(app));
  assert.match(t, /Esame di prova/);
  assert.match(t, /0 capitoli su 8/);
  assert.doesNotMatch(t, /Sei in/);
  assert.match(t, /1\. Nozione/);
});

test('selettore → aggiunta → home e fine giornata col traguardo', () => {
  const app = finta();
  const s = selettore(app);
  assert.match(testo(s), /Arrivi a pagina 5, /);
  s.trova('+10').clic();
  s.trova('Aggiungi 15 pagine').clic();
  assert.equal(app.andato, 'home');
  assert.equal(app.vista().attuale, 15);
  assert.equal(app.dati.impostazioni.ultimoPasso, 15);
  assert.match(testo(home(app)), /Fatto per oggi/);
  const f = fineGiornata(app);
  assert.match(testo(f), /Per oggi hai fatto la tua parte/);
  f.trova('Chiudi per oggi').clic();
  assert.equal(app.vista().chiuso, true);
});

test('fine giornata senza pagine: testo neutro', () => {
  assert.match(testo(fineGiornata(finta())), /anche le pause fanno parte dello studio/);
});

test('impostazioni: correzione della pagina', () => {
  const app = finta();
  const i = impostazioni(app);
  const campo = [...i.tutti()].find((n) => n.tag === 'input');
  campo.value = '42';
  i.trova('Salva').clic();
  assert.equal(app.vista().attuale, 42);
});

test('programma completo ed esame passato', () => {
  const app = finta();
  app.cambia((d, o) => { d.voci.push({ id: 'x', pacchetto: 'esempio', giorno: '2026-12-07', pagine: 240, ora: o.toISOString(), tipo: 'aggiunta' }); });
  assert.match(testo(home(app)), /Hai completato tutto il programma/);
  app.impostaOra(new Date(2027, 1, 20, 10));
  assert.match(testo(home(app)), /Esame di prova: fatto/);
});

test('esami: elenco, nuovo esame, nome dal file', async () => {
  const { default: esami } = await import('../site/js/ui/esami.js');
  const { default: nuovo, nomeDaFile } = await import('../site/js/ui/nuovo-esame.js');
  const app = finta();
  const t = testo(esami(app));
  assert.match(t, /In corso/);
  assert.match(t, /Esame di prova/);
  assert.match(t, /ripasso 7 giorni/);
  const n = nuovo(app);
  assert.match(testo(n), /PDF/);
  assert.match(testo(n), /Appunti \.md/);
  assert.equal(n.trova('Avanti').disabled, true); // finché non c'è il file
  assert.equal(nomeDaFile('07. Singoli contratti (ridotto).md'), 'Singoli contratti');
});

test('home al primo avvio: invito ad aggiungere un esame', async () => {
  const app = finta();
  app.dati.pacchetti = [];
  assert.ok(home(app).trova('Nuovo esame'));
});

test('parola segreta: schermata', async () => {
  const { default: blocco } = await import('../site/js/ui/blocco.js');
  assert.ok(blocco({ entra: async () => true }).trova('Entra'));
});

test('accoglienza: tre passi, poi il nuovo esame', async () => {
  const { default: benvenuta } = await import('../site/js/ui/benvenuta.js');
  const app = finta();
  const b = benvenuta(app);
  assert.match(testo(b), /Benvenuta/);
  for (let i = 0; i < 2; i++) b.trova('Avanti').clic();
  assert.match(testo(b), /A fine giornata/);
  assert.doesNotMatch(testo(b), /occhio/);
  b.trova('Iniziamo').clic();
  assert.equal(app.dati.impostazioni.benvenuta, true);
  assert.equal(app.andato, 'nuovo-esame');
});

test('fine giornata: chiudere porta alla sera in home, poi album', async () => {
  const { prepara } = await import('../site/js/ricordi.js');
  const { default: ricordi } = await import('../site/js/ui/ricordi.js');
  const app = finta();
  app.ricordi = prepara({ foto: [], dediche: ['Sono fiero di te'] });
  assert.equal(impostazioni(app).trova('Ricordi'), undefined);
  fineGiornata(app).trova('Chiudi per oggi').clic();
  assert.equal(app.vista().chiuso, true);
  assert.equal(app.andato, 'home');
  app.andato = null;
  fineGiornata(app); // giornata chiusa: #fine rimanda alla home
  assert.equal(app.andato, 'home');
  const casa = home(app); // la home si svuota: progressi e dedica
  const t = testo(casa);
  assert.match(t, /Sono fiero di te/);
  assert.match(t, /0 capitoli su 8/);
  assert.doesNotMatch(t, /1\. Nozione/); // niente percorso
  assert.equal(casa.trova('Chiudi per oggi'), undefined);
  assert.ok(casa.trova('Pagine lette'));
  impostazioni(app).trova('Ricordi').clic();
  assert.equal(app.andato, 'ricordi');
  assert.match(testo(ricordi(app)), /Sono fiero di te/);
});

test('esame concluso: la sua foto in home, una volta sola', () => {
  const app = finta();
  app.ricordi = { foto: [{ file: 'f1.bin', dedica: null }], dediche: [] };
  app.dati.pacchetti[0].stato = 'concluso';
  app.dati.pacchetti[0].dati.esame = '2026-12-01';
  const t = testo(home(app));
  assert.match(t, /Esame di prova: fatto\./);
  assert.equal(app.dati.pacchetti[0].ricordo.foto, 'f1.bin');
});

test('fine giornata senza ricordi: in home la frase sul fatto', () => {
  const app = finta();
  fineGiornata(app).trova('Chiudi per oggi').clic();
  const casa = home(app);
  assert.match(testo(casa), /anche le pause fanno parte dello studio/);
  assert.equal(casa.trova('Chiudi per oggi'), undefined);
});

test('calendario: da Impostazioni, pagine al giorno e pagine fatte', async () => {
  const { default: calendario } = await import('../site/js/ui/calendario.js');
  const app = finta();
  impostazioni(app).trova('Calendario').clic();
  assert.equal(app.andato, 'calendario');
  app.cambia((d, o) => { d.voci.push({ id: 'x', pacchetto: 'esempio', giorno: '2026-12-07', pagine: 12, ora: o.toISOString(), tipo: 'aggiunta' }); });
  const t = testo(calendario(app));
  assert.match(t, /pagine al giorno da oggi/);
  assert.match(t, /dicembre 2026/);
  assert.match(t, /12/);
});
