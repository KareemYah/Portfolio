import {chromium} from 'playwright';
import {createServer} from 'vite';
import {existsSync} from 'node:fs';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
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
    window.render=async (model,angles,scale=1)=>{
      const width=224*scale,height=144*scale;
      stage.resize(width,height);
      const geo=await decodeModel(await (await fetch('/'+model.glb)).arrayBuffer());
      return angles.map(view=>{
        const {position,target}=fitModel(geo,view,stage.camera,width*202/224,height*125/144,height);
        stage.apply(geo,view);
        stage.camera.position.copy(position);
        stage.camera.lookAt(target);
        stage.draw();
        return canvas.toDataURL('image/webp',.84).split(',')[1];
      });
    };
  });
  const review=process.argv.includes('--review');
  if(!review){
    await mkdir('public/media/lifta/houses',{recursive:true});
    const cover=await page.evaluate(async model=>(await window.render(model,[model.view],6))[0],models[0]);
    await writeFile('public/models/LIFTA_cover.webp',Buffer.from(cover,'base64'));
  }
  for(const model of models){
    if(!review){
      const [house]=await page.evaluate(m=>window.render(m,[m.view],3),model);
      await writeFile(`public/media/lifta/houses/house-${model.id}.webp`,Buffer.from(house,'base64'));
    }
    const views=review?[[35,25],[135,25],[215,25],[320,25]]:[model.view];
    const results=await page.evaluate(([model,views])=>window.render(model,views),[model,views]);
    for(const [i,data] of results.entries()){
      const path=review?`/tmp/lifta-${model.id}-${i}.webp`:'public/models/'+basename(model.thumbnail);
      await writeFile(path,Buffer.from(data,'base64'));
    }
  }
} finally {await browser.close();await server.close()}
