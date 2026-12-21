/* Page-specific animations: HEAT timeline, team header, review bubbles, staggered content */
(function(){
  const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* stagger children of marked containers */
  document.querySelectorAll('.stagger').forEach(box=>{
    [...box.children].forEach((c,i)=>{c.classList.add('st-item');c.style.setProperty('--i',i%12)});
    new IntersectionObserver((es,o)=>es.forEach(e=>{if(e.isIntersecting){box.classList.add('in');o.unobserve(box)}}),{threshold:.08}).observe(box);
  });
  document.querySelectorAll('.legacy h2').forEach(h=>{
    new IntersectionObserver((es,o)=>es.forEach(e=>{if(e.isIntersecting){h.classList.add('drawn');o.unobserve(h)}}),{threshold:.6}).observe(h);
  });

  /* HEAT: live project timeline */
  const tl=document.getElementById('heat-timeline');
  if(tl){
    const a=new Date(tl.dataset.start), b=new Date(tl.dataset.end), now=new Date();
    const pct=Math.max(0,Math.min(100,(now-a)/(b-a)*100));
    const months=Math.max(0,Math.round((now-a)/(30.44*864e5))), total=Math.round((b-a)/(30.44*864e5));
    const fill=tl.querySelector('.tl-fill'), dot=tl.querySelector('.tl-dot'), lab=tl.querySelector('.tl-now');
    lab.textContent=`Today: month ${Math.min(months,total)} of ${total} (${pct.toFixed(0)}% of the implementation period)`;
    new IntersectionObserver((es,o)=>es.forEach(e=>{if(e.isIntersecting){fill.style.width=pct+'%';dot.style.left=pct+'%';o.unobserve(tl)}}),{threshold:.4}).observe(tl);
  }

  /* Team: floating member photos in the page header */
  const fl=document.getElementById('team-float');
  if(fl){
    const srcs=JSON.parse(fl.dataset.srcs);
    srcs.forEach((s,i)=>{const im=document.createElement('img');im.src=s;im.alt='';im.loading='lazy';
      const size=42+((i*37)%5)*10;
      im.style.cssText=`width:${size}px;height:${size}px;left:${(i*61)%92+2}%;top:${(i*37)%80+6}%;animation-delay:${-(i*1.7)%12}s;animation-duration:${10+(i%5)*2}s`;
      fl.appendChild(im)});
  }

  /* Service: interactive bubble chart of reviewed journals */
  const bb=document.getElementById('rev-bubbles');
  if(bb && window.d3){
    const chips=[...document.querySelectorAll(bb.dataset.chips)];
    const data=chips.map((c,i)=>{const s=c.querySelector('strong');const n=+s.textContent.trim();const name=c.textContent.replace(s.textContent,'').trim();c.dataset.j=i;return{i,name,n}});
    const total=d3.sum(data,d=>d.n);
    let built=false, lastW=0;
    function build(){
      built=true; bb.innerHTML=''; const w=bb.clientWidth, h=bb.clientHeight; lastW=w;
      const max=d3.max(data,d=>d.n);
      const r=d3.scaleSqrt().domain([1,max]).range([Math.max(9,w/95),Math.max(48,w/13)]);
      const col=d3.scaleSequentialLog(d3.interpolate('#9cc3ea','#0b2a4f')).domain([1,max]);
      const nodes=data.map(d=>({...d,r:r(d.n)}));
      const sim=d3.forceSimulation(nodes).force('x',d3.forceX(w/2).strength(.045)).force('y',d3.forceY(h/2).strength(.09))
        .force('collide',d3.forceCollide(d=>d.r+2).iterations(3)).force('charge',d3.forceManyBody().strength(-2)).stop();
      for(let i=0;i<350;i++) sim.tick();
      // fit into the box
      const x0=d3.min(nodes,d=>d.x-d.r),x1=d3.max(nodes,d=>d.x+d.r),y0=d3.min(nodes,d=>d.y-d.r),y1=d3.max(nodes,d=>d.y+d.r);
      const k=Math.min(1,(w-16)/(x1-x0),(h-16)/(y1-y0));
      nodes.forEach(d=>{d.hx=(d.x-(x0+x1)/2)*k+w/2;d.hy=(d.y-(y0+y1)/2)*k+h/2;d.r*=k;d.x=d.hx;d.y=d.hy;d.ph=Math.random()*6.28});
      const svg=d3.select(bb).append('svg').attr('viewBox',`0 0 ${w} ${h}`);
      const g=svg.selectAll('g').data(nodes).join('g').style('cursor','grab');
      g.append('circle').attr('r',0).attr('fill',d=>col(d.n)).attr('stroke','#fff').attr('stroke-width',1.5)
        .transition().delay((d,i)=>i*25).duration(700).ease(d3.easeBackOut).attr('r',d=>d.r);
      const lbl=g.filter(d=>d.r>26).append('text').attr('text-anchor','middle').style('fill','#fff').style('pointer-events','none').style('opacity',0);
      lbl.each(function(d){const t=d3.select(this);const words=d.name.split(' ');let lines=[],cur='';const maxc=Math.max(6,Math.floor(d.r/3.6));
        words.forEach(wd=>{if((cur+' '+wd).trim().length>maxc){lines.push(cur.trim());cur=wd}else cur+=' '+wd});lines.push(cur.trim());lines=lines.slice(0,3);
        const fs=Math.max(8,Math.min(12,d.r/4.4));
        lines.forEach((l,j)=>t.append('tspan').attr('x',0).attr('dy',j?fs*1.1:-(lines.length-1)*fs*.55-fs*.3).style('font-size',fs+'px').text(l));
        t.append('tspan').attr('x',0).attr('dy',fs*1.25).style('font-size',(fs+3)+'px').style('font-weight',700).text(d.n)});
      lbl.transition().delay(800).duration(500).style('opacity',1);
      g.filter(d=>d.r<=26&&d.r>11).append('text').attr('text-anchor','middle').attr('dy','.35em').style('fill','#fff').style('font-size','10px').style('font-weight',700).style('pointer-events','none').text(d=>d.n);
      const draw=()=>g.attr('transform',d=>`translate(${d.x},${d.y})`); draw();
      const chipOf=d=>chips[d.i];
      g.on('mouseenter',function(e,d){d3.select(this).raise().select('circle').transition().duration(200).attr('r',d.r*1.12).attr('fill','#2ec4b6');chipOf(d).classList.add('hot')})
       .on('mousemove',(e,d)=>showTip(`<b>${d.name}</b><br>${d.n} review${d.n>1?'s':''} · ${(d.n/total*100).toFixed(1)}% of all reviews`,e))
       .on('mouseleave',function(e,d){hideTip();d3.select(this).select('circle').transition().duration(300).attr('r',d.r).attr('fill',col(d.n));chipOf(d).classList.remove('hot')});
      // drag with springs; release returns home
      const live=d3.forceSimulation(nodes).alphaDecay(0).velocityDecay(.4)
        .force('hx',d3.forceX(d=>d.hx).strength(.06)).force('hy',d3.forceY(d=>d.hy).strength(.06))
        .force('collide',d3.forceCollide(d=>d.r+1.5)).on('tick',draw).stop();
      let dragging=false;
      g.call(d3.drag().on('start',function(e,d){dragging=true;hideTip();d.fx=d.x;d.fy=d.y;live.alpha(1).restart();d3.select(this).style('cursor','grabbing')})
        .on('drag',(e,d)=>{d.fx=Math.max(d.r,Math.min(w-d.r,e.x));d.fy=Math.max(d.r,Math.min(h-d.r,e.y))})
        .on('end',function(e,d){dragging=false;d.fx=null;d.fy=null;live.stop();d3.select(this).style('cursor','grab');
          const from=nodes.map(n=>[n.x,n.y]);
          svg.transition('home').duration(800).ease(d3.easeCubicOut).tween('h',()=>t=>{nodes.forEach((n,i)=>{n.x=from[i][0]+(n.hx-from[i][0])*t;n.y=from[i][1]+(n.hy-from[i][1])*t});draw()})}));
      // gentle floating
      if(!reduce){const t0=performance.now();(function fl(t){if(!document.body.contains(bb))return;
          if(!dragging&&!svg.node().__transition){nodes.forEach(n=>{n.x=n.hx+Math.sin((t-t0)/1400+n.ph)*2.2;n.y=n.hy+Math.cos((t-t0)/1700+n.ph)*2.2});draw()}
          requestAnimationFrame(fl)})(t0)}
    }
    new IntersectionObserver((es)=>es.forEach(e=>{if(e.isIntersecting&&!built)build()}),{threshold:.15}).observe(bb);
    let rt;addEventListener('resize',()=>{clearTimeout(rt);rt=setTimeout(()=>{if(built&&Math.abs(bb.clientWidth-lastW)>40)build()},300)});
  }
  /* poster slideshows carried over from the university page */
  document.querySelectorAll('.cycloneslider').forEach(sl=>{
    const slides=[...sl.querySelectorAll('.cycloneslider-slide')]; if(!slides.length) return;
    sl.classList.add('ps'); let i=0; slides[0].classList.add('on');
    const dots=document.createElement('div'); dots.className='ps-dots';
    slides.forEach((s,k)=>{const b=document.createElement('button');b.setAttribute('aria-label','Poster '+(k+1));b.onclick=()=>go(k);dots.appendChild(b)});
    sl.appendChild(dots);
    const prev=document.createElement('button'),next=document.createElement('button');prev.className='ps-prev';next.className='ps-next';prev.innerHTML='&#8249;';next.innerHTML='&#8250;';
    prev.onclick=()=>go(i-1);next.onclick=()=>go(i+1);sl.append(prev,next);
    function go(k){slides[i].classList.remove('on');dots.children[i].classList.remove('on');i=(k+slides.length)%slides.length;slides[i].classList.add('on');dots.children[i].classList.add('on')}
    dots.children[0].classList.add('on');
    let t=setInterval(()=>go(i+1),4500); sl.onmouseenter=()=>clearInterval(t); sl.onmouseleave=()=>{clearInterval(t);t=setInterval(()=>go(i+1),4500)};
  });
  /* copy-to-clipboard buttons */
  document.querySelectorAll('button.copy').forEach(b=>b.addEventListener('click',async()=>{
    const t=b.textContent; try{await navigator.clipboard.writeText(b.dataset.copy);b.textContent='✓ Copied';}catch(e){b.textContent=b.dataset.copy}
    b.classList.add('ok');setTimeout(()=>{b.textContent=t;b.classList.remove('ok')},1800)}));
})();
