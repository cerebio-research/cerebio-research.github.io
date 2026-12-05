'use strict';
(() => {
  const scroller=document.getElementById('conversation');
  const thread=document.getElementById('chat-thread');
  const tail=document.getElementById('thread-tail');
  const drawer=document.getElementById('research-drawer');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const zh=()=>document.documentElement.lang.startsWith('zh');
  const clamp=n=>Math.max(0,Math.min(1,n));
  const ease=n=>{n=clamp(n);return n*n*(3-2*n);};
  const topics=['models','quality','speed'];
  const copies={
    en:{overviewQuestion:'Who are you, and what can you do?',identity:'I’m CereBio–RSI.',headline:'RSI for every model.',overviewAnswer:'My goal: help every model improve through recursive iteration.',modelsQuestion:'Show me the improvements.',modelsAnswer:'One RSI loop, three different starting models. Here is how the framework connects data, models and inference — alongside the measured gains.',qualityQuestion:'What about prediction quality?',qualityAnswer:'Better models make each seed more valuable. In this sampling panel, one RSI seed already exceeds the baseline’s high-quality success at 1,000 seeds.',speedQuestion:'And how much faster is it?',speedAnswer:'For Protenix-v2, the median paired model-stage speedup is 5.41×. That gives the same GPU more capacity to generate candidates.'},
    zh:{overviewQuestion:'你是谁，你能做什么？',identity:'我是 CereBio–RSI。',headline:'RSI for every model.',overviewAnswer:'我的目标，是通过递归迭代，让每一个模型持续进步。',modelsQuestion:'展示一下具体的提升效果。',modelsAnswer:'同一套 RSI 循环，改善了三个不同起点的模型。数据、模型与推理相互促进，下面是这个过程，以及实测的提升结果。',qualityQuestion:'那预测质量有什么提升？',qualityAnswer:'更好的模型，让每一次采样更有价值。在这组采样评估中，RSI 仅用一个 seed，就超过了基线 1,000 个 seeds 的高质量成功率。',speedQuestion:'推理效率呢，能快多少？',speedAnswer:'对 Protenix-v2，模型阶段的配对加速中位数达到 5.41 倍。同样的 GPU 时间，可以生成更多候选结构。'}
  };
  const states=new Map();
  const asked=new Set(['overview']);
  const plans={overview:{assistantAt:2.05,visualAt:4.95,total:5.1,lines:[['overviewQuestion',.15,1.55],['identity',2.05,.55],['headline',2.7,.8],['overviewAnswer',3.65,1.25]]}};
  topics.forEach(topic=>plans[topic]={assistantAt:1.15,visualAt:2.9,total:topic==='models'?7.55:4.3,lines:[[topic+'Question',.05,.85],[topic+'Answer',1.15,1.55]]});
  let typed=new Map(),latest='overview',active=null,frame=0,last=null,follow=true,lastTrigger=null;
  let anchorOffset=0,scrollDirection=0,observedScroll=0;
  const next=document.getElementById('send-prompt');
  const prompt=document.getElementById('prompt-copy');
  const finish=document.getElementById('finish-reply');
  const jump=document.getElementById('jump-latest');
  const status=document.getElementById('chat-status');
  const orbit=document.getElementById('rsi-orbit-path');
  const orbitLength=orbit.getTotalLength();
  const drops=[...document.querySelector('.orbit-drops').children];
  const panelScroll=document.getElementById('research-panels');
  const panelSelect=document.getElementById('detail-topic');
  const panels=[...document.querySelectorAll('.research-panel')];

  function prepareCopies(){
    typed=new Map();
    const text=copies[zh()?'zh':'en'];
    document.querySelectorAll('[data-chat-copy]').forEach(el=>{
      const key=el.dataset.chatCopy,full=text[key];
      el.classList.add('chat-copy');
      const accessible=document.createElement('span');accessible.className='sr-only';accessible.textContent=full;
      const ghost=document.createElement('span');ghost.className='chat-copy-ghost';ghost.textContent=full;ghost.setAttribute('aria-hidden','true');
      const visible=document.createElement('span');visible.className='chat-copy-visible';visible.setAttribute('aria-hidden','true');
      el.replaceChildren(accessible,ghost,visible);
      typed.set(key,{el,visible,chars:Array.from(full),count:-1});
    });
    ['overview',...topics].forEach(topic=>document.getElementById('turn-'+topic).setAttribute('aria-label',text[topic+'Question']));
  }
  function writeLine(key,time,start,duration){
    const line=typed.get(key);line.el.hidden=time<start;
    const count=Math.floor(clamp((time-start)/duration)*line.chars.length);
    if(count!==line.count){line.visible.textContent=line.chars.slice(0,count).join('');line.count=count;}
    line.visible.classList.toggle('writing',time>=start&&time<start+duration);
  }
  function drawLoop(t){
    const card=document.getElementById('scene-models');
    const travel=clamp(t/2.7);
    const path=document.getElementById('rsi-orbit-progress');
    path.setAttribute('stroke-dasharray',`${travel} 1`);path.style.opacity=String(1-.65*ease((t-3)/1.5));
    drops.forEach((drop,i)=>{
      const p=Math.max(0,travel-i*.027),point=orbit.getPointAtLength(p*orbitLength),ahead=orbit.getPointAtLength(Math.min(orbitLength,p*orbitLength+1));
      const angle=Math.atan2(ahead.y-point.y,ahead.x-point.x)*180/Math.PI;
      drop.setAttribute('transform',`translate(${point.x} ${point.y}) rotate(${angle})`);
      drop.style.opacity=String((1-i*.18)*(1-ease((t-2.7)/.35)));
    });
    const i=t<.9?0:t<1.8?1:t<2.7?2:3;
    const labels=zh()?['更好的数据','更好的模型','更好的推理','能力提升']:['Better data','Better models','Better inference','Models improved'];
    document.getElementById('loop-phase').textContent=labels[i];
    document.querySelectorAll('[data-loop-node]').forEach((n,j)=>n.classList.toggle('is-active',i===j));
    card.style.setProperty('--model-progress',ease((t-3.05)/1.35));
    card.style.setProperty('--signal',ease((t-2.7)/.5));
    card.style.setProperty('--signal-alpha',t>2.7&&t<3.3?'1':'0');
    card.dataset.loopPhase=['data','models','inference','improvement'][i];
    document.getElementById('loop-title').textContent=zh()?'RSI 递归循环':'The RSI loop';
    document.getElementById('loop-desc').textContent=zh()?'循环为原理示意，条形为实测前后结果。':'An illustrated loop with measured before-and-after results.';
  }
  function reveal(el,animate){
    if(!el.hidden)return;
    el.hidden=false;
    if(animate&&!reduced.matches)el.animate([{opacity:0,transform:'translateY(9px) scale(.992)'},{opacity:1,transform:'translateY(0) scale(1)'}],{duration:430,easing:'cubic-bezier(.22,1,.36,1)'});
  }
  function drawTurn(topic,time,animate=true){
    const turn=document.getElementById('turn-'+topic),plan=plans[topic];
    plan.lines.forEach(([key,start,duration])=>writeLine(key,time,start,duration));
    const assistant=turn.querySelector('.assistant-message');
    let changed=false;
    if(time>=plan.assistantAt&&assistant.hidden){reveal(assistant,animate);changed=true;}
    const visual=topic==='overview'?turn.querySelector('.intro-evidence'):turn.querySelector('.chat-evidence');
    if(time>=plan.visualAt&&visual.hidden){
      reveal(visual,animate);changed=true;
      if(animate&&follow&&topic===latest&&topic!=='overview'){
        const bounds=visual.getBoundingClientRect(),viewport=scroller.getBoundingClientRect();
        if(bounds.bottom>viewport.bottom-20){
          const turnBounds=turn.getBoundingClientRect();
          // Move only as far as necessary; retain the question and reply when they fit.
          anchorOffset=Math.min(Math.max(0,bounds.top-turnBounds.top-35),Math.max(0,turn.offsetHeight-scroller.clientHeight+40));
        }
      }
    }
    if(topic==='models')drawLoop(Math.max(0,time-plan.visualAt));
    if(topic==='quality'||topic==='speed')visual.style.setProperty('--evidence-progress',ease((time-plan.visualAt)/1.2));
    turn.dataset.complete=String(time>=plan.total);
    if(changed){resizeTail();if(animate&&follow&&topic===latest)scrollToAnchor();}
  }
  function resizeTail(){
    const turn=document.getElementById('turn-'+latest);
    tail.style.height=Math.max(0,scroller.clientHeight-(turn.offsetHeight-anchorOffset)-40)+'px';
  }
  function scrollToAnchor(){
    const turn=document.getElementById('turn-'+latest);
    const top=scroller.scrollTop+turn.getBoundingClientRect().top-scroller.getBoundingClientRect().top+anchorOffset-20;
    scrollDirection=Math.sign(Math.max(0,top)-scroller.scrollTop);
    scroller.scrollTo({top:Math.max(0,top),behavior:reduced.matches?'instant':'smooth'});
  }
  function updateJump(){
    const turn=document.getElementById('turn-'+latest),view=scroller.getBoundingClientRect();
    jump.hidden=follow||turn.getBoundingClientRect().bottom<view.bottom+35;
    scroller.dataset.follow=String(follow);
  }
  function updateControls(){
    const remaining=topics.filter(t=>!asked.has(t));
    next.disabled=active!==null;
    finish.hidden=active===null;
    prompt.textContent=active?(zh()?'正在呈现回答…':'Presenting the answer…'):remaining.length?copies[zh()?'zh':'en'][remaining[0]+'Question']:(zh()?'继续查看完整研究':'Explore the complete research');
    document.getElementById('prompt-label').textContent=active?(zh()?'CereBio–RSI 正在回答':'CereBio–RSI is responding'):remaining.length?(zh()?'继续这段对话':'Continue the conversation'):(zh()?'回看对话，或进一步探索':'Revisit the conversation, or explore further');
    document.querySelectorAll('[data-ask]').forEach(b=>{b.hidden=asked.has(b.dataset.ask);b.disabled=active!==null;});
    document.getElementById('close-research').setAttribute('aria-label',zh()?'关闭研究详情':'Close research details');
    jump.setAttribute('aria-label',zh()?'回到最新回答':'Go to the latest reply');
  }
  function done(){
    const topic=active;if(!topic)return;
    states.set(topic,plans[topic].total);drawTurn(topic,plans[topic].total);
    active=null;last=null;updateControls();resizeTail();
    status.textContent=zh()?'回答已完整呈现。可以继续提问，也可以向上回看。':'The answer is complete. Continue with another question or scroll back to review.';
    updateJump();
  }
  function canRun(){return active!==null&&!document.hidden&&!drawer.open;}
  function tick(now){
    frame=0;if(!canRun()){last=null;return;}
    const dt=last===null?0:Math.min(.07,(now-last)/1000);last=now;
    const t=Math.min(plans[active].total,states.get(active)+dt);states.set(active,t);drawTurn(active,t);
    if(t>=plans[active].total)done();
    if(canRun())frame=requestAnimationFrame(tick);else last=null;
  }
  function schedule(){
    if(canRun()&&!frame){last=null;frame=requestAnimationFrame(tick);}
    if(!canRun()&&frame){cancelAnimationFrame(frame);frame=0;last=null;}
  }
  function ask(topic){
    if(active||asked.has(topic)||!topics.includes(topic))return;
    asked.add(topic);latest=topic;active=topic;follow=true;last=null;states.set(topic,0);
    const turn=document.getElementById('turn-'+topic);thread.insertBefore(turn,tail);turn.hidden=false;anchorOffset=0;
    drawTurn(topic,0,false);updateControls();resizeTail();scrollToAnchor();
    status.textContent=zh()?'已发送问题，正在呈现回答。':'Question sent. Presenting the answer.';
    if(reduced.matches)done();else schedule();
  }
  next.addEventListener('click',()=>{
    const topic=topics.find(t=>!asked.has(t));if(topic)ask(topic);else openResearch('results',next);
  });
  document.querySelectorAll('[data-ask]').forEach(b=>b.addEventListener('click',()=>ask(b.dataset.ask)));
  finish.addEventListener('click',()=>{done();schedule();next.focus({preventScroll:true});});
  jump.addEventListener('click',()=>{
    follow=true;jump.hidden=true;
    const turn=document.getElementById('turn-'+latest);
    const target=scroller.scrollTop+turn.getBoundingClientRect().bottom-scroller.getBoundingClientRect().bottom+24;
    scrollDirection=Math.sign(target-scroller.scrollTop);
    scroller.scrollTo({top:target,behavior:reduced.matches?'instant':'smooth'});
  });
  function manualScroll(){
    follow=false;scrollDirection=0;
    scroller.scrollTo({top:scroller.scrollTop,behavior:'instant'});
    updateJump();
  }
  scroller.addEventListener('wheel',manualScroll,{passive:true});
  scroller.addEventListener('touchstart',manualScroll,{passive:true});
  scroller.addEventListener('pointerdown',manualScroll,{passive:true});
  scroller.addEventListener('keydown',e=>{if(['ArrowUp','ArrowDown','PageUp','PageDown','Home','End',' '].includes(e.key))manualScroll();});
  scroller.addEventListener('scroll',()=>{
    const delta=scroller.scrollTop-observedScroll;
    if(follow&&scrollDirection&&delta*scrollDirection< -3)manualScroll();
    observedScroll=scroller.scrollTop;updateJump();
  },{passive:true});

  function showPanel(id){
    if(!panels.some(p=>p.id===id))id='results';
    panels.forEach(p=>{p.hidden=p.id!==id;p.inert=p.id!==id;});panelSelect.value=id;panelScroll.scrollTop=0;
    if(id==='scaling')requestAnimationFrame(()=>renderScaling());
    if(id==='results')requestAnimationFrame(()=>renderBenchmark());
  }
  function openResearch(id,trigger){lastTrigger=trigger||document.activeElement;showPanel(id);drawer.showModal();document.getElementById('close-research').focus({preventScroll:true});schedule();}
  function closeResearch(){drawer.close();if(lastTrigger?.isConnected)lastTrigger.focus({preventScroll:true});schedule();}
  document.querySelectorAll('[data-research]').forEach(b=>b.addEventListener('click',()=>openResearch(b.dataset.research,b)));
  panelSelect.addEventListener('change',()=>showPanel(panelSelect.value));
  document.getElementById('close-research').addEventListener('click',closeResearch);
  drawer.addEventListener('cancel',e=>{e.preventDefault();closeResearch();});
  drawer.addEventListener('click',e=>{if(e.target===drawer){const r=drawer.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closeResearch();}});
  document.addEventListener('click',e=>{
    const link=e.target.closest('a[href^="#"]');if(!link)return;
    const id=link.getAttribute('href').slice(1);
    if(panels.some(p=>p.id===id)){e.preventDefault();openResearch(id,link);}
  });
  document.addEventListener('cerebio:language',()=>{prepareCopies();states.forEach((t,topic)=>drawTurn(topic,t,false));updateControls();resizeTail();});
  document.addEventListener('visibilitychange',schedule);
  window.addEventListener('resize',()=>{resizeTail();updateJump();if(follow)scrollToAnchor();});
  reduced.addEventListener('change',()=>{if(reduced.matches&&active)done();schedule();});
  window.addEventListener('pagehide',()=>{cancelAnimationFrame(frame);frame=0;last=null;});
  window.addEventListener('pageshow',schedule);
  panels.forEach(p=>{p.hidden=true;p.inert=true;});
  prepareCopies();states.set('overview',0);active='overview';drawTurn('overview',0,false);updateControls();resizeTail();
  if(reduced.matches)done();else schedule();
})();
