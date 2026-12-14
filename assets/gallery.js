(async function(){
  const G=await fetch('data/gallery.json').then(r=>r.json());
  const box=document.querySelector('.gal'),fil=document.querySelector('.gfil'),lb=document.querySelector('.lb');
  const cats=['All',...new Set(G.map(g=>g.cat))]; let cur='All',shown=[],idx=0;
  fil.innerHTML=cats.map(c=>`<button class="${c==='All'?'on':''}">${c}</button>`).join('');
  fil.onclick=e=>{if(e.target.tagName!=='BUTTON')return;cur=e.target.textContent;[...fil.children].forEach(b=>b.classList.toggle('on',b===e.target));draw()};
  function draw(){shown=G.filter(g=>cur==='All'||g.cat===cur);
    box.innerHTML=shown.map((g,i)=>`<figure class="rv" data-i="${i}"><img src="${g.src}" alt="${g.cap}" loading="lazy"><figcaption>${g.cap}</figcaption></figure>`).join('');
    observeReveal(box)}
  draw();
  box.onclick=e=>{const f=e.target.closest('figure');if(f){idx=+f.dataset.i;open()}};
  function open(){const g=shown[idx];lb.querySelector('img').src=g.src;lb.querySelector('p').textContent=g.cap;lb.classList.add('open')}
  lb.querySelector('.x').onclick=()=>lb.classList.remove('open');
  lb.querySelector('.pv').onclick=()=>{idx=(idx-1+shown.length)%shown.length;open()};
  lb.querySelector('.nx').onclick=()=>{idx=(idx+1)%shown.length;open()};
  lb.onclick=e=>{if(e.target===lb)lb.classList.remove('open')};
  addEventListener('keydown',e=>{if(!lb.classList.contains('open'))return;if(e.key==='Escape')lb.classList.remove('open');if(e.key==='ArrowLeft')lb.querySelector('.pv').click();if(e.key==='ArrowRight')lb.querySelector('.nx').click()});
})();
