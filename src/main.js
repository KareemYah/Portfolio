import '@fontsource/dm-sans/latin-400.css';
import '@fontsource/dm-sans/latin-500.css';
import '@fontsource/dm-sans/latin-600.css';
import '@fontsource/manrope/latin-500.css';
import '@fontsource/manrope/latin-700.css';
import '@fontsource/manrope/latin-800.css';
import './style.css';
import './constellation.css';
import { mountConstellation } from './constellation.js';
import { mountMemory } from './memory.js';
import { mountSoundscape } from './soundscape.js';
import { profile, projects, practiceAreas } from './content.js';
import { renderPracticeIndex, renderCuratedProject } from './practice.js';

const arrow = '<svg class="icon-arrow" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M5 19 19 5M5 5h14v14" stroke="currentColor" stroke-width="1.5"/></svg>';
const main = document.querySelector('#main');
const header = document.querySelector('#header');
const footer = document.querySelector('#footer');
const escape = (value) => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const safeUrl = (value) => /^(https?:\/\/|\/[^/])/.test(value) ? escape(value) : '';
let view = 'map';
let stopScene = () => {};
let portfolioReturn = '#/work';
let survey;
const surveyRoute = /^\/work\/lifta(?:\/(houses))?\/?$/;

function title(label, text, cls = '') {
  return `<div class="spec-frame ${cls}" data-spec="${escape(label)}"><h1>${text}</h1><span class="spec-size" aria-hidden="true"></span></div>`;
}

function renderHeader(route) {
  header.innerHTML = `<a class="wordmark" href="#/" aria-label="${escape(profile.name)} home">${escape(profile.wordmark)}<span>•</span></a>
    <nav aria-label="Main navigation"><a href="#/work" ${route.startsWith('/work') || route.startsWith('/practice') || route==='/memory' ? 'aria-current="page"' : ''}>Work <span class="nav-count">${String(projects.length).padStart(2,'0')}</span></a><a href="#/about" ${route === '/about' ? 'aria-current="page"' : ''}>About</a><a href="#/contact" ${route === '/contact' ? 'aria-current="page"' : ''}>Contact</a></nav>
    <div class="header-actions"><a href="${safeUrl(profile.interview)}" class="contact-link" target="_blank" rel="noopener noreferrer">In conversation <span>${arrow}</span></a></div>`;
}

function renderFooter(home) {
  footer.className = home ? 'home-footer' : 'page-footer';
  footer.innerHTML = home ? `<span>© ${new Date().getFullYear()} ${escape(profile.name)}</span><span class="footer-note">A small corner of a very big universe.</span><a href="#/about">A little about me <span>${arrow}</span></a>` : `<div class="footer-callout"><span>GOOD THINGS START WITH A CONVERSATION.</span><a href="#/contact">Let’s make<br>something matter. <span>${arrow}</span></a></div><div class="footer-bottom"><a class="wordmark" href="#/">${escape(profile.wordmark)}<span>•</span></a><span>© ${new Date().getFullYear()} ${escape(profile.name)}</span><a href="#/">Back to my universe ${arrow}</a></div>`;
}

