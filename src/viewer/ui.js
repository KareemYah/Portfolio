import models from '../data/models.json';

export const esc = value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const icons={
  back:'M20 12H4m7-7-7 7 7 7',
  prev:'m15 5-7 7 7 7',next:'m9 5 7 7-7 7',
  cube:'m12 2 9 5v10l-9 5-9-5V7l9-5ZM3 7l9 5 9-5m-9 5v10M7.5 4.5l9 5v5',
  orbit:'M6 6c4-4 11-3 13 2m-1 10c-4 4-11 3-13-2M21 6l-1 4-4-1M3 18l1-4 4 1M15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
  walk:'M15 4a1.8 1.8 0 1 1-3.6 0A1.8 1.8 0 1 1 15 4M6 13l1-4 5-2 4 5 3 1M12 7l-2 8 5 2 2 5M10 15l-2 4-4 2',
  fly:'M21 3 3 10l7 3 3 8L21 3ZM10 13 21 3',
  docs:'M6 3h8l5 5v13H6zM14 3v6h5M9 13h7m-7 4h5',
  tour:'M3 5q9 4 18 0v14q-9-4-18 0ZM10 9.5l4 2.5-4 2.5Z',
  external:'M14 4h6v6M20 4 10 14M9 5H5v14h14v-4',
  zoomIn:'M5 12h14M12 5v14',zoomOut:'M5 12h14',
  reset:'M3 9V4m0 5h5m-5 0a9 9 0 1 1 .8 8',
  wire:'m12 2 9 5v10l-9 5-9-5V7l9-5ZM3 7l9 5 9-5m-9 5v10M3 17l9-5V2m0 10 9 5',
  expand:'M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5',
  shrink:'M9 4v5H4m16 0h-5V4m0 16v-5h5M4 15h5v5',
  up:'M12 21V3m-7 7 7-7 7 7',down:'M12 3v18m-7-7 7 7 7-7',
  mouse:'M5 9a7 7 0 1 1 14 0v6a7 7 0 0 1-14 0V9Zm7-3v5',
  focus:'M4 8V4h4m8 0h4v4m0 8v4h-4m-8 0H4v-4m5-4h6m-3-3v6',
  hand:'M8 12V6a1.5 1.5 0 1 1 3 0v5-8a1.5 1.5 0 0 1 3 0v8-6a1.5 1.5 0 0 1 3 0v7-4a1.5 1.5 0 0 1 3 0v7c0 9-8 9-12 5l-5-6a1.6 1.6 0 0 1 2-2l3 2v-2Z',
  help:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M9 9a3 3 0 1 1 5 2c-1 1-2 1-2 3m0 3v.05'
};
export function icon(name){
  return `<svg class="lv-i lv-i-${name}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${icons[name]}"/></svg>`;
}
const copy={
  orbit:'Orbit',walk:'Walk',fly:'Fly',docs:'Drawings',tour:'Virtual tour',
  reset:'Reset view (R)',wire:'Wireframe',
  zoomIn:'Zoom in',zoomOut:'Zoom out',up:'Move up',down:'Move down',
  expand:'Full screen',shrink:'Exit full screen',
  prev:'Previous model',next:'Next model',
  back:'Back to eight houses',help:'Navigation help',
};
export const label=key=>copy[key];

export function shell(){
  const action=name=>`<button type="button" data-action="${name}" class="lv-icon-btn" ${name==='wire'?'aria-pressed="false"':''}>${icon(name)}</button>`;
  return `<section class="lv" data-state="loading" data-mode="orbit" data-transition="idle">
    <canvas class="lv-canvas" tabindex="0" role="application" aria-describedby="lv-hint"></canvas>
    <div class="lv-pins"></div>
    <header class="lv-head">
      <div class="lv-identity">
        <a class="lv-icon-btn" href="#/work" data-action="back">${icon('back')}</a>
        <h1><span class="lv-site"></span><span class="lv-divider">/</span><span class="lv-model"></span></h1>
      </div>
      <div class="lv-modes" role="group">${['orbit','walk','fly'].map(name=>`<button data-mode-button="${name}" aria-pressed="${name==='orbit'}">${icon(name)}<span></span></button>`).join('')}</div>
      <div class="lv-actions">
        <button type="button" data-action="tour" aria-haspopup="dialog" hidden>${icon('tour')}<span>${label('tour')}</span></button>
        <button data-action="docs">${icon('docs')}<span></span></button>
      </div>
    </header>
    <div class="lv-tools" role="group">${action('zoomIn')}${action('zoomOut')}<i></i>${action('reset')}${action('wire')}<i></i>${action('expand')}</div>
    <div class="lv-axis" aria-hidden="true">
      <svg viewBox="0 0 64 64" fill="none">
        <circle cx="32" cy="32" r="28" stroke="currentColor" stroke-opacity=".23"/>
        ${Array.from({length:32},(_,i)=>`<path d="M32 4v${i%4===0?5:2}" stroke="currentColor" stroke-opacity="${i%4===0?.8:.4}" transform="rotate(${i*11.25} 32 32)"/>`).join('')}
        <g class="lv-needle"><path d="M32 11 26 35l6-3 6 3Z" fill="#edb975"/><path d="M32 53 26 35l6-3 6 3Z" fill="#eeeae0"/></g>
      </svg>
    </div>
    <div class="lv-stick" aria-hidden="true"><span></span></div>
    <div class="lv-height">${action('up')}${action('down')}</div>
    <div class="lv-bottom">
      <div class="lv-guide">
        <div class="lv-scale" aria-hidden="true" dir="ltr"><span></span><i></i></div>
        <div class="lv-hint" id="lv-hint"></div>
        <div class="lv-count" dir="ltr"></div>
      </div>
      <div class="lv-picker" role="group">${action('prev')}
        <div class="lv-strip">${models.map((m,i)=>`<button data-pick="${m.id}"${m.matterportId?' aria-description="Virtual tour available" title="Virtual tour available"':''}><span aria-hidden="true">${String(i+1).padStart(2,'0')}</span><img alt="" fetchpriority="${i===0?'high':'auto'}" draggable="false" src="${import.meta.env.BASE_URL+esc(m.thumbnail)}" width="224" height="144" />${m.matterportId?icon('tour'):''}</button>`).join('')}</div>
      ${action('next')}</div>
    </div>
    <div class="lv-loading" role="status"><span></span><progress max="100" value="0"></progress><button data-action="retry" hidden></button></div>
    <span class="lv-sr" role="status"></span>
  </section>`;
}
export function hint(mode,speed) {
  const mobile=matchMedia('(pointer:coarse), (max-width:760px)').matches;
  const items=mode==='orbit'?(mobile?
    [['hand','Drag to orbit'],['zoomIn','Pinch to zoom'],['focus','Double tap']]:
    [['mouse','Drag to orbit'],['hand','Right drag to pan'],['zoomIn','Scroll to zoom'],['focus','Double-click to focus']]):
    (mobile?[['hand','Drag to look'],['walk','Stick to move']]:
    [['WASD','Move'],['mouse','Click to look'],...(mode==='walk'?[['Shift','Run']]:
      [['Q/E','Down/up'],['Z/X','Roll'],['mouse','Scroll for speed']]),['Esc','Orbit']]);
  return items.map(([key,en])=>`<span>${icons[key]?icon(key):`<kbd dir="ltr">${key}</kbd>`}${en}</span>`).join('')+
    (mode==='fly'?`<span class="lv-speed" dir="ltr">${speed.toFixed(1)} m/s</span>`:'');
}
