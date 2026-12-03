import React, { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { config } from './config';
import './style.css';

gsap.registerPlugin(ScrollTrigger);

const chapters = [
  { label: 'L’opera', title: <>La materia.<br /><em>Prende forma.</em></>, text: 'Il legno diventa paesaggio. La luce disegna nuovi confini. Un’opera da vivere, da ogni punto di vista.' },
  { label: 'La profondità', title: <>Oltre la<br /><em>superficie.</em></>, text: 'Profili sovrapposti, vuoti e pieni. Ogni livello aggiunge un’ombra, ogni ombra una nuova prospettiva.' },
  { label: 'La luce', title: <>La stessa opera.<br /><em>Mai la stessa.</em></>, text: 'I toni dell’acqua incontrano la materia. Sposta la luce e osserva come cambiano i rilievi.' },
  { label: 'Lo spazio', title: <>Una parete.<br /><em>Un altro mondo.</em></>, text: '100 × 200 centimetri di presenza. Un quadro d’arredamento che entra nello spazio e ne cambia il carattere.' },
];
const photos = [
  { src: '/images/opera.webp', title: 'Il paesaggio, completo', text: 'L’opera finita · Vista frontale' },
  { src: '/images/dettaglio.webp', title: 'Questione di prospettiva', text: 'I rilievi · Vista laterale' },
  { src: '/images/ambiente.webp', title: 'Quando cambia la luce', text: 'L’opera nello spazio · Luce serale' },
];

function Mark() { return <svg viewBox="0 0 36 28" fill="none" aria-hidden="true"><path d="M1 6c10-11 24 11 34 0M1 14c10-11 24 11 34 0M1 22c10-11 24 11 34 0" stroke="currentColor" strokeWidth="1.7" /></svg>; }

function App() {
  const journey = useRef(null), stage = useRef(null), canvas = useRef(null), scene = useRef(null);
  const dialog = useRef(null), lastFocus = useRef(null);
  const [chapter, setChapter] = useState(0), [fallback, setFallback] = useState(false);
  const [reduced, setReduced] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches);
  const [exploded, setExploded] = useState(false), [light, setLight] = useState(50);
  const [modal, setModal] = useState(null), [copied, setCopied] = useState(false), [room, setRoom] = useState('Zona living');
  const [message, setMessage] = useState('');
  const inquiry = `Ciao! Vorrei informazioni sul quadro in legno 100 × 200 cm. Ambiente: ${room}.${message.trim() ? '\n' + message.trim() : ''}\nPotete indicarmi prezzo, disponibilità e modalità di consegna?`;

  useEffect(() => {
    let active = true;
    import('./scene').then(({ createScene }) => {
      if (!active) return;
      scene.current = createScene(canvas.current, config.modelUrl, () => setFallback(true));
    }).catch(() => setFallback(true));
    return () => { active = false; scene.current?.dispose(); };
  }, []);

  useEffect(() => {
    const media = matchMedia('(prefers-reduced-motion: reduce)');
    const changed = () => setReduced(media.matches);
    media.addEventListener('change', changed);
    return () => media.removeEventListener('change', changed);
  }, []);

  useEffect(() => {
    const panels = gsap.utils.toArray('.chapter');
    const ctx = gsap.context(() => {
      if (reduced) {
        gsap.set(panels, { clearProps: 'all' });
        if (scene.current) scene.current.state.progress = 0;
        return;
      }
      gsap.set(panels.slice(1), { autoAlpha: 0, y: 40 });
      const progress = { value: 0 };
      const timeline = gsap.timeline({ scrollTrigger: { trigger: journey.current, start: 'top top', end: 'bottom bottom', scrub: .8 }, onUpdate() {
        const p = progress.value;
        if (scene.current) scene.current.state.progress = p;
        setChapter(Math.min(3, Math.floor(p * 4)));
      } });
      timeline.to(progress, { value: 1, duration: 4, ease: 'none' }, 0);
      panels.forEach((panel, i) => {
        if (i > 0) timeline.to(panel, { autoAlpha: 1, y: 0, duration: .32 }, i);
        if (i < 3) timeline.to(panel, { autoAlpha: 0, y: -30, duration: .25 }, i + .73);
      });
      gsap.utils.toArray('.reveal').forEach(el => gsap.from(el, { y: 45, opacity: 0, duration: 1, ease: 'power2.out', scrollTrigger: { trigger: el, start: 'top 92%', once: true } }));
    });
    return () => ctx.revert();
  }, [reduced]);

  useEffect(() => {
    if (!modal) return;
    const element = dialog.current;
    lastFocus.current = document.activeElement;
    element.showModal();
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { element.close(); document.body.style.overflow = overflow; lastFocus.current?.focus(); };
  }, [modal?.type]);

  function navigateChapter(i) {
    if (reduced) { document.querySelectorAll('.chapter')[i]?.scrollIntoView({ behavior: 'instant' }); return; }
    const top = journey.current.offsetTop + (journey.current.offsetHeight - innerHeight) * ((i + .35) / 4);
    window.scrollTo({ top: i === 0 ? 0 : top, behavior: 'smooth' });
  }
  function changeLight(value) { setLight(value); if (scene.current) scene.current.state.light = value / 100; }
  function toggleExplode() { setExploded(!exploded); if (scene.current) scene.current.state.explode = exploded ? 0 : 1; }
  function openInquiry() { setCopied(false); setModal({ type: 'inquiry' }); }
  async function copyInquiry() {
    try { await navigator.clipboard.writeText(inquiry); setCopied(true); }
    catch { const area = document.querySelector('#request-preview'); area?.focus(); area?.select(); setCopied(false); }
  }
  function cyclePhoto(step) { setModal(old => ({ type: 'photo', index: (old.index + step + photos.length) % photos.length })); }

  return <>
    <a className="skip-link" href="#opera">Salta all’opera</a>
    <header className="header">
      <a className="brand" href="#" aria-label={`${config.brand}, inizio`}><Mark />{config.brand}<sup>STUDIO</sup></a>
      <nav aria-label="Navigazione principale"><a href="#opera">L’opera</a><a href="#processo">Il processo</a><button className="nav-contact" onClick={openInquiry}>Parliamone <span className="tiny-plus">+</span></button></nav>
    </header>

    <main>
      <section ref={journey} className={`journey ${reduced ? 'is-reduced' : ''}`} aria-label="Esplora la materia in quattro capitoli">
        <div ref={stage} className="stage">
          <div className="ambient-word" aria-hidden="true">STRATI</div>
          <div className="stage-top"><span>QUADRI IN LEGNO / OGGETTI DI PROFONDITÀ</span><span className="stage-note">MATERIA. LUCE. SPAZIO.</span></div>
          <div className="chapters">
            {chapters.map((item, i) => <article key={item.label} className={`chapter chapter-${i}`} aria-hidden={!reduced && chapter !== i}>
              <span className="eyebrow"><span className="short-line" />{item.label}</span>
              {i === 0 ? <h1>{item.title}</h1> : <h2>{item.title}</h2>}
              <p>{item.text}</p>
              <a className="text-link" href={i === 3 ? '#opera' : '#processo'} tabIndex={!reduced && chapter !== i ? -1 : 0}>{i === 3 ? 'Guarda l’opera reale' : i === 0 ? 'Dall’idea alla materia' : 'Dentro la lavorazione'}<span>+</span></a>
            </article>)}
          </div>
          <div className={`art-stage ${fallback ? 'has-fallback' : ''}`} onPointerMove={event => {
            if (!scene.current || reduced) return;
            const rect = event.currentTarget.getBoundingClientRect();
            scene.current.state.pointerX = ((event.clientX - rect.left) / rect.width - .5) * 2;
            scene.current.state.pointerY = ((event.clientY - rect.top) / rect.height - .5) * 2;
          }} onPointerLeave={() => { if (scene.current) { scene.current.state.pointerX = 0; scene.current.state.pointerY = 0; } }}>
            <div className="art-halo" />
            <img className="scene-fallback" src="/images/opera-frontale.webp" alt="Quadro in legno a rilievi, nei colori acqua, grigio e nero" fetchPriority="high" />
            <div ref={canvas} className="canvas-host" role="img" aria-label="Interpretazione 3D del quadro: strati sovrapposti e camera che orbita durante lo scorrimento" />
            <span className="art-caption">{config.modelUrl ? 'ESPLORAZIONE 3D' : 'STUDIO DI VOLUME / INTERPRETAZIONE 3D'}</span>
          </div>
          <div className="stage-bottom">
            <div className="scroll-hint"><span className="scroll-track"><i /></span><span>Scorri per entrare<br />nella materia</span></div>
            <div className="scene-controls" hidden={fallback}>
              {!config.modelUrl && <button onClick={toggleExplode} aria-pressed={exploded}>{exploded ? 'Ricomponi' : 'Separa gli strati'} <span>{exploded ? '−' : '+'}</span></button>}
              <label htmlFor="light"><span>Luce</span><input id="light" type="range" min="0" max="100" value={light} onChange={event => changeLight(Number(event.target.value))} aria-label="Direzione della luce" /><span aria-hidden="true">☼</span></label>
            </div>
            <span className="dimension">100 × 200 <small>CM</small></span>
          </div>
          <nav className="chapter-nav" aria-label="Capitoli dell’esplorazione">{chapters.map((item, i) => <button key={item.label} onClick={() => navigateChapter(i)} className={chapter === i ? 'active' : ''} aria-current={chapter === i ? 'step' : undefined}><span />{item.label}</button>)}</nav>
        </div>
      </section>

      <section id="opera" className="work section-pad">
        <div className="section-heading reveal"><span className="eyebrow">L’OPERA, NEL MONDO REALE</span><h2>Un paesaggio.<br /><em>Da abitare.</em></h2><p>Linee che scorrono, colori che si incontrano.<br />Il carattere del legno, in una nuova dimensione.</p></div>
        <div className="gallery">
          <button className="gallery-main reveal" onClick={() => setModal({ type: 'photo', index: 0 })} aria-label="Ingrandisci la foto del quadro finito"><img src={photos[0].src} alt="Il quadro finito, appeso sopra un divano con cuscini color acqua" width="1200" height="1600" loading="lazy" /><span className="image-label">IL QUADRO, A CASA <span>+</span></span></button>
          <div className="gallery-aside"><div className="work-spec reveal"><Mark /><p>Non solo da guardare.<br /><em>Da sentire nello spazio.</em></p><dl><div><dt>Dimensioni</dt><dd>100 × 200 cm</dd></div><div><dt>Materia</dt><dd>Legno</dd></div><div><dt>Superficie</dt><dd>Strati in rilievo</dd></div><div><dt>Palette</dt><dd>Acqua, pietra, carbone</dd></div></dl><button className="text-link" onClick={openInquiry}>Informazioni sull’opera <span>+</span></button></div>
            <button className="gallery-detail reveal" onClick={() => setModal({ type: 'photo', index: 1 })} aria-label="Ingrandisci i dettagli dei rilievi"><img src={photos[1].src} alt="Vista laterale ravvicinata degli strati e della cornice in legno" width="1200" height="1600" loading="lazy" /><span className="image-label">CAMBIA PUNTO DI VISTA <span>+</span></span></button>
          </div>
        </div>
      </section>

      <section className="interlude"><span>LA FORMA DEL LEGNO.</span><span className="outline">IL MOVIMENTO DELL’ACQUA.</span><Mark /></section>

      <section id="processo" className="process section-pad">
        <div className="process-intro reveal"><span className="eyebrow">DIETRO LA SUPERFICIE</span><h2>Prima di essere un quadro,<br /><em>è un gesto.</em></h2><p>Dal legno grezzo all’ultimo strato di colore.<br />Le fotografie raccontano il lavoro, da vicino.</p></div>
        <div className="process-grid">
          <article className="process-card reveal"><div className="process-image"><img src="/images/laboratorio.webp" alt="La lavorazione manuale del legno sul banco, all’aperto" width="1200" height="1600" loading="lazy" /></div><div className="process-copy"><h3>Il gesto.</h3><span>TAGLIARE E MODELLARE</span></div><p>Si parte da una tavola. Il profilo prende forma, un taglio alla volta.</p></article>
          <article className="process-card reveal"><div className="process-image"><img src="/images/legno.webp" alt="Strati sagomati di legno naturale sovrapposti prima della colorazione" width="1600" height="1375" loading="lazy" /></div><div className="process-copy"><h3>La materia.</h3><span>COSTRUIRE IL RILIEVO</span></div><p>Le forme si incontrano. La sovrapposizione trasforma il disegno in profondità.</p></article>
          <article className="process-card reveal"><div className="process-image"><img src="/images/colore.webp" alt="Il quadro colorato sul banco di lavorazione, prima dell’installazione" width="1200" height="1600" loading="lazy" /></div><div className="process-copy"><h3>Il carattere.</h3><span>DARE COLORE</span></div><p>Acqua, grigio e toni scuri. Il colore segue i contorni e rivela il paesaggio.</p></article>
        </div>
      </section>

      <section className="atmosphere"><img src="/images/ambiente.webp" alt="Il quadro illuminato dalla luce calda di una lampada in un soggiorno" width="1200" height="1600" loading="lazy" /><div className="atmosphere-copy reveal"><span className="eyebrow">LA LUCE FA IL RESTO</span><h2>Ogni ora,<br /><em>un’altra sfumatura.</em></h2><button className="text-link" onClick={() => setModal({ type: 'photo', index: 2 })}>Osserva da vicino <span>+</span></button></div></section>

      <section id="contatto" className="contact section-pad"><span className="eyebrow reveal">FAI SPAZIO A QUALCOSA DI DIVERSO</span><div className="contact-row reveal"><h2>Immaginalo.<br /><em>Nel tuo spazio.</em></h2><button className="round-cta" onClick={openInquiry}>Parliamo<br />della tua parete<span>+</span></button></div><div className="contact-bottom"><p>Informazioni sull’opera, disponibilità e dettagli.<br />Il prossimo passo inizia da qui.</p><span>LEGNO / COLORE / PROFONDITÀ</span></div></section>
    </main>
    <footer><a className="brand" href="#"><Mark />{config.brand}</a><span>Materia che diventa paesaggio.</span><button onClick={() => window.scrollTo({ top: 0, behavior: reduced ? 'instant' : 'smooth' })}>Torna all’inizio</button></footer>

    {modal && <dialog ref={dialog} className={`modal modal-${modal.type}`} onCancel={() => setModal(null)} onClick={event => { if (event.target === event.currentTarget) setModal(null); }} onKeyDown={event => { if (modal.type === 'photo' && event.key === 'ArrowRight') cyclePhoto(1); if (modal.type === 'photo' && event.key === 'ArrowLeft') cyclePhoto(-1); }} aria-labelledby="modal-title">
      <button className="close-modal" onClick={() => setModal(null)} aria-label="Chiudi finestra">×</button>
      {modal.type === 'photo' ? <div className="lightbox"><img src={photos[modal.index].src} alt={photos[modal.index].title} /><div className="lightbox-bottom"><div><h2 id="modal-title">{photos[modal.index].title}</h2><p>{photos[modal.index].text}</p></div><div className="lightbox-controls"><button onClick={() => cyclePhoto(-1)}>Precedente</button><button onClick={() => cyclePhoto(1)}>Successiva</button></div></div></div> : <div className="inquiry"><span className="eyebrow">IL TUO PROSSIMO PAESAGGIO</span><h2 id="modal-title">Comincia<br /><em>da una parete.</em></h2><p>Prepara una richiesta con i dettagli del tuo spazio.</p><label htmlFor="room">Dove lo immagini?</label><select id="room" value={room} onChange={event => { setRoom(event.target.value); setCopied(false); }}><option>Zona living</option><option>Studio</option><option>Ingresso</option><option>Spazio professionale</option><option>Un altro ambiente</option></select><label htmlFor="notes">Raccontaci il tuo spazio <span>(facoltativo)</span></label><textarea id="notes" rows="3" maxLength="1500" value={message} onChange={event => { setMessage(event.target.value); setCopied(false); }} placeholder="Colori della stanza, dimensioni della parete, domande…" />
        {config.email ? <a className="solid-button" href={`mailto:${config.email}?subject=${encodeURIComponent('Informazioni quadro 100 × 200 cm')}&body=${encodeURIComponent(inquiry)}`}>Apri la richiesta via email</a> : config.whatsapp ? <a className="solid-button" href={`https://wa.me/${config.whatsapp}?text=${encodeURIComponent(inquiry)}`} target="_blank" rel="noreferrer">Apri la richiesta su WhatsApp</a> : <><p className="contact-notice">I contatti dello studio saranno disponibili a breve. Puoi già preparare e copiare la tua richiesta: nessun messaggio viene inviato da questa pagina.</p><label htmlFor="request-preview">La tua richiesta</label><textarea id="request-preview" rows="4" readOnly value={inquiry} /><button className="solid-button" onClick={copyInquiry}>{copied ? 'Richiesta copiata' : 'Copia la richiesta'}</button><span className="copy-status" role="status">{copied ? 'Il testo è negli appunti, pronto da condividere.' : 'Puoi anche selezionare e copiare il testo qui sopra.'}</span></>}
      </div>}
    </dialog>}
  </>;
}

createRoot(document.getElementById('root')).render(<App />);
