# CLAUDE.md — "appunti", PWA per lo studio (regalo)

Nome dell'app: **appunti** (`name`/`short_name` nel manifest, titolo della pagina).
Icona: per ora nessuna (iOS usa un'anteprima della pagina); si aggiunge nelle rifiniture.

Pubblicazione principale: **sito su GitHub Pages (repo pubblico), che lei salva sulla
schermata Home come PWA**. La tailnet (`tailscale serve`) resta un'alternativa da supportare.

PWA per iPhone per una studentessa di giurisprudenza che studia su appunti stampati
(Obsidian → PDF). L'app fa i conti delle pagine al posto suo e mostra i progressi in
modo calmo. Un solo utente, nessun account, nessun dato su server, niente analytics.

**Regola guida: tra una scelta più informativa e una più calma, vince sempre la più calma.**

Lingua: tutto in italiano (UI, codice di dominio, commenti, messaggi di commit).

## Principi UX vincolanti
- Mostrare il fatto, mai il mancante. Il ritardo non esiste come stato.
- Lessico: "hai fatto", "hai completato". Mai "ti manca", "sei indietro", "devi",
  "ritardo", "recupera" (un test lo verifica su `site/`).
- Niente rosso o colori d'allarme, niente streak, notifiche, grafici che confrontano i giorni.
- Traguardo del giorno fisso per tutta la giornata (si scrive alla prima apertura).
- Nessuna pill di stato ("in linea", "in anticipo"): tolta, diceva sempre la stessa cosa.
- Calendario settimanale senza evidenziare i giorni vuoti.
- Palette **affettuosa**: crema rosata, accento rosa antico con sfumatura pesca (anello,
  barra, calendario), cuori pieni come segno di "fatto"; dark mode da sistema; target di tocco ≥ 48 px.
- **Movimento sottile, stile Apple** (rispettare `prefers-reduced-motion`, anche nel JS): poche curve
  in `app.css` (`--facile` curva dei pannelli iOS, `--lenta` per ciò che si riempie, `--molla` con
  `linear()` per ciò che si tocca); pressione = scala subito, rilascio a molla; blocchi che affiorano in
  cascata (testata ferma); tra schermate View Transitions su `#app` con direzione (avanti da destra,
  ritorno da sinistra, profondità in `main.js`); anello/barra/percentuale scorrono dal valore precedente.
- **Testo minimo, niente spiegazioni nell'app**: tutto si spiega una volta nell'accoglienza;
  poi etichette brevi, icone + parola sui bottoni, domande come titoli dei passi.

## Schermate
- **Home**: anello di progresso verso l'esame, "N capitoli su M completati",
  card "Oggi" (argomento corrente + barra del traguardo; numeri solo al tocco), percorso
  per capitoli, "Aggiungi pagine", "Chiudi per oggi" (sempre disponibile). A giornata chiusa
  (fino alle 05:00) **la home si svuota**: al centro solo i progressi (anello, capitoli) e la
  frase della sera (la dedica, o senza dedica il fatto del giorno) con il cuore che batte; spariscono
  card Oggi, percorso e "Chiudi per oggi"; "Pagine lette" resta come link discreto in basso.
- **Selettore**: numero grande, − / +, scorciatoie +5 / +10 / +20, pressione prolungata
  che accelera (pointer events, niente selezione/menu iOS), valore iniziale = ultimo usato,
  anteprima "Arrivi a pagina N, <argomento>".
- **Fine giornata**: col traguardo "Per oggi hai fatto la tua parte. Puoi chiudere i libri.";
  senza, testo neutro sul fatto ("Oggi hai letto 8 pagine."). Campo facoltativo
  "Cosa hai capito oggi?", calendario della settimana, "Chiudi per oggi". Chiudendo si torna alla
  home svuotata della sera (vedi sopra); a giornata chiusa `#fine` rimanda lì. **Le foto solo a esame concluso**: home "<nome>: fatto." con la
  foto in cornice (scelta la prima volta, salvata nel pacchetto come `ricordo`).
- **Ricordi** (`#ricordi`, da Impostazioni quando ce n'è almeno uno): le sere passate.
- **Impostazioni** (discrete): correzione della pagina attuale, link a Calendario, Esami e Ricordi.
- **Calendario** (`#calendario`, da Impostazioni con un esame attivo): in cima "N pagine al giorno
  da oggi" (fino al <ultimo giorno di studio>, poi ripasso); sotto un mese per card (dal più recente,
  dall'inizio dell'esame a oggi) con le pagine fatte ogni giorno (cuore + numero). Giorni senza
  pagine neutri, niente giorni futuri, nessun confronto col traguardo. Dati da `calendario()` in `stato.js`.
- **Esami** (`#esami`): elenco (in corso / più avanti / concluso); modifica di nome, data e
  **giorni di ripasso (per esame)**; "Inizia adesso"; elimina (con conferma).
- **Nuovo esame** (`#nuovo-esame`), a passi con puntini: Appunti (tessere PDF e .md, basta una) →
  Esame (nome dal file, data) → Ripasso (− N +) → Capitoli, con le pagine modificabili. pdfjs da
  `site/vendor/pdfjs/`, caricato solo qui.
  **Prima i segnalibri del PDF** (`risultatiDaSegnalibri`): livello 1 = capitoli, livello 2 = argomenti
  (esclusi i raggruppamenti tutto maiuscolo come "A) NOZIONI GENERALI"), livelli più profondi ignorati;
  così basta il solo PDF (gli export di Obsidian li hanno). Senza segnalibri serve il .md e si usa la
  logica dello script (testo + stima); senza PDF chiede il numero di pagine e stima.
  Il primo esame diventa quello in corso.
- **Parola segreta** (`ui/blocco.js`): al primo avvio, prima di tutto il resto.
- **Accoglienza** (`ui/benvenuta.js`, `#benvenuta`, solo se `impostazioni.benvenuta` non c'è
  e non ci sono esami): 3 schermate brevi che mostrano copie dei bottoni veri (Pagine lette,
  Chiudi per oggi), poi il Nuovo esame. Su iPhone in Safari, prima ancora, la
  schermata "aggiungi alla Home" (3 passi con icone, "Continua nel browser" discreto).
- Ordine all'avvio: [Safari iOS → Home] → parola segreta → accoglienza → nuovo esame → home.

## Decisioni di dominio
- Un PDF per esame; le pagine sono le **pagine del PDF** (1-based).
- Livelli: `#` = **capitoli** (percorso, conteggio), `###` = **argomenti** (anteprima).
- **Un esame attivo alla volta**; gli altri pacchetti restano "in arrivo".
- La pagina attuale = `prima − 1 + somma delle voci`; la correzione è una voce che porta
  a un valore assoluto.
- Giorno con cambio alle **05:00** locali (studia spesso oltre mezzanotte); settimana lunedì–domenica.

## Algoritmo del ritmo (`site/js/ritmo.js`, puro, senza DOM)
- Pagine costanti al giorno, **nessun giorno di riposo fisso**.
- Ultimi `ripassoGiorni` (default 7) prima dell'esame = **ripasso**; `fineStudio` = esame − ripassoGiorni.
- **Pagine al giorno** (`paginePerGiorno`) = `ceil(rimanenti / (giorni all'esame − ripassoGiorni))`,
  oggi compreso, con le rimanenti **a inizio giornata**. Si ricalcola ogni giorno (niente ritmo
  settimanale né tetti): è lo stesso numero in card Oggi e nel Calendario.
- Traguardo del giorno = pagine al giorno, fissato alla prima apertura; programma finito → nessun traguardo,
  "Hai completato tutto il programma".
- Pagine rimaste a ripasso iniziato: scivolano in silenzio nei giorni di ripasso
  (traguardo = rimanenti / giorni all'esame, stesso tono, card "Settimana di ripasso").
- Esame passato → pacchetto "concluso", proposta del successivo.

## Vincoli tecnici
- Sito statico in `site/`, **nessun build step**, nessuna dipendenza runtime
  (eventuali librerie in `site/vendor/`, mai CDN). Moduli ES nativi.
- **Solo percorsi relativi** (anche manifest, `start_url`, `scope`, service worker):
  deve funzionare identico su GitHub Pages sotto `/nome-repo/` e in tailnet con
  `tailscale serve` (HTTPS, eventualmente `--set-path`).
- Prove a mano su altri giorni: parametro `?oggi=AAAA-MM-GG` (gestito in `main.js`).
- Pubblicazione: `.github/workflows/pages.yml` esegue `node --test` e pubblica `site/`
  (impostazione Pages: Source = GitHub Actions). Indirizzo: https://sebapiffer.github.io/appunti/
- PWA installabile, offline. `sw.js` nella radice di `site/`: precache della lista `FILE`
  (un test verifica che contenga tutti i file di `site/`), poi **prima la rete** (attesa max 4 s)
  e la copia salvata solo senza rete. Nessuna versione da aggiornare a mano.
- Nessuna richiesta verso terzi.
- iOS: lo storage di Safari e quello della web app installata sono separati → in Safari
  mostrare solo le istruzioni per "Aggiungi alla schermata Home".

## Dati (semplici: è una demo)
**Niente backup, export/import, IndexedDB né migrazioni**: lei non deve gestire nulla.
Tutto lo stato è un unico oggetto JSON in `localStorage` (`archivio.js`, chiave `appunti:prova`):
`meta {schema, creato}`, `pacchetti {id, versione, dati, stato: in_arrivo|attivo|concluso,
iniziato}`, `voci {id, pacchetto, giorno, pagine, a?, ora, tipo: aggiunta|correzione}`,
`giorni {pacchetto, giorno, traguardo, chiuso, nota}` (nei dati vecchi possono restare
`giorni[].settimana` e `settimane[]`: ignorati),
`ricordiVisti {foto[], dediche[]}`, `impostazioni {ultimoPasso}`.
- Logica in `site/js/stato.js`: funzioni pure su questo oggetto (preparaGiorno,
  aggiungiPagine, correggiPagina, chiudiGiorno, vista).
- Se in futuro il formato cambia, adattare in silenzio i dati vecchi al caricamento
  (niente perdita dei progressi), senza costruirci sopra un sistema.

## Pacchetti esame
Creati **dall'app** (schermata Nuovo esame) e salvati solo sul telefono: nel repo non
finisce nessun esame. Formato (lo stesso di `tools/titoli-pdf.mjs --json`):
```json
{ "formato": 1, "id": "privato-2", "versione": 3,
  "nome": "Diritto privato II", "esame": "2027-02-10",
  "pagine": { "prima": 1, "ultima": 412 }, "ripassoGiorni": 7,
  "capitoli": [ { "titolo": "La compravendita", "pagina": 9,
    "argomenti": [ { "titolo": "367. Definizione", "pagina": 9 } ] } ] }
```
`id` stabile, `versione` crescente: l'aggiornamento cambia struttura/date ma non i
progressi (pagina limitata ai nuovi bordi); il traguardo di oggi resta, il nuovo vale da domani.

## Ricordi (foto e dediche)
L'autore non sa cosa studierà lei: niente messaggi a traguardi, ma **una dedica a sera** e
**una foto per ogni esame concluso**.
- Sorgente: foto in `privato/ricordi/` (jpg, png, heic, webp) e `privato/ricordi.json`
  `{ "dediche": [...], "foto": ["mare.jpg", {"file": "roma.heic", "dedica": "..."}] }`
  (esempio: `tools/ricordi-esempio.json`; senza `foto` si prendono tutte le immagini della cartella).
- `tools/pubblica.mjs`: ImageMagick (`convert`: 1200 px, `-auto-orient`, `-strip` → via EXIF e
  GPS, JPEG 82) → AES-GCM con la chiave del bundle → `site/data/ricordi/<impronta>.bin`
  (iv 12 byte + dati). Impronta = sha256(sale + foto ridotta): una foto già pubblicata non si
  ricifra; quelle tolte dall'elenco si cancellano. Il bundle contiene `{ricordi: {foto: [{file,
  dedica?}], dediche}, controllo}`.
- App: `site/js/ricordi.js` (puro): `prepara`, `scegliRicordo` (dedica a caso tra quelle non
  ancora viste, poi si ricomincia), `fotoDiEsame` (stessa regola per le foto; una foto con la sua
  `dedica` la porta con sé), `album` (sere + esami). Il ricordo si sceglie a `chiudiGiorno` e si salva nel giorno (`giorni[].ricordo`):
  resta quello per tutta la giornata. `ui/ricordi.js` scarica, decifra (`decifraByte`, chiave
  in `app.chiave`) e mostra da un blob; dopo l'avvio precarica tutte le foto (le salva il SW,
  così ci sono anche offline). Senza foto o senza rete: cuore al posto della foto.
- `data/ricordi/` è escluso dalla lista `FILE` del service worker (si salva all'uso).

## Parola segreta e cifratura
- Il repo è pubblico: **nulla di personale in chiaro**. Gli esami stanno solo sul telefono;
  foto e dediche vanno cifrate.
- `tools/pubblica.mjs` legge `privato/segreto.txt` (e i ricordi, vedi sopra),
  deriva la chiave con PBKDF2-SHA256 (600k iterazioni) e cifra con AES-GCM
  `{ricordi, controllo:"ok"}` e ogni foto → `site/data/dati.json` `{formato, salt, iter, iv, ct}`.
  **Riusa il salt del file esistente**, così la chiave salvata nell'app resta valida.
- La parola si confronta senza spazi né maiuscole (`pulisciParola`).
- L'app chiede la parola **una volta per installazione** e ricorda la chiave in
  `localStorage` (`appunti:chiave`, soluzione da demo); se il file cambia parola la richiede;
  senza rete, con una chiave salvata, entra comunque. Errore → messaggio gentile. `site/js/cripto.js` usa WebCrypto, stesso codice in Node.

## Strumenti (`tools/`, solo in locale, mai serviti)
- `tools/package.json`: unica dipendenza `pdfjs-dist` (solo per gli script).
- `titoli-pdf.mjs <md> <pdf> --capitoli 1 --argomenti 3 [--json out]`: pagina di ogni titolo
  (a) dai segnalibri del PDF, (b) dal testo pagina per pagina con normalizzazione tollerante
  (tag HTML e markup rimossi, NFKD senza accenti, minuscolo, legature, apostrofi/trattini
  tipografici, sillabazione, spazi) e **ricerca monotona**, (c) stima per interpolazione
  sulla lunghezza del testo MD tra i titoli trovati. Stampa una tabella con il metodo e ⚠ su
  stime e anomalie. Gli appunti Obsidian hanno titoli in HTML (`<font>`, `<u>`), callout
  `> [!tip]`, righe `*Capitolo N*`, separatori `***`.
- File: `titoli.mjs` (logica pura), `pdf.mjs` (lettura con pdfjs), `titoli-pdf.mjs` (comando),
  `pdf-prova.mjs` (genera PDF minimali per i test). Test: `cd tools && npm test`
  (servono `npm install` e pdfjs; i test della radice girano solo su `test/`).
  Confronto in forma compatta (solo lettere e cifre): regge sillabazione e punteggiatura;
  tra più occorrenze preferisce quella a inizio riga.
- `pubblica.mjs`: cifra il bundle.

## Struttura
```
site/  index.html manifest.webmanifest sw.js css/ js/ js/ui/ data/ icons/ vendor/
tools/ privato/ (gitignored) test/ tests.md
```

## Test e verifica
- `npm test` / `node --test "test/*.test.mjs"` (dalla radice; `package.json` con `"type": "module"`) per tutto il codice puro (ritmo, giorni, pacchetti, messaggi, cripto,
  lessico vietato, assenza di URL assoluti/terze parti in `site/`).
- Test di fumo delle schermate in Node con un DOM finto minimo (`test/ui.test.mjs`).
- Nel container non c'è display: le prove UI sono manuali (iPhone e browser sul PC Fedora) e stanno in
  `tests.md` come checklist; i difetti si annotano con righe `>` sotto la voce.

## Fasi
0. CLAUDE.md + scheletro · 1. script titoli PDF · 2. nucleo logico (giorno, ritmo, pacchetti)
· 3. home + selettore + fine giornata · ~~4. persistenza e backup~~ (tolta: demo semplice) · 5. PWA e pubblicazione
· 6. esami dall'app + parola segreta + ricordi della sera (fatti) · 7. rifiniture (icona compresa).
Appunti reali, PDF e parola segreta stanno solo in `privato/` (o sul telefono).
La logica dei titoli vive in `site/js/titoli.js` e `site/js/pdf.js`; `tools/` li riusa.
Prove a mano: `?esempio` al primo avvio carica un esame finto.
