import '@fontsource/dm-sans/latin-400.css';
import '@fontsource/dm-sans/latin-500.css';
import '@fontsource/dm-sans/latin-600.css';
import '@fontsource/manrope/latin-500.css';
import '@fontsource/manrope/latin-700.css';
import '@fontsource/manrope/latin-800.css';
import './style.css';
import './constellation.css';
import { mountConstellation } from './constellation.js';
import { profile, projects } from './content.js';

const arrow = '<svg class="icon-arrow" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M5 19 19 5M5 5h14v14" stroke="currentColor" stroke-width="1.5"/></svg>';
const main = document.querySelector('#main');
const header = document.querySelector('#header');
const footer = document.querySelector('#footer');
const escape = (value) => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const safeUrl = (value) => /^(https?:\/\/|\/[^/])/.test(value) ? escape(value) : '';
let spec = false;
let view = 'map';
let stopScene = () => {};
try { spec = localStorage.getItem('portfolio-spec') === 'true'; } catch { /* Storage is optional. */ }

function artwork(p, extra = '') {
  if (p.cover && safeUrl(p.cover)) return `<div class="art art-image ${extra}"><img src="${safeUrl(p.cover)}" alt="${escape(p.title)} project cover" loading="lazy"></div>`;
  const art = {
    form: '<span class="art-top">FORM & FIELD®<br><small>A STUDY IN BALANCE</small></span><div class="form-symbol"><i></i><i></i><i></i><i></i></div><span class="art-bottom">A little less.<br>A little more.</span><span class="art-edition">EXPLORATION — 001</span>',
    spaces: '<span class="art-top">between<br><small>SPACE TO THINK.</small></span><div class="portal portal-one"></div><div class="portal portal-two"></div><div class="portal portal-three"></div><span class="art-bottom">Find your<br>in-between.</span><span class="art-edition">DIGITAL STUDY — 002</span>',
    experiment: '<span class="art-top">PLAY / PROCESS</span><div class="experiment-symbol"><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i></div><span class="art-bottom">What if?</span><span class="art-edition">ONGOING EXPLORATIONS</span>',
  };
  return `<div class="art art-${p.theme} ${extra}" role="img" aria-label="Original abstract sample artwork for ${escape(p.title)}">${art[p.theme]}</div>`;
}

function title(label, text, cls = '') {
  return `<div class="spec-frame ${cls}" data-spec="${escape(label)}"><h1>${text}</h1><span class="spec-size" aria-hidden="true"></span></div>`;
}

function renderHeader(route) {
  header.innerHTML = `<a class="wordmark" href="#/" aria-label="${escape(profile.name)} home">${escape(profile.wordmark)}<span>•</span></a>
    <nav aria-label="Main navigation"><a href="#/work" ${route.startsWith('/work') ? 'aria-current="page"' : ''}>Work <span class="nav-count">03</span></a><a href="#/about" ${route === '/about' ? 'aria-current="page"' : ''}>About</a></nav>
    <div class="header-actions"><button class="spec-toggle" role="switch" aria-checked="${spec}" aria-label="Spec view"><span class="switch-track"><i></i></span><span>Spec view</span></button><a href="#/contact" class="contact-link">Let’s talk <span>${arrow}</span></a></div>`;
  header.querySelector('.spec-toggle').addEventListener('click', () => {
    spec = !spec;
    try { localStorage.setItem('portfolio-spec', spec); } catch { /* Still works without persistence. */ }
    document.body.classList.toggle('show-spec', spec);
    header.querySelector('.spec-toggle').setAttribute('aria-checked', spec);
    updateSizes();
  });
}

function renderFooter(home) {
  footer.className = home ? 'home-footer' : 'page-footer';
  footer.innerHTML = home ? `<span>© ${new Date().getFullYear()} ${escape(profile.name)}</span><span class="footer-note">A small corner of a very big universe.</span><a href="#/about">A little about me <span>${arrow}</span></a>` : `<div class="footer-callout"><span>GOOD THINGS START WITH A CONVERSATION.</span><a href="#/contact">Let’s make<br>something matter. <span>${arrow}</span></a></div><div class="footer-bottom"><a class="wordmark" href="#/">${escape(profile.wordmark)}<span>•</span></a><span>© ${new Date().getFullYear()} ${escape(profile.name)}</span><a href="#/">Back to my universe ${arrow}</a></div>`;
}

