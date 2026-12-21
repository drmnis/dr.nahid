/* Publication analytics: charts, collaboration network, filterable list */
(async function(){
  const [P,TH]=await Promise.all([fetch('data/pubs.json').then(r=>r.json()),fetch('data/themes.json').then(r=>r.json())]);
  const ME='Islam, M.N.', JR=P.filter(p=>p.ty==='article'||p.ty==='review'), SCI=P.filter(p=>['article','review','chapter'].includes(p.ty));
  const thName=Object.fromEntries(TH.map(t=>[t[0],t[1]]));
  const TYPES=[['article','Research article','#1e5aa8'],['review','Review','#2ec4b6'],['chapter','Book chapter','#f2b84b'],['thesis','Thesis','#9b7fd1'],['popular','Popular science','#b9c6d6']];
  const tyCol=Object.fromEntries(TYPES.map(t=>[t[0],t[2]])), tyName=Object.fromEntries(TYPES.map(t=>[t[0],t[1]]));
  const S={q:'',ty:'',qr:'',ro:'',year:null,journal:null,theme:null,author:null,sort:'y'};
  const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const go=()=>{render();document.getElementById('list').scrollIntoView({behavior:'smooth'})};

  /* key stats */
  const co=new Map(); SCI.forEach(p=>p.au.forEach(a=>{if(a!==ME)co.set(a,(co.get(a)||0)+1)}));
  const ifs=JR.filter(p=>p.f).map(p=>p.f), yrs=d3.extent(P,p=>p.y);
  document.getElementById('kstat').innerHTML=[
    [JR.length,'Journal articles and reviews'],[JR.filter(p=>p.q==='Q1').length,'In Q1 journals'],[co.size,'Distinct co-authors'],
    [d3.mean(ifs).toFixed(2),'Mean impact factor (2025 JIF)']].map(([v,l])=>`<div><b data-count="${v}">0</b><span>${l}</span></div>`).join('');
  observeReveal(document.getElementById('kstat'));

  const W=el=>Math.max(300,document.getElementById(el).clientWidth);

  /* 1. year stacked bars */
  (function(){
    const el='c-year', w=W(el), h=260, m={t:10,r:10,b:28,l:30};
    const years=d3.range(yrs[0],yrs[1]+1), keys=TYPES.map(t=>t[0]);
    const rows=years.map(y=>{const o={y};keys.forEach(k=>o[k]=P.filter(p=>p.y===y&&p.ty===k).length);return o});
    const st=d3.stack().keys(keys)(rows);
    const x=d3.scaleBand().domain(years).range([m.l,w-m.r]).padding(.22), y=d3.scaleLinear().domain([0,d3.max(rows,r=>keys.reduce((s,k)=>s+r[k],0))]).nice().range([h-m.b,m.t]);
    const svg=d3.select('#'+el).append('svg').attr('viewBox',`0 0 ${w} ${h}`);
    svg.append('g').attr('class','axis').attr('transform',`translate(0,${h-m.b})`).call(d3.axisBottom(x).tickValues(years.filter(v=>w>600||v%2===0)).tickSizeOuter(0));
    svg.append('g').attr('class','axis').attr('transform',`translate(${m.l},0)`).call(d3.axisLeft(y).ticks(5));
    svg.append('g').selectAll('g').data(st).join('g').attr('fill',d=>tyCol[d.key]).attr('class','yr').selectAll('rect').data(d=>d.map(v=>(v.key=d.key,v))).join('rect')
      .attr('x',d=>x(d.data.y)).attr('width',x.bandwidth()).attr('y',h-m.b).attr('height',0).attr('rx',2)
      .on('mousemove',(e,d)=>showTip(`<b>${d.data.y}</b><br>${keys.filter(k=>d.data[k]).map(k=>tyName[k]+': '+d.data[k]).join('<br>')}`,e)).on('mouseleave',hideTip)
      .on('click',(e,d)=>{S.year=d.data.y;go()})
      .transition().duration(1200).delay((d,i)=>i*40).attr('y',d=>y(d[1])).attr('height',d=>y(d[0])-y(d[1]));
    document.getElementById('l-year').innerHTML=TYPES.map(t=>`<span><i style="background:${t[2]}"></i>${t[1]}</span>`).join('');
  })();

  /* 2. quartile donut */
  (function(){
    const el='c-q', w=Math.min(W(el),320), h=230, r=Math.min(w,h)/2-6;
    const qs=[['Q1','#16794a'],['Q2','#1e5aa8'],['Q3','#f2b84b'],['Q4','#e76f51'],['Not ranked','#cfd8e3']];
    const data=qs.map(([k,c])=>({k,c,v:JR.filter(p=>(p.q||'Not ranked')===k).length})).filter(d=>d.v);
    const svg=d3.select('#'+el).append('svg').attr('viewBox',`0 0 ${w} ${h}`), g=svg.append('g').attr('transform',`translate(${w/2},${h/2})`);
    const arc=d3.arc().innerRadius(r*.62).outerRadius(r).cornerRadius(4).padAngle(.02);
    g.selectAll('path').data(d3.pie().value(d=>d.v).sort(null)(data)).join('path').attr('fill',d=>d.data.c).style('cursor','pointer')
      .on('mousemove',(e,d)=>showTip(`<b>${d.data.k}</b>: ${d.data.v} papers (${Math.round(d.data.v/JR.length*100)}%)`,e)).on('mouseleave',hideTip)
      .on('click',(e,d)=>{if(d.data.k[0]==='Q'){S.qr=d.data.k;document.getElementById('fq').value=d.data.k;go()}})
      .transition().duration(1300).attrTween('d',d=>{const i=d3.interpolate({startAngle:0,endAngle:0},d);return t=>arc(i(t))});
    const q1=data.find(d=>d.k==='Q1');
    g.append('text').attr('text-anchor','middle').attr('dy','-.1em').style('font','600 30px Fraunces,serif').style('fill','#0b2a4f').text(Math.round(q1.v/JR.length*100)+'%');
    g.append('text').attr('text-anchor','middle').attr('dy','1.5em').text('in Q1 journals');
    document.getElementById('l-q').innerHTML=data.map(d=>`<span><i style="background:${d.c}"></i>${d.k} (${d.v})</span>`).join('');
  })();

  /* horizontal bar helper */
  function hbars(el,data,color,onclick,labelW){
    const w=W(el), bh=22, h=data.length*bh+10, m={l:labelW||190,r:36};
    const x=d3.scaleLinear().domain([0,d3.max(data,d=>d.v)]).range([0,w-m.l-m.r]);
    const svg=d3.select('#'+el).append('svg').attr('viewBox',`0 0 ${w} ${h}`).attr('class','bar-h');
    const g=svg.selectAll('g').data(data).join('g').attr('transform',(d,i)=>`translate(0,${i*bh+4})`).style('cursor','pointer').on('click',(e,d)=>onclick(d))
      .on('mousemove',(e,d)=>showTip(`<b>${esc(d.label)}</b><br>${d.v} publications`,e)).on('mouseleave',hideTip);
    g.append('text').attr('x',m.l-8).attr('y',bh/2+1).attr('text-anchor','end').text(d=>d.label.length>(labelW?44:30)?d.label.slice(0,labelW?42:28)+'…':d.label);
    g.append('rect').attr('x',m.l).attr('y',3).attr('height',bh-8).attr('rx',4).attr('fill',(d,i)=>typeof color==='function'?color(d,i):color).attr('width',0)
      .transition().duration(1100).delay((d,i)=>i*50).attr('width',d=>x(d.v));
    g.append('text').attr('y',bh/2+1).attr('x',m.l+4).style('font-weight',600).text(d=>d.v).transition().duration(1100).delay((d,i)=>i*50).attr('x',d=>m.l+x(d.v)+5);
  }
  /* 3. themes */
  const thData=TH.map(t=>({k:t[0],label:t[1],v:SCI.filter(p=>p.th.includes(t[0])).length})).filter(d=>d.v).sort((a,b)=>b.v-a.v);
  const thCol=d3.scaleLinear().domain([0,thData.length-1]).range(['#1e5aa8','#2ec4b6']);
  hbars('c-theme',thData,(d,i)=>thCol(i),d=>{S.theme=d.k;go()});
  /* 4. theme evolution heatmap */
  (function(){
    const el='c-heat', w=W(el), per=[[2013,2016],[2017,2019],[2020,2022],[2023,2024],[2025,2026]], m={l:190,t:24};
    const cw=(w-m.l)/per.length, ch=22, h=m.t+thData.length*ch+4;
    const svg=d3.select('#'+el).append('svg').attr('viewBox',`0 0 ${w} ${h}`);
    const val=(k,p)=>SCI.filter(x=>x.th.includes(k)&&x.y>=p[0]&&x.y<=p[1]).length;
    const mx=d3.max(thData,t=>d3.max(per,p=>val(t.k,p)));
    const col=d3.scaleSequential(d3.interpolate('#eef4fb','#0b2a4f')).domain([0,mx]);
    svg.selectAll('text.ph').data(per).join('text').attr('x',(d,i)=>m.l+i*cw+cw/2).attr('y',14).attr('text-anchor','middle').text(d=>d[0]+'–'+String(d[1]).slice(2));
    thData.forEach((t,r)=>{
      svg.append('text').attr('x',m.l-8).attr('y',m.t+r*ch+ch/2+4).attr('text-anchor','end').text(t.label.length>30?t.label.slice(0,28)+'…':t.label);
      per.forEach((p,c)=>{const v=val(t.k,p);
        svg.append('rect').attr('x',m.l+c*cw+2).attr('y',m.t+r*ch+2).attr('width',cw-4).attr('height',ch-4).attr('rx',4).attr('fill','#eef4fb').style('cursor','pointer')
          .on('mousemove',e=>showTip(`<b>${t.label}</b><br>${p[0]}–${p[1]}: ${v} publications`,e)).on('mouseleave',hideTip).on('click',()=>{S.theme=t.k;go()})
          .transition().duration(900).delay((r*5+c)*25).attr('fill',col(v));
        if(v) svg.append('text').attr('x',m.l+c*cw+cw/2).attr('y',m.t+r*ch+ch/2+4).attr('text-anchor','middle').style('pointer-events','none').style('fill',v>mx*.5?'#fff':'#0b2a4f').style('font-weight',600).text(v);
      });
    });
  })();
  /* 5. journals */
  const jc=d3.rollups(JR,v=>v.length,p=>p.j).sort((a,b)=>b[1]-a[1]).slice(0,12).map(([label,v])=>({label,v}));
  hbars('c-jour',jc,'#1e5aa8',d=>{S.journal=d.label;go()},260);
  /* 6. roles */
  const isFirst=p=>p.ro.includes('first')||p.ro.includes('joint'), isCorr=p=>p.ro.includes('corr');
  hbars('c-role',[{k:'first',label:'First or joint first',v:JR.filter(isFirst).length},{k:'corr',label:'Corresponding author',v:JR.filter(isCorr).length},
    {k:'lead',label:'Lead role (either)',v:JR.filter(p=>isFirst(p)||isCorr(p)).length},{k:'co',label:'Co-author',v:JR.filter(p=>!isFirst(p)&&!isCorr(p)).length}],
    (d,i)=>['#2ec4b6','#1e5aa8','#0b2a4f','#9fb3c8'][i],d=>{if(d.k==='first'||d.k==='corr'){S.ro=d.k;document.getElementById('fro').value=d.k;go()}},150);
  /* 7. IF histogram */
  (function(){
    const el='c-if', w=W(el), h=150, m={t:8,r:8,b:26,l:26};
    const bins=d3.bin().domain([0,Math.ceil(d3.max(ifs))]).thresholds(d3.range(0,Math.ceil(d3.max(ifs))+1,1))(ifs);
    const x=d3.scaleLinear().domain([bins[0].x0,bins[bins.length-1].x1]).range([m.l,w-m.r]), y=d3.scaleLinear().domain([0,d3.max(bins,b=>b.length)]).nice().range([h-m.b,m.t]);
    const svg=d3.select('#'+el).append('svg').attr('viewBox',`0 0 ${w} ${h}`);
    svg.append('g').attr('class','axis').attr('transform',`translate(0,${h-m.b})`).call(d3.axisBottom(x).ticks(Math.min(12,bins.length)));
    svg.append('g').attr('class','axis').attr('transform',`translate(${m.l},0)`).call(d3.axisLeft(y).ticks(4));
    svg.selectAll('rect').data(bins).join('rect').attr('x',b=>x(b.x0)+1).attr('width',b=>Math.max(0,x(b.x1)-x(b.x0)-2)).attr('y',h-m.b).attr('height',0).attr('rx',2).attr('fill','#5b3fb5')
      .on('mousemove',(e,b)=>showTip(`IF ${b.x0}–${b.x1}: ${b.length} papers`,e)).on('mouseleave',hideTip)
      .transition().duration(1000).delay((d,i)=>i*50).attr('y',b=>y(b.length)).attr('height',b=>h-m.b-y(b.length));
  })();

  /* 8. collaboration network: laid out once, scaled to fit its box, no wheel zoom; dragged circles spring back */
  (function(){
    const box=document.getElementById('net'); let curMin=1, lastW=0;
    function build(min){
      curMin=min; box.innerHTML='';
      const w=box.clientWidth, h=box.clientHeight, pad=34; lastW=w;
      const cnt=new Map([[ME,SCI.length]]); co.forEach((v,k)=>cnt.set(k,v));
      const keep=new Set([ME,...[...co].filter(([k,v])=>v>=min).map(d=>d[0])]);
      const em=new Map(); SCI.forEach(p=>{const a=p.au.filter(x=>keep.has(x));for(let i=0;i<a.length;i++)for(let j=i+1;j<a.length;j++){const k=[a[i],a[j]].sort().join('|');em.set(k,(em.get(k)||0)+1)}});
      const nodes=[...keep].map(id=>({id,n:cnt.get(id)})), links=[...em].map(([k,v])=>{const [s,t]=k.split('|');return{source:s,target:t,v}});
      document.getElementById('netinfo').textContent=`${nodes.length-1} collaborators · ${links.length} links`;
      const r=d=>d.id===ME?24:4+Math.sqrt(d.n)*3.4;
      // settle the layout off-screen, then fit it to the box
      const sim=d3.forceSimulation(nodes)
        .force('link',d3.forceLink(links).id(d=>d.id).distance(l=>l.source.id===ME||l.target.id===ME?Math.min(w,h)*.32:55).strength(l=>l.source.id===ME||l.target.id===ME?.08:.4))
        .force('charge',d3.forceManyBody().strength(d=>d.id===ME?-600:-95))
        .force('collide',d3.forceCollide().radius(d=>r(d)+3))
        .force('x',d3.forceX(0).strength(.03)).force('y',d3.forceY(0).strength(.05*w/h)).stop();
      nodes.find(d=>d.id===ME).fx=0; nodes.find(d=>d.id===ME).fy=0;
      for(let i=0;i<400;i++) sim.tick();
      const x0=d3.min(nodes,d=>d.x-r(d)), x1=d3.max(nodes,d=>d.x+r(d)), y0=d3.min(nodes,d=>d.y-r(d)-14), y1=d3.max(nodes,d=>d.y+r(d));
      const k=Math.min((w-2*pad)/(x1-x0),(h-2*pad)/(y1-y0));
      const ox=(w-(x1-x0)*k)/2-x0*k, oy=(h-(y1-y0)*k)/2-y0*k;
      nodes.forEach(d=>{d.hx=d.x*k+ox; d.hy=d.y*k+oy; d.x=d.hx; d.y=d.hy; d.fx=null; d.fy=null; d.vx=0; d.vy=0});
      const svg=d3.select(box).append('svg').attr('viewBox',`0 0 ${w} ${h}`).attr('preserveAspectRatio','xMidYMid meet');
      const L=svg.append('g').selectAll('line').data(links).join('line').attr('stroke','rgba(140,190,240,.28)').attr('stroke-width',d=>Math.min(4,.6+d.v*.6));
      const N=svg.append('g').selectAll('g').data(nodes).join('g').style('cursor','grab');
      N.append('circle').attr('r',0).attr('fill',d=>d.id===ME?'#f2b84b':d.n>=3?'#2ec4b6':'#4a90d9').attr('stroke','rgba(255,255,255,.7)').attr('stroke-width',d=>d.id===ME?3:1)
        .transition().duration(900).delay((d,i)=>i*5).attr('r',r);
      N.append('text').text(d=>d.id===ME?'Dr. Islam':d.id).attr('dy',d=>-r(d)-4).attr('text-anchor','middle').style('fill','#fff').style('font-size',d=>d.id===ME?'13px':'10px')
        .style('opacity',d=>d.id===ME||d.n>=3?1:0).style('pointer-events','none');
      const draw=()=>{L.attr('x1',d=>d.source.x).attr('y1',d=>d.source.y).attr('x2',d=>d.target.x).attr('y2',d=>d.target.y);N.attr('transform',d=>`translate(${d.x},${d.y})`)};
      draw();
      const nb=new Map(nodes.map(d=>[d.id,new Set([d.id])])); links.forEach(l=>{nb.get(l.source.id).add(l.target.id);nb.get(l.target.id).add(l.source.id)});
      const reset=()=>{N.style('opacity',1);N.select('text').style('opacity',d=>d.id===ME||d.n>=3?1:0);L.attr('stroke','rgba(140,190,240,.28)')};
      // live physics only while dragging: links act as springs at their resting length, every circle is tied to its home
      const springs=links.map(l=>({source:l.source,target:l.target,len:Math.hypot(l.source.hx-l.target.hx,l.source.hy-l.target.hy)}));
      const live=d3.forceSimulation(nodes).alphaDecay(0).velocityDecay(.38)
        .force('spring',d3.forceLink(springs).distance(l=>l.len).strength(l=>l.source.id===ME||l.target.id===ME?.06:.35))
        .force('homeX',d3.forceX(d=>d.hx).strength(.035)).force('homeY',d3.forceY(d=>d.hy).strength(.035))
        .on('tick',()=>{nodes.forEach(d=>{d.x=Math.max(10,Math.min(w-10,d.x));d.y=Math.max(10,Math.min(h-10,d.y))});draw()}).stop();
      let dragging=false;
      N.on('mouseenter',(e,d)=>{if(dragging)return;const s=nb.get(d.id);N.style('opacity',x=>s.has(x.id)?1:.15);N.select('text').style('opacity',x=>s.has(x.id)?1:0);
          L.attr('stroke',l=>(l.source.id===d.id||l.target.id===d.id)?'rgba(242,184,75,.9)':'rgba(140,190,240,.06)');})
       .on('mousemove',(e,d)=>{if(!dragging)showTip(d.id===ME?`<b>Dr. Md. Nahidul Islam</b><br>${SCI.length} publications`:`<b>${esc(d.id)}</b><br>${d.n} joint publication${d.n>1?'s':''}<br><i>Click to list them</i>`,e)})
       .on('mouseleave',()=>{hideTip();if(!dragging)reset()})
       .on('click',(e,d)=>{if(e.defaultPrevented)return;if(d.id!==ME){S.author=d.id;go()}})
       .call(d3.drag()
         .on('start',function(e,d){dragging=true;hideTip();d3.select(this).style('cursor','grabbing');svg.interrupt('home');
            d.fx=d.x;d.fy=d.y;live.alpha(1).restart();})
         .on('drag',(e,d)=>{d.fx=Math.max(10,Math.min(w-10,e.x));d.fy=Math.max(10,Math.min(h-10,e.y));})
         .on('end',function(e,d){dragging=false;d3.select(this).style('cursor','grab');live.stop();d.fx=null;d.fy=null;
            const from=nodes.map(n=>[n.x,n.y]);
            svg.transition('home').duration(800).ease(d3.easeCubicOut)
              .tween('home',()=>t=>{nodes.forEach((n,i)=>{n.x=from[i][0]+(n.hx-from[i][0])*t;n.y=from[i][1]+(n.hy-from[i][1])*t;n.vx=0;n.vy=0});draw()})
              .on('end',reset);}));
    }
    let started=false;
    new IntersectionObserver(es=>{if(es[0].isIntersecting&&!started){started=true;build(1)}},{threshold:.1}).observe(box);
    const sl=document.getElementById('netmin'); sl.oninput=()=>{document.getElementById('netminv').textContent=sl.value;build(+sl.value)};
    document.getElementById('netq').oninput=e=>{const q=e.target.value.toLowerCase(), N=d3.select(box).selectAll('svg > g:nth-of-type(2) > g');
      N.style('opacity',d=>!q||d.id.toLowerCase().includes(q)||d.id===ME?1:.12);N.select('text').style('opacity',d=>(q&&d.id.toLowerCase().includes(q))||d.id===ME||(!q&&d.n>=3)?1:0)};
    let rt; addEventListener('resize',()=>{clearTimeout(rt);rt=setTimeout(()=>{if(started&&Math.abs(box.clientWidth-lastW)>40)build(curMin)},300)});
  })();

  /* 9. word cloud */
  (function(){
    const stop=new Set('a an and the of in on for to with by from as at its their using based study effect effects evaluation analysis different during under via into through between new review potential properties quality treatment treatments impact role application applications approach approaches selected some comparative influence assessment toward towards bangladesh various use'.split(' '));
    const f=new Map(); SCI.forEach(p=>p.t.toLowerCase().replace(/[^a-z\s-]/g,' ').split(/\s+/).forEach(w=>{if(w.length>3&&!stop.has(w))f.set(w,(f.get(w)||0)+1)}));
    const top=[...f].sort((a,b)=>b[1]-a[1]).slice(0,60), mx=top[0][1], mn=top[top.length-1][1];
    const sz=d3.scaleSqrt().domain([mn,mx]).range([13,42]), cl=d3.scaleLinear().domain([mn,mx]).range(['#7f9fc2','#0b2a4f']);
    const arr=d3.shuffle(top.slice());
    document.getElementById('cloud').innerHTML=arr.map(([w,c])=>`<span style="font-size:${sz(c)}px;color:${cl(c)}" title="${c} titles">${w}</span>`).join('');
    document.getElementById('cloud').onclick=e=>{if(e.target.tagName==='SPAN'){S.q=e.target.textContent;document.getElementById('q').value=S.q;go()}};
  })();

  /* list */
  const L=document.getElementById('plist');
  ['q','fty','fq','fro','fsort'].forEach(id=>document.getElementById(id).addEventListener('input',e=>{const v=e.target.value;({q:()=>S.q=v,fty:()=>S.ty=v,fq:()=>S.qr=v,fro:()=>S.ro=v,fsort:()=>S.sort=v})[id]();render()}));
  function match(p){
    if(S.ty&&p.ty!==S.ty)return false; if(S.qr&&p.q!==S.qr)return false;
    if(S.ro==='first'&&!isFirst(p))return false; if(S.ro==='corr'&&!isCorr(p))return false;
    if(S.year&&p.y!==S.year)return false; if(S.journal&&p.j!==S.journal)return false; if(S.theme&&!p.th.includes(S.theme))return false;
    if(S.author&&!p.au.includes(S.author))return false;
    if(S.q){const q=S.q.toLowerCase();if(!(p.t+' '+p.j+' '+p.au.join(' ')+' '+p.m).toLowerCase().includes(q))return false}
    return true;
  }
  function render(){
    let r=P.filter(match);
    r.sort(S.sort==='f'?(a,b)=>(b.f||0)-(a.f||0):S.sort==='yo'?(a,b)=>a.y-b.y:(a,b)=>b.y-a.y);
    document.getElementById('cnt').textContent=`Showing ${r.length} of ${P.length}`;
    const chips=[['year','Year'],['journal','Journal'],['theme','Theme'],['author','Co-author']].filter(([k])=>S[k]).map(([k,l])=>`<span class="chipf" data-k="${k}">${l}: ${esc(k==='theme'?thName[S[k]]:S[k])} ✕</span>`);
    document.getElementById('chips').innerHTML=chips.join(' ');
    L.innerHTML=r.map(p=>{
      const au=p.au.length?p.au.map(a=>a===ME?`<b>${a}</b>`:esc(a)).join(', '):'';
      const link=p.doi?`https://doi.org/${p.doi}`:null;
      return `<div class="card pi"><div class="yr">${p.y}</div><div><h4>${link?`<a href="${link}" target="_blank" rel="noopener">${esc(p.t)}</a>`:esc(p.t)}</h4>
      ${au?`<div class="au">${au}</div>`:''}<div class="jm">${esc(p.m||p.j)}</div>
      <div><span class="tag ty" style="border-left:3px solid ${tyCol[p.ty]}">${tyName[p.ty]}</span>${p.q?`<span class="tag ${p.q.toLowerCase()}">${p.q}</span>`:''}${p.f?`<span class="tag if">IF ${p.f}</span>`:''}${isFirst(p)?'<span class="tag role">First author</span>':''}${isCorr(p)?'<span class="tag role">Corresponding</span>':''}${p.th.map(t=>`<span class="tag ty" style="opacity:.75">${thName[t]}</span>`).join('')}</div></div></div>`}).join('')||'<p class="count">No publications match these filters.</p>';
  }
  document.getElementById('chips').onclick=e=>{const c=e.target.closest('.chipf');if(c){S[c.dataset.k]=null;render()}};
  const hm=location.hash.match(/theme=(\w+)/); if(hm&&thName[hm[1]]){S.theme=hm[1];render();setTimeout(()=>document.getElementById('list').scrollIntoView(),400)} else render();
})();
