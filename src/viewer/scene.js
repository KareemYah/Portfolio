import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
const V = T.Vector3;
const rad = T.MathUtils.degToRad;

// Decode quantized positions before applying world matrices. Doing transforms
// on the integer attributes directly would clamp survey coordinates to ±1.
export async function decodeModel(bytes) {
  const { scene } = await loader.parseAsync(bytes,'');
  const surfaces=[];
  scene.updateMatrixWorld(true);
  scene.traverse(node=>{
    if(!node.isMesh)return;
    const source=node.geometry;
    const geo=new T.BufferGeometry();
    for(const name of ['position','normal']) {
      const attr=source.getAttribute(name);
      if (!attr) continue;
      const buf=new T.Float32BufferAttribute(new Float32Array(attr.count*3),3);
      for(let i=0;i<attr.count;i++)buf.setXYZ(i,attr.getX(i),attr.getY(i),attr.getZ(i));
      geo.setAttribute(name,buf);
    }
    geo.setIndex(source.index?.clone() || null);
    if(!geo.index)geo.setIndex(Array.from({length:geo.attributes.position.count},(_,i)=>i));
    if(!geo.attributes.normal)geo.computeVertexNormals();
    geo.applyMatrix4(node.matrixWorld);
    surfaces.push(geo);
    source.dispose();
    node.material.dispose();
  });
  if(!surfaces.length)throw new Error('No surfaces');
  const geometry=surfaces.length===1 ? surfaces[0] : mergeGeometries(surfaces);
  if(surfaces.length>1)surfaces.forEach(g=>g.dispose());
  geometry.computeBoundingBox();
  const offset=geometry.boundingBox.getCenter(new V()).negate();
  offset.y=-geometry.boundingBox.min.y;
  geometry.translate(offset.x,offset.y,offset.z);
  geometry.computeBoundingSphere();
  return geometry;
}

// Solve each of the four perspective frustum inequalities against the actual
// vertices. A box alone leaves large margins on irregular sloping plots.
export function fitModel(geometry,view,camera,usableW,usableH,screenHeight) {
  const [az,el]=view;
  const z=new V().setFromSphericalCoords(1,rad(90-el),rad(az));
  const x=new V().crossVectors(camera.up,z).normalize(), y=new V().crossVectors(z,x);
  const unit=Math.tan(rad(camera.fov/2))/screenHeight;
  const sx=usableW*unit,sy=usableH*unit;
  const pts=geometry.attributes.position;
  const v=new V();
  let left=-Infinity,right=-Infinity,bottom=-Infinity,top=-Infinity;
  for(let i=0;i<pts.count;i++){
    v.fromBufferAttribute(pts,i);
    const a=v.dot(x),b=v.dot(y),d=v.dot(z);
    left=Math.max(left,d-a/sx);right=Math.max(right,d+a/sx);
    bottom=Math.max(bottom,d-b/sy);top=Math.max(top,d+b/sy);
  }
  const distance=Math.max((left+right)/2,(bottom+top)/2);
  const target=x.multiplyScalar((right-left)*sx*.5).add(y.multiplyScalar((top-bottom)*sy*.5));
  const position=z.multiplyScalar(distance).add(target);
  return {position,target,distance};
}

