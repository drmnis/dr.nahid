/* shared interactions */
(function(){
  const nav=document.querySelector('.nav'), prog=document.querySelector('.progress'), top=document.querySelector('.totop');
  function onScroll(){
    const y=window.scrollY, h=document.documentElement.scrollHeight-innerHeight;
    if(nav) nav.classList.toggle('solid', y>40 || document.body.dataset.solid==='1');
    if(prog) prog.style.width=(h>0? y/h*100:0)+'%';
    if(top) top.classList.toggle('show', y>700);
  }
  addEventListener('scroll',onScroll,{passive:true}); onScroll();
  const b=document.querySelector('.burger'); if(b) b.onclick=()=>document.querySelector('.nav ul').classList.toggle('open');
  if(top) top.onclick=()=>scrollTo({top:0,behavior:'smooth'});

  /* reveal on scroll + counters + fingerprint bars */
  const io=new IntersectionObserver(es=>es.forEach(e=>{
    if(!e.isIntersecting) return;
    const el=e.target; el.classList.add('in');
    el.querySelectorAll('[data-count]').forEach(countUp);
    if(el.matches('[data-count]')) countUp(el);
    el.querySelectorAll('.bar i[data-w]').forEach(i=>i.style.width=i.dataset.w+'%');
    io.unobserve(el);
  }),{threshold:.15});
  window.observeReveal=root=>(root||document).querySelectorAll('.rv,[data-count]').forEach(el=>{if(!el.closest('.anim'))io.observe(el)});
  /* blocks that replay their entrance every time they scroll into view */
  document.querySelectorAll('.anim').forEach(blk=>{
    [...blk.children].forEach((c,i)=>{if(!c.style.getPropertyValue('--i'))c.style.setProperty('--i',i)});
    new IntersectionObserver(es=>es.forEach(e=>{
      const counts=blk.querySelectorAll('[data-count]'), bars=blk.querySelectorAll('.bar i[data-w]');
      if(e.isIntersecting){blk.classList.add('in'); counts.forEach(el=>{el._done=0;setTimeout(()=>countUp(el),(+getComputedStyle(el.closest('[style*="--i"]')||el).getPropertyValue('--i')||0)*90)}); bars.forEach(b=>b.style.width=b.dataset.w+'%');}
      else if(e.intersectionRatio===0){blk.classList.remove('in'); counts.forEach(el=>{el._done=0;el.textContent='0'}); bars.forEach(b=>b.style.width='0');}
    }),{threshold:[0,.25]}).observe(blk);
  });
  observeReveal();
  function countUp(el){
    if(el._done) return; el._done=1;
    const raw=el.dataset.count, dec=(raw.split('.')[1]||'').length, end=parseFloat(raw), suf=el.dataset.suf||'', t0=performance.now(), d=1800;
    (function step(t){const p=Math.min(1,(t-t0)/d), e=1-Math.pow(1-p,4), v=end*e;
      el.textContent=(dec? v.toLocaleString('en-US',{minimumFractionDigits:dec,maximumFractionDigits:dec}): Math.round(v).toLocaleString('en-US'))+suf; if(p<1) requestAnimationFrame(step);})(t0);
  }


  /* 3D tilt and cursor glow on theme cards */
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches && matchMedia('(hover: hover)').matches){
    document.querySelectorAll('.theme').forEach(c=>{
      c.addEventListener('mousemove',e=>{const r=c.getBoundingClientRect(),x=(e.clientX-r.left)/r.width,y=(e.clientY-r.top)/r.height;
        c.style.transform=`translateY(-6px) rotateX(${(.5-y)*10}deg) rotateY(${(x-.5)*12}deg)`;c.style.setProperty('--mx',x*100+'%');c.style.setProperty('--my',y*100+'%')});
      c.addEventListener('mouseleave',()=>{c.style.transform=''});
    });
  }
  /* text rotator */
  const rot=document.querySelector('.rotator');
  if(rot){
    const words=JSON.parse(rot.dataset.words), cur=rot.querySelector('.cur'); let i=0,j=0,del=false;
    (function tick(){
      const w=words[i]; cur.textContent=w.slice(0,j);
      if(!del&&j<w.length){j++;setTimeout(tick,55)}
      else if(!del){del=true;setTimeout(tick,1900)}
      else if(j>0){j--;setTimeout(tick,25)}
      else{del=false;i=(i+1)%words.length;setTimeout(tick,300)}
    })();
  }

  /* molecular network canvas */
  document.querySelectorAll('canvas.net').forEach(cv=>{
    const ctx=cv.getContext('2d'); let W,H,P=[],mouse={x:-999,y:-999};
    const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
    const colors=['46,196,182','242,184,75','74,144,217','255,255,255'];
    function size(){const r=cv.getBoundingClientRect(),dpr=Math.min(2,devicePixelRatio||1);W=r.width;H=r.height;cv.width=W*dpr;cv.height=H*dpr;ctx.setTransform(dpr,0,0,dpr,0,0);
      const n=Math.round(Math.min(110,W*H/11000));P=[];for(let k=0;k<n;k++)P.push({x:Math.random()*W,y:Math.random()*H,vx:(Math.random()-.5)*.35,vy:(Math.random()-.5)*.35,r:1+Math.random()*2.4,c:colors[k%4===3?3:k%3]});}
    size(); addEventListener('resize',size);
    cv.parentElement.addEventListener('mousemove',e=>{const r=cv.getBoundingClientRect();mouse.x=e.clientX-r.left;mouse.y=e.clientY-r.top});
    cv.parentElement.addEventListener('mouseleave',()=>{mouse.x=-999});
    let vis=true; new IntersectionObserver(e=>vis=e[0].isIntersecting).observe(cv);
    function frame(){
      if(vis){
        ctx.clearRect(0,0,W,H);
        for(const p of P){
          p.x+=p.vx;p.y+=p.vy; if(p.x<0||p.x>W)p.vx*=-1; if(p.y<0||p.y>H)p.vy*=-1;
          const dx=p.x-mouse.x,dy=p.y-mouse.y,dm=dx*dx+dy*dy; if(dm<16000){p.x+=dx/Math.sqrt(dm)*.9;p.y+=dy/Math.sqrt(dm)*.9}
        }
        for(let a=0;a<P.length;a++)for(let b=a+1;b<P.length;b++){
          const dx=P[a].x-P[b].x,dy=P[a].y-P[b].y,d=dx*dx+dy*dy;
          if(d<15000){ctx.strokeStyle='rgba(120,180,230,'+(0.22*(1-d/15000))+')';ctx.lineWidth=.8;ctx.beginPath();ctx.moveTo(P[a].x,P[a].y);ctx.lineTo(P[b].x,P[b].y);ctx.stroke();}
        }
        for(const p of P){ctx.fillStyle='rgba('+p.c+',.85)';ctx.beginPath();ctx.arc(p.x,p.y,p.r,0,7);ctx.fill();
          if(p.r>3){ctx.strokeStyle='rgba('+p.c+',.25)';ctx.beginPath();ctx.arc(p.x,p.y,p.r+4,0,7);ctx.stroke();}}
      }
      if(!reduce) requestAnimationFrame(frame);
    }
    frame();
  });

  /* tooltip helper */
  const tip=document.createElement('div');tip.className='tip';document.body.appendChild(tip);
  window.showTip=(html,e)=>{tip.innerHTML=html;tip.style.opacity=1;const x=Math.min(e.clientX+14,innerWidth-300);tip.style.left=x+'px';tip.style.top=(e.clientY+14)+'px'};
  window.hideTip=()=>tip.style.opacity=0;
})();
