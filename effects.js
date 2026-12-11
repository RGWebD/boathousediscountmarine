let lockY=null;(()=>{const RM=matchMedia('(prefers-reduced-motion: reduce)').matches;const $=(s,c=document)=>c.querySelector(s),$$=(s,c=document)=>[...c.querySelectorAll(s)];
/* intro */
const intro=$('#intro');if(intro){if(RM||sessionStorage.getItem('bdm-intro')){intro.remove()}else{sessionStorage.setItem('bdm-intro','1');const end=()=>{intro.classList.add('done');setTimeout(()=>intro.remove(),600)};setTimeout(end,1900);intro.addEventListener('click',end);addEventListener('keydown',end,{once:true})}}
/* header + progress */
const hdr=$('.hdr'),pg=$('.progress');const onS=()=>{const y=scrollY;hdr&&hdr.classList.toggle('scrolled',y>40);if(pg){const h=document.documentElement.scrollHeight-innerHeight;pg.style.transform=`scaleX(${h>0?y/h:0})`}};addEventListener('scroll',onS,{passive:true});onS();
/* burger + dropdown groups */
const bg=$('.burger'),nav=$('.nav');
function setMenu(o){nav.classList.toggle('open',o);bg.setAttribute('aria-expanded',o);bg.textContent=o?'Close':'Menu';if(o&&lockY===null){lockY=scrollY;document.body.style.top=-lockY+'px'}
document.documentElement.classList.toggle('navlock',o);document.body.classList.toggle('navlock',o);if(!o&&lockY!==null){const y=lockY;lockY=null;document.body.style.top='';scrollTo(0,y)}$('.hdr').classList.toggle('menuopen',o);if(!o)$$('.dd.open',nav).forEach(d=>{d.classList.remove('open');$('button',d).setAttribute('aria-expanded',false)})}
if(bg){bg.addEventListener('click',()=>setMenu(!nav.classList.contains('open')));
$$('.nav a').forEach(a=>a.addEventListener('click',()=>setMenu(false)));
addEventListener('keydown',e=>{if(e.key==='Escape'&&nav.classList.contains('open'))setMenu(false)});
matchMedia('(min-width:1101px)').addEventListener('change',e=>{if(e.matches)setMenu(false)})}
const mob=matchMedia('(max-width:1100px)');
$$('.dd>button').forEach(btn=>{const d=btn.parentElement;btn.addEventListener('click',e=>{if(!mob.matches){const o=!d.classList.contains('open');$$('.dd.open').forEach(x=>{x.classList.remove('open');$('button',x).setAttribute('aria-expanded',false)});d.classList.toggle('open',o);btn.setAttribute('aria-expanded',o);return}
const o=d.classList.toggle('open');btn.setAttribute('aria-expanded',o)});});
document.addEventListener('click',e=>{if(!mob.matches&&!e.target.closest('.dd'))$$('.dd.open').forEach(x=>{x.classList.remove('open');$('button',x).setAttribute('aria-expanded',false)})});
/* reveals + gauges */
const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){const el=e.target;el.classList.add('in');io.unobserve(el);if(el.classList.contains('gauge'))count(el)}}),{threshold:.15});
$$('.rv').forEach(el=>{const sib=[...el.parentElement.children].filter(x=>x.classList.contains('rv'));el.style.transitionDelay=(sib.indexOf(el)%6)*90+'ms';io.observe(el)});$$('.gauge').forEach(g=>io.observe(g));const sweep=()=>$$('.rv:not(.in),.gauge:not(.in)').forEach(el=>{if(el.getBoundingClientRect().top<innerHeight*.95){el.classList.add('in');io.unobserve(el);if(el.classList.contains('gauge'))count(el)}});addEventListener('scroll',sweep,{passive:true});addEventListener('load',sweep);
function count(g){const b=$('b[data-n]',g);if(!b)return;const n=parseFloat(b.dataset.n),d=+(b.dataset.d||0);if(RM){b.textContent=n.toFixed(d);return}let t0=null;const st=t=>{t0??=t;const p=Math.min(1,(t-t0)/1600),e=1-Math.pow(1-p,3);b.textContent=(n*e).toFixed(d)+(p<1?'':'');if(p<1)requestAnimationFrame(st)};requestAnimationFrame(st)}
/* slideshow */
$$('.slides').forEach(s=>{const im=$$('img',s);if(im.length<2)return;let i=0,tm;const go=k=>{im[i].classList.remove('on');i=(k+im.length)%im.length;im[i].classList.add('on')};const play=()=>{if(RM)return;clearInterval(tm);tm=setInterval(()=>go(i+1),5000)};const box=s.closest('.frame')||s;
box.querySelector('.prev')?.addEventListener('click',()=>{go(i-1);play()});box.querySelector('.next')?.addEventListener('click',()=>{go(i+1);play()});
box.addEventListener('mouseenter',()=>clearInterval(tm));box.addEventListener('mouseleave',play);box.addEventListener('focusin',()=>clearInterval(tm));box.addEventListener('focusout',play);play()});
/* chart canvas: drifting contour lines + bubbles */
const cv=$('#chart');if(cv&&!RM){const c=cv.getContext('2d');let w,h,t=0,bub=[];const rs=()=>{w=cv.width=cv.offsetWidth;h=cv.height=cv.offsetHeight;bub=Array.from({length:28},()=>({x:Math.random()*w,y:Math.random()*h,r:1+Math.random()*3.5,s:.2+Math.random()*.6}))};rs();addEventListener('resize',rs);
const draw=()=>{c.clearRect(0,0,w,h);c.lineWidth=1;for(let k=0;k<9;k++){c.beginPath();c.strokeStyle=`rgba(180,210,255,${.06+k*.012})`;for(let x=0;x<=w;x+=16){const y=h*(.12+k*.1)+Math.sin(x*.004+t*.6+k)*22+Math.cos(x*.0013-t*.4+k*2)*30;x?c.lineTo(x,y):c.moveTo(x,y)}c.stroke()}
bub.forEach(b=>{b.y-=b.s;if(b.y<-10){b.y=h+10;b.x=Math.random()*w}c.beginPath();c.arc(b.x+Math.sin(t+b.y*.02)*6,b.y,b.r,0,7);c.strokeStyle='rgba(245,195,59,.45)';c.stroke()});t+=.01;if(!document.hidden)requestAnimationFrame(draw);else setTimeout(()=>requestAnimationFrame(draw),500)};draw()}
/* route steps scroll-driven */
const rt=$('.route');if(rt){const bs=$$('.buoy',rt),mask=$('.mask',rt);const len=mask?mask.getTotalLength():0;if(mask){mask.style.strokeDasharray=len;mask.style.strokeDashoffset=0}
const up=()=>{const r=rt.getBoundingClientRect();const p=Math.max(0,Math.min(1,(innerHeight*.85-r.top)/(r.height+innerHeight*.35)));if(mask)mask.style.strokeDashoffset=-len*p;bs.forEach((b,i)=>b.classList.toggle('lit',RM||p>(i+.3)/bs.length))};addEventListener('scroll',up,{passive:true});up()}
/* dock sign live */
const ds=$('.docksign');if(ds){const tick=()=>{const now=new Date(new Date().toLocaleString('en-US',{timeZone:'America/New_York'}));const d=now.getDay(),m=now.getHours()*60+now.getMinutes();const open=d===0?(m>=540&&m<1020):(m>=510&&m<1050);const st=$('.st',ds);st.textContent=open?'Open now':'Closed now';st.classList.toggle('closed',!open);$('.clk',ds).textContent=now.toLocaleTimeString('en-US',{hour:'numeric',minute:'2-digit'})+' · '+now.toLocaleDateString('en-US',{weekday:'long',month:'short',day:'numeric'})};tick();setInterval(tick,30000)}
/* gallery filter + lightbox */
const fl=$('.filters');if(fl){window.bdmFilter=()=>{const b=$('[aria-pressed=true]',fl);const f=b?b.dataset.f:'all';$$('.tile').forEach(t=>t.classList.toggle('hide',f!=='all'&&t.dataset.cat!==f))};fl.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;$$('button',fl).forEach(x=>x.setAttribute('aria-pressed',x===b));const f=b.dataset.f;$$('.tile').forEach(t=>t.classList.toggle('hide',f!=='all'&&t.dataset.cat!==f))})}
const lb=$('.lb');if(lb){const big=$('img',lb);let list=[],i=0,last;const show=k=>{i=(k+list.length)%list.length;const im=$('img',list[i]);big.src=im.dataset.full||im.src;big.alt=im.alt};
const open=t=>{list=$$('.tile:not(.hide)');last=t;show(list.indexOf(t));lb.classList.add('open');$('.x',lb).focus()};const close=()=>{lb.classList.remove('open');last&&last.focus()};
document.addEventListener('click',e=>{const t=e.target.closest('.tile');if(t)open(t)});$('.x',lb).onclick=close;$('.p',lb).onclick=()=>show(i-1);$('.n',lb).onclick=()=>show(i+1);
lb.addEventListener('click',e=>{if(e.target===lb)close()});
addEventListener('keydown',e=>{if(!lb.classList.contains('open'))return;if(e.key==='Escape')close();if(e.key==='ArrowLeft')show(i-1);if(e.key==='ArrowRight')show(i+1);if(e.key==='Tab'){const f=$$('button',lb);const a=document.activeElement;if(e.shiftKey&&a===f[0]){e.preventDefault();f[f.length-1].focus()}else if(!e.shiftKey&&a===f[f.length-1]){e.preventDefault();f[0].focus()}}});
let sx=0;lb.addEventListener('touchstart',e=>sx=e.touches[0].clientX,{passive:true});lb.addEventListener('touchend',e=>{const dx=e.changedTouches[0].clientX-sx;if(Math.abs(dx)>50)show(i+(dx<0?1:-1))})}
/* parts request ticket builder */
const tl=$('.tool');if(tl){const st={};$$('.opts',tl).forEach(g=>g.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;$$('button',g).forEach(x=>x.setAttribute('aria-pressed',x===b));st[g.dataset.k]=b.textContent.trim();upd()}));
const upd=()=>{const loc=st.loc||'Jacksonville';const to='Summer@BoathouseDiscountMarine.com';const tel=loc==='Melbourne'?'3212542535':'9047787775';
const body=`Hi Boathouse crew,%0D%0A%0D%0AStore: ${loc}%0D%0AEngine/brand: ${st.brand||'-'}%0D%0AWhat I need: ${st.need||'-'}%0D%0AModel / serial / HP: ${encodeURIComponent($('#ser',tl).value||'-')}%0D%0ANotes: ${encodeURIComponent($('#nts',tl).value||'-')}%0D%0A%0D%0AThanks!`;
$('#send',tl).href=`mailto:${to}?subject=${encodeURIComponent('Parts request - '+loc+' store')}&body=${body}`;$('#callst',tl).href='tel:'+tel;$('#callst',tl).querySelector('span').textContent='Call '+loc};
$$('input,textarea',tl).forEach(x=>x.addEventListener('input',upd));upd()}
/* preview tab */
const pt=$('.ptab');if(pt){if(sessionStorage.getItem('bdm-pt'))pt.remove();else $('button',pt).onclick=()=>{pt.remove();sessionStorage.setItem('bdm-pt',1)}}
/* easter egg: click logo 5x = horn */
let lc=0,lt;$$('.egg').forEach(b=>b.addEventListener('click',e=>{lc++;clearTimeout(lt);lt=setTimeout(()=>lc=0,1500);if(lc>=5){e.preventDefault();lc=0;const t=document.createElement('div');t.className='toast';t.textContent='HONK HONK! ⚓ See you on the water.';document.body.append(t);requestAnimationFrame(()=>t.classList.add('show'));setTimeout(()=>t.remove(),2600)}}));
})();
