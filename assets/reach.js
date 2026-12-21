/* Live global reach: citing papers by country, from OpenAlex (refreshed on every visit, cached for 12 h) */
(async function(){
  const AUTHOR='A5017772584';                 // OpenAlex author id (ORCID 0000-0002-2797-410X)
  const HOME=[90.4125,24.0023];               // Gazipur
  const API='https://api.openalex.org';
  const CACHE='reach-v1', TTL=12*3600*1000;
  const fmt=n=>Number(n).toLocaleString('en-US');
  const box1=document.getElementById('map-arcs'), box2=document.getElementById('map-bubbles');
  if(!box1||!box2) return;
  const fallback=()=>{['r-citing','r-h','b-works','b-i10','b-top'].forEach(id=>{const e=document.getElementById(id);if(e)e.textContent='–'});document.querySelectorAll('.reach .fallback').forEach(e=>e.style.display='block');document.querySelectorAll('.reach .livemap').forEach(e=>e.style.display='none')};

  async function load(){
    try{const c=JSON.parse(localStorage.getItem(CACHE)||'null'); if(c&&Date.now()-c.t<TTL) return c.d;}catch(e){}
    const a=await fetch(`${API}/authors/${AUTHOR}`).then(r=>r.json());
    const ws=await fetch(`${API}/works?filter=author.id:${AUTHOR}&per-page=200&select=id,cited_by_count`).then(r=>r.json());
    const ids=ws.results.filter(w=>w.cited_by_count>0).map(w=>w.id.split('/').pop());
    // OpenAlex accepts up to 100 OR-values per filter: split if ever needed, then merge
    const groups=new Map(); let citing=0;
    for(let i=0;i<ids.length;i+=100){
      const r=await fetch(`${API}/works?filter=cites:${ids.slice(i,i+100).join('|')}&group_by=authorships.countries&per-page=200`).then(r=>r.json());
      citing+=r.meta.count;
      r.group_by.forEach(g=>{const k=g.key.split('/').pop(); if(!/^[A-Z]{2}$/.test(k)) return; const o=groups.get(k)||{k,name:g.key_display_name,n:0}; o.n+=g.count; groups.set(k,o)});
    }
    const d={cited:a.cited_by_count,works:a.works_count,h:a.summary_stats.h_index,i10:a.summary_stats.i10_index,citing,countries:[...groups.values()].sort((x,y)=>y.n-x.n),date:new Date().toISOString().slice(0,10)};
    try{localStorage.setItem(CACHE,JSON.stringify({t:Date.now(),d}))}catch(e){}
    return d;
  }

  let data, world, codes;
  try{
    [data,world,codes]=await Promise.all([load(),
      fetch('https://cdn.jsdelivr.net/npm/world-atlas@2/countries-110m.json').then(r=>r.json()),
      fetch('https://cdn.jsdelivr.net/npm/i18n-iso-countries@7/codes.json').then(r=>r.json())]);
  }catch(e){ fallback(); return; }

  // numbers
  const set=(id,v)=>{const el=document.getElementById(id); if(el){el.dataset.count=v; el._done=0; el.textContent='0'; observeReveal(el.parentElement)}};
  set('r-cited',data.cited); set('r-citing',data.citing); set('r-countries',data.countries.length); set('r-h',data.h);
  set('b-works',data.works); set('b-i10',data.i10); set('b-top',data.countries[0]?data.countries[0].n:0);
  const tn=document.getElementById('b-topname'); if(tn&&data.countries[0]) tn.textContent='Citing papers from '+data.countries[0].name;
  document.querySelectorAll('.live-date').forEach(e=>e.textContent=data.date);

  // geometry
  const num2a2=new Map(codes.map(c=>[c[2],c[0]]));
  const land=topojson.feature(world,world.objects.countries).features;
  land.forEach(f=>f.a2=num2a2.get(String(f.id).padStart(3,'0')));
  const byA2=new Map(data.countries.map(c=>[c.k,c]));
  const SMALL={SG:[103.82,1.35],HK:[114.17,22.32],MO:[113.55,22.2],BH:[50.56,26.07],MT:[14.4,35.92],MU:[57.55,-20.25],MV:[73.5,3.2],SC:[55.45,-4.65],BB:[-59.55,13.15],AD:[1.52,42.5],LI:[9.55,47.16],MC:[7.42,43.74],SM:[12.45,43.94],GD:[-61.68,12.12],KN:[-62.75,17.3],LC:[-60.97,13.9],VC:[-61.2,13.25],AG:[-61.8,17.07],DM:[-61.37,15.42],TO:[-175.2,-21.2],WS:[-172.1,-13.75],KI:[173,1.4],FM:[158.2,6.9],MH:[171.2,7.1],PW:[134.5,7.5],CV:[-23.6,15.1],ST:[6.6,0.2],KM:[43.3,-11.7],GU:[144.8,13.45],PS:[35.2,31.9]};
  const cen=new Map(); land.forEach(f=>{if(f.a2&&!cen.has(f.a2)){let c=d3.geoCentroid(f); if(f.a2==='US')c=[-98,39]; if(f.a2==='FR')c=[2.5,46.5]; if(f.a2==='NO')c=[9,61]; if(f.a2==='RU')c=[60,57]; if(f.a2==='CA')c=[-100,56]; cen.set(f.a2,c)}});
  Object.entries(SMALL).forEach(([k,v])=>{if(!cen.has(k))cen.set(k,v)});
  const max=data.countries[0]?data.countries[0].n:1;

  function frame(box){
    box.innerHTML='';
    const w=box.clientWidth, h=Math.round(w*0.52);
    const proj=d3.geoNaturalEarth1().fitExtent([[4,4],[w-4,h-4]],{type:'Sphere'});
    const path=d3.geoPath(proj);
    const svg=d3.select(box).append('svg').attr('viewBox',`0 0 ${w} ${h}`).attr('width','100%');
    return {w,h,proj,path,svg};
  }

  /* Map 1: arcs from Gazipur */
  function drawArcs(){
    const {w,h,proj,path,svg}=frame(box1);
    const col=d3.scaleSequentialLog(d3.interpolate('#dfe9f5','#6c4fd1')).domain([1,max]);
    svg.append('path').datum({type:'Sphere'}).attr('d',path).attr('fill','#f7f9fc');
    const C=svg.append('g').selectAll('path').data(land).join('path').attr('d',path)
      .attr('fill',f=>byA2.has(f.a2)?col(byA2.get(f.a2).n):'#e9edf2').attr('stroke','#fff').attr('stroke-width',.4)
      .on('mousemove',(e,f)=>{const c=byA2.get(f.a2);showTip(c?`<b>${c.name}</b><br>${fmt(c.n)} citing paper${c.n>1?'s':''}`:`<b>${f.properties.name}</b><br>No citing papers yet`,e);hl(f.a2)})
      .on('mouseleave',()=>{hideTip();hl(null)});
    const top=data.countries.filter(c=>c.k!=='BD'&&cen.has(c.k)).slice(0,60);
    const H=proj(HOME);
    const arcs=svg.append('g').attr('fill','none').selectAll('path').data(top).join('path')
      .attr('d',c=>{const p=proj(cen.get(c.k)); const dx=p[0]-H[0], dy=p[1]-H[1], dist=Math.hypot(dx,dy); const mx=(H[0]+p[0])/2, my=(H[1]+p[1])/2-dist*.28; return `M${H[0]},${H[1]} Q${mx},${my} ${p[0]},${p[1]}`})
      .attr('stroke','#7b5cf0').attr('stroke-opacity',c=>.25+.6*Math.log(c.n)/Math.log(max)).attr('stroke-width',c=>.6+2.2*Math.log(c.n)/Math.log(max))
      .attr('stroke-linecap','round');
    arcs.each(function(c,i){const L=this.getTotalLength(); d3.select(this).attr('stroke-dasharray',`${L} ${L}`).attr('stroke-dashoffset',L)
      .transition().delay(300+i*45).duration(1400).ease(d3.easeCubicOut).attr('stroke-dashoffset',0)});
    // travelling pulses
    const pulses=svg.append('g').selectAll('circle').data(top.slice(0,25)).join('circle').attr('r',2.2).attr('fill','#f2b84b');
    const nodes=arcs.nodes().slice(0,25);
    const dots=svg.append('g').selectAll('circle').data(top).join('circle')
      .attr('transform',c=>`translate(${proj(cen.get(c.k))})`).attr('r',0).attr('fill','#6c4fd1').attr('stroke','#fff').attr('stroke-width',1)
      .on('mousemove',(e,c)=>{showTip(`<b>${c.name}</b><br>${fmt(c.n)} citing paper${c.n>1?'s':''}`,e);hl(c.k)}).on('mouseleave',()=>{hideTip();hl(null)})
      .transition().delay((c,i)=>900+i*45).duration(500).attr('r',c=>2.5+3.5*Math.log(c.n)/Math.log(max));
    svg.append('circle').attr('cx',H[0]).attr('cy',H[1]).attr('r',5).attr('fill','#f2b84b').attr('stroke','#fff').attr('stroke-width',1.5);
    const ring=svg.append('circle').attr('cx',H[0]).attr('cy',H[1]).attr('fill','none').attr('stroke','#f2b84b');
    (function ripple(){ring.attr('r',5).attr('stroke-opacity',.9).transition().duration(1800).attr('r',22).attr('stroke-opacity',0).on('end',ripple)})();
    svg.append('text').attr('x',H[0]+8).attr('y',H[1]+16).text('Gazipur').style('font-size','10px').style('font-weight',600).style('fill','#0b2a4f');
    let t0=performance.now(), alive=true;
    function step(t){ if(!alive||!document.body.contains(box1)) return;
      pulses.each(function(c,i){const p=nodes[i]; if(!p) return; const L=p.getTotalLength(); const f=((t-t0)/2600+i*.137)%1; const q=p.getPointAtLength(L*f); this.setAttribute('cx',q.x); this.setAttribute('cy',q.y); this.setAttribute('opacity',f<.08||f>.92?0:.9)});
      requestAnimationFrame(step);}
    if(!matchMedia('(prefers-reduced-motion: reduce)').matches) setTimeout(()=>requestAnimationFrame(step),2200);
    function hl(k){arcs.attr('stroke',c=>k&&c.k===k?'#f2b84b':'#7b5cf0').attr('stroke-opacity',c=>k?(c.k===k?1:.08):.25+.6*Math.log(c.n)/Math.log(max));
      C.attr('stroke',f=>k&&f.a2===k?'#0b2a4f':'#fff').attr('stroke-width',f=>k&&f.a2===k?1.2:.4)}
    return ()=>{alive=false};
  }

  /* Map 2: bubbles by country */
  function drawBubbles(){
    const {w,h,proj,path,svg}=frame(box2);
    svg.append('path').datum({type:'Sphere'}).attr('d',path).attr('fill','#f2f7fb');
    svg.append('g').selectAll('path').data(land).join('path').attr('d',path).attr('fill',f=>byA2.has(f.a2)?'#cdeedd':'#e6ebf0').attr('stroke','#fff').attr('stroke-width',.4);
    const r=d3.scaleSqrt().domain([1,max]).range([3,Math.max(14,w/38)]);
    const items=data.countries.filter(c=>cen.has(c.k)).sort((a,b)=>b.n-a.n);
    const g=svg.append('g').selectAll('g').data(items).join('g').attr('transform',c=>`translate(${proj(cen.get(c.k))})`).style('cursor','pointer');
    g.append('circle').attr('r',0).attr('fill','#2f7fc9').attr('fill-opacity',.85).attr('stroke','#fff').attr('stroke-width',1)
      .transition().delay((c,i)=>200+i*12).duration(700).ease(d3.easeBackOut).attr('r',c=>r(c.n));
    g.filter(c=>r(c.n)>=9).append('text').text(c=>c.n>=1000?(c.n/1000).toFixed(1)+'k':c.n).attr('text-anchor','middle').attr('dy','.35em')
      .style('fill','#fff').style('font-size',c=>Math.min(11,r(c.n)*.75)+'px').style('font-weight',700).style('pointer-events','none').style('opacity',0)
      .transition().delay(900).duration(400).style('opacity',1);
    g.on('mousemove',function(e,c){d3.select(this).select('circle').attr('fill','#f2b84b');showTip(`<b>${c.name}</b><br>${fmt(c.n)} citing paper${c.n>1?'s':''}<br>${(c.n/data.citing*100).toFixed(1)}% of all citing papers`,e)})
     .on('mouseleave',function(){d3.select(this).select('circle').attr('fill','#2f7fc9');hideTip()});
    // top-10 list
    const list=document.getElementById('b-list'); if(list){
      list.innerHTML=data.countries.slice(0,10).map(c=>`<div class="tc"><span>${c.name}</span><i><b style="width:${(c.n/max*100).toFixed(1)}%"></b></i><em>${fmt(c.n)}</em></div>`).join('');}
  }

  let stopArcs=null, lastW=0;
  function drawAll(){ if(stopArcs) stopArcs(); lastW=box1.clientWidth; stopArcs=drawArcs(); drawBubbles(); }
  let started=false;
  new IntersectionObserver(es=>{if(es[0].isIntersecting&&!started){started=true;drawAll()}},{threshold:.15}).observe(box1);
  let rt; addEventListener('resize',()=>{clearTimeout(rt);rt=setTimeout(()=>{if(started&&Math.abs(box1.clientWidth-lastW)>30)drawAll()},300)});
})();
