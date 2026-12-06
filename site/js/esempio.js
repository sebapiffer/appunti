// Pacchetto d'esempio con dati finti: il repo è pubblico, qui niente di reale.
import { aggiungiGiorni } from './giorno.js';

const CAPITOLI = [
  ['Le fonti', ['1. Nozione', '2. Gerarchia delle fonti', '3. Interpretazione']],
  ['Le persone', ['4. Capacità giuridica', '5. Capacità di agire', '6. Enti']],
  ['I beni', ['7. Nozione di bene', '8. Classificazioni']],
  ['La proprietà', ['9. Contenuto', '10. Limiti', '11. Modi di acquisto', '12. Azioni a difesa']],
  ['Il possesso', ['13. Nozione', '14. Effetti', '15. Usucapione']],
  ['Le obbligazioni', ['16. Struttura', '17. Adempimento', '18. Inadempimento']],
  ['Il contratto', ['19. Accordo', '20. Causa', '21. Oggetto', '22. Forma']],
  ['La responsabilità civile', ['23. Fatto illecito', '24. Danno', '25. Responsabilità speciali']],
];

/** Pacchetto di prova con l'esame fra `giorni` giorni (programma di 240 pagine). */
export function pacchettoEsempio(oggi, giorni = 60) {
  const ultima = 240;
  const passo = ultima / CAPITOLI.length;
  return {
    formato: 1, id: 'esempio', versione: 1, nome: 'Esame di prova',
    esame: aggiungiGiorni(oggi, giorni),
    pagine: { prima: 1, ultima }, ripassoGiorni: 7,
    capitoli: CAPITOLI.map(([titolo, argomenti], i) => {
      const inizio = Math.round(i * passo) + 1;
      const passoA = passo / argomenti.length;
      return { titolo, pagina: inizio,
        argomenti: argomenti.map((t, j) => ({ titolo: t, pagina: inizio + Math.round(j * passoA) })) };
    }),
  };
}