export function createStage(canvas,{thumbnail=false,coarse=false,onDirty=()=>{}}={}) {
  const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true,powerPreference:'high-performance',preserveDrawingBuffer:thumbnail});
  renderer.setClearColor(0,0);
  const scene=new T.Scene();
  const camera=new T.PerspectiveCamera(33,1,.05,1500);
  camera.rotation.order='YXZ';
  const sun=new T.DirectionalLight(0xfff1d9,2.30);
  const ambient=new T.HemisphereLight(0xfffaf4,0x858da6,1.13);
  const rim=new T.DirectionalLight(0xdce9ff,1.1);
  scene.add(sun,sun.target,ambient,rim);
  const clay=new T.MeshStandardMaterial({color:0xefe4d2,side:T.DoubleSide,roughness:.94});
  const line=new T.LineBasicMaterial({color:0x342619,transparent:true,opacity:.29,depthWrite:false});
  const wire=new T.MeshBasicMaterial({color:0xf5c17a,wireframe:true,transparent:true,opacity:.25,depthWrite:false});
  const ground=new T.Mesh(new T.PlaneGeometry(1,1),new T.ShadowMaterial({opacity:.38,transparent:true,depthWrite:false}));
  ground.rotation.x=-Math.PI/2;
  ground.position.y=-.035;ground.receiveShadow=true;ground.renderOrder=-3;
  const grid=makeGrid();
  // A single instanced draw marks the five-metre lattice without duplicating
  // the unique masonry. The building itself is already a merged draw call.
  const marks=new T.InstancedMesh(new T.CircleGeometry(.072,8).rotateX(-Math.PI/2),
    new T.MeshBasicMaterial({color:0xc2c6ce,transparent:true,opacity:.34,depthWrite:false}),1024);
  marks.renderOrder=-2;
  if(!thumbnail)scene.add(grid,ground,marks);
  let edgeWorker,edges,mesh,wireMesh,quality=1,width=1,height=1,lost=false;
  let dirty=true,disposed=false,slow=0,fast=0;
  const shadowSize=coarse||thumbnail?1024:1536;
  renderer.shadowMap.type=T.BasicShadowMap;
  renderer.shadowMap.autoUpdate=false;
  sun.shadow.mapSize.setScalar(shadowSize);
  sun.shadow.normalBias=.025;
  sun.shadow.bias=-.00025;
  sun.shadow.intensity=.79;
  camera.add(new T.DirectionalLight(0xf8f6ed,.42));
  const fill=camera.children.at(-1);
  fill.position.set(.6,1,1);
  camera.add(fill.target);
  scene.add(camera);
  function setQuality(value){
    quality=value;
    renderer.shadowMap.enabled=quality>=.8;
    renderer.shadowMap.needsUpdate=true;
    sun.castShadow=renderer.shadowMap.enabled;
    clay.needsUpdate=true;
    ground.visible=renderer.shadowMap.enabled&&!wireMesh?.visible;
    if(edges)edges.visible=quality>=.64&&!wireMesh.visible;
    resize(width,height);
  }
  function sample(dt) {
    // Use consecutive *active* frames only. A still camera costs no redraws.
    if(dt<=0)return;
    slow=dt>.038?slow+1:Math.max(0,slow-1);
    fast=dt<.021?fast+1:0;
    if(slow>=7&&quality>.5){setQuality(Math.max(.5,quality-.25));slow=fast=0;}
    if(fast>200&&quality<1){setQuality(quality+.25);slow=fast=0;}
  }
  function resize(w,h,shift=stage.shift,dpr=stage.dpr){
    stage.dpr=dpr;
    width=Math.max(1,w); height=Math.max(1,h);stage.shift=shift;
    renderer.setPixelRatio(thumbnail?1:Math.min(2,dpr)*quality);
    renderer.setSize(width,height,false);
    camera.aspect=width/height;
    camera.setViewOffset(width,height,0,shift,width,height);
    dirty=true;
  }
  function clear(){
    edgeWorker?.terminate();edgeWorker=null;
    if(edges){scene.remove(edges);edges.geometry.dispose();edges=null;}
    if(mesh){scene.remove(mesh,wireMesh);mesh.geometry.dispose();wireMesh=mesh=null;}
  }
  function apply(geo,view) {
    clear();
    mesh=new T.Mesh(geo,clay);mesh.receiveShadow=mesh.castShadow=true;
    wireMesh=new T.Mesh(geo,wire);wireMesh.visible=false;
    scene.add(mesh,wireMesh);
    const radius=geo.boundingSphere.radius;
    const center=geo.boundingBox.getCenter(new V());
    const lightAxis=new V().setFromSphericalCoords(radius*3,rad(45),rad(view[0]-61));
    sun.position.copy(center).add(lightAxis);
    rim.position.copy(lightAxis).negate();rim.position.y=radius*1.4;
    sun.target.position.copy(center);
    Object.assign(sun.shadow.camera,{left:-radius*1.3,right:radius*1.3,top:radius*1.3,bottom:-radius*1.3,near:.1,far:radius*6});
    sun.shadow.camera.updateProjectionMatrix();
    grid.scale.setScalar(radius*10);
    grid.material.uniforms.extent.value=radius;
    ground.scale.setScalar(radius*4);
    marks.count=0;
    const limit=Math.min(15,Math.ceil(radius*.4)),matrix=new T.Matrix4();
    for(let x=-limit;x<=limit;x++) for(let z=-limit;z<=limit;z++){
      const f=Math.min(1,2-Math.hypot(x,z)*5/radius);
      if(f>0)marks.setMatrixAt(marks.count++,matrix.makeScale(f,1,f).setPosition(x*5,-.045,z*5));
    }
    marks.instanceMatrix.needsUpdate=true;
    marks.computeBoundingSphere();
    renderer.shadowMap.needsUpdate=true;
    camera.far=radius*70;camera.updateProjectionMatrix();
    if(!thumbnail&&typeof Worker!=='undefined') {
      edgeWorker=new Worker(new URL('./creases.worker.js',import.meta.url),{type:'module'});
      edgeWorker.onmessage=({data})=>{
        if(mesh?.geometry!==geo||disposed)return;
        const g=new T.BufferGeometry();
        g.setAttribute('position',new T.BufferAttribute(data,3));
        edges=new T.LineSegments(g,line);
        edges.visible=quality>=.64&&!wireMesh.visible;
        scene.add(edges);edgeWorker.terminate();edgeWorker=null;
        dirty=true;onDirty();
      };
      edgeWorker.postMessage({positions:geo.attributes.position.array,indices:geo.index.array});
    }
    toggleWire(false);
    dirty=true;
  }
  function toggleWire(on){
    if(!mesh)return;
    wireMesh.visible=on;
    mesh.visible=!on;
    ground.visible=!on&&renderer.shadowMap.enabled;
    if(edges)edges.visible=!on&&quality>=.64;
    dirty=true;
  }
  function draw(){
    if(disposed||lost)return;
    renderer.render(scene,camera);
    dirty=false;
  }
  // Submitting a draw can finish well before the building is visible. Only
  // wait on the first frame of each model, without blocking input or animation.
  async function firstFrameReady(){
    const gl=renderer.getContext();
    const fence=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0);
    if(!fence)return;
    gl.flush();
    const deadline=performance.now()+4000;
    try{
      while(!disposed&&!lost&&performance.now()<deadline){
        await new Promise(resolve=>setTimeout(resolve,16));
        if(gl.clientWaitSync(fence,0,0)!==gl.TIMEOUT_EXPIRED)break;
      }
    }finally{gl.deleteSync(fence);}
  }
  function dispose(){
    disposed=true;
    clear();
    marks.dispose();
    for(const o of [grid,ground,marks]){o.geometry.dispose();o.material.dispose();}
    [clay,line,wire,sun.shadow].forEach(o=>o.dispose());
    renderer.dispose();
  }
  const stage={camera,scene,shift:0,dpr:globalThis.devicePixelRatio||1,apply,dispose,resize,sample,draw,firstFrameReady,toggleWire,
    get mesh(){return mesh},get dirty(){return dirty},
    context(on){lost=!on;dirty=true;renderer.shadowMap.needsUpdate=true;}};
  setQuality(1);
  return stage;
}

