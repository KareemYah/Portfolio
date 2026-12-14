import {esc,icon} from './ui.js';

export function openTour(model,onClose){
  const url=new URL('https://my.matterport.com/show/');
  url.searchParams.set('m',model.matterportId);
  const dialog=document.createElement('dialog');
  dialog.className='lv-tour';
  dialog.setAttribute('aria-labelledby','lv-tour-title');
  dialog.innerHTML=`
    <header>
      <button class="lv-tour-back" type="button" autofocus title="Return to 3D model (Esc)">
        ${icon('back')} 3D model
      </button>
      <h2 id="lv-tour-title"><span>Lifta / </span>${esc(model.title)}<span> · Virtual tour</span></h2>
      <a target="_blank" rel="noopener noreferrer" aria-label="Open tour in Matterport in a new tab" title="Open in Matterport">
        <span>Open in Matterport</span>${icon('external')}
      </a>
    </header>
    <div class="lv-tour-view">
      <progress aria-label="Loading virtual tour"></progress>
      <iframe title="Lifta ${esc(model.title)} virtual tour" allowfullscreen
        allow="autoplay; fullscreen; web-share; xr-spatial-tracking" referrerpolicy="strict-origin-when-cross-origin"></iframe>
    </div>`;
  const frame=dialog.querySelector('iframe');
  dialog.querySelector('a').href=url.href;
  // The visitor has already chosen the tour. Keep Lifta's model number
  // visible instead of introducing a different house number on a title card.
  url.searchParams.set('title','0');
  url.searchParams.set('play','1');
  frame.addEventListener('load',()=>dialog.querySelector('progress').remove(),{once:true});
  frame.src=url.href;
  function close(){
    if(!dialog.isConnected)return;
    dialog.close();
    dialog.remove();
    onClose();
  }
  dialog.querySelector('button').onclick=close;
  dialog.addEventListener('cancel',event=>{event.preventDefault();close();});
  document.body.append(dialog);
  dialog.showModal();
  return close;
}