function renderHome() {
  main.innerHTML = `<section class="cosmos-page"><div class="cosmos-title"><p class="eyebrow">THE UNIVERSE OF ${escape(profile.name).toUpperCase()}</p><h1>${escape(profile.title)}</h1><p>Digital documentation.<br>Places, evidence, memory.</p></div>
    <div class="cosmos-switch"><span class="cosmos-live"><i></i> A MIND IN MOTION</span><div class="view-toggle" role="group" aria-label="Explore view"><button data-view="map" aria-pressed="${view==='map'}">Constellation</button><button data-view="list" aria-pressed="${view==='list'}">Index</button></div></div>
    <div id="explorer"></div>
    <div class="cosmos-bottom"><div class="cosmos-instruction"><span class="gesture-icon">↔</span><span>DRAG TO ORBIT <i>·</i> SCROLL TO EXPLORE<br><small>Tap a star to follow its story.</small></span></div><div class="cosmos-controls"><button class="motion-toggle" aria-pressed="false">Pause motion</button><div class="zoom-controls"><button aria-label="Zoom out">−</button><button aria-label="Reset view" title="Reset view">⌖</button><button aria-label="Zoom in">+</button></div></div></div>
    <div class="cosmos-coordinate" aria-hidden="true">K—01 / CONNECTED THOUGHTS</div></section>`;
  document.querySelectorAll('[data-view]').forEach(button=>button.addEventListener('click',()=>{
    view=button.dataset.view;
    document.querySelectorAll('[data-view]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.view===view));
    renderExplorer();
  }));
  renderExplorer();
}

function renderExplorer() {
  stopScene();stopScene=()=>{};
  const explorer=document.querySelector('#explorer');
  const cosmos=document.querySelector('.cosmos-page');
  cosmos.classList.remove('has-selection');cosmos.classList.toggle('index-active',view==='list');
  if(view==='list'){
    explorer.innerHTML=`<div class="universe-index"><p>Three ways into the practice.</p>${practiceAreas.map((area,i)=>`<a href="#/practice/${area.id}"><span>0${i+1}</span><strong>${escape(area.shortTitle)}</strong><small>Practice area</small><b>${arrow}</b></a>`).join('')}<p class="index-section-label">Selected projects</p>${projects.map(p=>`<a href="#/work/${p.slug}"><span>${p.number}</span><strong>${escape(p.title)}</strong><small>${escape(practiceAreas.find(a=>a.id===p.area).shortTitle)}</small><b>${arrow}</b></a>`).join('')}<a href="#/about"><span>—</span><strong>Behind the work</strong><small>About Karim</small><b>${arrow}</b></a></div>`;
    return;
  }
  explorer.innerHTML='<div class="constellation-stage" tabindex="0" role="region" aria-label="Interactive constellation. Drag to orbit, scroll or pinch to zoom. Arrow keys rotate, plus and minus zoom, zero resets."></div>';
  const items=[
    {title:profile.name,category:'THE PERSON',description:profile.introduction,href:'#/about',cta:'Meet the person'},
    ...practiceAreas.map(area=>({title:area.shortTitle,category:area.kicker,description:area.description,href:`#/practice/${area.id}`,cta:'Explore this area'})),
    {title:'Lifta',category:'FLAGSHIP / DOCUMENTATION',description:projects.find(p=>p.slug==='lifta').summary,href:'#/work/lifta',cta:'Explore Lifta'},
    {title:'Reconstructing absence',category:'ARCHIVE / RECONSTRUCTION',description:projects.find(p=>p.slug==='archival-reconstruction').summary,href:'#/work/archival-reconstruction',cta:'Enter the film study'},
    {title:'Let’s connect',category:'THE NEXT CONNECTION',description:'Exhibitions, digital documentation, research, or a conversation about a place that matters.',href:'#/contact',cta:'Start a conversation'},
  ];
  const host=explorer.querySelector('.constellation-stage');
  const controller=mountConstellation(host,items,{
    onNavigate(item){ location.hash=item.href; },
  });
  const motion=document.querySelector('.motion-toggle');
  function syncMotion(){motion.textContent=controller.paused?'Resume motion':'Pause motion';motion.setAttribute('aria-pressed',controller.paused);}
  syncMotion();motion.onclick=()=>{controller.toggleMotion();syncMotion();};host.addEventListener('motionchange',syncMotion);
  document.querySelector('[aria-label="Zoom in"]').onclick=controller.zoomIn;
  document.querySelector('[aria-label="Zoom out"]').onclick=controller.zoomOut;
  document.querySelector('[aria-label="Reset view"]').onclick=controller.reset;
  const escapeDetail=e=>{if(e.key==='Escape')controller.reset();};document.addEventListener('keydown',escapeDetail);
  stopScene=()=>{controller.dispose();document.removeEventListener('keydown',escapeDetail);};
}

function renderAbout() {
  main.innerHTML=`<section class="page-shell about-page"><div class="page-kicker"><span>BEHIND THE WORK</span><span>A LITTLE ABOUT ME</span></div>${title('Heading / About', 'Making room<br>for <em>memory.</em>')}<div class="about-grid">${profile.portrait && safeUrl(profile.portrait) ? `<figure class="profile-portrait"><img class="portrait-photo" src="${safeUrl(profile.portrait)}" alt="Portrait of ${escape(profile.name)}"><figcaption>${escape(profile.name)} <span>Image: <a href="https://story.open-vl.com/" target="_blank" rel="noopener noreferrer">OpenVL</a></span></figcaption></figure>` : `<div class="portrait-art" role="img" aria-label="Typographic monogram for Karim Yehia"><span>${escape(profile.wordmark.charAt(0))}.</span><small>DOCUMENTATION AS CULTURAL RESPONSIBILITY</small></div>`}<div class="about-copy"><p class="eyebrow">HELLO, I’M ${escape(profile.name).toUpperCase()}.</p><h2>Building an infrastructure<br>for memory.</h2><p>${escape(profile.bio)}</p><p>${escape(profile.philosophy)}</p><p class="content-note"><a href="${safeUrl(profile.interview)}" target="_blank" rel="noopener noreferrer">Read my Rijksmuseum interview ${arrow}</a></p><a class="solid-link" href="#/contact">Start a conversation ${arrow}</a></div></div><div class="principles"><p class="eyebrow">A FEW THINGS I BELIEVE IN</p>${[['Document with care.','Keep the evidence, its origins, and the limits of interpretation visible.'],['Create access.','Let people encounter places through archives, digital models, and immersive experiences.'],['Keep memory present.','Connect places, people, and inherited stories through work that can support future preservation.']].map(([h,p],i)=>`<div><span>0${i+1}</span><h3>${h}</h3><p>${p}</p></div>`).join('')}</div></section>`;
}

function renderContact() {
  const hasEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(profile.email);
  main.innerHTML=`<section class="page-shell contact-page"><div class="page-kicker"><span>LET’S CONNECT</span><span>EVERY IDEA STARTS SOMEWHERE</span></div>${title('Heading / Contact','Something<br>on your <em>mind?</em>')}<p class="case-description">Exhibitions, digital documentation, research,<br>or a place whose story needs to be told.</p>${hasEmail?`<div class="email-row"><a href="mailto:${escape(profile.email)}">${escape(profile.email)} ${arrow}</a><button id="copy-email">Copy email</button></div><p id="copy-status" role="status"></p>`:`<div class="contact-placeholder"><span class="status-dot"></span><div><h2>Continue the conversation.</h2><p>Find me on LinkedIn, or explore OpenVL’s work and contact channels below.</p></div></div>`}<div class="social-links">${profile.links.filter(l=>safeUrl(l.url)).map(l=>`<a href="${safeUrl(l.url)}" target="_blank" rel="noopener noreferrer">${escape(l.label)} ${arrow}</a>`).join('')}</div></section>`;
  document.querySelector('#copy-email')?.addEventListener('click',async()=>{try{await navigator.clipboard.writeText(profile.email);document.querySelector('#copy-status').textContent='Email copied.';}catch{document.querySelector('#copy-status').textContent='Copy is unavailable. Select the email address above to copy it.';}});
}

function updateSizes() { document.querySelectorAll('.spec-frame').forEach(el=>{const r=el.getBoundingClientRect();el.querySelector('.spec-size').textContent=`${Math.round(r.width)} × ${Math.round(r.height)}`;}); }
function render(previousURL) {
  const route=location.hash.slice(1) || '/';
  const home=route==='/';
  const study=surveyRoute.exec(route);
  const lifta=/^\/work\/lifta\/models(?:\/(\d+)(?:\/(tour|drawings(?:\/\d+(?:\/\d+)?)?))?)?\/?$/.exec(route);
  if (study && survey) {
    survey.show(Boolean(study[1]), null, true);
    return;
  }
  stopScene();stopScene=()=>{};
  if(!lifta && !study) portfolioReturn='#'+route;
  document.body.className=home?'theme-dark':'theme-light';
  renderHeader(route);renderFooter(home);
  let pageTitle='A world of memory';
  if(home)renderHome();
  else if(route==='/work'){stopScene=renderPracticeIndex(main)||(()=>{});pageTitle='Selected work';document.body.classList.add('theme-practice');}
  else if(route.startsWith('/practice/') && practiceAreas.some(a=>route===`/practice/${a.id}`)){const area=practiceAreas.find(a=>route===`/practice/${a.id}`);stopScene=renderPracticeIndex(main,area.id)||(()=>{});pageTitle=area.title;document.body.classList.add('theme-practice');}
  else if (study) {
    const selected = previousURL?.match(/#\/work\/lifta\/models\/(\d+)/)?.[1];
    const returnHref = portfolioReturn;
    pageTitle = 'Lifta · The village survey';
    document.body.className = 'theme-lifta';
    main.innerHTML = '<div class="viewer-start"><progress aria-label="Loading village survey"></progress></div>';
    let cancelled = false;
    stopScene = () => { cancelled = true; survey?.dispose(); survey = null; };
    import('./lifta/index.js').then(({ mountSurvey }) => {
      if (!cancelled) survey = mountSurvey(main, { returnHref, soundscape, houses: Boolean(study[1]), selected });
    }).catch(() => {
      if (!cancelled) main.innerHTML = '<div class="viewer-start">Survey unavailable. <a href="#/work/lifta/models/1">Open the 3D models</a><a href="#/work">Back to work</a></div>';
    });
  }
  else if(lifta){
    const [,modelId,detail='']=lifta;
    const [panel,page,pdf]=detail.split('/');
    const initialPanel=panel==='drawings'?{page:Number(page)||1,pdf:Number(pdf)||0}:panel;
    pageTitle='Lifta · 3D models';
    document.body.className='theme-models';
    main.innerHTML='<div class="viewer-start"><progress aria-label="Loading 3D viewer"></progress></div>';
    let cancelled=false,dispose;
    stopScene=()=>{cancelled=true;dispose?.();};
    import('./viewer/index.js').then(({mountViewer})=>{
      if(!cancelled)dispose=mountViewer(main,modelId,initialPanel,'#/work/lifta/houses');
    }).catch(()=>{
      if(!cancelled)main.innerHTML='<div class="viewer-start">Viewer unavailable. <a href="#/work/lifta/houses">Back to eight houses</a></div>';
    });
  }
  else if(route==='/memory' || route==='/work/archival-reconstruction'){stopScene=mountMemory(main);pageTitle='Reconstructing absence';document.body.classList.add('theme-memory');}
  else if(route==='/about'){renderAbout();pageTitle='About';document.body.classList.add('theme-editorial');}
  else if(route==='/contact'){renderContact();pageTitle='Contact';document.body.classList.add('theme-editorial');}
  else {const project=projects.find(p=>route===`/work/${p.slug}`);if(project){stopScene=renderCuratedProject(main,project)||(()=>{});pageTitle=project.title;document.body.classList.add('theme-practice');}else{main.innerHTML=`<section class="page-shell not-found"><p class="eyebrow">404 / A LITTLE OFF COURSE</p><h1>This idea hasn’t<br>landed yet.</h1><a class="solid-link" href="#/">Back to my universe ${arrow}</a></section>`;pageTitle='Page not found';}}
  document.title=`${profile.name} — ${pageTitle}`;
  window.scrollTo(0,0);updateSizes();
}
document.querySelector('.skip-link').addEventListener('click', (event) => { event.preventDefault(); main.focus(); });
function syncScore() {
  soundscape.setScene(document.body.classList.contains('theme-lifta') ? 'village'
    : document.body.classList.contains('theme-models') ? 'detail' : 'portfolio');
}
window.addEventListener('hashchange',event=>{
  if(location.hash==='#main'){main.focus();return;}
  render(event.oldURL);
  syncScore();
  if (!survey) main.focus({preventScroll:true});
});
window.addEventListener('resize',updateSizes);
render();
const soundscape = mountSoundscape();
syncScore();
