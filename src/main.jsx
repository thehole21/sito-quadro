import React, { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { config } from './config';
import './style.css';

gsap.registerPlugin(ScrollTrigger);
const chapters=[
  {name:'Opera',title:<>Quadri in legno.<br/><span>Una nuova profondità.</span></>,copy:'100 × 200 cm. Rilievi, colore e luce per i tuoi spazi.',photo:null},
  {name:'Rilievi',title:<>La profondità<br/><span>è nella materia.</span></>,copy:'Il profilo cambia a ogni angolazione. Guarda i bordi, segui le ombre.',photo:'/images/dettaglio.webp'},
  {name:'Dettagli',title:<>Il legno.<br/><span>Da molto vicino.</span></>,copy:'La grana resta visibile sotto il colore, lungo ogni curva.',photo:'/images/dettaglio.webp'},
  {name:'Materia',title:<>Tutto inizia<br/><span>da una tavola.</span></>,copy:'Il legno grezzo, prima dei tagli e del colore.',photo:'/images/laboratorio.webp'},
  {name:'Taglio',title:<>Ogni profilo<br/><span>trova il suo posto.</span></>,copy:'Le sagome si separano. I diversi livelli costruiscono il rilievo.',photo:'/images/legno.webp'},
  {name:'Incastro',title:<>Gli strati<br/><span>diventano un quadro.</span></>,copy:'I profili tornano insieme e definiscono la superficie.',photo:'/images/legno.webp'},
  {name:'Colore',title:<>Il colore segue<br/><span>le forme del legno.</span></>,copy:'Dal legno naturale alle sfumature acqua, grigio e carbone.',photo:'/images/colore.webp'},
  {name:'Cornice',title:<>L’ultimo bordo.<br/><span>Il quadro è completo.</span></>,copy:'La cornice raccoglie i rilievi. Ora puoi immaginarlo sulla tua parete.',photo:'/images/opera.webp'},
];
const detailViews=[{title:'La superficie',src:'/artwork/front.webp',position:'50% 50%',scale:1.75},{title:'I bordi',src:'/images/dettaglio.webp',position:'35% 45%',scale:1},{title:'Le venature',src:'/artwork/raw.webp',position:'30% 50%',scale:2}];
function Icon({name}) {
  const paths={plus:<path d="M12 5v14M5 12h14"/>,close:<path d="m6 6 12 12M18 6 6 18"/>,rotate:<><path d="M4 10a8 8 0 1 1 1 7M4 4v6h6"/></>,layers:<><path d="m12 3 9 5-9 5-9-5 9-5Zm-9 9 9 5 9-5M3 16l9 5 9-5"/></>,light:<><circle cx="12" cy="12" r="4"/><path d="M12 1v2m0 18v2M1 12h2m18 0h2M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2"/></>,zoom:<><circle cx="10" cy="10" r="6"/><path d="m15 15 6 6M10 7v6m-3-3h6"/></>,move:<><path d="M12 3v18M3 12h18m-12-6 3-3 3 3M6 9l-3 3 3 3m12-6 3 3-3 3m-9 3 3 3 3-3"/></>,chevron:<path d="m7 10 5 5 5-5"/>,menu:<path d="M4 8h16M4 16h16"/>};
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name]||paths.plus}</svg>;
}
function App(){
  const journey=useRef(null),host=useRef(null),scene=useRef(null),dialog=useRef(null),lastFocus=useRef(null),progress=useRef(0);
  const [chapter,setChapter]=useState(0),[ready,setReady]=useState(false),[failed,setFailed]=useState(false);
  const [reduced,setReduced]=useState(()=>matchMedia('(prefers-reduced-motion: reduce)').matches),[manualReduced,setManualReduced]=useState(false);
  const staticMode=reduced||manualReduced;
  const [inspect,setInspect]=useState(false),[view,setView]=useState('scroll'),[explode,setExplode]=useState(false),[light,setLight]=useState(35),[zoom,setZoom]=useState(100),[controls,setControls]=useState(false);
  const [menu,setMenu]=useState(false),[modal,setModal]=useState(null),[room,setRoom]=useState('Soggiorno'),[notes,setNotes]=useState(''),[copied,setCopied]=useState(false),[detail,setDetail]=useState(0),[evening,setEvening]=useState(false);
  const request=`Ciao! Vorrei informazioni sul quadro in legno 100 × 200 cm. Lo immagino in: ${room}.${notes.trim()?'\n'+notes.trim():''}\nVorrei conoscere prezzo, disponibilità e modalità di consegna.`;

  useEffect(()=>{
    let active=true;
    import('./scene').then(({createScene})=>createScene(host.current,{modelUrl:config.modelUrl,onReady:()=>active&&setReady(true),onFailure:()=>active&&setFailed(true)})).then(instance=>{if(!active){instance?.dispose();return;}scene.current=instance;instance.state.progress=progress.current;}).catch(()=>active&&setFailed(true));
    const motionUrl='/taste/motion/motion.js',momentsUrl='/taste/moments/moments.js';
    import(/* @vite-ignore */ motionUrl);
    import(/* @vite-ignore */ momentsUrl);
    const media=matchMedia('(prefers-reduced-motion: reduce)'),change=()=>setReduced(media.matches);media.addEventListener('change',change);
    return ()=>{active=false;scene.current?.dispose();media.removeEventListener('change',change);};
  },[]);
  useEffect(()=>{
    if(scene.current)scene.current.state.reduced=staticMode;
    if(staticMode){progress.current=0;setChapter(0);if(scene.current)scene.current.state.progress=0;return;}
    const tweenState={p:0};
    const tween=gsap.to(tweenState,{p:1,ease:'none',scrollTrigger:{trigger:journey.current,start:'top top',end:'bottom bottom',scrub:.6},onUpdate(){
      progress.current=tweenState.p;
      if(scene.current)scene.current.state.progress=tweenState.p;
      setChapter(Math.min(7,Math.round(tweenState.p*7)));
      journey.current?.style.setProperty('--progress',tweenState.p);
    }});
    return ()=>{tween.scrollTrigger?.kill();tween.kill();};
  },[staticMode]);
  useEffect(()=>{if(!scene.current)return;Object.assign(scene.current.state,{view,explode:explode?1:0,light:light/100,zoom:zoom/100,reduced:staticMode});},[view,explode,light,zoom,staticMode,ready]);
  useEffect(()=>{
    if(!modal)return;
    lastFocus.current=document.activeElement;dialog.current.showModal();const overflow=document.body.style.overflow;document.body.style.overflow='hidden';
    return ()=>{document.body.style.overflow=overflow;lastFocus.current?.focus();};
  },[modal?.type]);
  function jump(index){setMenu(false);reset();if(staticMode){document.getElementById(index===0?'opera':`static-${index}`)?.scrollIntoView();return;}const distance=journey.current.offsetHeight-innerHeight;window.scrollTo({top:journey.current.offsetTop+distance*index/7,behavior:reduced?'instant':'smooth'});}
  function reset(){scene.current?.reset();setView('scroll');setExplode(false);setZoom(100);}
  function selectView(value){setView(value);if(scene.current){scene.current.state.dragX=0;scene.current.state.dragY=0;}setInspect(true);}
  function inquiry(){setCopied(false);setModal({type:'request'});setMenu(false);}
  async function copy(){try{await navigator.clipboard.writeText(request);setCopied(true);}catch{const field=document.getElementById('request-text');field?.focus();field?.select();}}
  function showPhoto(src,title){setModal({type:'photo',src,title});}

  return <>
    <header className="nav"><div className="wrap nav-inner"><a className="skip-link" href="#details">Salta all’opera e ai dettagli</a><a href="#opera" className="wordmark" onClick={e=>{e.preventDefault();jump(0);}}>{config.brand}<span>Oggetti da abitare</span></a><nav aria-label="Navigazione principale" className={menu?'navigation is-open':'navigation'}><button onClick={()=>jump(0)}>L’opera</button><button onClick={()=>jump(3)}>La lavorazione</button><a href="#details" onClick={()=>setMenu(false)}>I dettagli</a><a href="#space" onClick={()=>setMenu(false)}>Nel tuo spazio</a></nav><div className="nav-actions"><button className="btn btn--primary nav-cta" onClick={inquiry}>Richiedi informazioni</button><button className="icon-button menu-button" aria-label={menu?'Chiudi menu':'Apri menu'} aria-expanded={menu} onClick={()=>setMenu(!menu)}><Icon name={menu?'close':'menu'}/></button></div></div></header>
    <main>
      <section id="opera" ref={journey} className={`journey hero ${staticMode?'static-mode':''}`} data-enter aria-label="Il quadro, dai dettagli alla lavorazione">
        <div className={`theatre ${inspect?'is-inspecting':''}`}>
          <div className="wrap theatre-inner">
            <div className="story-copy" aria-live="off">
              {chapters.map((item,i)=><div key={item.name} className={`story-panel ${chapter===i?'is-active':''}`} aria-hidden={chapter!==i}>
                <span className="chapter-kicker">{i<3?'Il quadro':`La lavorazione · ${i-2} / 5`}</span>
                {i===0?<h1>{item.title}</h1>:<h2>{item.title}</h2>}
                <p>{item.copy}</p>
              </div>)}
            </div>
            <div className={`product-stage ${ready&&!failed?'is-ready':''}`} data-product-place="stage" data-product-mode="live" data-enter-media>
              <img className="product-poster" src={chapter>=3&&chapter<=5?'/artwork/raw.webp':'/artwork/front.webp'} alt="Il quadro originale in legno, con profili color acqua e un solco scuro centrale" width="1536" height="768" fetchPriority="high"/>
              <div ref={host} className="webgl-host" role="img" aria-label="Quadro tridimensionale ricostruito dalle fotografie originali. Puoi ruotarlo, avvicinarti e separarne i livelli."/>
              {chapter===0&&<div className="measure-line" aria-hidden="true"><i/><span>200 cm</span><i/></div>}
            </div>
            <div className="stage-actions">
              <button className="stage-prompt" onClick={()=>jump(chapter===7?3:chapter+1)}>{chapter<7?'Scorri. Cambia prospettiva.':'Rivedi la lavorazione'}<Icon name="chevron"/></button>
              {chapters[chapter].photo&&<button className="source-link" onClick={()=>showPhoto(chapters[chapter].photo,chapters[chapter].name)}>Guarda la foto originale<Icon name="plus"/></button>}
            </div>
            <div className="control-area">
              {!failed&&<div className="control-dock" aria-label="Controlli del quadro">
                <button aria-pressed={inspect} onClick={()=>setInspect(!inspect)}><Icon name="move"/><span>{inspect?'Rotazione attiva':'Ruota il quadro'}</span></button>
                <span className="dock-divider"/>
                <button aria-pressed={view==='detail'} onClick={()=>selectView(view==='detail'?'scroll':'detail')}><Icon name="zoom"/><span>Dettaglio</span></button>
                {!config.modelUrl&&<button aria-pressed={explode} onClick={()=>setExplode(!explode)}><Icon name="layers"/><span>Strati</span></button>}
                <button aria-expanded={controls} aria-controls="fine-controls" onClick={()=>setControls(!controls)}><Icon name="light"/><span>Luce</span></button>
                <button aria-label="Ripristina la vista del quadro" onClick={reset}><Icon name="rotate"/></button>
              </div>}
              {controls&&<div id="fine-controls" className="fine-controls"><label>Luce<input aria-label="Direzione della luce" type="range" min="0" max="100" value={light} onChange={e=>setLight(+e.target.value)}/></label><label>Zoom<input aria-label="Ingrandimento del quadro" type="range" min="80" max="170" value={zoom} onChange={e=>setZoom(+e.target.value)}/></label><button onClick={()=>selectView('front')}>Vista frontale</button><button onClick={()=>selectView('depth')}>Vista laterale</button></div>}
              {inspect&&<p className="gesture-hint">Trascina per ruotare. Su touch, disattiva la rotazione per scorrere sul quadro.</p>}
              {failed&&<p className="gesture-hint">Vista fotografica. Il 3D non è disponibile in questo browser.</p>}
            </div>
            <nav className="story-navigation" aria-label="Fasi del quadro">{chapters.map((item,i)=><button key={item.name} onClick={()=>jump(i)} aria-current={chapter===i?'step':undefined}><span className="step-line"/><span className="step-name">{item.name}</span></button>)}</nav>
          </div>
        </div>
      </section>
      {staticMode&&<div className="static-story">{chapters.slice(1).map((item,i)=><section id={`static-${i+1}`} key={item.name} className="wrap static-chapter"><h2>{item.title}</h2><p>{item.copy}</p><img src={item.photo||'/artwork/front.webp'} alt={item.name} loading="lazy"/></section>)}</div>}

      <section className="details-section section" id="details"><div className="wrap"><div className="section-head"><h2>Avvicinati.<br/><span>Il dettaglio cambia tutto.</span></h2><p>Le curve, la grana, i bordi.<br/>Tre modi di guardare la stessa materia.</p></div><div className="detail-viewer"><div className="detail-image" key={detail}><img src={detailViews[detail].src} alt={detailViews[detail].title} width="1536" height="768" loading="lazy" style={{objectPosition:detailViews[detail].position,transform:`scale(${detailViews[detail].scale})`}}/></div><div className="detail-toolbar" role="group" aria-label="Scegli un dettaglio">{detailViews.map((item,i)=><button key={item.title} aria-pressed={detail===i} onClick={()=>setDetail(i)}>{item.title}</button>)}<button className="enlarge" aria-label="Ingrandisci la fotografia selezionata" onClick={()=>showPhoto(detailViews[detail].src,detailViews[detail].title)}><Icon name="plus"/></button></div></div></div></section>

      <section className="craft-section section" id="atelier"><div className="wrap"><div className="section-head"><h2>Dal banco<br/><span>alla parete.</span></h2><p>Le immagini della lavorazione.<br/>Il quadro, prima di essere finito.</p></div><div className="craft-grid"><button className="craft-photo m-zoom" onClick={()=>showPhoto('/images/laboratorio.webp','La lavorazione del legno')} aria-label="Guarda la lavorazione del legno"><img src="/images/laboratorio.webp" alt="Lavorazione manuale del legno sul banco" width="1200" height="1600" loading="lazy"/></button><button className="craft-photo m-zoom" onClick={()=>showPhoto('/images/legno.webp','I profili in legno naturale')} aria-label="Guarda i profili in legno naturale"><img src="/images/legno.webp" alt="Le sagome sovrapposte, prima del colore" width="1400" height="1203" loading="lazy"/></button><button className="craft-photo m-zoom" onClick={()=>showPhoto('/images/colore.webp','La colorazione del quadro')} aria-label="Guarda la colorazione del quadro"><img src="/images/colore.webp" alt="Il quadro durante la colorazione" width="1200" height="1600" loading="lazy"/></button></div></div></section>

      <section className="space-section section" id="space"><div className="wrap"><div className="section-head"><h2>Un’altra presenza.<br/><span>Nel tuo spazio.</span></h2><div className="room-switch" role="group" aria-label="Illuminazione della stanza"><button aria-pressed={!evening} onClick={()=>setEvening(false)}>Di giorno</button><button aria-pressed={evening} onClick={()=>setEvening(true)}>Di sera</button></div></div><figure className="room-photo" data-moment="picture-develops" data-moment-opts='{"look":"film"}'><img src={evening?'/images/ambiente.webp':'/images/opera.webp'} alt={evening?'Il quadro in soggiorno, con la luce serale della lampada':'Il quadro appeso sopra il divano, alla luce del giorno'} width="1200" height="1600" loading="lazy"/></figure></div></section>

      <section className="statement-section section" data-moment="word-highlight"><div className="wrap"><h2 className="sr-only">Legno e rilievi</h2><p className="mo-wh__text">Il legno dà forma ai rilievi. Il colore ne segue i contorni. La luce fa emergere <strong>ogni profondità.</strong></p><div className="specs"><div><span>Formato</span><p>100 × 200 cm</p></div><div><span>Materiale</span><p>Legno</p></div><div><span>Superficie</span><p>Profili sovrapposti</p></div></div></div></section>

      <footer className="closing" id="contatto"><div className="wrap"><div className="closing-main"><span className="chapter-kicker">Il tuo prossimo quadro</span><h2>Fai spazio<br/>alla materia.</h2><button className="btn btn--primary" onClick={inquiry}>Richiedi informazioni<Icon name="plus"/></button></div><div className="footer-row"><span className="wordmark">{config.brand}</span><div><button onClick={()=>setManualReduced(!manualReduced)} aria-pressed={staticMode}>{staticMode?'Vista essenziale attiva':'Riduci le animazioni'}</button><button onClick={()=>jump(0)}>Torna all’opera</button><button onClick={()=>setModal({type:'about'})}>Informazioni sulla vista 3D</button></div></div></div></footer>
    </main>
    {modal&&<dialog ref={dialog} className={`modal modal-${modal.type}`} aria-labelledby="modal-title" onCancel={()=>setModal(null)} onClick={e=>{if(e.target===e.currentTarget)setModal(null);}}><button className="icon-button modal-close" aria-label="Chiudi finestra" onClick={()=>setModal(null)}><Icon name="close"/></button>
      {modal.type==='photo'?<><h2 id="modal-title" className="sr-only">{modal.title}</h2><img className="lightbox-image" src={modal.src} alt={modal.title}/></>:modal.type==='about'?<div className="modal-body"><h2 id="modal-title">Il quadro in 3D.</h2><p>La vista usa le fotografie originali dell’opera, corrette in prospettiva. I contorni dei rilievi sono ricavati dall’immagine; gli spessori e i movimenti delle fasi di lavorazione sono ricostruzioni visive, non misure tecniche.</p><p>Il formato dichiarato del quadro è 100 × 200 cm. Le fotografie mostrano il prodotto reale.</p></div>:<div className="modal-body"><h2 id="modal-title">Il quadro,<br/>nel tuo spazio.</h2><p>Prepara una richiesta su prezzo, disponibilità e consegna.</p><label htmlFor="room">Ambiente</label><select id="room" value={room} onChange={e=>{setRoom(e.target.value);setCopied(false);}}><option>Soggiorno</option><option>Studio</option><option>Ingresso</option><option>Spazio professionale</option><option>Altro ambiente</option></select><label htmlFor="notes">Dettagli e domande</label><textarea id="notes" rows="3" maxLength="1500" value={notes} onChange={e=>{setNotes(e.target.value);setCopied(false);}} placeholder="Dimensioni della parete, colori della stanza…"/>{config.email?<a className="btn btn--primary" href={`mailto:${config.email}?subject=${encodeURIComponent('Informazioni quadro')}&body=${encodeURIComponent(request)}`}>Apri la richiesta via email</a>:config.whatsapp?<a className="btn btn--primary" href={`https://wa.me/${config.whatsapp}?text=${encodeURIComponent(request)}`} target="_blank" rel="noreferrer">Apri la richiesta su WhatsApp</a>:<><p className="form-note">I recapiti non sono ancora disponibili. Puoi copiare la richiesta: questa pagina non invia messaggi.</p><label htmlFor="request-text">La tua richiesta</label><textarea id="request-text" readOnly rows="4" value={request}/><button className="btn btn--primary" onClick={copy}>{copied?'Richiesta copiata':'Copia la richiesta'}</button><p className="form-status" role="status">{copied?'Il testo è negli appunti.':'Puoi anche selezionare e copiare il testo.'}</p></>}</div>}
    </dialog>}
  </>;
}
createRoot(document.getElementById('root')).render(<App/>);
