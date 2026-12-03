# STRATI — sito-quadro

Sito React + Vite, Three.js e GSAP ScrollTrigger per il quadro in legno 100 × 200 cm. STRATI è un nome provvisorio.

## Avvio

Node.js 22.12 o superiore:

```sh
npm ci
npm run dev
```

Per la build e il server Node.js:

```sh
npm run check
npm run build
npm start
```

Il server serve dist su http://127.0.0.1:3000 (PORT configurabile).
Vercel: preset Vite, build npm run build, output dist. Nessun database necessario.

## Esperienza

Sfondo nero, quadro centrale, otto capitoli sincronizzati con lo scroll: opera, rilievi, dettaglio, materia, taglio, incastro, colore e cornice. La camera cambia posizione; le sagome si separano e si ricompongono; la colorazione attraversa la superficie e la cornice si assembla.

Controlli di rotazione, luce, zoom, vista frontale/laterale ed esplosione degli strati. Su touch la rotazione si abilita esplicitamente per conservare lo scorrimento. Fotografie originali ingrandibili, dettagli selezionabili e ambientazione diurna/serale.

La preferenza di movimento ridotto mostra le fasi in successione statica. WebGL non disponibile: resta una fotografia. Il rendering si sospende fuori viewport e a scheda nascosta; pixel ratio e frequenza sono limitati.

## Come nasce il 3D

Le foto fornite sono corrette in prospettiva in public/artwork/front.webp e raw.webp. scripts/build-artwork.mjs ricava contorni da una mappa tonale filtrata, poi src/scene.js estrude le sagome con fori e applica le fotografie come texture. I bordi usano una porzione del legno originale.

Forme e colori derivano dalle fotografie. Gli spessori sono stimati: non è una scansione metrica né un modello per fabbricazione. Anche i movimenti delle lavorazioni sono illustrativi. La pagina espone questa distinzione nelle informazioni sulla vista 3D.

Per rigenerare gli asset passando la cartella degli originali:

```sh
node scripts/build-artwork.mjs /percorso/foto
```

Un futuro modello può essere inserito in public/models/quadro.glb e configurato tramite modelUrl in src/config.js. Fronte verso +Z, larghezza X, altezza Y. Viene centrato e scalato automaticamente. Il modello GLB sostituisce la ricostruzione; per animarne le singole fasi occorre associare i suoi nodi alle parti. Se non si carica resta la ricostruzione fotografica.

## Contatti

src/config.js contiene brand, email, whatsapp e modelUrl. Aggiornare anche i metadati in index.html quando il brand sarà definitivo. Senza recapiti la richiesta si può copiare, ma non viene inviata. Non sono inventati prezzi, disponibilità o testimonianze.

Le immagini provengono dal materiale del proprietario. Il font Hanken Grotesk usa Google Fonts con fallback di sistema. I moduli di motion in public/taste sono copie inalterate del kit design-taste-frontend.
