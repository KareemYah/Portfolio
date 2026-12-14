import {chromium} from 'playwright';
import {createServer} from 'vite';
import {existsSync} from 'node:fs';
import {readFile,writeFile} from 'node:fs/promises';
import {basename} from 'node:path';

const models=JSON.parse(await readFile('src/data/models.json','utf8'));
const server=await createServer({server:{port:3592,host:'127.0.0.1',strictPort:true},logLevel:'error'});
await server.listen();
const browser=await chromium.launch({
  executablePath:process.env.CHROMIUM_PATH || (existsSync('/usr/bin/chromium')?'/usr/bin/chromium':undefined),
  args:['--no-sandbox','--enable-unsafe-swiftshader']
});
try{
  const page=await browser.newPage();
  page.on('pageerror',console.error);
  page.on('console',m=>{if(m.type()==='error')console.error(m.text())});
  await page.route('**/blank.html',r=>r.fulfill({contentType:'text/html',body:'<!doctype html><canvas></canvas>'}));
  await page.goto('http://127.0.0.1:3592/blank.html');
  await page.evaluate(async()=>{
    const {createStage,fitModel,decodeModel}=await import('/src/viewer/scene.js');
    const canvas=document.querySelector('canvas');
    const stage=createStage(canvas,{thumbnail:true});
    stage.resize(224,144);
    window.render=async (model,angles)=>{
      const geo=await decodeModel(await (await fetch('/'+model.glb)).arrayBuffer());
      return angles.map(view=>{
        const {position,target}=fitModel(geo,view,stage.camera,202,125,144);
        stage.apply(geo,view);
        stage.camera.position.copy(position);
        stage.camera.lookAt(target);
        stage.draw();
        return canvas.toDataURL('image/webp',.84).split(',')[1];
      });
    };
  });
  for(const model of models){
    const review=process.argv.includes('--review');
    const views=review?[[35,25],[135,25],[215,25],[320,25]]:[model.view];
    const results=await page.evaluate(([model,views])=>window.render(model,views),[model,views]);
    for(const [i,data] of results.entries()){
      const path=review?`/tmp/lifta-${model.id}-${i}.webp`:'public/models/'+basename(model.thumbnail);
      await writeFile(path,Buffer.from(data,'base64'));
    }
  }
} finally {await browser.close();await server.close()}
