import React, { useEffect, useRef } from 'react';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

export function MotionStudy({ reduced }) {
  const section=useRef(null),video=useRef(null);
  useEffect(()=>{
    const el=video.current;
    let trigger,target=0,active=true;
    const seek=()=>{if(active&&!el.seeking&&Number.isFinite(el.duration)&&Math.abs(el.currentTime-target)>.055)el.currentTime=target;};
    const init=()=>{
      if(reduced||!active||trigger)return;
      trigger=ScrollTrigger.create({trigger:section.current,start:'top top',end:'bottom bottom',onUpdate:self=>{
        target=self.progress*Math.max(0,el.duration-.1);seek();section.current?.style.setProperty('--video-progress',self.progress);
      }});
    };
    const observer=new IntersectionObserver(entries=>{
      if(entries.some(entry=>entry.isIntersecting)){
        if(!el.getAttribute('src')){el.src='/video/quadro-luce.mp4';el.load();}
        observer.disconnect();
      }
    },{rootMargin:'500px'});
    observer.observe(section.current);el.addEventListener('loadedmetadata',init);el.addEventListener('seeked',seek);
    if(el.readyState>=1)init();
    return ()=>{active=false;trigger?.kill();observer.disconnect();el.removeEventListener('loadedmetadata',init);el.removeEventListener('seeked',seek);el.pause();};
  },[reduced]);
  return <section ref={section} className={`motion-study ${reduced?'motion-study-static':''}`} aria-labelledby="motion-title">
    <div className="motion-study-sticky wrap">
      <div className="section-head"><h2 id="motion-title">Segui la luce.<br/><span>Scopri la materia.</span></h2></div>
      <div className="film-frame"><video ref={video} muted playsInline controls={reduced} preload="none" poster="/images/nuova-3.webp" aria-label="Video originale del quadro: luce e dettagli della superficie"/><div className="film-progress" aria-hidden="true"><i/></div></div>
      <p className="film-caption">JoFa | Studio <span>Scorri per seguire la luce · Video originale</span></p>
    </div>
  </section>;
}
