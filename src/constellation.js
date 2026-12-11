import * as THREE from 'three';

// A single spatial model drives WebGL and the projected Canvas fallback.
// The fallback retains perspective, orbit, focus flights, and touch controls.
const clamp = THREE.MathUtils.clamp;
const mix = THREE.MathUtils.lerp;
function randomGenerator(seed) {
  return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t ^= t + Math.imul(t ^ t >>> 7, 61 | t); return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
export function createNetwork(items) {
  const random = randomGenerator(2819);
  const anchors = [[0,0,0],[-21,9,4],[19,11,-7],[22,-12,6],[-22,-11,-5],[0,22,-12],[-3,-20,7]];
  const points = [], edges = [], groups = [];
  items.forEach((item, group) => {
    const anchor = new THREE.Vector3(...anchors[group % anchors.length]);
    const start = points.length;
    points.push({ home: anchor.clone(), group, size: 2.8, phase: random()*6.28, anchor: true });
    const count = group === 0 ? 115 : 54;
    for (let i=0; i<count; i++) {
      const u=random()*2-1, angle=random()*Math.PI*2, radius=Math.pow(random(), .48)*(group===0?12:7.8);
      const p = new THREE.Vector3(Math.sqrt(1-u*u)*Math.cos(angle)*radius, u*radius*.8, Math.sqrt(1-u*u)*Math.sin(angle)*radius*.8);
      points.push({home:anchor.clone().add(p),group,size:random()>.94?1.4:.3+random()*.65,phase:random()*6.28,anchor:false});
    }
    const end=points.length;
    for(let i=start;i<end;i++) {
      const neighbors=[];
      for(let j=start;j<end;j++) if(i!==j) neighbors.push({j,d:points[i].home.distanceTo(points[j].home)});
      neighbors.sort((a,b)=>a.d-b.d);
      neighbors.slice(0, i===start?7:3).forEach(({j,d})=>{if(j>i&&d<7)edges.push([i,j]);});
    }
    groups.push({item,anchor,index:start});
    if(group>0) {
      let previous=0;
      for(let k=1;k<=8;k++) {
        const pos=anchor.clone().multiplyScalar(k/9); pos.z+=Math.sin(k/9*Math.PI)*4;
        const index=points.length;
        points.push({home:pos,group,size:.5,phase:random()*6.28,anchor:false});
        edges.push([previous,index]);previous=index;
      }
      edges.push([previous,start]);
    }
  });
  const stars=Array.from({length:650},()=>new THREE.Vector3((random()-.5)*250,(random()-.5)*180,(random()-.5)*190));
  return {points,edges,groups,stars};
}

export function mountConstellation(host, items, {onSelect, onReset, onNavigate} = {}) {
  const model=createNetwork(items);
  const scene=new THREE.Scene();
  const camera=new THREE.PerspectiveCamera(50,1,.1,500);
  const root=new THREE.Group();scene.add(root);
  const position=new Float32Array(model.points.length*3);
  const sizes=new Float32Array(model.points.map(p=>p.size));
  const colors=new Float32Array(model.points.length*3);
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.BufferAttribute(position,3).setUsage(THREE.DynamicDrawUsage));
  geometry.setAttribute('size',new THREE.BufferAttribute(sizes,1));
  geometry.setAttribute('color',new THREE.BufferAttribute(colors,3).setUsage(THREE.DynamicDrawUsage));
  const material=new THREE.ShaderMaterial({
    transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,vertexColors:true,
    uniforms:{pixelRatio:{value:1}},
    vertexShader:`attribute float size; uniform float pixelRatio; varying vec3 vColor; void main(){vColor=color; vec4 p=modelViewMatrix*vec4(position,1.); gl_PointSize=clamp(size*580./max(1.,-p.z)*pixelRatio,1.,90.*pixelRatio); gl_Position=projectionMatrix*p;}`,
    fragmentShader:`varying vec3 vColor; void main(){float d=length(gl_PointCoord-.5)*2.; if(d>1.) discard; float glow=exp(-d*d*6.)*.42+exp(-d*d*70.)*.85; gl_FragColor=vec4(vColor,glow);}`,
  });
  root.add(new THREE.Points(geometry,material));
  const linePosition=new Float32Array(model.edges.length*6);
  const lineColor=new Float32Array(model.edges.length*6);
  const lineGeometry=new THREE.BufferGeometry();
  lineGeometry.setAttribute('position',new THREE.BufferAttribute(linePosition,3).setUsage(THREE.DynamicDrawUsage));
  lineGeometry.setAttribute('color',new THREE.BufferAttribute(lineColor,3).setUsage(THREE.DynamicDrawUsage));
  const lineMaterial=new THREE.LineBasicMaterial({vertexColors:true,transparent:true,opacity:.3,depthWrite:false,blending:THREE.AdditiveBlending});
  root.add(new THREE.LineSegments(lineGeometry,lineMaterial));
  const starGeometry=new THREE.BufferGeometry().setFromPoints(model.stars);
  const starMaterial=new THREE.PointsMaterial({color:0xa9b9d9,size:.10,transparent:true,opacity:.55,sizeAttenuation:true,depthWrite:false});
  scene.add(new THREE.Points(starGeometry,starMaterial));
  const pulseGeometry=new THREE.BufferGeometry();
  const pulsePosition=new Float32Array(65*3);
  pulseGeometry.setAttribute('position',new THREE.BufferAttribute(pulsePosition,3));
  const pulseMaterial=new THREE.PointsMaterial({color:0xc6e3ff,size:.17,transparent:true,opacity:.85,blending:THREE.AdditiveBlending,depthWrite:false});
  root.add(new THREE.Points(pulseGeometry,pulseMaterial));

  let renderer, canvas, ctx, fallback=false;
  try {
    canvas=document.createElement('canvas');
    const context=canvas.getContext('webgl2',{alpha:true,antialias:true,powerPreference:'high-performance'});
    if(!context)throw new Error('WebGL unavailable');
    renderer=new THREE.WebGLRenderer({canvas,context,antialias:true,alpha:true});
    renderer.setClearColor(0x030508,0);
  } catch { fallback=true;canvas=document.createElement('canvas');ctx=canvas.getContext('2d'); }
  canvas.className='network-canvas';canvas.setAttribute('aria-hidden','true');host.append(canvas);
  host.dataset.renderer=fallback?'canvas-perspective':'webgl';
  host.dataset.nodes=model.points.length;
  host.dataset.transition='idle';
  const atmosphere=document.createElement('canvas');atmosphere.className='cosmos-atmosphere';atmosphere.setAttribute('aria-hidden','true');host.append(atmosphere);
  const atmosphereContext=atmosphere.getContext('2d');
  const nebula=document.createElement('div');nebula.className='cosmos-nebula';nebula.setAttribute('aria-hidden','true');host.prepend(nebula);
  const arrival=document.createElement('div');arrival.className='cosmos-arrival';arrival.setAttribute('aria-hidden','true');host.append(arrival);
  const flightCaption=document.createElement('p');flightCaption.className='cosmos-flight-caption';flightCaption.setAttribute('role','status');host.append(flightCaption);
  const previousStars=model.stars.map(()=>new THREE.Vector3(10,10,10));
  const meteorCycles=[{offset:.8,period:13.4,duration:1.2,x:.1,y:.15,dx:.30,dy:.19},{offset:7.4,period:13.4,duration:1.05,x:.68,y:.10,dx:.23,dy:.17}];
  let flight=null,flightProgress=0,arrived=false;
  host.dataset.meteors='0';
  const labels=document.createElement('div');labels.className='network-labels';host.append(labels);
  model.groups.forEach((group,i)=>{
    const button=document.createElement('button');button.className=`network-node ${i===0?'network-core':''}`;
    button.dataset.node=i;button.setAttribute('aria-label',`Explore ${group.item.title}`);
    const dot=document.createElement('span');dot.className='network-node-dot';
    const text=document.createElement('span');text.className='network-label-copy';
    const small=document.createElement('small');small.textContent=group.item.category;
    const title=document.createElement('strong');title.textContent=group.item.title;
    text.append(small,title);button.append(dot,text);labels.append(button);group.button=button;
    button.addEventListener('click',e=>{if(e.detail===0||dragDistance<5)focus(i);});
  });
  const media=matchMedia('(prefers-reduced-motion: reduce)');
  let paused=media.matches, width=1,height=1,aspect=1,time=0,lastTime=0,frame,disposed=false,selected=-1;
  let yaw=.08,pitch=.12,distance=100,targetYaw=.08,targetPitch=.12,targetDistance=88;
  let velocityX=0,velocityY=0,lastInput=0,hover=-1;
  const look=new THREE.Vector3(),desiredLook=new THREE.Vector3();
  const points=model.points.map(()=>new THREE.Vector3()),projected=model.points.map(()=>new THREE.Vector3());
  const world=new THREE.Vector3();
  const pointers=new Map();let dragDistance=0,lastPinch=0;
  const abort=new AbortController();const signal=abort.signal;
  const overviewDistance=()=>aspect<.8?145:aspect<1.2?110:86;
  const zoom=(factor)=>{if(flight)return;targetDistance=clamp(targetDistance*factor,16,180);lastInput=performance.now();};
  function cancelFlight() {
    flight=null;flightProgress=0;arrived=false;host.dataset.transition='idle';host.classList.remove('is-flying','has-arrived');
    host.style.setProperty('--arrival','0');flightCaption.textContent='';camera.fov=50;camera.updateProjectionMatrix();
  }
  function reset() {
    cancelFlight();
    selected=-1;desiredLook.set(0,0,0);targetDistance=overviewDistance();targetYaw=.08;targetPitch=.12;velocityX=velocityY=0;
    host.dataset.selected='';host.classList.remove('node-selected');
    model.groups.forEach(g=>g.button.setAttribute('aria-pressed','false'));onReset?.();
  }
  function focus(index) {
    if(flight||disposed||!model.groups[index])return;
    selected=index;targetDistance=aspect<.8?48:30;
    desiredLook.copy(points[model.groups[index].index]).applyMatrix4(root.matrixWorld);
    velocityX=velocityY=0;lastInput=performance.now();
    host.dataset.selected=String(index);host.classList.add('node-selected');
    model.groups.forEach((g,i)=>g.button.setAttribute('aria-pressed',String(i===index)));
    if(onNavigate){
      const destination=desiredLook.clone();
      const direction=camera.position.clone().sub(look).normalize();
      const side=new THREE.Vector3().crossVectors(direction,camera.up).normalize();
      flight={item:model.groups[index].item,elapsed:0,duration:media.matches?.12:1.6,start:camera.position.clone(),startLook:look.clone(),destination,end:destination.clone().addScaledVector(direction,5.5),side,arc:Math.min(5,distance*.06)};
      arrived=false;flightProgress=0;host.dataset.transition='flying';host.classList.add('is-flying');
      flightCaption.textContent=`Entering ${model.groups[index].item.title}`;
      pointers.clear();host.classList.remove('is-dragging');
    } else onSelect?.(model.groups[index].item);
  }
  function resize() {
    const rect=host.getBoundingClientRect();width=rect.width;height=rect.height;aspect=width/Math.max(height,1);
    camera.aspect=aspect;camera.updateProjectionMatrix();
    const dpr=Math.min(devicePixelRatio,width<760?1.5:2);
    if(renderer){renderer.setPixelRatio(dpr);renderer.setSize(width,height,false);material.uniforms.pixelRatio.value=dpr;}
    else{canvas.width=width*dpr;canvas.height=height*dpr;ctx?.setTransform(dpr,0,0,dpr,0,0);}
    atmosphere.width=width*dpr;atmosphere.height=height*dpr;atmosphereContext?.setTransform(dpr,0,0,dpr,0,0);
    if(selected<0)targetDistance=overviewDistance();
  }
  function pointerDown(e) {
    if(e.button>0||flight)return;
    if(!e.target.closest('button'))host.focus({preventScroll:true});
    pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});(e.target.closest('button') || host).setPointerCapture(e.pointerId);if(pointers.size===1)dragDistance=0;velocityX=velocityY=0;lastInput=performance.now();host.classList.add('is-dragging');
    if(pointers.size===2){const [a,b]=[...pointers.values()];lastPinch=Math.hypot(a.x-b.x,a.y-b.y);}
  }
  function pointerMove(e) {
    const p=pointers.get(e.pointerId);
    if(!p)return;
    const dx=e.clientX-p.x,dy=e.clientY-p.y;pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});dragDistance+=Math.hypot(dx,dy);lastInput=performance.now();
    if(pointers.size===2){const [a,b]=[...pointers.values()],next=Math.hypot(a.x-b.x,a.y-b.y);if(lastPinch>0&&next>0)zoom(lastPinch/next);lastPinch=next;return;}
    velocityX=-dx*.004;velocityY=-dy*.003;
    targetYaw+=velocityX;targetPitch=clamp(targetPitch+velocityY,-1.15,1.15);
  }
  function pointerUp(e) {pointers.delete(e.pointerId);lastPinch=0;if(!pointers.size){host.classList.remove('is-dragging');if(dragDistance<5&&selected>=0&&!e.target.closest('button'))reset();}if(host.hasPointerCapture(e.pointerId))host.releasePointerCapture(e.pointerId);}
  document.addEventListener('visibilitychange',()=>{lastTime=0;},{signal});
  host.addEventListener('pointerdown',pointerDown,{signal});host.addEventListener('pointermove',pointerMove,{signal});host.addEventListener('pointerup',pointerUp,{signal});host.addEventListener('pointercancel',pointerUp,{signal});
  host.addEventListener('wheel',e=>{e.preventDefault();zoom(Math.exp(clamp(e.deltaY,-200,200)*.002));},{passive:false,signal});
  host.addEventListener('keydown',e=>{
    if(flight&&!['Escape','0'].includes(e.key))return;
    if(e.target.closest('button,a')&&e.key!=='Escape')return;
    const actions={'ArrowLeft':()=>targetYaw-=.15,'ArrowRight':()=>targetYaw+=.15,'ArrowUp':()=>targetPitch=clamp(targetPitch+.12,-1.15,1.15),'ArrowDown':()=>targetPitch=clamp(targetPitch-.12,-1.15,1.15),'+':()=>zoom(.8),'=':()=>zoom(.8),'-':()=>zoom(1.25),'0':reset,'Escape':reset};
    if(actions[e.key]){e.preventDefault();actions[e.key]();lastInput=performance.now();}
  },{signal});
  labels.addEventListener('pointerover',e=>{const b=e.target.closest('[data-node]');hover=b?Number(b.dataset.node):-1;},{signal});
  labels.addEventListener('pointerleave',()=>hover=-1,{signal});
  const onReduced=()=>{paused=media.matches;if(media.matches&&flight){flight.duration=.12;flight.elapsed=0;}host.dispatchEvent(new CustomEvent('motionchange',{detail:paused}));};media.addEventListener('change',onReduced);
  function switchToFallback(e){e.preventDefault();if(disposed||fallback)return;renderer.dispose();renderer=null;canvas.remove();canvas=document.createElement('canvas');canvas.className='network-canvas';canvas.setAttribute('aria-hidden','true');ctx=canvas.getContext('2d');host.prepend(canvas);fallback=true;host.dataset.renderer='canvas-perspective';resize();}
  canvas.addEventListener('webglcontextlost',switchToFallback,{signal});
  const resizeObserver=new ResizeObserver(resize);resizeObserver.observe(host);resize();distance=media.matches?targetDistance:targetDistance*1.3;
  const sprite=document.createElement('canvas');sprite.width=sprite.height=64;
  const sc=sprite.getContext('2d');const glow=sc.createRadialGradient(32,32,0,32,32,32);glow.addColorStop(0,'rgba(246,250,255,1)');glow.addColorStop(.09,'rgba(228,241,255,.95)');glow.addColorStop(.22,'rgba(153,194,249,.38)');glow.addColorStop(.55,'rgba(115,158,232,.09)');glow.addColorStop(1,'rgba(100,150,240,0)');sc.fillStyle=glow;sc.fillRect(0,0,64,64);
  function paintCanvas() {
    if(!ctx)return;ctx.clearRect(0,0,width,height);
    model.stars.forEach(star=>{world.copy(star).project(camera);if(world.z>1||world.z<0||Math.abs(world.x)>1||Math.abs(world.y)>1)return;ctx.fillStyle='rgba(169,193,229,.23)';ctx.fillRect((world.x*.5+.5)*width,(-world.y*.5+.5)*height,1,1);});
    points.forEach((p,i)=>{projected[i].copy(p).applyMatrix4(root.matrixWorld).project(camera);});
    ctx.lineWidth=.65;
    model.edges.forEach(([a,b])=>{
      const pa=projected[a],pb=projected[b];if(pa.z>1||pb.z>1||pa.z<0||pb.z<0)return;
      const selectedEdge=selected<0||model.points[a].group===selected;
      ctx.strokeStyle=`rgba(143,184,235,${selectedEdge?.14:.035})`;ctx.beginPath();ctx.moveTo((pa.x*.5+.5)*width,(-pa.y*.5+.5)*height);ctx.lineTo((pb.x*.5+.5)*width,(-pb.y*.5+.5)*height);ctx.stroke();
    });
    ctx.globalCompositeOperation='lighter';
    points.forEach((p,i)=>{
      const n=model.points[i],screen=projected[i];if(screen.z>1||screen.z<0||Math.abs(screen.x)>1.15||Math.abs(screen.y)>1.15)return;
      world.copy(p).applyMatrix4(root.matrixWorld);
      const size=clamp(n.size*660/world.distanceTo(camera.position),2,85);
      ctx.globalAlpha=selected>=0&&n.group!==selected?.24:.83;
      ctx.drawImage(sprite,(screen.x*.5+.5)*width-size/2,(-screen.y*.5+.5)*height-size/2,size,size);
    });
    ctx.globalAlpha=.65;
    for(let i=0;i<65;i++){world.fromArray(pulsePosition,i*3).applyMatrix4(root.matrixWorld).project(camera);if(world.z>1||world.z<0)continue;const size=3.5;ctx.drawImage(sprite,(world.x*.5+.5)*width-size/2,(-world.y*.5+.5)*height-size/2,size,size);}
    ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';
  }
  // A small shared overlay keeps atmospheric trails identical in WebGL and Canvas.
  // Flight trails use the projected motion of the actual 3D stars, not a screen flash.
  function paintAtmosphere() {
    const c=atmosphereContext;if(!c)return;
    c.clearRect(0,0,width,height);
    let active=0;
    if(!media.matches){
      for(const meteor of meteorCycles){
        const phase=(time-meteor.offset)%meteor.period;
        if(time<meteor.offset||phase<0||phase>meteor.duration)continue;
        const progress=phase/meteor.duration,envelope=Math.sin(progress*Math.PI);
        const x=(meteor.x+meteor.dx*progress)*width,y=(meteor.y+meteor.dy*progress)*height;
        const tx=x-meteor.dx*width*.22,ty=y-meteor.dy*height*.22;
        const tail=c.createLinearGradient(tx,ty,x,y);tail.addColorStop(0,'rgba(125,132,196,0)');tail.addColorStop(.65,`rgba(145,173,213,${envelope*.24})`);tail.addColorStop(1,`rgba(237,234,222,${envelope*.78})`);
        c.strokeStyle=tail;c.lineWidth=1;c.beginPath();c.moveTo(tx,ty);c.lineTo(x,y);c.stroke();
        c.fillStyle=`rgba(238,237,225,${envelope*.9})`;c.beginPath();c.arc(x,y,.9,0,Math.PI*2);c.fill();active++;
      }
      const strength=flight?Math.sin(flightProgress*Math.PI)**2:0;
      model.stars.forEach((star,index)=>{
        world.copy(star).project(camera);const previous=previousStars[index];
        if(strength>.02&&world.z>0&&world.z<1&&previous.z>0&&previous.z<1&&Math.abs(world.x)<1.1&&Math.abs(world.y)<1.1){
          const x=(world.x*.5+.5)*width,y=(-world.y*.5+.5)*height;
          let dx=(world.x-previous.x)*width*.5*3,dy=-(world.y-previous.y)*height*.5*3;
          const length=Math.hypot(dx,dy),limit=Math.min(76,width*.07);if(length>limit){dx*=limit/length;dy*=limit/length;}
          c.strokeStyle=`rgba(174,196,224,${strength*.24})`;c.lineWidth=.7;c.beginPath();c.moveTo(x-dx,y-dy);c.lineTo(x,y);c.stroke();
        }
        previous.copy(world);
      });
    }
    host.dataset.meteors=String(active);
    const drift=media.matches?0:Math.sin(time*.045)*2;
    nebula.style.transform=`translate3d(${drift-yaw*.9}%,${Math.cos(time*.035)-pitch*.6}%,0) rotate(-18deg)`;
  }
  function animate(now) {
    if(disposed)return;frame=requestAnimationFrame(animate);
    const elapsed=(now-(lastTime||now))/1000,dt=Math.min(elapsed,.05);lastTime=now;
    if(document.hidden)return;
    if(!paused)time+=dt;
    if(!pointers.size&&!flight){
      if(!media.matches){targetYaw+=velocityX*.45;targetPitch=clamp(targetPitch+velocityY*.45,-1.15,1.15);}
      velocityX*=Math.exp(-dt*7);velocityY*=Math.exp(-dt*7);
      if(!paused&&selected<0&&now-lastInput>3500)targetYaw+=dt*.018;
    }
    const damping=media.matches?1:1-Math.exp(-dt*5);
    if(!flight&&!arrived){yaw=mix(yaw,targetYaw,damping);pitch=mix(pitch,targetPitch,damping);distance=mix(distance,targetDistance,damping);}
    root.rotation.set(Math.sin(time*.07)*.035,Math.sin(time*.045)*.09,Math.sin(time*.06)*.025);root.updateMatrixWorld();
    model.points.forEach((p,i)=>{
      const amplitude=p.anchor?.2:.55;
      points[i].copy(p.home);points[i].x+=Math.sin(time*.24+p.phase)*amplitude;points[i].y+=Math.cos(time*.19+p.phase)*amplitude;points[i].z+=Math.sin(time*.21+p.phase*2)*amplitude;
      points[i].toArray(position,i*3);
      const lit=selected<0?1:p.group===selected?1.25:.25;
      const intensity=lit*(hover===p.group?1.3:1);
      colors.set([.64*intensity,.79*intensity,intensity],i*3);
    });
    if(flight){
      flight.elapsed+=elapsed;flightProgress=clamp(flight.elapsed/flight.duration,0,1);
      const t=flightProgress,eased=t*t*t*(t*(t*6-15)+10);
      if(!media.matches){
        look.lerpVectors(flight.startLook,flight.destination,eased);
        camera.position.lerpVectors(flight.start,flight.end,eased).addScaledVector(flight.side,Math.sin(t*Math.PI)*flight.arc);
        distance=camera.position.distanceTo(look);camera.fov=50+Math.sin(t*Math.PI)*6;camera.updateProjectionMatrix();
      }
      host.style.setProperty('--arrival',String(clamp((t-.78)/.22,0,1)));
    } else if(!arrived) {
      if(selected>=0)desiredLook.copy(points[model.groups[selected].index]).applyMatrix4(root.matrixWorld);
      look.lerp(desiredLook,damping);
      camera.position.set(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch)).multiplyScalar(distance).add(look);
    }
    camera.lookAt(look);camera.updateMatrixWorld();
    model.edges.forEach(([a,b],i)=>{points[a].toArray(linePosition,i*6);points[b].toArray(linePosition,i*6+3);const lit=selected<0?.5:model.points[a].group===selected?.9:.08;lineColor.set([lit*.6,lit*.8,lit,lit*.6,lit*.8,lit],i*6);});
    for(let i=0;i<65;i++){const edge=model.edges[(i*19)%model.edges.length],t=(time*.13+i*.137)%1;world.lerpVectors(points[edge[0]],points[edge[1]],t).toArray(pulsePosition,i*3);}
    geometry.attributes.position.needsUpdate=true;geometry.attributes.color.needsUpdate=true;lineGeometry.attributes.position.needsUpdate=true;lineGeometry.attributes.color.needsUpdate=true;pulseGeometry.attributes.position.needsUpdate=true;
    if(renderer)renderer.render(scene,camera);else paintCanvas();
    paintAtmosphere();
    const occupied=[];
    [...model.groups].sort((a,b)=>Number(b===model.groups[selected])-Number(a===model.groups[selected])).forEach(group=>{
      world.copy(points[group.index]).applyMatrix4(root.matrixWorld).project(camera);
      const x=(world.x*.5+.5)*width,y=(-world.y*.5+.5)*height,button=group.button;
      const visible=world.z<1&&world.z>0&&x>25&&x<width-35&&y>85&&y<height-100;
      const box={x:x+12,y:y-15,w:aspect<.8?130:170,h:45};
      const overlap=occupied.some(b=>Math.abs(b.x-box.x)<(b.w+box.w)/2&&Math.abs(b.y-box.y)<42);
      const show=visible&&!overlap&&!flight;
      button.style.visibility=show?'visible':'hidden';button.tabIndex=show?0:-1;
      if(show){occupied.push(box);button.style.left=`${x}px`;button.style.top=`${y}px`;button.classList.toggle('label-left',x>width*.72);button.classList.toggle('is-selected',group===model.groups[selected]);}
    });
    host.dataset.distance=distance.toFixed(2);host.dataset.yaw=yaw.toFixed(3);host.dataset.time=time.toFixed(2);host.dataset.ready='true';
    if(flight&&flightProgress>=1){
      const item=flight.item;flight=null;arrived=true;host.dataset.transition='idle';host.classList.add('has-arrived');
      onNavigate?.(item);
    }
  }
  frame=requestAnimationFrame(animate);
  return {
    zoomIn:()=>zoom(.75),zoomOut:()=>zoom(1.33),reset,focus,
    toggleMotion(){paused=!paused;return paused;},get paused(){return paused;},
    dispose(){disposed=true;cancelFlight();cancelAnimationFrame(frame);abort.abort();resizeObserver.disconnect();media.removeEventListener('change',onReduced);geometry.dispose();material.dispose();lineGeometry.dispose();lineMaterial.dispose();starGeometry.dispose();starMaterial.dispose();pulseGeometry.dispose();pulseMaterial.dispose();renderer?.dispose();canvas.remove();labels.remove();atmosphere.remove();nebula.remove();arrival.remove();flightCaption.remove();},
  };
}
