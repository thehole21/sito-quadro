# Verifica JoFa | Studio

GATE: ERROR (the copy (the page showed no <main>, <section> or <h1> to lint); consistency.mjs gave no report (exit 1: Error: Chrome exited early (0)))

## Esito

- Build di produzione e controllo sintassi superati.
- Test del server video superati: MIME video/mp4, richieste byte-range e suffisso con confronto dei byte reali, intervallo invalido 416, HEAD senza body.
- Anteprima desktop 1440 × 900 verificata dal server Node reale con screenshot della pagina intera. WebGL e fasi visibili; nessuna sovrapposizione fra testi e quadro. Video originale avanza fra le schermate con lo scroll.
- Anteprima mobile 390 × 844 verificata con screenshot; scena senza controlli di modifica e testi separati. La versione finale aumenta leggermente il quadro su mobile.
- Foto e video aggiuntivi analizzati; ripulita la nuova foto frontale con assistenza IA. Texture del legno da fotogrammetria CC0; ambientazioni giorno/sera derivate dalla medesima immagine; logo JoFa | Studio integrato.
- Il controllo layout finale non ha FAIL aperti non derogati. Il gate complessivo NON è dichiarato superato: consistency e lint del testo non hanno completato l'avvio di Chrome. Nessun nuovo tentativo dopo GATE: ERROR.
- Non eseguito un test su telefono fisico, né una verifica automatica completa di ogni pulsante e tastiera.

## Deroghe motivate

1. hero-fold, #opera: il contenitore lungo controlla la sequenza, mentre la scena sticky visibile occupa un viewport; richiesto dal brief.
2. edge-left, #details p: testo sulla seconda colonna della griglia delle intestazioni.
3. edge-left, #atelier p: stessa seconda colonna e allineamento.
4. edge-left, valore Profili sovrapposti: terza colonna della griglia delle specifiche.
5. sparse, .motion-study: il video occupa un viewport visibile sticky, controllato da due viewport di scorrimento. Non è un vuoto nella pagina visibile.

## Limiti

Profondità e passaggi sono ricostruzioni visive, non misure tecniche. Il ritocco IA riduce riflessi e compressione; le foto di dettaglio e il video rimangono il riferimento del prodotto reale. Il film è limitato ai primi 12 secondi per escludere la rotazione finale della ripresa. Recapiti non ancora configurati: la richiesta viene soltanto copiata. Nessuna pubblicazione Vercel eseguita.
