import * as T from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { fitModel } from './scene.js';

const V = T.Vector3;
const clamp = T.MathUtils.clamp;
const UP = new V(0,1,0);
const viewRotation=(position,target)=>new T.Quaternion().setFromRotationMatrix(
  new T.Matrix4().lookAt(position,target,UP));

export function navigation(root,stage,signal,onMode) {
  const {camera}=stage;
  const canvas=root.querySelector('canvas');
  const orbit=new OrbitControls(camera,canvas);
  const reduce=matchMedia('(prefers-reduced-motion: reduce)');
  const stick=root.querySelector('.lv-stick');
  const keys=new Set(),joy=new T.Vector2();
  const forward=new V(),right=new V(),velocity=new V();
  const ray=new T.Raycaster();
  let mode='orbit',speed=5,walker,model,home,transition,request=0;
  let changed=true,drag,held,stickID,locked=false,hover=0;
  let width,height,shift,near,far;
  orbit.enableDamping=!reduce.matches;
  orbit.dampingFactor=.105;
  orbit.zoomToCursor=true;
  orbit.screenSpacePanning=true;
  orbit.addEventListener('change',()=>{changed=true;});
  function stopInput(){
    keys.clear();drag=held=null;stickID=null;
    joy.set(0,0);stick.firstElementChild.style.translate='0 0';
  }
  function release(){
    locked=false;
    if(document.pointerLockElement===canvas)document.exitPointerLock();
    stopInput();
  }
  function resize(w,h){
    width=w;height=h;
    const mobile=w<760,short=h<535;
    const top=short?66:mobile?130:80;
    const bottom=short?91:mobile?181:197;
    shift=(bottom-top)/2;
    stage.resize(w,h,mode==='orbit'?shift:0);
    if(model){
      home=fitModel(stage.mesh.geometry,model.view,camera,
        w*(mobile?.84:.75),Math.max(h*.36,(h-top-bottom)*.87),h);
      if(mode==='orbit'&&!transition)go(home.position,home.target,0);
    }
    changed=true;
  }
  function go(position,target,duration,rotation=viewRotation(position,target)){
    const from=camera.position.clone(),q=camera.quaternion.clone();
    orbit.enabled=false;
    root.dataset.transition='moving';
    transition={from,q,position:position.clone(),target:target.clone(),rotation,time:performance.now(),
      duration:reduce.matches?0:duration,startShift:stage.shift,endShift:mode==='orbit'?shift:0,
      startFov:camera.fov,endFov:mode==='orbit'?33:mode==='walk'?73:62};
    if(!transition.duration)advance(performance.now());
  }
  function advance(now){
    const tr=transition;
    const t=tr.duration?clamp((now-tr.time)/tr.duration,0,1):1;
    const k=t*t*(3-2*t);
    camera.position.lerpVectors(tr.from,tr.position,k);
    camera.quaternion.slerpQuaternions(tr.q,tr.rotation,k);
    camera.fov=T.MathUtils.lerp(tr.startFov,tr.endFov,k);
    stage.shift=T.MathUtils.lerp(tr.startShift,tr.endShift,k);
    camera.setViewOffset(width,height,0,stage.shift,width,height);
    if(t===1){
      transition=null;
      orbit.enabled=mode==='orbit';
      if(orbit.enabled) {
        orbit.target.copy(tr.target);
        orbit.update();
      }
      root.dataset.transition='painting';
    }
    changed=true;
  }
  function clearMomentum(){
    if(mode!=='orbit')return;
    const p=camera.position.clone(),q=camera.quaternion.clone(),t=orbit.target.clone();
    orbit.enableDamping=false;orbit.update();orbit.enableDamping=!reduce.matches;
    camera.position.copy(p);camera.quaternion.copy(q);orbit.target.copy(t);
  }
  function configure(nextModel){
    release();request++;
    walker?.dispose();walker=null;hover=0;delete root.dataset.pending;model=nextModel;mode='orbit';transition=null;
    camera.fov=33;
    clearMomentum();
    const r=stage.mesh.geometry.boundingSphere.radius;
    near=orbit.minDistance=.28;
    far=orbit.maxDistance=r*16;
    orbit.maxTargetRadius=r*3;
    orbit.maxPolarAngle=Math.PI-.02;
    resize(width,height);
    onMode(mode,speed);
  }
  async function switchMode(next,reset=false){
    if(!model||(!reset&&next===mode&&root.dataset.pending!=='walk'))return;
    const current=++request;
    release();clearMomentum();
    delete root.dataset.pending;
    if(next==='walk'&&(!walker||reset)){
      root.dataset.pending='walk';
      try{
        const {createWalker}=await import('./walk.js');
        if(current!==request||signal.aborted)return;
        const g=stage.mesh.geometry;
        walker?.dispose();
        walker=createWalker(g,g.boundingBox,model.entry);
      } finally {if(current===request)delete root.dataset.pending;}
    }
    if(reset)speed=5;
    hover=0;
    mode=next;onMode(mode,speed);
    if(mode==='orbit')go(home.position,home.target,650);
    if(mode==='walk')go(walker.eye,walker.target,820);
    if(mode==='fly'){
      const target=home.target.clone();
      const position=home.position.clone().lerp(target,.19);
      go(position,target,590);
    }
  }
  function magnify(factor){
    if(!model||transition)return;
    if(mode==='fly'){
      speed=clamp(speed*factor,.5,50);
      onMode(mode,speed);
    } else if(mode==='orbit'){
      const delta=camera.position.clone().sub(orbit.target);
      delta.setLength(clamp(delta.length()/factor,near,far));
      go(delta.add(orbit.target),orbit.target,220);
    }
  }
  function focus(x,y){
    if(mode!=='orbit'||!model||transition)return;
    const box=canvas.getBoundingClientRect();
    ray.setFromCamera(new T.Vector2(2*(x-box.left)/box.width-1,1-2*(y-box.top)/box.height),camera);
    const hit=ray.intersectObject(stage.mesh,false)[0];
    if(!hit)return;
    clearMomentum();
    const delta=camera.position.clone().sub(orbit.target).setLength(Math.max(.85,hit.distance*.56));
    go(delta.add(hit.point),hit.point,450);
  }
  canvas.addEventListener('dblclick',e=>focus(e.clientX,e.clientY),{signal});
  let lastTap;
  canvas.addEventListener('pointerdown',e=>{
    if(!model||transition)return;
    if(mode==='orbit'){
      if(e.pointerType==='touch'&&e.isPrimary){
        if(lastTap&&e.timeStamp-lastTap.t<300&&Math.hypot(lastTap.x-e.clientX,lastTap.y-e.clientY)<24){
          focus(e.clientX,e.clientY);lastTap=null;
        }else lastTap={t:e.timeStamp,x:e.clientX,y:e.clientY};
      }
      return;
    }
    if(drag||document.pointerLockElement===canvas)return;
    drag={id:e.pointerId,x:e.clientX,y:e.clientY};
    canvas.setPointerCapture(e.pointerId);
    if(e.pointerType==='mouse'&&canvas.requestPointerLock){
      try{canvas.requestPointerLock()?.catch(()=>{});}catch{/* Drag still works in embeds. */}
    }
  },{signal});
  function look(dx,dy){
    if(transition||mode==='orbit')return;
    if(mode==='fly'){
      camera.rotateY(-dx*.003);
      camera.rotateX(-dy*.003);
    }else{
      camera.rotation.y-=dx*.003;
      camera.rotation.x=clamp(camera.rotation.x-dy*.003,-1.51,1.51);
    }
    changed=true;
  }
  canvas.addEventListener('pointermove',e=>{
    if(document.pointerLockElement===canvas||drag?.id!==e.pointerId)return;
    look(e.clientX-drag.x,e.clientY-drag.y);drag.x=e.clientX;drag.y=e.clientY;
  },{signal});
  document.addEventListener('mousemove',e=>{
    if(document.pointerLockElement===canvas)look(e.movementX,e.movementY);
  },{signal});
  document.addEventListener('pointerlockchange',()=>{
    if(document.pointerLockElement===canvas){locked=true;drag=null;}
    else if(locked){locked=false;switchMode('orbit');}
  },{signal});
  for(const event of ['pointerup','pointercancel','lostpointercapture']){
    canvas.addEventListener(event,e=>{if(e.pointerId===drag?.id)drag=null;},{signal});
  }
  canvas.addEventListener('wheel',e=>{
    if(mode==='fly'&&!e.ctrlKey){e.preventDefault();magnify(e.deltaY<0?1.18:1/1.18);}
  },{passive:false,signal});
  function steer(e){
    if(stickID!==e.pointerId)return;
    const r=stick.getBoundingClientRect();
    joy.set(e.clientX-r.left-r.width/2,e.clientY-r.top-r.height/2).divideScalar(r.width*.34).clampLength(0,1);
    stick.firstElementChild.style.translate=(joy.x*r.width*.34)+'px '+(joy.y*r.width*.34)+'px';
  }
  stick.addEventListener('pointerdown',e=>{stickID=e.pointerId;stick.setPointerCapture(e.pointerId);steer(e);},{signal});
  stick.addEventListener('pointermove',steer,{signal});
  stick.addEventListener('lostpointercapture',()=>{stickID=null;joy.set(0,0);stick.firstElementChild.style.translate='0 0';},{signal});
  for(const button of root.querySelectorAll('[data-action="up"],[data-action="down"]')){
    button.addEventListener('pointerdown',e=>{
      button.setPointerCapture(e.pointerId);held=button.dataset.action==='up'?1:-1;
    },{signal});
    button.addEventListener('lostpointercapture',()=>{held=null;},{signal});
    button.addEventListener('click',e=>{
      if(!e.detail){camera.position.y+=button.dataset.action==='up'?.5:-.5;changed=true;}
    },{signal});
  }
  window.addEventListener('keydown',e=>{
    if(e.altKey||e.ctrlKey||e.metaKey||document.querySelector('dialog[open]')||!model)return;
    if(e.code==='Escape'){switchMode('orbit');return;}
    if(e.target.closest?.('.lv-strip')&&['ArrowRight','ArrowLeft'].includes(e.key)){
      e.preventDefault();
      const step=(e.key==='ArrowRight'?1:-1)*(root.dir==='rtl'?-1:1);
      const tiles=[...root.querySelectorAll('[data-pick]')];
      tiles[(tiles.indexOf(e.target)+step+tiles.length)%tiles.length]?.focus();
      return;
    }
    if(e.code==='KeyR'){switchMode('orbit',true);return;}
    if(e.key==='+'||e.key==='=')magnify(1.3);
    if(e.key==='-')magnify(1/1.3);
    if(!/^(Key[WASDQEZX]|Shift(Left|Right)|Arrow(Left|Right|Up|Down))$/.test(e.code))return;
    keys.add(e.code);e.preventDefault();
  },{signal});
  window.addEventListener('keyup',e=>keys.delete(e.code),{signal});
  window.addEventListener('blur',stopInput,{signal});
  const axis=(a,b)=>Number(keys.has(a))-Number(keys.has(b));
  function update(now,dt){
    if(!model)return false;
    if(transition)advance(now);
    else {
      const dx=axis('ArrowRight','ArrowLeft'),dy=axis('ArrowDown','ArrowUp');
      if(mode==='orbit'){
        if(dx||dy){
          const d=camera.position.clone().sub(orbit.target);
          const sph=new T.Spherical().setFromVector3(d);
          sph.theta+=dx*dt*1.25;sph.phi=clamp(sph.phi+dy*dt*1.25,.025,Math.PI-.03);
          camera.position.setFromSpherical(sph).add(orbit.target);
        }
        orbit.update(dt);
      } else {
        if(dx||dy)look(dx*dt*480,dy*dt*480);
        const roll=axis('KeyZ','KeyX');
        if(mode==='fly'&&roll){camera.rotateZ(roll*dt);changed=true;}
        camera.getWorldDirection(forward);
        right.set(1,0,0).applyQuaternion(camera.quaternion);
        if(mode==='walk'){forward.y=0;forward.normalize();right.y=0;right.normalize();}
        velocity.copy(forward).multiplyScalar(axis('KeyW','KeyS')-joy.y)
          .addScaledVector(right,axis('KeyD','KeyA')+joy.x);
        if(mode==='fly')velocity.addScaledVector(UP,axis('KeyE','KeyQ')+(held||0));
        const run=keys.has('ShiftLeft')||keys.has('ShiftRight');
        velocity.clampLength(0,1).multiplyScalar(mode==='walk'?(run?4.4:2.1):speed);
        if(mode==='walk'){
          if(velocity.lengthSq())hover=0;
          if(hover<.3){
            walker.step(velocity,dt);
            if(camera.position.distanceToSquared(walker.eye)>1e-12){camera.position.copy(walker.eye);changed=true;hover=0;}
            else hover+=dt;
          }
        }else if(velocity.lengthSq()){
          camera.position.addScaledVector(velocity,dt);changed=true;
        }
      }
    }
    const result=changed;changed=false;
    return result;
  }
  signal.addEventListener('abort',()=>{request++;release();orbit.dispose();walker?.dispose();});
  return {update,resize,configure,switchMode,magnify,release,get target(){return orbit.target;}};
}
