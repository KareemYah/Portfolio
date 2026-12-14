import {Vector3,MathUtils,Raycaster} from 'three';
import models from '../data/models.json';
import {rendererFor} from './renderer.js';
import {createDownloads} from './loading.js';
import {navigation} from './navigation.js';
import {shell,label,hint,icon} from './ui.js';
import {openTour} from './tour.js';
import './viewer.css';

export function mountViewer(container,requested,initialPanel,backHref='#/work'){
  container.innerHTML=shell();
  const root=container.firstElementChild;
  const $=s=>root.querySelector(s);
  const $$=s=>[...root.querySelectorAll(s)];
  $('[data-action="back"]').setAttribute('href',backHref);
  const canvas=$('canvas'), progress=$('progress'),loading=$('.lv-loading');
  const abort=new AbortController(), {signal}=abort;
  const downloads=createDownloads();
  const wire=$('[data-action="wire"]');
  const tourButton=$('[data-action="tour"]');
  tourButton.onclick=()=>tour();
  let current=models.findIndex(m=>String(m.id)===requested);
  if(current<0)current=0;
  let model=models[current], serial=0,mode='orbit',speed=5,raf,closePanel,stage,nav;
  const initialTour=initialPanel==='tour'&&model.matterportId;
  const initialSheet=initialPanel==='tour'?null:initialPanel;
  let previous=0,wasDrawing=false,waitForFrame=false,marks=[];
  function setMode(value,v){
    mode=value;speed=v;
    root.dataset.mode=mode;
    for(const b of $$('[data-mode-button]'))b.setAttribute('aria-pressed',String(b.dataset.modeButton===mode));
    $('.lv-hint').innerHTML=hint(mode,speed);
    for(const b of $$('[data-action^="zoom"]')){
      const plus=b.dataset.action==='zoomIn';
      b.title=mode==='fly'?(plus?'Increase speed':'Decrease speed'):label(b.dataset.action);
      b.setAttribute('aria-label',b.title);
    }
  }
  function localize(){
    root.dir='ltr';root.lang='en';
    const title=model.title;
    $('.lv-site').textContent='Lifta';
    $('.lv-model').textContent=title;
    tourButton.hidden=!model.matterportId;
    $('.lv-sr').textContent=title;
    $('.lv-count').textContent=String(current+1).padStart(2,'0')+' / '+String(models.length).padStart(2,'0');
    canvas.setAttribute('aria-label','Interactive 3D view of Lifta, '+title);
    $('.lv-modes').setAttribute('aria-label','Navigation mode');
    $('.lv-tools').setAttribute('aria-label','View tools');
    $('.lv-picker').setAttribute('aria-label','Lifta models');
    for(const b of $$('[data-mode-button]'))b.querySelector('span').textContent=label(b.dataset.modeButton);
    for(const b of $$('[data-action]:not([data-action="retry"])')){
      const key=b.dataset.action==='expand'&&document.fullscreenElement?'shrink':b.dataset.action;
      b.title=label(key);
      b.setAttribute('aria-label',b.title);
    }
    $('[data-action="docs"] span').textContent=label('docs');
    $('[data-action="retry"]').textContent='Try again';
    $$('[data-pick]').forEach((b,i)=>{
      b.setAttribute('aria-label',models[i].title);
      b.setAttribute('aria-pressed',String(current===i));
    });
    if(root.dataset.state==='loading')loading.querySelector('span').textContent='Loading model';
    for(const {button,mark} of marks)button.setAttribute('aria-label',mark.label);
    setMode(mode,speed);
  }
  function error(message){
    root.dataset.state='error';
    loading.hidden=false;loading.querySelector('span').textContent=message;
    progress.hidden=true;$('[data-action="retry"]').hidden=false;
  }
  function graphicsError(){
    error('Please enable WebGL 2 to explore the models.');
  }
  try{stage=rendererFor(canvas,status=>{
    if(status==='lost')graphicsError();
    if(status==='restored')select(current);
  });}
  catch{
    if(!initialSheet)replaceHash(modelHash());
    localize();graphicsError();
    $('[data-action="retry"]').onclick=()=>location.reload();
    $('[data-action="docs"]').onclick=()=>documents();
    if(initialSheet)documents(initialSheet);
    if(initialTour)tour();
    return ()=>{serial++;closePanel?.();abort.abort();};
  }
  nav=navigation(root,stage,signal,setMode);
  const resize=()=>{
    nav.resize(root.clientWidth,root.clientHeight);
    setMode(mode,speed);
  };
  const observer=new ResizeObserver(resize);
  observer.observe(root);resize();

  function modelHash(){return '#/work/lifta/models/'+model.id;}
  function replaceHash(hash){
    if(location.hash!==hash)history.replaceState(history.state,'',hash);
  }
  function tour(onReturn){
    if(!model.matterportId||closePanel)return;
    nav?.release();
    const request=serial;
    replaceHash(modelHash()+'/tour');
    closePanel=openTour(model,()=>{
      closePanel=null;
      if(request!==serial)return;
      replaceHash(modelHash());
      onReturn?.();
      tourButton.focus({preventScroll:true});
    });
  }
  async function documents(hotspot){
    nav?.release();
    const request=serial;
    const {openDocuments}=await import('./documents.js');
    if(signal.aborted||request!==serial||closePanel)return;
    closePanel=openDocuments({
      model,hotspot,
      onPage:(page,index)=>replaceHash(modelHash()+'/drawings/'+page+(index?'/'+index:'')),
      onClose:()=>{
        closePanel=null;
        if(serial===request && location.hash.startsWith(modelHash()+'/drawings'))replaceHash(modelHash());
      }
    });
  }
  function createMarkers(){
    $('.lv-pins').replaceChildren();
    marks=(model.hotspots||[]).filter(h=>model.pdfs?.[h.pdf]&&h.position?.length===3).map((mark,i)=>{
      const button=document.createElement('button');
      button.innerHTML=icon('docs')+'<span>Sections</span>';
      button.type='button';
      button.setAttribute('aria-label',mark.label);
      button.title=button.getAttribute('aria-label');
      button.onclick=()=>documents(mark);
      $('.lv-pins').append(button);
      return {mark,button,world:new Vector3(...mark.position)};
    });
  }
  const temp=new Vector3(),occlusion=new Raycaster();
  function updateGuides(){
    const {camera}=stage;
    camera.getWorldDirection(temp);
    $('.lv-needle').style.transform='rotate('+Math.atan2(temp.x,-temp.z)+'rad)';
    if(mode==='orbit'){
      const meters=2*camera.position.distanceTo(nav.target)*Math.tan(MathUtils.degToRad(camera.fov/2))/root.clientHeight;
      const aim=meters*74, magnitude=10**Math.floor(Math.log10(aim));
      const step=[1,2,5,10].map(n=>n*magnitude).reduce((a,b)=>Math.abs(a-aim)<Math.abs(b-aim)?a:b);
      $('.lv-scale i').style.width=step/meters+'px';
      $('.lv-scale span').textContent=step<1?Math.round(step*100)+' cm':step+' m';
    }
    for(const {button,world} of marks){
      temp.copy(world).project(camera);
      button.hidden=Math.max(Math.abs(temp.z),Math.abs(temp.y),Math.abs(temp.x))>1;
      if(button.hidden)continue;
      button.style.left=(temp.x+1)*50+'%';button.style.top=(1-temp.y)*50+'%';
      occlusion.set(camera.position,temp.subVectors(world,camera.position).normalize());
      occlusion.far=camera.position.distanceTo(world)-.08;
      button.hidden=occlusion.intersectObject(stage.mesh,false).length>0;
    }
  }
  let redraw=false;
  function tick(time){
    raf=requestAnimationFrame(tick);
    if(document.hidden||root.dataset.state!=='ready'||closePanel){previous=0;return;}
    const dt=previous?(time-previous)/1000:0;previous=time;
    const moving=nav.update(time,Math.min(.08,dt));
    redraw ||= moving;
    if(stage.busy)return;
    if(!redraw&&!stage.dirty&&!waitForFrame){wasDrawing=false;return;}
    if(wasDrawing)stage.sample(dt);
    const snapshot=stage.camera.position.toArray().map(v=>v.toFixed(3)).join(',');
    const frameSerial=serial;
    const finalFrame=root.dataset.transition==='painting';
    stage.paint(()=>{
      if(frameSerial!==serial||root.dataset.state==='error')return;
      root.dataset.position=snapshot;
      if(finalFrame&&root.dataset.transition==='painting')root.dataset.transition='idle';
      if(waitForFrame){
        waitForFrame=false;loading.hidden=true;$('.lv-pins').hidden=false;
        if(models.length>1)downloads.next(models[(current+1)%models.length].glb);
      }
    },wasDrawing,waitForFrame);
    updateGuides();
    wasDrawing=redraw;redraw=false;
  }
  async function select(i){
    const id=++serial;
    nav.release();closePanel?.();
    current=i;model=models[i];
    if(!initialSheet || id>1)replaceHash(modelHash());
    root.dataset.state='loading';root.dataset.model=model.id;
    wire.setAttribute('aria-pressed','false');root.dataset.wire='false';
    progress.hidden=false;progress.value=0;
    $('[data-action="retry"]').hidden=true;
    loading.hidden=false;$('.lv-pins').hidden=true;
    localize();
    $('[data-pick][aria-pressed="true"]').scrollIntoView({block:'nearest',inline:'center',behavior:'instant'});
    try{
      const bytes=await downloads.select(model.glb,fraction=>{
        if(id!==serial)return;
        if(fraction===null)progress.removeAttribute('value');
        else progress.value=fraction*86;
      });
      if(id!==serial)return;
      progress.value=90;
      const geo=await stage.load(bytes,model.view);
      if(id!==serial){geo.dispose();return;}
      stage.apply(geo,model.view);
      nav.configure(model);
      createMarkers();
      progress.value=100;
      waitForFrame=true;root.dataset.state='ready';
    }catch(err){
      if(id===serial&&err.name!=='AbortError')error('The model could not be loaded.');
    }
  }
  root.addEventListener('click',async event=>{
    const b=event.target.closest('button');
    if(!b)return;
    if(b.dataset.pick){const i=models.findIndex(m=>m.id==b.dataset.pick);if(i!==current)select(i);return;}
    const action=b.dataset.action;
    if(action==='prev'||action==='next')return select((current+(action==='prev'?-1:1)+models.length)%models.length);
    if(action==='retry'){downloads.stop();return select(current);}
    if(action==='docs')return documents();
    if(action==='expand'){
      try{if(document.fullscreenElement)await document.exitFullscreen();else await root.requestFullscreen();}
      catch{$('.lv-sr').textContent='Fullscreen unavailable';}
      return;
    }
    if(root.dataset.state!=='ready')return;
    if(b.dataset.modeButton||action==='reset'){
      try{await nav.switchMode(b.dataset.modeButton||'orbit',action==='reset');}
      catch{error('Unable to start walking.');}
    }
    if(action==='zoomIn'||action==='zoomOut')nav.magnify(action==='zoomIn'?1.35:1/1.35);
    if(action==='wire'){
      const on=b.getAttribute('aria-pressed')!=='true';
      b.setAttribute('aria-pressed',String(on));root.dataset.wire=String(on);stage.toggleWire(on);
    }
  },{signal});
  document.addEventListener('fullscreenchange',()=>{
    $('[data-action="expand"]').innerHTML=icon(document.fullscreenElement?'shrink':'expand');localize();
  },{signal});
  if(!document.fullscreenEnabled)$('[data-action="expand"]').hidden=true;
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();stage.context(false);graphicsError();},{signal});
  canvas.addEventListener('webglcontextrestored',()=>{stage.context(true);select(current);},{signal});
  if(initialTour){
    // A shared tour link only needs the GLB when its visitor returns to 3D.
    localize();
    tour(()=>select(current));
  }else{
    select(current);
    if(initialSheet)documents(initialSheet);
  }
  raf=requestAnimationFrame(tick);
  return ()=>{
    serial++;closePanel?.();abort.abort();cancelAnimationFrame(raf);observer.disconnect();
    downloads.stop();stage.dispose();
  };
}