// The plane is a single anti-aliased grid in world metres. It fades before
// the horizon so it never creates a visible edge behind the survey.
function makeGrid(){
  const grid=new T.Mesh(new T.PlaneGeometry(1,1),new T.ShaderMaterial({
    transparent:true,depthWrite:false,uniforms:{extent:{value:1}},
    vertexShader:`varying vec3 wp;
      void main(){vec4 p=modelMatrix*vec4(position,1.);wp=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}`,
    fragmentShader:`varying vec3 wp;
      uniform float extent;
      float lines(float k){
        vec2 q=wp.xz/k;
        vec2 b=max(fwidth(q),vec2(.0001));
        vec2 d=abs(fract(q-.5)-.5)/b;
        return (1.-min(min(d.x,d.y),1.))*(1.-smoothstep(.3,1.,max(b.x,b.y)));
      }
      void main(){
        float d=length(wp.xz)/extent;
        float a=(.085*lines(1.)+.065*lines(5.))*(1.-smoothstep(.5,2.7,d));
        vec3 tint=vec3(.56,.60,.65);
        float shade=exp(-3.4*d*d)*.86;
        gl_FragColor=vec4(tint*a/max(.00001,a+shade),a+shade);
      }`
  }));
  grid.rotation.x=-Math.PI/2;grid.position.y=-.06;grid.renderOrder=-4;
  return grid;
}
