# Prove a mano

Le voci si spuntano dopo la prova; i difetti si annotano con righe `>` sotto la voce.
Per fingere un altro giorno: aggiungere `?oggi=AAAA-MM-GG` all'indirizzo (solo per le prove).

## Fase 1 — script titoli
- [ ] Tabella su `07. Singoli contratti` confrontata con il PDF stampato

## Fase 3 — home, selettore, fine giornata (dati di prova)
Indirizzo: `https://sebapiffer.github.io/appunti/` (iPhone, Safari) e browser sul PC.
- [ ] Home: anello, "Esame di prova", "0 capitoli su 8 completati", nessuna pill, card Oggi con "1. Nozione"
- [ ] Tocco sulla card Oggi: compaiono i numeri ("Oggi 0 pagine · traguardo N"); secondo tocco li nasconde
- [ ] Selettore: parte da 5 (poi dall'ultimo valore usato), − / + / +5 / +10 / +20, anteprima "Arrivi a pagina N, …"
- [ ] Pressione prolungata su + e −: accelera, nessuna selezione di testo né menu di iOS, nessuno zoom
- [ ] Dopo "Aggiungi": l'anello scorre morbido fino al nuovo valore; barra del traguardo piena → "Traguardo di oggi raggiunto"
- [ ] Fine giornata: testo col traguardo / con poche pagine / senza pagine; nota salvata; calendario della settimana con oggi evidenziato e i giorni vuoti neutri
- [ ] Impostazioni: correzione della pagina, poi la home torna coi conti giusti
- [ ] `?oggi=` qualche giorno dopo senza pagine: traguardo ricalcolato (rimaste ÷ giorni di studio), nessun testo di rimprovero
- [ ] `?oggi=` negli ultimi 7 giorni prima dell'esame: card "Settimana di ripasso"
- [ ] Dark mode del telefono: colori caldi leggibili, nessun bianco abbagliante
- [ ] Riduci movimento (Accessibilità): niente animazioni (anche la percentuale è subito quella giusta)

## Rifiniture — movimento
- [ ] Apertura dell'app: i blocchi della home affiorano uno dopo l'altro; anello e barra si riempiono da zero, la percentuale conta insieme all'anello
- [ ] Home → Pagine lette / Impostazioni: la nuova schermata entra da destra; con la freccia torna da sinistra; lo sfondo resta fermo
- [ ] Dopo "Aggiungi": anello, percentuale e barra scorrono dal valore di prima al nuovo, senza scatti
- [ ] Pressione su bottoni, − / +, scorciatoie, card Oggi: si abbassano subito e tornano con una piccola molla (anche su iPhone)
- [ ] Tocco sulla card Oggi: i numeri compaiono con una dissolvenza breve
- [ ] Accoglienza e Nuovo esame: il puntino attivo si allunga; nell'accoglienza la diapositiva scivola, il bottone resta fermo
- [ ] Campi di testo: al tocco il bordo diventa rosa con un alone morbido
- [ ] Fine giornata: i cuori del calendario sbocciano uno dopo l'altro
- [ ] Nessun occhio in home; un vecchio "numeri nascosti" salvato non nasconde più nulla
- [ ] Ricarica della pagina e riapertura dell'app: i dati restano

## Fase 5 — app sulla Home e offline
- [ ] iPhone, Safari: in home compare il suggerimento "Per averla come app…"
- [ ] Condividi → Aggiungi alla schermata Home: l'icona si chiama "appunti", si apre a schermo intero (senza barra di Safari)
- [ ] Dall'icona: il suggerimento non compare; i dati partono da zero (normale: sono separati da Safari)
- [ ] Modalità aereo, poi riapertura dall'icona: l'app si apre e funziona
- [ ] Dopo un push con una modifica visibile: con rete, la modifica compare alla riapertura

## Fase 6 — esami dall'app e parola segreta
- [ ] Primo avvio dall'icona: chiede la parola; scritta con la maiuscola iniziale funziona lo stesso; una parola sbagliata dà un messaggio gentile
- [ ] Riapertura: la parola non viene più chiesta
- [ ] Home vuota: "Per cominciare, aggiungi il tuo esame" → Aggiungi un esame
- [ ] Nuovo esame su iPhone: si possono scegliere il .md e il PDF da File; il nome si compila dal file
- [ ] Nuovo esame con il solo PDF (Diritto privato I): 45 capitoli, pagine giuste al confronto con lo stampato; l'anteprima del selettore mostra argomenti numerati, mai "A) NOZIONI GENERALI"
- [ ] "Leggi i capitoli": anteprima con i capitoli e le pagine giuste rispetto al PDF stampato
- [ ] Correzione di una pagina nell'anteprima, poi "Salva l'esame": la home mostra l'esame
- [ ] Senza PDF: chiede il numero di pagine e stima
- [ ] Esami: modifica della data e dei giorni di ripasso; aggiunta di un secondo esame ("Più avanti"), "Inizia adesso", eliminazione
- [ ] Modalità aereo: l'app si apre (la parola non viene richiesta)

## Estetica e accoglienza
- [ ] Colori: crema rosata, rosa antico, anello e barra in sfumatura pesca→rosa; leggibili in dark mode
- [ ] iPhone in Safari: prima schermata con i 3 passi per la Home; "Continua nel browser" porta avanti
- [ ] Dall'icona, prima volta: parola segreta → 4 schermate di benvenuto (puntini, Avanti, Iniziamo) → Nuovo esame
- [ ] Nuovo esame a passi: le tessere .md/PDF diventano rosa col nome del file; Avanti si attiva solo quando serve; la freccia torna al passo prima senza perdere i dati
- [ ] Ripasso: − / + (anche tenendo premuto); "Leggi i capitoli" → elenco con pagine modificabili → Fatto
- [ ] Nessuna schermata ha testi di spiegazione superflui

## Ricordi: dediche la sera, foto a esame concluso
- [ ] Nel repo su GitHub `site/data/ricordi/` contiene solo `.bin` illeggibili
- [ ] Chiudi per oggi → si torna in home, ma svuotata: al centro anello, nome, capitoli, poi il cuore batte e affiora la dedica
- [ ] Home a giornata chiusa: niente card Oggi, percorso né "Chiudi per oggi"; "Pagine lette" solo come link discreto in basso
- [ ] Senza dediche (o senza rete) al posto della dedica c'è la frase sul fatto ("Per oggi hai fatto la tua parte…")
- [ ] La dedica resta anche dopo mezzanotte; alle 05:00 torna la card Oggi e la sera dopo arriva un'altra dedica, senza ripetizioni finché non le ha viste tutte
- [ ] Pagine segnate tra mezzanotte e le 05:00 contano per il giorno prima
- [ ] Esame concluso (prova con `?oggi=` il giorno dopo la data dell'esame): home "<nome>: fatto." con una foto che affiora; ricaricando resta la stessa
- [ ] Foto verticali e orizzontali ben inquadrate nella cornice
- [ ] Impostazioni → Ricordi: dediche delle sere e foto degli esami, con data
- [ ] Modalità aereo dopo un'apertura con rete: le foto si vedono lo stesso

## Calendario delle pagine
- [ ] Impostazioni → Calendario (solo con un esame in corso); la freccia torna alle Impostazioni
- [ ] In cima "N pagine al giorno da oggi", con N uguale al traguardo della card Oggi; sotto "fino al …, poi ripasso"
- [ ] `?esempio`, pagine aggiunte in più giorni con `?oggi=`: ogni giorno col cuore e le pagine fatte; giorni senza pagine neutri; oggi cerchiato; nessun giorno futuro
- [ ] Con una correzione in Impostazioni il calendario non mostra numeri strani (le correzioni non contano)
- [ ] Cambio mese: due card, la più recente in alto, giorni allineati sotto L…D
- [ ] `?oggi=` nei giorni di ripasso: "Giorni di ripasso"; a programma finito "Hai completato tutto il programma"
- [ ] Dark mode leggibile
