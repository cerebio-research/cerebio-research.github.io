'use strict';
(() => {
  const order = ['overview','models','quality','speed'];
  const stage = document.getElementById('scene-main');
  const scenes = order.map(id => document.getElementById('scene-'+id));
  const tabs = [...document.querySelectorAll('.scene-nav [role=tab]')];
  const nextButton = document.getElementById('next-scene');
  const previousButton = document.getElementById('previous-scene');
  const drawer = document.getElementById('research-drawer');
  const panelScroll = document.getElementById('research-panels');
  const topicSelect = document.getElementById('detail-topic');
  const panels = [...document.querySelectorAll('.research-panel')];
  const overlay = document.getElementById('fluid-transition');
  const fluidBody = document.getElementById('fluid-body');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let active = 0, busy = false, pending = null, lastTrigger = null;
  let animationFrame = 0, animationEnd = null;
  const zh = () => document.documentElement.lang.startsWith('zh');
  const clamp = x => Math.max(0,Math.min(1,x));
  const smooth = x => { x=clamp(x); return x*x*x*(10+x*(-15+x*6)); };
  const mix = (a,b,t) => a+(b-a)*t;
  const colors = {accent:[255,119,15], muted:[113,133,166], white:[245,245,243]};
  const colorAt = (a,b,t) => 'rgb('+a.map((v,i)=>Math.round(mix(v,b[i],t))).join(',')+')';

  function anchors(scene) {
    if(scene.dataset.view==='overview') {
      const r=scene.querySelector('#hero-logo').getBoundingClientRect();
      return [{x:9.5,y:-25.1,r:11.1},{x:9.8,y:25.15,r:10.8},{x:-33.7,y:26.5,r:9.6}].map(p=>({x:r.x+(p.x+75)/150*r.width,y:r.y+(p.y+75)/150*r.height,w:p.r/150*r.width*2,h:p.r/150*r.height*2,color:colors.white}));
    }
    return [...scene.querySelectorAll('[data-fluid]')].map(el=>{
      const r=el.getBoundingClientRect();
      return {x:r.x+r.width/2,y:r.y+r.height/2,w:r.width,h:r.height,color:colors[el.dataset.fluidColor==='muted'?'muted':'accent']};
    });
  }

  function updateChrome() {
    tabs.forEach((b,i)=>{b.setAttribute('aria-selected',String(i===active));b.tabIndex=i===active?0:-1;});
    document.querySelectorAll('.chapter-progress i').forEach((el,i)=>el.classList.toggle('current',i===active));
    document.getElementById('page-number').textContent=String(active+1).padStart(2,'0');
    previousButton.disabled=active===0;
    nextButton.disabled=active===order.length-1;
    previousButton.setAttribute('aria-label',zh()?'上一幕':'Previous chapter');
    nextButton.setAttribute('aria-label',zh()?'下一幕':'Next chapter');
    document.getElementById('close-research').setAttribute('aria-label',zh()?'关闭研究详情':'Close research details');
    stage.dataset.scene=order[active];
    document.getElementById('scene-status').textContent=(zh()?'第 ':'Chapter ')+(active+1)+(zh()?' 幕，共 4 幕：':' of 4: ')+tabs[active].textContent;
    document.dispatchEvent(new CustomEvent('cerebio:scene',{detail:{scene:order[active]}}));
  }

  function animateItems(scene, entering, center, duration) {
    const elements=[...scene.querySelectorAll('[data-morph-item]')];
    return elements.map((el,i)=>{
      const r=el.getBoundingClientRect();
      const dx=(center.x-(r.left+r.width/2))*.18;
      const dy=(center.y-(r.top+r.height/2))*.16;
      const cloud={opacity:0,filter:'blur(9px)',transform:`translate(${dx}px,${dy}px) scale(.93,.86)`};
      const clear={opacity:1,filter:'blur(0px)',transform:'translate(0,0) scale(1,1)'};
      return el.animate(entering?[cloud,clear]:[clear,cloud],{duration,delay:entering?Math.min(i*28,140):0,easing:'cubic-bezier(.22,1,.36,1)',fill:'both'});
    });
  }

  function switchScene(index, {instant=false, historyMode='push'}={}) {
    if(index<0 || index>=scenes.length) return;
    if(busy){pending=index;return;}
    if(index===active){return;}
    const from=scenes[active],to=scenes[index];
    const focused=document.activeElement;
    const moveFocus=from.contains(focused);
    if(historyMode!=='none') history[historyMode==='replace'?'replaceState':'pushState'](null,'','#'+order[index]);
    if(instant || reduced.matches) {
      from.hidden=true;from.inert=true;
      to.hidden=false;to.inert=false;to.scrollTop=0;
      active=index;updateChrome();
      if(moveFocus) tabs[active].focus({preventScroll:true});
      return;
    }
    busy=true;stage.dataset.switching='true';stage.setAttribute('aria-busy','true');
    document.dispatchEvent(new Event('cerebio:transition'));
    const source=anchors(from);
    to.hidden=false;to.inert=true;to.style.visibility='hidden';to.scrollTop=0;
    const destination=anchors(to);
    const frame=stage.getBoundingClientRect();
    const center={x:frame.left+frame.width/2,y:frame.top+frame.height*.48};
    const count=Math.max(source.length,destination.length,3);
    fluidBody.replaceChildren();
    const droplets=Array.from({length:count},(_,i)=>{
      const rect=document.createElementNS('http://www.w3.org/2000/svg','rect');
      fluidBody.append(rect);
      return {el:rect,a:source[i%source.length],b:destination[i%destination.length]};
    });
    const nucleus=document.createElementNS('http://www.w3.org/2000/svg','circle');
    nucleus.setAttribute('fill','#ff770f');fluidBody.append(nucleus);
    overlay.setAttribute('viewBox',`0 0 ${innerWidth} ${innerHeight}`);
    overlay.classList.add('active');
    from.inert=true;
    let entering=false,start=null,outAnimations=animateItems(from,false,center,330),inAnimations=[];
    const duration=1120;
    function finish() {
      cancelAnimationFrame(animationFrame);animationFrame=0;animationEnd=null;
      from.hidden=true;from.inert=true;
      to.hidden=false;to.inert=false;to.style.visibility='';
      outAnimations.forEach(a=>a.cancel());inAnimations.forEach(a=>a.cancel());
      overlay.classList.remove('active');fluidBody.replaceChildren();
      delete stage.dataset.switching;stage.removeAttribute('aria-busy');
      busy=false;active=index;updateChrome();
      if(moveFocus)tabs[active].focus({preventScroll:true});
      const next=pending;pending=null;if(next!==null&&next!==active)switchScene(next);
    }
    animationEnd=finish;
    function tick(now) {
      if(start===null)start=now;
      const t=clamp((now-start)/duration);
      if(t>=.46&&!entering){
        entering=true;from.hidden=true;to.style.visibility='';
        inAnimations=animateItems(to,true,center,450);
      }
      droplets.forEach(({el,a,b},i)=>{
        let x,y,w,h,color;
        const angle=i/count*Math.PI*2-Math.PI/2;
        const mx=center.x+Math.cos(angle)*19,my=center.y+Math.sin(angle)*17;
        if(t<.47){
          const u=smooth(t/.47),arc=Math.sin(u*Math.PI)*(i%2===0?30:-30);
          x=mix(a.x,mx,u)+arc;y=mix(a.y,my,u)-Math.sin(u*Math.PI)*22;
          w=mix(Math.max(a.w,9),62,u);h=mix(Math.max(a.h,9),62,u);
          color=colorAt(a.color,colors.white,u);
        } else {
          const u=smooth((t-.47)/.53),arc=Math.sin(u*Math.PI)*(i%2===0?-25:25);
          x=mix(mx,b.x,u)+arc;y=mix(my,b.y,u)+Math.sin(u*Math.PI)*18;
          w=mix(62,Math.max(b.w,7),u);h=mix(62,Math.max(b.h,7),u);
          color=colorAt(colors.white,b.color,u);
        }
        el.setAttribute('x',(x-w/2).toFixed(2));el.setAttribute('y',(y-h/2).toFixed(2));
        el.setAttribute('width',w.toFixed(2));el.setAttribute('height',h.toFixed(2));el.setAttribute('rx',(Math.min(w,h)/2).toFixed(2));el.setAttribute('fill',color);
        el.setAttribute('opacity',String(1-smooth((t-.89)/.11)));
      });
      nucleus.setAttribute('cx',center.x);nucleus.setAttribute('cy',center.y);
      nucleus.setAttribute('r',String(9*Math.sin(Math.PI*clamp((t-.12)/.75))**2));
      if(t<1)animationFrame=requestAnimationFrame(tick);else finish();
    }
    animationFrame=requestAnimationFrame(tick);
  }

  document.querySelectorAll('[data-scene]').forEach(button=>button.addEventListener('click',()=>switchScene(order.indexOf(button.dataset.scene))));
  nextButton.addEventListener('click',()=>switchScene(active+1));
  previousButton.addEventListener('click',()=>switchScene(active-1));
  tabs.forEach((button,i)=>button.addEventListener('keydown',event=>{
    let j;
    if(event.key==='ArrowRight')j=(i+1)%tabs.length;
    if(event.key==='ArrowLeft')j=(i-1+tabs.length)%tabs.length;
    if(event.key==='Home')j=0;
    if(event.key==='End')j=tabs.length-1;
    if(j!==undefined){event.preventDefault();tabs[j].focus();switchScene(j);}
  }));
  document.addEventListener('keydown',event=>{
    if(drawer.open || event.altKey || event.ctrlKey || event.metaKey || /INPUT|SELECT|TEXTAREA/.test(event.target.tagName) || event.target.closest('.scene-nav'))return;
    if(event.key==='ArrowRight'||event.key==='PageDown'){event.preventDefault();switchScene(active+1);}
    if(event.key==='ArrowLeft'||event.key==='PageUp'){event.preventDefault();switchScene(active-1);}
  });

  function showPanel(id) {
    if(!panels.some(p=>p.id===id))id='results';
    panels.forEach(p=>{p.hidden=p.id!==id;p.inert=p.id!==id;});
    topicSelect.value=id;panelScroll.scrollTop=0;
    // The existing chart renderer needs the visible panel's available layout.
    if(id==='scaling')requestAnimationFrame(()=>renderScaling());
  }
  function openResearch(id,trigger) {
    pending=null;
    if(busy&&animationEnd)animationEnd();
    lastTrigger=trigger||document.activeElement;
    showPanel(id);
    if(!drawer.open)drawer.showModal();
    document.getElementById('close-research').focus({preventScroll:true});
  }
  function closeResearch(){drawer.close();if(lastTrigger?.isConnected)lastTrigger.focus({preventScroll:true});}
  document.querySelectorAll('[data-research]').forEach(b=>b.addEventListener('click',()=>openResearch(b.dataset.research,b)));
  topicSelect.addEventListener('change',()=>showPanel(topicSelect.value));
  document.getElementById('close-research').addEventListener('click',closeResearch);
  drawer.addEventListener('cancel',event=>{event.preventDefault();closeResearch();});
  drawer.addEventListener('click',event=>{if(event.target===drawer){const r=drawer.getBoundingClientRect();if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)closeResearch();}});
  document.addEventListener('click',event=>{
    const link=event.target.closest('a[href^="#"]');if(!link)return;
    const id=link.getAttribute('href').slice(1);
    if(id==='scene-main')return;
    if(panels.some(p=>p.id===id)){event.preventDefault();openResearch(id,link);return;}
    if(id==='top'||id==='overview'){event.preventDefault();if(drawer.open)closeResearch();switchScene(0);}
  });
  function readRoute(initial=false) {
    const route=location.hash.slice(1),index=order.indexOf(route);
    if(index>=0)switchScene(index,{instant:initial,historyMode:'none'});
    else if(panels.some(p=>p.id===route))openResearch(route);
    else if(route==='top')switchScene(0,{instant:initial,historyMode:'none'});
  }
  window.addEventListener('popstate',()=>readRoute());
  window.addEventListener('hashchange',()=>readRoute());
  window.addEventListener('resize',()=>{if(busy&&animationEnd)animationEnd();});
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&busy&&animationEnd)animationEnd();});
  reduced.addEventListener('change',()=>{if(reduced.matches&&busy&&animationEnd)animationEnd();});
  document.addEventListener('cerebio:language',updateChrome);
  scenes.forEach((scene,i)=>{scene.hidden=i!==0;scene.inert=i!==0;});
  panels.forEach(panel=>{panel.hidden=true;panel.inert=true;});
  updateChrome();readRoute(true);
})();
