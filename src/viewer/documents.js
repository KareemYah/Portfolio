import './documents.css';

const base = import.meta.env.BASE_URL;
const esc = value => String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
const icon = path => `<svg viewBox="0 0 24 24" fill="none" aria-hidden="true" focusable="false"><path d="${path}" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const icons = {
  close: icon('m6 6 12 12M18 6 6 18'), search: icon('M10.5 17a6.5 6.5 0 1 0 0-13 6.5 6.5 0 0 0 0 13Zm5-1 5 5'),
  previous: icon('m14 6-6 6 6 6'), next: icon('m10 6 6 6-6 6'), minus: icon('M5 12h14'), plus: icon('M5 12h14M12 5v14'),
  fit: icon('M8 4H4v4m12-4h4v4M4 16v4h4m12-4v4h-4M8 12h8m-6-2-2 2 2 2m4-4 2 2-2 2'),
  download: icon('M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4'),
  drawing: icon('M5 3h10l4 4v14H5V3Zm9 0v5h5M8 12h8M8 16h5'),
};
function documentURL(file) {
  if (typeof file !== 'string' || /^(?:[a-z]+:|\/\/)/i.test(file)) throw new Error('Invalid document path.');
  const relative = file.replace(/^\/+/, '');
  if (relative.split('/').some(part => decodeURIComponent(part) === '..')) throw new Error('Invalid document path.');
  return globalThis.liftaFiles?.[relative] || `${base}${relative}`;
}

const pad = n => String(n).padStart(2, '0');
const clamp = (x, min, max) => Math.max(min, Math.min(max, x));
const normalise = text => text.toLowerCase().replace(/\s+/g, ' ').trim();
const control = (name, label, symbol) => `<button type="button" class="documents-${name}" aria-label="${label}" title="${label}">${icons[symbol]}</button>`;
let activeClose;

export function openDocuments({ model, hotspot, onPage, onClose }) {
  activeClose?.();
  const files = model.pdfs || [];
  const dialog = document.createElement('dialog');
  const restore = document.activeElement;
  dialog.className = 'documents-modal';
  dialog.lang = 'en';
  dialog.dir = 'ltr';
  dialog.setAttribute('aria-labelledby','documents-title');
  dialog.innerHTML = `<div class="documents-panel">
    <header class="documents-header">
      <button type="button" class="documents-close" autofocus title="Return to 3D model (Esc)">
        ${icon('M20 12H4m7-7-7 7 7 7')}<span>3D model</span>
      </button>
      <div class="documents-name">Lifta <i>/</i> <span>${esc(model.title)}</span></div>
      <h2 id="documents-title" class="documents-sr">Engineering drawings</h2>
      <select id="documents-select" aria-label="Document" ${files.length <= 1 ? 'hidden' : ''}>${files.map((d,i) => `<option value="${i}">${esc(d.label)}</option>`).join('')}</select>
      <a class="documents-download" download aria-label="Download PDF" title="Download the full drawing set">${icons.download}<span>Download PDF</span></a>
    </header>
    <aside class="documents-index">
      <div class="documents-index-top">
        <div class="documents-heading">Drawings</div>
        <form class="documents-search" role="search">
          ${icons.search}<input id="documents-query" aria-label="Search this drawing set" type="search" placeholder="Search sheets" autocomplete="off">
        </form>
      </div>
      <div class="documents-list" aria-label="Drawing index" role="group"></div>
      <div class="documents-count" role="status"></div>
    </aside>
    <section class="documents-board" aria-label="Drawing viewer">
      <div class="documents-caption">
        <div class="documents-code"></div>
        <h3 aria-live="polite"></h3>
        <div class="documents-pagination">
          ${control('previous','Previous page','previous')}
          <label><span class="documents-sr">Page</span><input id="documents-page" type="number" inputmode="numeric" min="1" value="1"></label>
          <span>/</span><span class="documents-total">—</span>
          ${control('next','Next page','next')}
        </div>
      </div>
      <div class="documents-frame">
        <div class="documents-preview" tabindex="0" role="region" aria-label="Drawing. Use plus and minus to zoom, then drag to move.">
          <canvas class="documents-page-canvas" role="img" hidden></canvas>
          <div class="documents-page-text documents-sr"></div>
        </div>
        <i></i><i></i><i></i><i></i>
        <p class="documents-load-status" role="status" aria-live="polite">Loading drawings…</p>
      </div>
      <div class="documents-foot">
        <span class="documents-study">For study only</span>
        <div class="documents-zoom">
          ${control('zoom-out','Zoom out','minus')}<output>100%</output>${control('zoom-in','Zoom in','plus')}
          ${control('fit','Fit drawing','fit')}
        </div>
        <span class="documents-hint">Scroll to zoom</span>
      </div>
    </section>
  </div>`;
  document.body.append(dialog);
  const $ = selector => dialog.querySelector(selector);
  const list = $('.documents-list'), input = $('#documents-page'), query = $('#documents-query');
  const preview = $('.documents-preview'), canvas = $('.documents-page-canvas');
  const status = $('.documents-load-status'), download = $('.documents-download');
  let controller, sheets=[], file, docIndex, page, generation=0, pdfPromise, pdf, refinement;
  let zoom=1, x=0, y=0, plateWidth=0, plateHeight=0, fitWidth=0;
  const pointers = new Map();
  const observer = new ResizeObserver(() => { layout(); refine(); });

  function close(){
    if(!dialog.isConnected)return;
    controller?.abort();
    generation++;
    observer.disconnect();
    clearTimeout(refinement);
    dialog.close();
    dialog.remove();
    if(activeClose===close)activeClose=null;
    if(restore?.isConnected)restore.focus({preventScroll:true});
    onClose?.();
  }
  activeClose=close;
  $('.documents-close').onclick=close;
  dialog.oncancel=event=>{event.preventDefault();close();};
  dialog.onclose=close;
  dialog.showModal();
  observer.observe(preview);
  function message(text, state){
    status.hidden=!text;
    status.textContent=text;
    dialog.dataset.state=state;
  }
  function fullPDF(){
    const signal=controller.signal;
    const url=documentURL(file.file);
    if(!pdfPromise)pdfPromise=import('./pdf.js').then(mod=>mod.openPDF(url,signal)).then(result=>{
      signal.throwIfAborted();
      pdf=result;
      return result;
    });
    return pdfPromise;
  }
  function imgURL(sheet, suffix=''){
    return documentURL(file.index.replace(/index\.json$/,sheet.code+suffix+'.webp'));
  }
  function renderIndex(){
    list.innerHTML=sheets.map((s,i)=>`<button type="button" data-sheet="${i+1}">
      ${file.index?`<img alt="" src="${esc(imgURL(s,'-thumb'))}" width="68" height="51" draggable="false">`:''}
      <span><small>${esc(s.code)}</small>${esc(s.title)}</span></button>`).join('');
    filter();
  }
  function filter(){
    const phrase=normalise(query.value);
    let hits=0;
    for(const button of list.children){
      const s=sheets[button.dataset.sheet-1];
      button.hidden=!normalise([s.title,s.code,s.group,s.text].join(' ')).includes(phrase);
      if(!button.hidden)hits++;
    }
    const count=$('.documents-count');
    count.hidden=!phrase;
    count.textContent=hits?`${hits} matching sheet${hits===1?'':'s'}`:'No matching sheets';
    list.scrollTo(0,0);
  }
  query.oninput=filter;
  $('.documents-search').onsubmit=e=>{
    e.preventDefault();
    const hit=list.querySelector('button:not([hidden])');
    if(hit){go(Number(hit.dataset.sheet));preview.focus({preventScroll:true});}
  };
  list.onclick=e=>{
    const b=e.target.closest('button');
    if(b)go(Number(b.dataset.sheet));
  };

  async function select(index, initial){
    controller?.abort();
    controller=new AbortController();
    const {signal}=controller;
    generation++;
    clearTimeout(refinement);
    docIndex=index;
    file=files[index];
    pdfPromise=pdf=null;
    list.replaceChildren();
    sheets=[];
    canvas.hidden=true;
    $('#documents-select').value=String(index);
    query.value='';
    message('Loading drawings…','loading');
    try {
      download.href=documentURL(file.file);
      download.download=file.file.split('/').pop();
      if(file.index){
        const response=await fetch(documentURL(file.index),{signal});
        if(!response.ok)throw Error();
        const catalog=await response.json();
        signal.throwIfAborted();
        sheets=catalog;
      }else{
        const reader=await fullPDF();
        signal.throwIfAborted();
        sheets=Array.from({length:reader.count},(_,i)=>({code:pad(i+1),title:'Sheet '+(i+1),group:file.label}));
        // Ordinary PDFs without prepared plates can also be searched.
        void (async()=>{
          for(let i=0;i<reader.count;i++){
            const text=await reader.text(i+1);
            if(signal.aborted)return;
            sheets[i].text=text;
            if(query.value)filter();
          }
        })().catch(()=>{});
      }
      if(!sheets.length)throw Error();
      renderIndex();
      go(initial);
    }catch{
      if(!signal.aborted)message('Unable to load drawings. Try the PDF download.','error');
    }
  }
  function draw(source){
    canvas.width=source.width;
    canvas.height=source.height;
    canvas.getContext('2d',{alpha:false}).drawImage(source,0,0);
    canvas.hidden=false;
  }
  function layout(){
    if(!plateWidth)return;
    const width=preview.clientWidth,height=preview.clientHeight;
    const scale=Math.min(width/plateWidth,height/plateHeight);
    fitWidth=plateWidth*scale;
    const fitHeight=plateHeight*scale;
    const w=fitWidth*zoom,h=fitHeight*zoom;
    const limitX=Math.max(0,(w-width)/2),limitY=Math.max(0,(h-height)/2);
    x=clamp(x,-limitX,limitX); y=clamp(y,-limitY,limitY);
    canvas.style.width=w+'px';canvas.style.height=h+'px';
    canvas.style.transform=`translate3d(${x-w/2}px,${y-h/2}px,0)`;
    $('.documents-zoom output').textContent=Math.round(zoom*100)+'%';
    $('.documents-zoom-out').disabled=zoom<=1;
    $('.documents-zoom-in').disabled=zoom>=8;
    preview.dataset.zoomed=zoom>1;
  }
  function refine(){
    clearTimeout(refinement);
    if(canvas.hidden || !file || !controller || globalThis.liftaFiles || zoom<=1)return;
    const width=fitWidth*zoom*Math.min(2,window.devicePixelRatio||1);
    if(width<=canvas.width*1.05 || canvas.width>=3800)return;
    const id=generation;
    refinement=setTimeout(async()=>{
      try{
        const reader=await fullPDF();
        if(id!==generation)return;
        const detail=await reader.paint(page,Math.min(width,3900),Boolean(file.index));
        if(id===generation && detail.width>canvas.width)draw(detail);
      }catch{
        // Keep the already displayed web plate if the high-detail request fails.
      }
    },230);
  }
  async function go(number){
    if(!sheets.length||!Number.isFinite(number))return;
    page=clamp(Math.round(number),1,sheets.length);
    const id=++generation;
    clearTimeout(refinement);
    pdf?.cancel();
    const s=sheets[page-1];
    input.max=sheets.length;
    input.value=pad(page);
    $('.documents-total').textContent=pad(sheets.length);
    $('.documents-previous').disabled=page===1;
    $('.documents-next').disabled=page===sheets.length;
    $('.documents-code').textContent=s.code+'  /  '+s.group;
    $('.documents-caption h3').textContent=s.title;
    for(const b of list.children){
      const current=Number(b.dataset.sheet)===page;
      b.setAttribute('aria-current',String(current));
      if(current&&!b.hidden)b.scrollIntoView({block:'nearest',inline:'nearest'});
    }
    onPage?.(page,docIndex);
    zoom=1;x=y=0;
    canvas.hidden=true;
    message('Loading sheet…','loading');
    try{
      let source;
      if(file.index){
        source=new Image();
        source.src=imgURL(s);
        try{await source.decode();}
        catch{
          if(id!==generation)return;
          const reader=await fullPDF();
          if(id!==generation)return;
          source=await reader.paint(page,2200,true);
        }
      }else source=await pdf.paint(page,1800,false);
      if(id!==generation)return;
      plateWidth=source.width;plateHeight=source.height;
      draw(source);
      layout();
      if(!matchMedia('(prefers-reduced-motion:reduce)').matches)
        canvas.animate([{opacity:.25},{opacity:1}],{duration:260,easing:'ease-out'});
      canvas.setAttribute('aria-label',`Page ${page} of ${sheets.length} · ${s.title}`);
      $('.documents-page-text').textContent=s.text||'';
      dialog.dataset.page=page;
      message('','ready');
    }catch{
      if(id===generation)message('This sheet is unavailable. Try the PDF download.','error');
    }
  }

  function magnify(value,clientX,clientY){
    const box=preview.getBoundingClientRect();
    if(canvas.hidden)return;
    const to=clamp(value,1,8);
    const mx=clientX==null?0:clientX-box.left-box.width/2;
    const my=clientY==null?0:clientY-box.top-box.height/2;
    x=mx+(x-mx)*to/zoom;y=my+(y-my)*to/zoom;
    zoom=to;
    layout();
    refine();
  }
  const distance=([a,b])=>Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY);
  preview.onwheel=e=>{
    if(e.ctrlKey||e.metaKey)return;
    e.preventDefault();
    magnify(zoom*Math.exp(-clamp(e.deltaY,-150,150)*.0025),e.clientX,e.clientY);
  };
  preview.ondblclick=e=>magnify(zoom>1?1:2.5,e.clientX,e.clientY);
  preview.onpointerdown=e=>{
    if(e.button!==0)return;
    preview.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId,e);
  };
  preview.onpointermove=e=>{
    const prev=pointers.get(e.pointerId);
    if(!prev)return;
    const before=[...pointers.values()];
    pointers.set(e.pointerId,e);
    if(pointers.size===2){
      const after=[...pointers.values()];
      magnify(zoom*distance(after)/Math.max(1,distance(before)),
        (after[0].clientX+after[1].clientX)/2,(after[0].clientY+after[1].clientY)/2);
    }else if(pointers.size===1){
      x+=e.clientX-prev.clientX;y+=e.clientY-prev.clientY;
      layout();
    }
  };
  preview.onlostpointercapture=e=>pointers.delete(e.pointerId);
  input.onchange=()=>go(input.valueAsNumber||page);
  input.onkeydown=e=>{if(e.key==='Enter'){go(input.valueAsNumber||page);input.select();}};
  $('.documents-previous').onclick=()=>go(page-1);
  $('.documents-next').onclick=()=>go(page+1);
  $('.documents-zoom-in').onclick=()=>magnify(zoom*1.5);
  $('.documents-zoom-out').onclick=()=>magnify(zoom/1.5);
  $('.documents-fit').onclick=()=>magnify(1);
  $('#documents-select').onchange=e=>select(Number(e.target.value),1);
  dialog.onkeydown=e=>{
    if(e.key==='Escape'){e.stopPropagation();return;}
    if(e.target.matches('input,select')||e.ctrlKey||e.metaKey||e.altKey)return;
    if(e.key==='+'||e.key==='=')magnify(zoom*1.5);
    else if(e.key==='-')magnify(zoom/1.5);
    else if(e.key==='0')magnify(1);
    else if(e.key==='PageDown')go(page+1);
    else if(e.key==='PageUp')go(page-1);
    else if(e.key.startsWith('Arrow')&&zoom>1&&e.target===preview){
      x+=({'ArrowLeft':64,ArrowRight:-64}[e.key]||0);
      y+=({'ArrowUp':64,ArrowDown:-64}[e.key]||0);
      layout();
    }
    else if(e.key==='ArrowLeft')go(page-1);
    else if(e.key==='ArrowRight')go(page+1);
    else return;
    e.preventDefault();
  };
  if(files.length)select(clamp(hotspot?.pdf||0,0,files.length-1),hotspot?.page||1);
  else{
    download.hidden=true;
    query.disabled=true;
    message('No drawings available for this model.','empty');
  }
  return close;
}
