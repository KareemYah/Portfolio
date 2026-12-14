// Parsing, shader compilation, crease construction and drawing must not
// prevent tapping another model or opening a drawing.
import {createStage,decodeModel} from './scene.js';

let stage, latest=0, lastDraw=0;
self.onmessage=async ({data:m})=>{
  try{
    switch(m.type){
      case 'init': {
        stage=createStage(m.canvas,{coarse:m.coarse,onDirty:()=>stage.draw()});
        m.canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();stage.context(false);postMessage({type:'lost'});});
        m.canvas.addEventListener('webglcontextrestored',()=>{stage.context(true);postMessage({type:'restored'});});
        break;
      }
      case 'size': stage.resize(m.w,m.h,m.shift,m.dpr);break;
      case 'load': {
        latest=m.id;
        const g=await decodeModel(m.bytes);
        if(m.id!==latest){g.dispose();return;}
        stage.apply(g,m.view);
        // The main thread uses a single indexed collision/picking surface.
        // It needs neither the shading normals nor the rendering materials.
        const positions=g.attributes.position.array.slice(), index=g.index.array.slice();
        postMessage({type:'surface',id:m.id,positions,index},[positions.buffer,index.buffer]);
        break;
      }
      case 'draw': {
        const c=stage.camera;
        const now=performance.now();
        if(lastDraw&&m.active)stage.sample((now-lastDraw)/1000);
        lastDraw=now;
        c.position.fromArray(m.position);c.quaternion.fromArray(m.rotation);
        c.projectionMatrix.fromArray(m.projection);
        c.projectionMatrixInverse.copy(c.projectionMatrix).invert();
        stage.toggleWire(m.wire);
        stage.draw();
        if(m.firstFrame)await stage.firstFrameReady();
        postMessage({type:'paint',id:m.id});
        break;
      }
    }
  } catch(e){postMessage({type:'error',id:m.id,message:e.message});}
};
