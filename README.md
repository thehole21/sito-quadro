# JoFa | Studio

Sito React + Vite con Three.js, GSAP ScrollTrigger e server Node.js. Quadri in legno 100 × 200 cm.

## Avvio

Node.js 22.12 o superiore.

```sh
npm ci
npm run dev
```

```sh
npm run check
npm run build
node scripts/test-server.mjs
npm start
```

Vercel: preset Vite, comando npm run build, output dist. Nessun database o servizio di messaggistica richiesto. Il server locale supporta le richieste HTTP Range per la navigazione temporale del video.

## Esperienza

Il quadro è isolato su nero, in una riga di layout distinta dai testi. Otto capitoli seguono lo scroll. Un movimento leggero di prospettiva e luce segue il puntatore, senza pannelli o pulsanti di modifica. La superficie continua sostituisce le precedenti sagome estruse: niente reticoli o bordature artificiali.

La foto frontale proviene dalle nuove immagini originali del proprietario, corretta in prospettiva e ripulita con assistenza IA. La versione non ritoccata è conservata in public/artwork/front-original.webp; le foto di dettaglio e il video restano autentici. La profondità è una stima visiva, non una scansione metrica. Il video originale è navigabile con lo scroll e si carica solo quando si avvicina al viewport. In modalità movimento ridotto diventa un video con controlli nativi.

La tavola e la cornice usano una texture di legno da fotogrammetria con licenza CC0. Giorno e sera sono due rielaborazioni della stessa ambientazione, sovrapposte per una dissolvenza senza cambio di inquadratura. Fonti e licenze in ASSETS.md.

Logo in public/brand/jofa-studio.png e versione WebP ottimizzata per il sito; favicon derivata dal monogramma.

## Configurazione

src/config.js contiene brand, email, whatsapp e modelUrl. I contatti non sono ancora configurati: la richiesta si può copiare, senza simulare l'invio. Un modello GLB futuro può essere inserito in public/models e collegato tramite modelUrl; richiederebbe una mappatura dei nodi per animare le fasi.

scripts/build-refined-artwork.mjs rigenera la rettifica fotografica e la superficie di base a partire dalla cartella degli originali (argomento facoltativo, default ../quadro-foto-nuove). La versione ritoccata IA viene conservata separatamente prima di eseguire nuovamente questo script, perché non è riproducibile con la sola rettifica.

Fallback fotografico se WebGL non è disponibile. Rendering sospeso fuori viewport e a scheda nascosta; risoluzione limitata a DPR 2.25. Preferenza sistema e pulsante nel footer per ridurre le animazioni.
