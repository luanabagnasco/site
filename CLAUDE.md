# Istruzioni per Claude — repo del sito luanabagnasco.ch

- Lingua con Luana: italiano. Contenuti del sito: inglese.
- I contenuti NON si modificano a mano in `src/content/`: arrivano dal compilatore tramite `scripts/import.mjs`. Correzioni di testo si fanno nel compilatore.
- Si pubblica solo con pull request; Luana fa il merge. Mai push diretti su `main`.
- Prima di aprire una PR: `npm run build && npm run check && npm run validate` devono passare.
- Vincoli: niente JavaScript lato browser, niente dipendenze superflue, niente servizi esterni (font, CDN, tracciamenti). Codice standard e leggibile.
- Regole di contenuto (decise da Luana): il numero delle opere di una serie compare solo se la serie ha una riga sul numero (`count_note`, es. «379 stars», «9 works»): senza, nessun numero; mai «6 of 9»; massimo 6 opere per serie; copertine in Work tagliate 3:4 al centro, immagini intere nelle pagine di serie e opera; immagini dei progetti mai ingrandite oltre la misura originale; corpo del testo 17 px ovunque; claim nell'intestazione di ogni pagina, senza link.
- Gli slug delle serie e le chiavi delle opere non cambiano dopo la prima pubblicazione.
