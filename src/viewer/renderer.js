import {BufferAttribute,BufferGeometry,DoubleSide,Mesh,MeshBasicMaterial,PerspectiveCamera} from 'three';
import {createStage,decodeModel} from './scene.js';

export function rendererFor(canvas,notify) {
  const coarse=matchMedia('(pointer:coarse)').matches;
  if (!canvas.transferControlToOffscreen || !globalThis.Worker) {
    const stage=createStage(canvas,{coarse});
    stage.load=decodeModel;
    stage.paint=async(callback,active,firstFrame)=>{
      stage.draw();
      if(firstFrame){
        stage.busy=true;
        try{await stage.firstFrameReady();}finally{stage.busy=false;}
      }
      callback();
    };
    return stage;
  }
  const worker=new Worker(new URL('./render.worker.js',import.meta.url),{type:'module'});
  const target=canvas.transferControlToOffscreen();
  worker.postMessage({type:'init',canvas:target,coarse},[target]);
  const camera=new PerspectiveCamera(33,1,.05,1500);
  camera.rotation.order='YXZ';
  let pending, painting=false, dirty=true, wire=false, id=0, disposePaint, failed=false;
  const material=new MeshBasicMaterial({side:DoubleSide});
  const cancel=()=>pending?.reject(new DOMException('Replaced','AbortError'));
  const stage={
    camera,mesh:null,shift:0,
    get dirty(){return dirty;},
    get busy(){return painting;},
    resize(w,h,shift=0){
      stage.shift=shift;
      camera.aspect=w/h;
      camera.setViewOffset(w,h,0,shift,w,h);
      worker.postMessage({type:'size',w,h,shift,dpr:Math.min(2,devicePixelRatio||1)});
      dirty=true;
    },
    load(bytes,view){
      if(failed)return Promise.reject(Error('WebGL unavailable'));
      cancel();id++;
      return new Promise((resolve,reject)=>{
        pending={resolve,reject};
        worker.postMessage({type:'load',id,view,bytes});
      });
    },
    apply(g){
      stage.mesh?.geometry.dispose();
      stage.mesh=new Mesh(g,material);
      camera.far=g.boundingSphere.radius*70;camera.updateProjectionMatrix();
      wire=false;dirty=true;
    },
    toggleWire(value){wire=value;dirty=true;},
    sample(){},context(){},
    paint(callback,active,firstFrame){
      dirty=false;painting=true;disposePaint=callback;
      camera.updateMatrixWorld();
      worker.postMessage({type:'draw',id,position:camera.position.toArray(),rotation:camera.quaternion.toArray(),
        projection:camera.projectionMatrix.toArray(),wire,active,firstFrame});
    },
    dispose(){cancel();worker.terminate();stage.mesh?.geometry.dispose();material.dispose();}
  };
  function fail(){
    failed=true;pending?.reject(Error('WebGL unavailable'));pending=null;painting=false;
    notify('lost');
  }
  worker.onerror=fail;
  worker.onmessage=({data:m})=>{
    if(m.type==='surface'&&m.id===id){
      const geo=new BufferGeometry();
      geo.setAttribute('position',new BufferAttribute(m.positions,3));
      geo.setIndex(new BufferAttribute(m.index,1));
      geo.computeBoundingBox();geo.computeBoundingSphere();
      pending.resolve(geo);pending=null;
    }else if(m.type==='paint'){
      painting=false;
      if(m.id===id)disposePaint?.();
    }else if(m.type==='error'){
      if(m.id===undefined)fail();
      else if(m.id===id){pending?.reject(Error(m.message));pending=null;painting=false;notify('lost');}
    }else if(m.type==='lost'||m.type==='restored')notify(m.type);
  };
  return stage;
}
