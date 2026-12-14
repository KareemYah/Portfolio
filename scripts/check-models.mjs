import { readFile, access } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import { basename } from 'node:path';
import assert from 'node:assert/strict';
const models=JSON.parse(await readFile('src/data/models.json','utf8'));
const manifest=JSON.parse(await readFile('docs/lifta-models.json','utf8'));
const ids=new Set();
const tours=new Set();
const coords=(a,count)=>Array.isArray(a)&&a.length===count&&a.every(Number.isFinite);
let files=0,links=0,sheets=0;
const originals=existsSync('assets-source');
for(const m of models){
  assert(Number.isInteger(m.id)&&m.id>0&&!ids.has(m.id),'Unique positive integer ID required');
  ids.add(m.id);
  if(m.matterportId!==undefined){
    assert(/^[A-Za-z0-9]{11}$/.test(m.matterportId),'Invalid Matterport ID for '+m.id);
    assert(!tours.has(m.matterportId),'Duplicate Matterport tour for '+m.id);
    tours.add(m.matterportId);
  }
  assert(m.title&&coords(m.view,2),'Missing title or view for '+m.id);
  assert(m.entry===undefined||coords(m.entry,3),'Invalid walk entry for '+m.id);
  assert(/^models\/[\w-]+\.glb$/.test(m.glb),'Expected relative GLB path');
  const record=manifest.find(row=>row.glb===m.glb);
  if(originals){
    const source=await readFile('assets-source/'+basename(m.glb));
    assert.equal(createHash('sha256').update(source).digest('hex'),record?.sourceSHA256,'Original changed: '+m.glb);
  }
  const bytes=await readFile('public/'+m.glb);
  assert.equal(record.optimized,bytes.length);
  assert.equal(createHash('sha256').update(bytes).digest('hex'),record.optimizedSHA256,'Web model changed: '+m.glb);
  assert.equal(bytes.toString('ascii',0,4),'glTF');
  const json=JSON.parse(bytes.toString('utf8',20,20+bytes.readUInt32LE(12)));
  assert(json.extensionsUsed.includes('EXT_meshopt_compression'));
  assert(json.extensionsUsed.includes('KHR_mesh_quantization'));
  await access('public/'+m.thumbnail);
  await access(`public/media/lifta/houses/house-${m.id}.webp`);
  const indexes=new Map();
  for(const pdf of m.pdfs){
    assert(pdf.label&&/^docs\/.+\.pdf$/i.test(pdf.file)&&!pdf.file.includes('..'),'Invalid local PDF for '+m.id);
    const data=await readFile('public/'+pdf.file);
    assert(data.subarray(0,1024).includes('%PDF-'),'Invalid PDF signature: '+pdf.file);
    if(pdf.index){
      const prefix=pdf.file.slice(0,-4)+'/';
      assert.equal(pdf.index,prefix+'index.json');
      const pages=JSON.parse(await readFile('public/'+pdf.index,'utf8'));
      assert(pages.length>0 && new Set(pages.map(p=>p.code)).size===pages.length);
      for(const sheet of pages){
        assert(/^A[0-9]{3}$/.test(sheet.code) && sheet.title && sheet.group && sheet.text);
        for(const suffix of ['.webp','-thumb.webp'])await access('public/'+prefix+sheet.code+suffix);
      }
      indexes.set(pdf,pages.length);
      sheets+=pages.length;
    }
    files++;
  }
  for(const mark of m.hotspots||[]){
    assert(mark.label&&coords(mark.position,3),'Invalid hotspot on model '+m.id);
    assert(Number.isInteger(mark.pdf)&&m.pdfs[mark.pdf],'Invalid PDF index on model '+m.id);
    assert(Number.isInteger(mark.page)&&mark.page>=1&&mark.page<=(indexes.get(m.pdfs[mark.pdf])??Infinity),'Invalid page on model '+m.id);
    links++;
  }
}
console.log(`Validated ${models.length} optimized models and thumbnails. ${originals?'Source hashes verified.':'Originals absent.'} ${files} PDFs, ${sheets} sheets, ${links} page links, ${tours.size} tour IDs.`);
