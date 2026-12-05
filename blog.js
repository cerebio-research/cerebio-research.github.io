'use strict';
(() => {
  document.body.classList.add('has-blog-js');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const tx = en => en;
  const chartStyle = getComputedStyle(document.body);
  const chartColors = {
    rsi: chartStyle.getPropertyValue('--chart-rsi').trim(),
    baseline: chartStyle.getPropertyValue('--chart-baseline').trim(),
    ink: chartStyle.getPropertyValue('--article-muted').trim(),
    grid: chartStyle.getPropertyValue('--chart-grid').trim()
  };
  const article = document.getElementById('article');
  const progress = document.getElementById('reading-progress');
  const headings = [...document.querySelectorAll('#figure-checkpoints,.article-section')];
  const navLinks = [...document.querySelectorAll('.blog-toc nav a,.mobile-contents nav a')];
  let scrollFrame = 0;
  function updateReading(){
    scrollFrame=0;
    const start=article.getBoundingClientRect().top+scrollY-100;
    const end=article.offsetHeight-innerHeight+100;
    const value=Math.max(0,Math.min(1,(scrollY-start)/Math.max(1,end)));
    progress.style.transform=`scaleX(${value})`;
    let current='';
    for(const section of headings){if(section.getBoundingClientRect().top<=180)current=section.id;}
    navLinks.forEach(a=>{if(a.hash==='#'+current)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current');});
  }
  function scheduleReading(){if(!scrollFrame)scrollFrame=requestAnimationFrame(updateReading);}
  addEventListener('scroll',scheduleReading,{passive:true});
  addEventListener('resize',scheduleReading);
  document.querySelectorAll('.mobile-contents a').forEach(a=>a.addEventListener('click',()=>{document.querySelector('.mobile-contents').open=false;}));

  // Keep benchmark data and selection logic shared; normalize the article labels.
  const sharedRenderBenchmark = renderBenchmark;
  renderBenchmark = function(){
    sharedRenderBenchmark();
    document.querySelectorAll('.bar-row').forEach(row=>{
      const label=row.querySelector('.bar-label');
      label.textContent=label.textContent.replace('CereFold-pro','CereFold-Pro');
    });
  };
  renderBenchmark();

  // Reuse the verified data and shared controls, sizing the chart to the article column.
  function renderArticleScaling(){
    const svg=document.getElementById('scaling-chart');
    const series=data.scaling[scale];
    const W=Math.max(260,Math.round(svg.parentElement.getBoundingClientRect().width));
    const H=W<500?280:340,L=43,R=24,T=32,B=49;
    const ymax=scale==='ranked_high'?60:scale==='oracle_high'?80:100;
    const x=k=>L+Math.log10(k)/3*(W-L-R),y=v=>H-B-v/ymax*(H-T-B);
    svg.replaceChildren();svg.setAttribute('viewBox',`0 0 ${W} ${H}`);
    svg.append(svgEl('title',{},tx('Success across sampling budgets','不同采样预算下的成功率')));
    svg.append(svgEl('desc',{},tx('Mean success with minimum–maximum shading across ten seed orderings. Use the budget slider for precise values.','成功率均值及十次 seed 排列的最小–最大阴影范围。使用预算滑块查看精确值。')));
    for(let v=0;v<=ymax;v+=20){
      svg.append(svgEl('line',{x1:L,x2:W-R,y1:y(v),y2:y(v),stroke:chartColors.grid,'stroke-width':1}));
      svg.append(svgEl('text',{x:L-10,y:y(v)+4,fill:chartColors.ink,'font-size':12,'text-anchor':'end'},v+'%'));
    }
    const ticks=W<550?[1,10,100,1000]:[1,5,20,100,500,1000];
    ticks.forEach(k=>svg.append(svgEl('text',{x:x(k),y:H-B+23,fill:chartColors.ink,'font-size':12,'text-anchor':'middle'},k.toLocaleString('en'))));
    svg.append(svgEl('text',{x:L,y:14,fill:chartColors.ink,'font-size':12},scale==='oracle_high'?'Oracle coverage (%)':'Ranked success (%)'));
    svg.append(svgEl('text',{x:W-R,y:H-2,fill:chartColors.ink,'font-size':12,'text-anchor':'end'},'Seeds (log scale)'));
    ['baseline','rsi'].forEach(model=>{
      const s=series[model],color=chartColors[model];
      const pts=arr=>arr.map(r=>`${x(r[0]).toFixed(2)},${y(r[1]).toFixed(2)}`).join('L');
      const high=s.map(r=>[r[0],r[3]]),low=[...s].reverse().map(r=>[r[0],r[2]]);
      svg.append(svgEl('path',{d:'M'+pts(high)+'L'+pts(low)+'Z',fill:color,'fill-opacity':.13}));
      svg.append(svgEl('path',{d:'M'+pts(s),fill:'none',stroke:color,'stroke-width':2.3,'stroke-linejoin':'round','stroke-dasharray':model==='baseline'?'6 4':'none'}));
    });
    svg.append(svgEl('line',{x1:x(budget),x2:x(budget),y1:T,y2:H-B,stroke:chartColors.baseline,'stroke-opacity':.7,'stroke-dasharray':'3 5'}));
    ['baseline','rsi'].forEach(model=>{
      const row=series[model][budget-1],color=chartColors[model];
      svg.append(svgEl('circle',{cx:x(budget),cy:y(row[1]),r:5,fill:model==='baseline'?'#fff':color,stroke:color,'stroke-width':2}));
      document.getElementById(model==='rsi'?'rsi-value':'baseline-value').textContent=row[1].toFixed(2)+'%';
    });
    document.getElementById('budget-label').textContent=budget.toLocaleString('en');
    const oneSeed=series.rsi[0][1],fullBaseline=series.baseline[999][1];
    document.getElementById('comparison-rsi').innerHTML=oneSeed.toFixed(2)+'<span>%</span>';
    document.getElementById('comparison-baseline').innerHTML=fullBaseline.toFixed(2)+'<span>%</span>';
    document.getElementById('comparison-sign').textContent=oneSeed>fullBaseline?'>':oneSeed<fullBaseline?'<':'=';
    document.getElementById('comparison-metric').textContent={
      ranked_high:'Ranked high-quality success · DockQ ≥ 0.80',
      ranked_medium:'Ranked medium-or-better success · DockQ ≥ 0.49',
      ranked_acceptable:'Ranked acceptable-or-better success · DockQ ≥ 0.23',
      oracle_high:'Oracle high-quality coverage · DockQ ≥ 0.80 · reference-assisted'
    }[scale];
    const range=document.getElementById('budget');
    range.setAttribute('aria-label',tx('Sampling budget in seeds','以 seed 为单位的采样预算'));
    range.setAttribute('aria-valuetext',tx(`${budget} seeds; RSI ${series.rsi[budget-1][1].toFixed(2)}%; baseline ${series.baseline[budget-1][1].toFixed(2)}%`,`${budget} 个 seeds；RSI ${series.rsi[budget-1][1].toFixed(2)}%；基线 ${series.baseline[budget-1][1].toFixed(2)}%`));
  }
  renderScaling=renderArticleScaling;
  renderArticleScaling();
  new ResizeObserver(()=>renderArticleScaling()).observe(document.querySelector('.scaling-chart-wrap'));

  const threshold=document.getElementById('headroom-threshold');
  // Full-budget acceptable oracle endpoints from the report's 171-interface pool.
  // The shared presentation data intentionally includes only the oracle-high curve.
  const acceptableOracle={baseline:96.49123,rsi:91.22807};
  function renderHeadroom(){
    const chart=document.getElementById('headroom-chart');chart.replaceChildren();
    const level=threshold.value;
    const descriptions=[];
    ['baseline','rsi'].forEach(model=>{
      const name=model==='baseline'?'Protenix-v2':'Protenix-v2-RSI';
      const selected=data.scaling['ranked_'+level][model][999][1];
      const oracle=level==='acceptable'?acceptableOracle[model]:data.scaling.oracle_high[model][999][1];
      const values=[selected,oracle-selected,100-oracle];
      const row=document.createElement('div');row.className='distribution-row'+(model==='rsi'?' is-rsi':'');
      const header=document.createElement('div');header.className='distribution-label';
      const label=document.createElement('span');label.textContent=name;
      header.append(label);
      values.forEach((value,index)=>{
        if(value>=8)return;
        const small=document.createElement('span');small.className='distribution-small-note';
        small.textContent=['Selected','Sampled, unselected','No passing candidate'][index]+': '+value.toFixed(1)+'%';
        header.append(small);
      });
      const track=document.createElement('div');track.className='distribution-track';track.setAttribute('aria-hidden','true');
      values.forEach((v,i)=>{const part=document.createElement('span');part.className=['selected','missed','absent'][i];part.style.width=v+'%';part.textContent=v>=8?v.toFixed(1)+'%':'';part.title=['Correct candidate selected','Sampled, but missed by ranking','No passing candidate'][i]+': '+v.toFixed(2)+'%';track.append(part);});
      row.append(header,track);chart.append(row);
      descriptions.push(tx(`${name}: selected ${values[0].toFixed(2)}%, sampled but unselected ${values[1].toFixed(2)}%, no passing candidate ${values[2].toFixed(2)}%.`,`${name}：选中正确候选 ${values[0].toFixed(2)}%，已采样但未选中 ${values[1].toFixed(2)}%，集合中无合格候选 ${values[2].toFixed(2)}%。`));
    });
    chart.setAttribute('aria-label',descriptions.join(' '));
  }
  threshold.addEventListener('change',renderHeadroom);renderHeadroom();

  const structureImages=[...document.querySelectorAll('.structure-pair img')];
  function syncStructureScale(){
    if(!structureImages.every(img=>img.complete&&img.naturalWidth))return;
    const maxWidth=Math.max(...structureImages.map(img=>img.naturalWidth));
    const maxHeight=Math.max(...structureImages.map(img=>img.naturalHeight));
    const fit=Math.min(...structureImages.map(img=>{const box=img.parentElement.getBoundingClientRect();return Math.min(box.width/maxWidth,box.height/maxHeight);}));
    structureImages.forEach(img=>{img.style.width=img.naturalWidth*fit+'px';img.style.height=img.naturalHeight*fit+'px';});
  }
  structureImages.forEach(img=>img.addEventListener('load',syncStructureScale));
  new ResizeObserver(syncStructureScale).observe(document.querySelector('.structure-pair'));
  syncStructureScale();

  // One traversal on first view; component tabs are deliberate reading controls.
  const orbit=document.getElementById('rsi-orbit-path');
  const orbitLength=orbit.getTotalLength();
  const loopFigure=document.getElementById('loop-figure');
  const drops=[...loopFigure.querySelector('.orbit-drops').children];
  const loopTabs=[...document.querySelectorAll('[data-loop-tab]')];
  const loopPanels=[...document.querySelectorAll('.loop-explanation [role=tabpanel]')];
  let elapsed=0,last=null,loopFrame=0,loopVisible=false,started=false,manual=false;
  const loopDuration=6.3;
  function drawLoop(t){
    const fraction=Math.max(0,Math.min(1,t/loopDuration));
    document.getElementById('rsi-orbit-progress').setAttribute('stroke-dasharray',`${fraction} 1`);
    const phase=fraction>=1?3:Math.min(2,Math.floor(fraction*3));
    const labels=['Better data','Better models','Better inference','Validate & retain'];
    document.getElementById('loop-phase').textContent=labels[phase];
    loopFigure.querySelectorAll('[data-loop-node]').forEach((n,i)=>n.classList.toggle('is-active',phase===i));
    drops.forEach((drop,i)=>{
      const f=Math.max(0,fraction-i*.023),point=orbit.getPointAtLength(f*orbitLength),next=orbit.getPointAtLength(Math.min(orbitLength,f*orbitLength+1));
      drop.setAttribute('transform',`translate(${point.x} ${point.y}) rotate(${Math.atan2(next.y-point.y,next.x-point.x)*180/Math.PI})`);
      drop.style.opacity=fraction>=1?'0':String(1-i*.18);
    });
    document.getElementById('loop-title').textContent=tx('The RSI research loop','RSI 研究循环');
    document.getElementById('loop-desc').textContent=tx('Data, models and inference connected by experimental validation.','通过实验验证连接数据、模型与推理。');
    loopFigure.dataset.phase=['data','models','inference','complete'][phase];
  }
  function canAnimate(){return started&&loopVisible&&!manual&&!document.hidden&&!reduced.matches&&elapsed<loopDuration;}
  function tick(now){
    loopFrame=0;if(!canAnimate()){last=null;return;}
    elapsed=Math.min(loopDuration,elapsed+(last===null?0:Math.min(.07,(now-last)/1000)));last=now;drawLoop(elapsed);
    if(canAnimate())loopFrame=requestAnimationFrame(tick);else last=null;
  }
  function scheduleLoop(){
    if(canAnimate()&&!loopFrame){last=null;loopFrame=requestAnimationFrame(tick);}
    if(!canAnimate()&&loopFrame){cancelAnimationFrame(loopFrame);loopFrame=0;last=null;}
  }
  function chooseTab(index){
    loopTabs.forEach((tab,i)=>{tab.setAttribute('aria-selected',String(i===index));tab.tabIndex=i===index?0:-1;loopPanels[i].hidden=i!==index;});
    manual=true;elapsed=(index+.45)/3*loopDuration;drawLoop(elapsed);scheduleLoop();
  }
  loopTabs.forEach((tab,index)=>{
    tab.addEventListener('click',()=>chooseTab(index));
    tab.addEventListener('keydown',event=>{
      let i;if(event.key==='ArrowRight')i=(index+1)%3;if(event.key==='ArrowLeft')i=(index+2)%3;if(event.key==='Home')i=0;if(event.key==='End')i=2;
      if(i!==undefined){event.preventDefault();chooseTab(i);loopTabs[i].focus();}
    });
  });
  document.getElementById('replay-cycle').addEventListener('click',()=>{manual=false;elapsed=reduced.matches?loopDuration:0;started=true;drawLoop(elapsed);scheduleLoop();});
  new IntersectionObserver(entries=>{
    loopVisible=entries[0].isIntersecting;
    if(loopVisible&&!started){started=true;if(reduced.matches)elapsed=loopDuration;drawLoop(elapsed);}
    scheduleLoop();
  },{threshold:.15}).observe(loopFigure);
  document.addEventListener('visibilitychange',scheduleLoop);
  reduced.addEventListener('change',()=>{if(reduced.matches){elapsed=loopDuration;drawLoop(elapsed);}scheduleLoop();});
  drawLoop(reduced.matches?loopDuration:0);

  function updateReadingInfo(){
    const time=document.getElementById('reading-time'),n=time.dataset.minutes;
    time.textContent=tx(`${n} min read`,`约 ${n} 分钟阅读`);
    document.title=tx('CereBio–RSI: a recursive route to better predictions','CereBio–RSI：通过递归研究改进结构预测');
    renderHeadroom();drawLoop(elapsed);scheduleReading();
  }
  updateReadingInfo();updateReading();
})();
