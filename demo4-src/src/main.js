const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];

/* open or closed right now, Florida time */
{ const p=Object.fromEntries(new Intl.DateTimeFormat('en-US',{timeZone:'America/New_York',year:'numeric',month:'2-digit',day:'2-digit',weekday:'short',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(new Date()).map(x=>[x.type,x.value]));
  const min=+p.hour*60+ +p.minute, day=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].indexOf(p.weekday), md=`${p.month}-${p.day}`, ymd=`${p.year}-${md}`;
  const hrs=d=>d===0?[540,1020]:[510,1050], fmt=m=>`${(m/60|0)%12||12}${m%60?':'+String(m%60).padStart(2,'0'):''} ${m<720?'AM':'PM'}`;
  const xmas={'2026-12-24':[510,900],'2026-12-25':null}; // Jacksonville's posted 2026 holiday hours
  const hol=['12-24','12-25','12-31','01-01','07-04'].includes(md)||(p.month==='11'&&day===4&&+p.day>21&&+p.day<29);
  $$('[data-now]').forEach(el=>{ const s=el.dataset.now; let h=hrs(day), t, open=false;
    if(hol){ if(s==='jax'&&ymd in xmas) h=xmas[ymd]; else { el.textContent='Holiday hours today, call first'; return; } }
    if(!h) t='Closed today for the holiday';
    else if(min>=h[0]&&min<h[1]){ open=true; t=`Open now until ${fmt(h[1])}`; }
    else if(min<h[0]) t=`Closed, opens at ${fmt(h[0])} today`;
    else t=`Closed, opens ${s==='jax'&&ymd==='2026-12-24'?'Saturday':'tomorrow'} at ${fmt(hrs((day+1)%7)[0])}`;
    el.textContent=(el.dataset.pre||'')+t; el.classList.add(open?'open':'shut'); });
  $$('tr[data-d]').forEach(r=>r.classList.toggle('today',+r.dataset.d===day)); }

/* header */
{ const t=$('.top'), f=()=>t.classList.toggle('on',scrollY>innerHeight*.75&&!document.body.classList.contains('sub')); addEventListener('scroll',f,{passive:true}); f(); }

/* aisle: drag to walk */
$$('.rail').forEach(r=>{ let x=null,s=0; r.addEventListener('pointerdown',e=>{ if(e.pointerType==='mouse'){x=e.clientX;s=r.scrollLeft;r.style.scrollSnapType='none';r.style.cursor='grabbing';} });
  addEventListener('pointermove',e=>{ if(x!==null) r.scrollLeft=s-(e.clientX-x); }); addEventListener('pointerup',()=>{ x=null;r.style.scrollSnapType='';r.style.cursor=''; }); });

/* parts request */
{ const f=$('#request'); if(f){ const part=f.elements.part, out=$('output',f);
  const text=()=>{ const v=n=>f.elements[n].value.trim(); return [`Store: ${v('store')}`,`Part of the boat: ${v('part')}`,v('motor')&&`Motor or trailer: ${v('motor')}`,v('serial')&&`Model or serial number: ${v('serial')}`,`What I need: ${v('need')}`,v('name')&&`Name: ${v('name')}`,v('phone')&&`Phone: ${v('phone')}`].filter(Boolean).join('\n'); };
  $$('[data-ask]').forEach(a=>a.addEventListener('click',()=>{ part.value=a.dataset.ask; }));
  f.addEventListener('submit',e=>{ e.preventDefault(); location.href=`mailto:Summer@BoathouseDiscountMarine.com?subject=${encodeURIComponent('Parts request, '+f.elements.store.value+' store')}&body=${encodeURIComponent(text())}`; out.textContent='Your email app should open with the request filled in.'; });
  $('#copy').addEventListener('click',async()=>{ if(!f.reportValidity()) return; try{ await navigator.clipboard.writeText(text()); out.textContent='Copied.'; }catch{ out.textContent='Copying is blocked here. Use the email button.'; } }); } }

/* the boat */
{ const show=$('.show'); if(show){
  const steps=$$('.step',show), stage=$('.stage',show), canvas=$('canvas',show), reduced=matchMedia('(prefers-reduced-motion: reduce)').matches; let boat=null, seen=true, last=0;
  const at=()=>{ const m=innerHeight/2, c=steps.map(s=>{const r=s.getBoundingClientRect();return r.top+r.height/2;}); if(c[0]>=m) return 0; for(let i=0;i<c.length-1;i++) if(c[i+1]>=m) return i+(m-c[i])/(c[i+1]-c[i]); return c.length-1; };
  const onScroll=()=>{ const v=at(); show.classList.toggle('apart',v>.3&&v<7.6); show.classList.toggle('moved',v>.3); boat&&boat.setGoal(v); };
  addEventListener('scroll',onScroll,{passive:true}); onScroll();
  const go=k=>$('#'+k).scrollIntoView({block:'center'});
  $$('.tag',show).forEach(b=>b.addEventListener('click',()=>go(b.dataset.k)));
  $$('.chips a',show).forEach(a=>a.addEventListener('click',e=>{ e.preventDefault(); go(a.hash.slice(1)); }));
  const start=async()=>{ try{
    const {createBoat}=await import('./boat.js'); const b=createBoat(canvas,{reduced}); b.resize(); await b.ready(); b.setGoal(at()); b.jump(at()); boat=b; onScroll();
    const tags={}; $$('.tag',show).forEach(el=>{ let w=el.offsetWidth; const dn=el.classList.contains('dn'); tags[el.dataset.k]=(x,y,v,W)=>{ el.style.opacity=v; el.style.visibility=v>.05?'visible':'hidden'; el.style.pointerEvents=v>.5?'auto':'none'; if(v>.05){ if(!w)w=el.offsetWidth; const X=Math.min(W-w-8,Math.max(8,x-w/2)); el.style.transform=`translate(${X}px,${dn?y+24:Math.max(84,y-62)}px)`; } }; });
    b.onLabels(tags); addEventListener('resize',()=>b.resize());
    addEventListener('pointermove',e=>{ if(e.pointerType==='mouse') b.pointer(e.clientX/innerWidth*2-1,e.clientY/innerHeight*2-1); },{passive:true});
    const over=e=>{ const r=stage.getBoundingClientRect(); return at()>.6&&at()<7.5&&e.clientY<r.bottom&&!e.target.closest('a,button,.panel')?b.pick(e.clientX-r.left,e.clientY-r.top):null; };
    show.addEventListener('click',e=>{ const k=over(e); if(k&&document.getElementById(k)) go(k); });
    new IntersectionObserver(([e])=>{ seen=e.isIntersecting; }).observe(show);
    const loop=t=>{ requestAnimationFrame(loop); const dt=Math.min(.05,(t-last)/1000); last=t; if(seen&&!document.hidden) b.tick(dt); };
    b.tick(.016); show.classList.add('live'); requestAnimationFrame(loop); window.__boat=b;
  }catch(e){ console.info('3D view unavailable, showing the drawing instead.',e.message); } };
  if(document.readyState==='complete') start(); else addEventListener('load',start);
} }
