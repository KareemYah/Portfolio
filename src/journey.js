import * as THREE from 'three';
import { renderCuratedProject } from './practice.js';
import './journey.css';

const esc = (s = '') => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const diagonalArrow = '<svg class="journey-arrow" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M5 19 19 5M5 5h14v14" stroke="currentColor" stroke-width="1.4"/></svg>';
const clamp = THREE.MathUtils.clamp;
const smooth = THREE.MathUtils.smoothstep;

/** Native scrolling drives a camera through photographs, not a scroll interceptor. */
export function mountImageJourney(container, project) {
  const chapters = project.journey || [];
  const media = matchMedia('(prefers-reduced-motion: reduce)');
  const abort = new AbortController();
  const { signal } = abort;
  container.innerHTML = `<article class="image-journey" aria-label="${esc(project.title)} photographic journey">
    <section class="journey-scroll" style="--chapters:${chapters.length}">
      <div class="journey-stage">
        <div class="journey-atmosphere" aria-hidden="true"></div>
        <div class="journey-visuals">${chapters.map((chapter,i) => `<figure class="journey-frame" data-chapter="${i}"><img src="${esc(chapter.src)}" alt="${esc(chapter.alt)}" ${i===0?'fetchpriority="high"':''} decoding="async"><figcaption><span>${String(i+1).padStart(2,'0')} / ${esc(chapter.title)}</span><p>${esc(chapter.caption)}</p></figcaption></figure>`).join('')}</div>
        <div class="journey-canvas" aria-hidden="true"></div>
        <div class="journey-topline"><a href="#/">← The universe</a><a class="journey-explore" href="#/work/lifta/models/1"><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="m12 2 9 5v10l-9 5-9-5V7l9-5ZM3 7l9 5 9-5m-9 5v10"/></svg>Explore 3D models</a><a href="#/work">All work ${diagonalArrow}</a></div>
        <div class="journey-title"><p class="journey-eyebrow">${esc(project.location)} <span>OPENVL / FIELD RECORD</span></p><h1>${esc(project.title)}</h1><p class="journey-deck">A place.<br>A record.<br>A continuing memory.</p></div>
        <div class="journey-caption" aria-live="polite" aria-atomic="true"><span class="journey-chapter-number">01 / 04</span><h2>${esc(chapters[0]?.title)}</h2><p>${esc(chapters[0]?.caption)}</p></div>
        <div class="journey-bottom"><span class="journey-hint">SCROLL TO TRAVEL <span>↓</span><small>Swipe upward on touch</small></span><nav class="journey-chapters" aria-label="Photographic chapters">${chapters.map((chapter,i)=>`<button aria-label="Chapter ${i+1}: ${esc(chapter.title)}" ${i===0?'aria-current="step"':''} data-go="${i}"><span>${String(i+1).padStart(2,'0')}</span><i></i></button>`).join('')}</nav><button class="journey-skip">Read the project ${diagonalArrow}</button></div>
        <div class="journey-progress" aria-hidden="true"><span></span></div>
      </div>
    </section>
    <div class="journey-details" id="lifta-record" tabindex="-1"></div>
  </article>`;
  const root = container.querySelector('.image-journey');
  const scroll = root.querySelector('.journey-scroll');
  const stage = root.querySelector('.journey-stage');
  const canvasHost = root.querySelector('.journey-canvas');
  const figures = [...root.querySelectorAll('.journey-frame')];
  const images = figures.map(f=>f.querySelector('img'));
  const buttons = [...root.querySelectorAll('[data-go]')];
  const details = root.querySelector('.journey-details');
  const disposeDetails = renderCuratedProject(details, {...project, journey:undefined});
  const detailTitle = details.querySelector('h1');
  if(detailTitle){const h2=document.createElement('h2');h2.className='journey-record-title';h2.textContent='The record of a place.';detailTitle.replaceWith(h2);}
  const caption = root.querySelector('.journey-caption');
  const progressBar = root.querySelector('.journey-progress span');
  let disposed=false, frame=0, target=0, position=0, last=0, active=-1;
  let renderer, scene, camera, dust, dustMaterial, dustGeometry;
  const meshes=[], textures=[];
  let width=1,height=1;
  const staticMode=()=>media.matches || innerHeight<640;
  const setMode=()=>{root.classList.toggle('journey-reduced',staticMode());root.dataset.motion=media.matches?'reduced':staticMode()?'compact':'spatial';resize();updateTarget();};

  function updateTarget() {
    const rect=scroll.getBoundingClientRect();
    target=clamp(-rect.top/Math.max(1,scroll.offsetHeight-innerHeight),0,1)*(chapters.length-1);
    if(staticMode()) target=clamp((-rect.top+innerHeight*.3)/Math.max(1,rect.height/chapters.length),0,chapters.length-1);
  }
  function goTo(index) {
    if(staticMode()) figures[index].scrollIntoView({behavior:'instant',block:'center'});
    else window.scrollTo({top:scroll.getBoundingClientRect().top+scrollY+index/(chapters.length-1)*(scroll.offsetHeight-innerHeight),behavior:'smooth'});
  }
  buttons.forEach(button=>button.addEventListener('click',()=>goTo(Number(button.dataset.go)),{signal}));
  root.querySelector('.journey-skip').addEventListener('click',()=>{details.scrollIntoView({behavior:staticMode()?'instant':'smooth'});details.focus({preventScroll:true});},{signal});
  window.addEventListener('scroll',updateTarget,{passive:true,signal});
  window.addEventListener('resize',setMode,{signal});
  media.addEventListener('change',setMode,{signal});

  function resize() {
    const rect=stage.getBoundingClientRect();width=Math.max(1,rect.width);height=Math.max(1,staticMode()?innerHeight:rect.height);
    if(!renderer)return;
    renderer.setPixelRatio(Math.min(devicePixelRatio,width<700?1.5:2));renderer.setSize(width,height,false);
    camera.aspect=width/height;camera.updateProjectionMatrix();
    const viewHeight=2*Math.tan(THREE.MathUtils.degToRad(camera.fov/2))*10;
    const viewWidth=viewHeight*camera.aspect;
    meshes.forEach((mesh,i)=>{
      const ratio=images[i].naturalWidth/Math.max(1,images[i].naturalHeight);
      const maxWidth=viewWidth*(width<700?.91:.65),maxHeight=viewHeight*(width<700?.56:.78);
      const w=Math.min(maxWidth,maxHeight*ratio);
      mesh.scale.set(w,w/ratio,1);mesh.position.x=width<700?0:viewWidth*.14;mesh.position.y=width<700?.15:.1;
    });
  }
  async function setupScene() {
    if(staticMode())return;
    try {
      const canvas=document.createElement('canvas');
      const context=canvas.getContext('webgl2',{alpha:true,antialias:true,powerPreference:'low-power'});
      if(!context)throw new Error('No WebGL');
      renderer=new THREE.WebGLRenderer({canvas,context,antialias:true,alpha:true});
      renderer.setClearColor(0x080d10,0);renderer.outputColorSpace=THREE.SRGBColorSpace;
      scene=new THREE.Scene();camera=new THREE.PerspectiveCamera(45,1,.1,140);
      const imageReady=await Promise.allSettled(images.map(img=>img.decode()));
      if(disposed){renderer.dispose();return;}
      if(imageReady.some(result=>result.status==='rejected'))throw new Error('Image unavailable');
      images.forEach((img,i)=>{
        const texture=new THREE.Texture(img);texture.colorSpace=THREE.SRGBColorSpace;texture.needsUpdate=true;
        texture.anisotropy=Math.min(renderer.capabilities.getMaxAnisotropy(),4);textures.push(texture);
        const material=new THREE.MeshBasicMaterial({map:texture,transparent:true,depthWrite:false});
        const mesh=new THREE.Mesh(new THREE.PlaneGeometry(1,1),material);mesh.position.z=-i*18;mesh.renderOrder=chapters.length-i;
        meshes.push(mesh);scene.add(mesh);
      });
      const positions=new Float32Array(300*3);
      let seed=39;const random=()=>{seed=(seed*16807)%2147483647;return(seed-1)/2147483646;};
      for(let i=0;i<300;i++)positions.set([(random()-.5)*65,(random()-.5)*40,-random()*90],i*3);
      dustGeometry=new THREE.BufferGeometry();dustGeometry.setAttribute('position',new THREE.BufferAttribute(positions,3));
      dustMaterial=new THREE.PointsMaterial({color:0xc6d7d5,size:.025,transparent:true,opacity:.45,depthWrite:false});
      dust=new THREE.Points(dustGeometry,dustMaterial);scene.add(dust);
      canvas.addEventListener('webglcontextlost',event=>{event.preventDefault();renderer?.dispose();renderer=null;canvas.remove();root.classList.remove('journey-webgl');root.dataset.renderer='images';},{signal});
      canvasHost.append(canvas);resize();root.classList.add('journey-webgl');root.dataset.renderer='webgl';
    } catch {
      renderer?.dispose();renderer=null;root.classList.remove('journey-webgl');root.dataset.renderer='images';
    }
  }
  function paint(now) {
    if(disposed)return;
    frame=requestAnimationFrame(paint);
    if(document.hidden){last=now;return;}
    const dt=Math.min((now-(last||now))/1000,.05);last=now;
    position=THREE.MathUtils.lerp(position,target,staticMode()?1:1-Math.exp(-dt*9));
    stage.dataset.progress=position.toFixed(3);
    const index=clamp(Math.round(position),0,chapters.length-1);
    if(index!==active){
      active=index;stage.dataset.chapter=String(index+1);
      caption.querySelector('.journey-chapter-number').textContent=`${String(index+1).padStart(2,'0')} / ${String(chapters.length).padStart(2,'0')}`;
      caption.querySelector('h2').textContent=chapters[index].title;caption.querySelector('p').textContent=chapters[index].caption;
      buttons.forEach((b,i)=>i===index?b.setAttribute('aria-current','step'):b.removeAttribute('aria-current'));
      figures.forEach((f,i)=>f.classList.toggle('is-current',i===index));
    }
    progressBar.style.transform=`scaleX(${position/Math.max(1,chapters.length-1)})`;
    stage.style.setProperty('--journey-travel',String(position));
    if(!staticMode()){
      if(renderer&&meshes.length===chapters.length){
        camera.position.set(0,0,10-position*18);
        meshes.forEach((mesh,i)=>{
          const distance=camera.position.z-mesh.position.z;
          mesh.material.opacity=smooth(distance,.8,5)*(1-smooth(distance,13,32));
          mesh.visible=distance>.1&&distance<36;
          mesh.rotation.y=Math.sin((position-i)*.8)*.055;
        });
        renderer.render(scene,camera);
      } else figures.forEach((figure,i)=>{
        const delta=position-i;figure.style.opacity=String(clamp(1-Math.abs(delta)*1.35,0,1));
        figure.style.transform=`scale(${1+clamp(delta,-1,1)*.14})`;
      });
    }
  }
  root.dataset.renderer='images';setMode();setupScene();frame=requestAnimationFrame(paint);
  return ()=>{
    disposed=true;abort.abort();cancelAnimationFrame(frame);disposeDetails?.();
    meshes.forEach(mesh=>{mesh.geometry.dispose();mesh.material.dispose();});textures.forEach(texture=>texture.dispose());
    dustGeometry?.dispose();dustMaterial?.dispose();renderer?.dispose();
  };
}
