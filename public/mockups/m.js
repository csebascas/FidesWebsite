// Shared mockup motion: smoothed scroll progress for a pinned section, word reveals, scroll reveals.
window.RM=matchMedia('(prefers-reduced-motion: reduce)').matches;
function splitWords(el){const ws=el.textContent.trim().split(/\s+/);el.innerHTML=ws.map(w=>'<span class="w">'+w+'</span>').join(' ');return [...el.querySelectorAll('.w')]}
function showWords(ws,t){const n=Math.ceil(t*ws.length);ws.forEach((w,i)=>{w.classList.toggle('in',i<n);w.style.transitionDelay=(i<n?0:0)+'s'})}
function pinned(el,render){let cur=0,run=false;
 const target=()=>{const r=el.getBoundingClientRect();const d=r.height-innerHeight;return Math.min(1,Math.max(0,-r.top/(d||1)))};
 if(RM){render(1);return}
 function tick(){const t=target();cur+=(t-cur)*.11;if(Math.abs(t-cur)<.0005)cur=t;render(cur);if(cur!==t)requestAnimationFrame(tick);else run=false}
 const go=()=>{if(!run){run=true;requestAnimationFrame(tick)}};addEventListener('scroll',go,{passive:true});addEventListener('resize',go);render(target());cur=target();}
const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}}),{threshold:.18});
addEventListener('DOMContentLoaded',()=>document.querySelectorAll('.rv').forEach((e,i)=>{e.style.transitionDelay=(e.dataset.d||0)+'ms';io.observe(e)}));
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),seg=(p,a,b)=>clamp((p-a)/(b-a)),eo=t=>1-Math.pow(1-t,3),eio=t=>t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2;
