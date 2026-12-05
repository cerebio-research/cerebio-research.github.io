'use strict';
(() => {
  const stage = document.getElementById('scene-main');
  const drawer = document.getElementById('research-drawer');
  const intro = document.getElementById('intro-dialogue');
  const loop = document.getElementById('rsi-loop');
  if (!intro || !loop) return;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const zh = () => document.documentElement.lang.startsWith('zh');
  const clamp = n => Math.max(0, Math.min(1,n));
  const smooth = n => {n=clamp(n);return n*n*(3-2*n);};
  const conversation = {
    en: {question:'Who are you, and what can you do?',identity:'I’m CereBio–RSI.',headline:'RSI for\nevery model.',explanation:'My goal: help every model improve through recursive iteration.'},
    zh: {question:'你是谁，你能做什么？',identity:'我是 CereBio–RSI。',headline:'RSI for\nevery model.',explanation:'我的目标，是通过递归迭代，让每一个模型持续进步。'}
  };
  const timings = {question:[.15,1.55],identity:[2.05,.55],headline:[2.7,.8],explanation:[3.65,1.25]};
  const introDuration=4.95,loopDuration=7;
  let scene=stage.dataset.scene,transitioning=false,frame=0,last=null;
  let introTime=reduced.matches?introDuration:0;
  let loopTime=reduced.matches?loopDuration:0,loopPaused=false;
  let lines=[];
  const orbit=document.getElementById('rsi-orbit-path');
  const trail=document.getElementById('rsi-orbit-progress');
  const length=orbit.getTotalLength();
  const drops=[...loop.querySelector('.orbit-drops').children];
  const nodes=[...loop.querySelectorAll('[data-loop-node]')];
  const phase=document.getElementById('loop-phase');
  const modelScene=document.getElementById('scene-models');
  const toggle=document.getElementById('loop-toggle');
  const replay=document.getElementById('replay-loop');

  function prepareText() {
    const copy=conversation[zh()?'zh':'en'];
    lines=[...intro.querySelectorAll('[data-type-line]')].map(el=>{
      const id=el.dataset.typeLine,full=copy[id];
      el.classList.add('typing-line');
      const accessible=document.createElement('span');
      accessible.className='motion-sr';accessible.textContent=full;
      const ghost=document.createElement('span');ghost.className='typing-ghost';
      ghost.setAttribute('aria-hidden','true');ghost.textContent=full;
      const visible=document.createElement('span');visible.className='typing-visible';
      visible.setAttribute('aria-hidden','true');
      el.replaceChildren(accessible,ghost,visible);
      return {el,visible,chars:Array.from(full),start:timings[id][0],duration:timings[id][1],shown:-1};
    });
  }
  function drawIntro() {
    for (const line of lines) {
      const n=Math.round(clamp((introTime-line.start)/line.duration)*line.chars.length);
      if(n!==line.shown){line.visible.textContent=line.chars.slice(0,n).join('');line.shown=n;}
      line.visible.classList.toggle('is-writing',introTime>=line.start&&introTime<line.start+line.duration);
    }
    intro.dataset.typing=introTime<introDuration?'true':'false';
  }
  function controlLabel() {
    const done=loopTime>=loopDuration;
    toggle.textContent=done?'✓':loopPaused?'▶':'Ⅱ';
    toggle.disabled=done||reduced.matches;
    toggle.setAttribute('aria-label',done?(zh()?'RSI 循环演示已完成':'RSI loop complete'):loopPaused?(zh()?'继续 RSI 循环':'Resume RSI loop'):(zh()?'暂停 RSI 循环':'Pause RSI loop'));
    toggle.setAttribute('aria-pressed',String(loopPaused));
    replay.disabled=reduced.matches;
    document.getElementById('loop-title').textContent=zh()?'RSI 递归循环':'The RSI loop';
    document.getElementById('loop-desc').textContent=zh()?'数据、模型与推理相互促进。动画展示循环原理，条形展示实测前后结果。':'Data, models and inference feed into each other. The animation illustrates the framework; model bars show measured before-and-after results.';
  }
  function drawLoop() {
    const travel=clamp(loopTime/4.8);
    trail.setAttribute('stroke-dasharray',`${travel} 1`);
    trail.style.opacity=String(1-.65*smooth((loopTime-5)/2));
    drops.forEach((drop,i)=>{
      const u=Math.max(0,travel-i*.026),point=orbit.getPointAtLength(u*length);
      const next=orbit.getPointAtLength(Math.min(length,u*length+1));
      const angle=Math.atan2(next.y-point.y,next.x-point.x)*180/Math.PI;
      drop.setAttribute('transform',`translate(${point.x.toFixed(2)} ${point.y.toFixed(2)}) rotate(${angle.toFixed(2)})`);
      drop.style.opacity=String((1-i*.18)*(1-smooth((loopTime-4.8)/.55)));
    });
    const index=loopTime<1.6?0:loopTime<3.2?1:loopTime<4.8?2:3;
    nodes.forEach((node,i)=>node.classList.toggle('is-active',i===index));
    const phrases=zh()?['更好的数据','更好的模型','更好的推理','能力提升']:['Better data','Better models','Better inference','Models improved'];
    const message=phrases[index];if(phase.textContent!==message)phase.textContent=message;
    const progress=smooth((loopTime-5.05)/1.65);
    modelScene.style.setProperty('--model-progress',progress.toFixed(4));
    modelScene.style.setProperty('--signal',smooth((loopTime-4.8)/.6).toFixed(4));
    modelScene.style.setProperty('--signal-alpha',String(loopTime>4.8&&loopTime<5.5?1:0));
    loop.dataset.phase=['data','models','inference','improvement'][index];
    loop.dataset.complete=String(loopTime>=loopDuration);
  }
  function playable() {
    if(reduced.matches||document.hidden||drawer.open||transitioning)return false;
    return scene==='overview'?introTime<introDuration:scene==='models'&&!loopPaused&&loopTime<loopDuration;
  }
  function tick(now) {
    frame=0;
    if(!playable()){last=null;return;}
    const dt=last===null?0:Math.min(.06,(now-last)/1000);last=now;
    if(scene==='overview'){introTime=Math.min(introDuration,introTime+dt);drawIntro();}
    if(scene==='models'){
      loopTime=Math.min(loopDuration,loopTime+dt);drawLoop();
      if(loopTime>=loopDuration)controlLabel();
    }
    if(playable())frame=requestAnimationFrame(tick);else last=null;
  }
  function schedule() {
    if(playable()&&!frame){last=null;frame=requestAnimationFrame(tick);}
    if(!playable()&&frame){cancelAnimationFrame(frame);frame=0;last=null;}
  }
  function resetLoop() {
    loopTime=reduced.matches?loopDuration:0;loopPaused=false;
    drawLoop();controlLabel();schedule();
  }
  document.getElementById('replay-intro').addEventListener('click',()=>{
    introTime=reduced.matches?introDuration:0;drawIntro();schedule();
  });
  toggle.addEventListener('click',()=>{loopPaused=!loopPaused;controlLabel();schedule();});
  replay.addEventListener('click',resetLoop);
  document.addEventListener('cerebio:transition',()=>{transitioning=true;schedule();});
  document.addEventListener('cerebio:scene',event=>{
    const changed=scene!==event.detail.scene;
    scene=event.detail.scene;transitioning=false;
    if(changed&&scene==='models')resetLoop();else schedule();
  });
  document.addEventListener('cerebio:language',()=>{
    prepareText();drawIntro();drawLoop();controlLabel();schedule();
  });
  document.addEventListener('visibilitychange',schedule);
  new MutationObserver(schedule).observe(drawer,{attributes:true,attributeFilter:['open']});
  reduced.addEventListener('change',()=>{
    if(reduced.matches){introTime=introDuration;loopTime=loopDuration;loopPaused=false;drawIntro();drawLoop();controlLabel();}
    schedule();
  });
  window.addEventListener('pagehide',()=>{cancelAnimationFrame(frame);frame=0;last=null;});
  window.addEventListener('pageshow',schedule);
  prepareText();drawIntro();drawLoop();controlLabel();schedule();
})();
