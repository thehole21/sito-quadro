# STRATI — sito-quadro

Landing editoriale in italiano per quadri d’arredamento in legno 100 × 200 cm. React + Vite, Three.js e GSAP ScrollTrigger; server Node.js incluso. Nome STRATI provvisorio.

## Avvio

Node.js 22.12 o superiore.

```bash
npm ci
npm run dev
```

```bash
npm run check
npm run build
npm start
```

Il server Node serve `dist/` su http://127.0.0.1:3000 (porta configurabile con `PORT`). `npm run preview` permette di controllare la build con Vite.

## Vercel

Importare `thehole21/sito-quadro`. Preset **Vite**, build **npm run build**, directory output **dist**. La configurazione è già in `vercel.json`. Non occorrono database, chiavi o variabili d’ambiente. Il sito non è stato pubblicato automaticamente.

## Identità e contatti

Modificare `src/config.js`: `brand`, `email` e/o `whatsapp` (numero completo internazionale, solo cifre). Aggiornare anche titolo e descrizione di `index.html` al nome definitivo. In assenza di recapiti il sito permette di preparare e copiare una richiesta, dichiarando esplicitamente che non viene inviata. Non raccoglie dati su un server e non simula acquisti o pagamenti. Email e WhatsApp, quando configurati, aprono la richiesta nel servizio scelto; l’invio resta al visitatore. Prezzo e disponibilità non sono inventati.

## Sostituire il 3D

1. Aggiungere il modello a `public/models/quadro.glb`.
2. Impostare `modelUrl: '/models/quadro.glb'` in `src/config.js`.
3. Orientare il modello con fronte verso +Z, larghezza lungo X e altezza lungo Y. Il loader centra il modello e ne normalizza la dimensione maggiore a 4 unità.

Il modello procedurale attuale interpreta le forme nelle fotografie, non è una scansione fedele. In caso di errore del GLB resta visibile la geometria procedurale. L’apertura separata degli strati si applica al modello procedurale; per un GLB composto servirebbe una mappatura dei suoi nodi. La camera, la luce e l’orbita funzionano anche col GLB.

## Esperienza

- Quattro capitoli sincronizzati con lo scroll e camera orbitante.
- Controlli luce e apertura strati; movimento leggero al puntatore.
- Sei fotografie originali ottimizzate WebP, galleria con dialog nativo e frecce da tastiera.
- Richiesta opera locale, copiable, senza invii o registrazione di dati.
- Layout mobile, focus visibile, navigazione da tastiera, gestione Escape e ritorno focus.
- `prefers-reduced-motion`: capitoli leggibili in successione senza scrollytelling.
- Fallback fotografico se WebGL non è disponibile; rendering sospeso fuori viewport e a scheda nascosta; pixel ratio e frequenza limitati.
- Font Google con fallback locale di sistema; nessuna analitica.

Le foto in `public/images` provengono dal materiale fornito dal proprietario. La loro presenza in questa repository pubblica le rende pubblicamente accessibili.