function renderHome() {
  main.innerHTML = `<section class="cosmos-page"><div class="cosmos-title"><p class="eyebrow">THE UNIVERSE OF ${escape(profile.name).toUpperCase()}</p><h1>A world of ideas.</h1><p>Nothing exists in isolation.<br>Follow a connection.</p></div>
    <div class="cosmos-switch"><span class="cosmos-live"><i></i> A MIND IN MOTION</span><div class="view-toggle" role="group" aria-label="Explore view"><button data-view="map" aria-pressed="${view==='map'}">Constellation</button><button data-view="list" aria-pressed="${view==='list'}">Index</button></div></div>
    <div id="explorer"></div>
    <aside class="node-story" hidden aria-labelledby="node-story-title"></aside>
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
  const explorer=document.querySelector('#explorer'),story=document.querySelector('.node-story');
  const cosmos=document.querySelector('.cosmos-page');
  story.hidden=true;cosmos.classList.remove('has-selection');cosmos.classList.toggle('index-active',view==='list');
  if(view==='list'){
    explorer.innerHTML=`<div class="universe-index"><p>Pick a thread.</p>${projects.map(p=>`<a href="#/work/${p.slug}"><span>${p.number}</span><strong>${escape(p.title)}</strong><small>${escape(p.category)}</small><b>${arrow}</b></a>`).join('')}<a href="#/about"><span>04</span><strong>Behind the work</strong><small>About me</small><b>${arrow}</b></a></div>`;
    return;
  }
  explorer.innerHTML='<div class="constellation-stage" tabindex="0" role="region" aria-label="Interactive constellation. Drag to orbit, scroll or pinch to zoom. Arrow keys rotate, plus and minus zoom, zero resets."></div>';
  const items=[
    {title:profile.name,category:'THE PERSON',description:profile.introduction,href:'#/about',cta:'Meet the person'},
    ...projects.slice(0,3).map(p=>({title:p.title,category:p.category,description:p.description,href:`#/work/${p.slug}`,cta:'Explore the project',sample:p.sample})),
    {title:'About me',category:'THE STORY',description:profile.bio,href:'#/about',cta:'A little about me'},
    {title:'Selected work',category:'IDEAS IN PRACTICE',description:'A collection of explorations in form, experience, and everything in between.',href:'#/work',cta:'See all work'},
    {title:'Let’s connect',category:'THE NEXT CONNECTION',description:'A project, a possibility, or just a hello. Every connection starts somewhere.',href:'#/contact',cta:'Start a conversation'},
  ];
  const host=explorer.querySelector('.constellation-stage');
  const controller=mountConstellation(host,items,{
    onSelect(item){
      cosmos.classList.add('has-selection');story.hidden=false;
      story.innerHTML=`<button class="close-story" aria-label="Close detail">×</button><p class="eyebrow">${escape(item.category)}${item.sample?' / SAMPLE PROJECT':''}</p><h2 id="node-story-title">${escape(item.title)}</h2><p>${escape(item.description)}</p><a href="${item.href}" class="story-link">${escape(item.cta)} ${arrow}</a><button class="back-universe">← Back to the universe</button>`;
      story.querySelector('.close-story').onclick=()=>controller.reset();story.querySelector('.back-universe').onclick=()=>controller.reset();
    },
    onReset(){story.hidden=true;cosmos.classList.remove('has-selection');},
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

function renderWork() {
  main.innerHTML = `<section class="page-shell work-page"><div class="page-kicker"><span>SELECTED WORK</span><span>01 — 03</span></div>${title('Heading / Work', 'Ideas made<br><em>tangible.</em>')}<div class="section-intro"><p>A few explorations in form, experience, and everything in between.</p><span class="sample-label">DEMO COLLECTION · REPLACE WITH YOUR WORK</span></div><div class="project-grid">${projects.map(p=>`<article class="project-card"><a href="#/work/${p.slug}" aria-label="View ${escape(p.title)}">${artwork(p)}<div class="project-meta"><span>${p.number} / ${escape(p.category)}</span><span>${p.sample ? 'Sample project' : escape(p.year || '')}</span></div><div class="project-title"><h2>${escape(p.title)}</h2><span class="round-arrow">${arrow}</span></div><p>${escape(p.description)}</p></a></article>`).join('')}</div></section>`;
}

function renderProject(p) {
  const index = projects.indexOf(p), next=projects[(index+1)%projects.length];
  main.innerHTML = `<article class="page-shell case-study"><a class="back-link" href="#/work">&larr; All work</a><div class="page-kicker"><span>${escape(p.category)}</span><span>${p.sample ? 'CONCEPT / SAMPLE PROJECT' : escape(p.year || 'SELECTED PROJECT')}</span></div>${title(`Case study / ${p.title}`,escape(p.title))}<p class="case-description">${escape(p.description)}</p>${artwork(p,'case-cover')}<div class="case-facts"><div><small>PROJECT</small><span>${escape(p.title)}</span></div><div><small>DISCIPLINE</small><span>${escape(p.category)}</span></div><div><small>STATUS</small><span>${p.sample ? 'Illustrative sample' : escape(p.status || 'Completed')}</span></div></div><div class="case-body">${[['01','The question',p.challenge],['02','The exploration',p.approach],['03','The outcome',p.outcome]].map(([n,t,b])=>`<section><span>${n}</span><h2>${t}</h2><p>${escape(b)}</p></section>`).join('')}</div>${p.images.map(i=>safeUrl(i.src)?`<figure>${i.type === 'video' ? `<video controls playsinline preload="metadata" ${safeUrl(i.poster || '') ? `poster="${safeUrl(i.poster)}"` : ''} aria-label="${escape(i.alt || p.title)}"><source src="${safeUrl(i.src)}">Your browser does not support this video.</video>` : `<img src="${safeUrl(i.src)}" alt="${escape(i.alt || '')}" loading="lazy">`}<figcaption>${escape(i.caption || '')}</figcaption></figure>`:'').join('')}<a class="next-project" href="#/work/${next.slug}"><small>NEXT EXPLORATION</small><span>${escape(next.title)} ${arrow}</span></a></article>`;
}

function renderAbout() {
  main.innerHTML=`<section class="page-shell about-page"><div class="page-kicker"><span>BEHIND THE WORK</span><span>A LITTLE ABOUT ME</span></div>${title('Heading / About', 'Curiosity is<br>the <em>starting point.</em>')}<div class="about-grid">${profile.portrait && safeUrl(profile.portrait) ? `<img class="portrait-photo" src="${safeUrl(profile.portrait)}" alt="Portrait of ${escape(profile.name)}">` : `<div class="portrait-art" role="img" aria-label="Abstract typographic portrait placeholder"><span>${escape(profile.wordmark.charAt(0))}.</span><small>YOUR PORTRAIT GOES HERE ${arrow}</small></div>`}<div class="about-copy"><p class="eyebrow">HELLO, I’M ${escape(profile.name).toUpperCase()}.</p><h2>Always exploring.<br>Always becoming.</h2><p>${escape(profile.bio)}</p><p class="content-note">This introduction is a starting point. Your story, background, and specialties will make it yours.</p><a class="solid-link" href="#/contact">Start a conversation ${arrow}</a></div></div><div class="principles"><p class="eyebrow">A FEW THINGS I BELIEVE IN</p>${[['Stay curious.','Good questions are the beginning of good work.'],['Make it thoughtful.','The smallest details can make the biggest difference.'],['Keep exploring.','There is always another way to look at something.']].map(([h,p],i)=>`<div><span>0${i+1}</span><h3>${h}</h3><p>${p}</p></div>`).join('')}</div></section>`;
}

function renderContact() {
  const hasEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(profile.email);
  main.innerHTML=`<section class="page-shell contact-page"><div class="page-kicker"><span>LET’S CONNECT</span><span>EVERY IDEA STARTS SOMEWHERE</span></div>${title('Heading / Contact','Something<br>on your <em>mind?</em>')}<p class="case-description">A project, a possibility, or just a hello.<br>Good conversations are a good place to start.</p>${hasEmail?`<div class="email-row"><a href="mailto:${escape(profile.email)}">${escape(profile.email)} ${arrow}</a><button id="copy-email">Copy email</button></div><p id="copy-status" role="status"></p>`:`<div class="contact-placeholder"><span class="status-dot"></span><div><h2>Contact details coming soon.</h2><p>A place to start a conversation. Public contact details will be added here soon.</p></div></div>`}<div class="social-links">${profile.links.filter(l=>safeUrl(l.url)).map(l=>`<a href="${safeUrl(l.url)}" target="_blank" rel="noopener noreferrer">${escape(l.label)} ${arrow}</a>`).join('')}</div></section>`;
  document.querySelector('#copy-email')?.addEventListener('click',async()=>{try{await navigator.clipboard.writeText(profile.email);document.querySelector('#copy-status').textContent='Email copied.';}catch{document.querySelector('#copy-status').textContent='Copy is unavailable. Select the email address above to copy it.';}});
}

function updateSizes() { document.querySelectorAll('.spec-frame').forEach(el=>{const r=el.getBoundingClientRect();el.querySelector('.spec-size').textContent=`${Math.round(r.width)} × ${Math.round(r.height)}`;}); }
function render() {
  stopScene();stopScene=()=>{};
  const route=location.hash.slice(1) || '/';
  const home=route==='/';
  document.body.className=`${home?'theme-dark':'theme-light'} ${spec?'show-spec':''}`;
  renderHeader(route);renderFooter(home);
  let pageTitle='A world of ideas';
  if(home)renderHome();
  else if(route==='/work'){renderWork();pageTitle='Selected work';}
  else if(route==='/about'){renderAbout();pageTitle='About';}
  else if(route==='/contact'){renderContact();pageTitle='Contact';}
  else {const project=projects.find(p=>route===`/work/${p.slug}`);if(project){renderProject(project);pageTitle=project.title;}else{main.innerHTML=`<section class="page-shell not-found"><p class="eyebrow">404 / A LITTLE OFF COURSE</p><h1>This idea hasn’t<br>landed yet.</h1><a class="solid-link" href="#/">Back to my universe ${arrow}</a></section>`;pageTitle='Page not found';}}
  document.title=`${profile.name} — ${pageTitle}`;
  window.scrollTo(0,0);updateSizes();
}
document.querySelector('.skip-link').addEventListener('click', (event) => { event.preventDefault(); main.focus(); });
window.addEventListener('hashchange',()=>{if(location.hash==='#main'){main.focus();return;}render();main.focus({preventScroll:true});});
window.addEventListener('resize',updateSizes);
render();
