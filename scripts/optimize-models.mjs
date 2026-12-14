import { NodeIO, Logger } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { flatten, getBounds, join, meshopt, prune, weld } from '@gltf-transform/functions';
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { basename } from 'node:path';
import { createHash } from 'node:crypto';

const config = JSON.parse(await readFile('src/data/models.json','utf8'));
await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready]);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({
  'meshopt.encoder':MeshoptEncoder, 'meshopt.decoder':MeshoptDecoder
});
await mkdir('public/models',{recursive:true});

function measure(doc) {
  const scene = doc.getRoot().listScenes()[0];
  let vertices=0,triangles=0,primitives=0;
  scene.traverse(node => {
    for (const prim of node.getMesh()?.listPrimitives() || []) {
      vertices+=prim.getAttribute('POSITION').getCount();
      triangles+=(prim.getIndices() || prim.getAttribute('POSITION')).getCount()/3;
      primitives++;
    }
  });
  const {min,max}=getBounds(scene);
  return {vertices,triangles,primitives,min,max};
}

const stats=[];
for (const {glb} of config) {
  const source=await readFile('assets-source/'+basename(glb));
  const doc=await io.readBinary(source);
  doc.setLogger(new Logger(Logger.Verbosity.WARN));
  const before=measure(doc);
  // Revit's unused tiling coordinates split otherwise identical vertices.
  if(!doc.getRoot().listTextures().length) {
    for (const mesh of doc.getRoot().listMeshes())
      for (const p of mesh.listPrimitives()) p.setAttribute('TEXCOORD_0',null);
  }
  // Keep creases and the survey coordinate frame. Do not decimate the surface.
  await doc.transform(prune(),flatten(),join(),weld(),prune(),
    meshopt({encoder:MeshoptEncoder,level:'high',quantizePosition:16,quantizeNormal:12}));
  const bytes=await io.writeBinary(doc);
  const after=measure(await io.readBinary(bytes));
  const drift=Math.max(...['min','max'].flatMap(k=>before[k].map((v,i)=>Math.abs(v-after[k][i]))));
  if (!after.vertices || drift>.003 || !Number.isFinite(drift)) throw Error(glb+' failed roundtrip');
  await writeFile('public/'+glb,bytes);
  const row={glb,sourceSHA256:createHash('sha256').update(source).digest('hex'),
    optimizedSHA256:createHash('sha256').update(bytes).digest('hex'),
    original:source.length,optimized:bytes.length,originalVertices:before.vertices,
    vertices:after.vertices,primitives:before.primitives,draws:after.primitives,
    originalTriangles:before.triangles,triangles:after.triangles,boundsErrorMeters:drift};
  stats.push(row);
}
console.table(stats.map(({sourceSHA256,optimizedSHA256,...row})=>row));
console.log('Bytes',stats.reduce((a,r)=>a+r.original,0),'→',stats.reduce((a,r)=>a+r.optimized,0));
await writeFile('docs/lifta-models.json',JSON.stringify(stats,null,2)+'\n');
