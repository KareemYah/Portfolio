import { practiceAreas, projects, profile } from './content.js';
import './practice.css';

const arrow = '<svg class="practice-arrow" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M5 19 19 5M5 5h14v14" stroke="currentColor" stroke-width="1.3"/></svg>';
const esc = (value = '') => String(value).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
const projectHref = project => `#/work/${encodeURIComponent(project.slug)}`;
const areaFor = id => practiceAreas.find(area => area.id === id);
const externalUrl = value => {
  try {
    const url = new URL(value);
    return ['https:', 'http:'].includes(url.protocol) ? esc(url.href) : '';
  } catch { return ''; }
};
const localImage = value => typeof value === 'string' && /^\/(?!\/)[\w/.-]+\.(?:webp|png|jpe?g)$/i.test(value) ? esc(value) : '';

function areaNavigation(activeId) {
  return `<nav class="practice-area-nav" aria-label="Portfolio areas"><a href="#/work"${activeId ? '' : ' aria-current="page"'}>All work</a>${practiceAreas.map(area => `<a href="#/practice/${encodeURIComponent(area.id)}"${area.id === activeId ? ' aria-current="page"' : ''}>${esc(area.shortTitle || area.title)}</a>`).join('')}</nav>`;
}

function projectCard(project) {
  const image = localImage(project.cover);
  const area = areaFor(project.area);
  return `<article class="practice-card${project.kind === 'upcoming' ? ' practice-card-upcoming' : ''}"><a href="${projectHref(project)}" class="practice-card-link"><div class="practice-card-cover${image ? ' has-film' : ''}">${image ? `<img src="${image}" alt="${esc(project.coverAlt || 'Architectural reconstruction from the supplied film')}" loading="lazy" width="960" height="720">` : `<span class="practice-cover-number" aria-hidden="true">${esc(project.number)}</span><span class="practice-cover-title" aria-hidden="true">${esc(project.title)}</span>`}<span class="practice-cover-label">${esc(project.statusLabel || (project.kind === 'film' ? 'Film study' : project.kind === 'upcoming' ? 'In development' : area?.shortTitle || area?.title || 'Selected project'))}</span><span class="practice-cover-arrow">${arrow}</span></div><div class="practice-card-meta"><span>${esc(project.number)} / ${esc(project.location || area?.shortTitle || '')}</span>${project.dateLabel ? `<span>${esc(project.dateLabel)}</span>` : ''}</div><h3>${esc(project.title)}</h3><p>${esc(project.summary)}</p><span class="practice-card-cta">${project.kind === 'film' ? 'Enter the film study' : project.kind === 'upcoming' ? 'Read the direction' : 'Explore the project'} ${arrow}</span></a></article>`;
}

function flagship(project) {
  return `<article class="practice-flagship${localImage(project.cover)?' has-photo':''}"><a href="${projectHref(project)}">${localImage(project.cover)?`<img class="practice-flagship-photo" src="${localImage(project.cover)}" alt="${esc(project.coverAlt)}" loading="lazy">`: ''}<div class="practice-flagship-top"><span>${esc(project.number)} / FLAGSHIP PROJECT</span><span>${esc(project.location || 'Digital documentation')} ${arrow}</span></div><div class="practice-flagship-title"><h2>${esc(project.title)}</h2><span class="practice-flagship-mark" aria-hidden="true">${arrow}</span></div><div class="practice-flagship-bottom"><span class="practice-flagship-caption">A place.<br>A record.<br>A continuing memory.</span><div><p>${esc(project.summary)}</p><span class="practice-card-cta">Explore the project ${arrow}</span></div></div></a></article>`;
}

function creditsMarkup(project, sources) {
  if (!project.collaborators?.length && !sources.length) return '';
  return `<section class="practice-credits" aria-labelledby="practice-credits-title"><h2 id="practice-credits-title">Credits & references</h2><div>${project.collaborators?.length ? `<div class="practice-credit-group"><h3>People & organisations</h3><ul>${project.collaborators.map(credit => `<li>${esc(credit)}</li>`).join('')}</ul></div>` : ''}${sources.length ? `<div class="practice-credit-group"><h3>Further reading</h3><ul>${sources.map(source => `<li><a href="${externalUrl(source.url)}" target="_blank" rel="noopener noreferrer">${esc(source.label)} ${arrow}<span class="practice-sr-only"> (opens in a new tab)</span></a></li>`).join('')}</ul></div>` : ''}</div></section>`;
}

/** A conventional, accessible counterpart to the spatial home page. */
export function renderPracticeIndex(container, areaId = null) {
  const activeArea = areaFor(areaId);
  const areas = activeArea ? [activeArea] : practiceAreas;
  const lifta = projects.find(project => project.slug === 'lifta');
  const showFlagship = lifta && (!activeArea || activeArea.id === lifta.area);
  container.innerHTML = `<div class="practice-shell"><header class="practice-heading"><p class="practice-kicker">${esc(profile.name)} <span>/ ${activeArea ? esc(activeArea.kicker || 'Practice') : 'Selected practice'}</span></p><h1>${activeArea ? esc(activeArea.title) : 'A practice of<br> documentation.'}</h1><div class="practice-heading-bottom"><p>${activeArea ? esc(activeArea.description) : 'Capturing places. Reading their traces. Creating ways for people to encounter what remains.'}</p><span class="practice-small">Evidence → interpretation → encounter</span></div></header>${areaNavigation(activeArea?.id)}${showFlagship ? flagship(lifta) : ''}<div class="practice-sections">${areas.map(area => {
    const selected = projects.filter(project => project.area === area.id && (!showFlagship || project !== lifta));
    return `<section class="practice-area" aria-labelledby="practice-area-${esc(area.id)}"><div class="practice-area-heading"><span class="practice-small">${esc(area.kicker || `${String(practiceAreas.indexOf(area) + 1).padStart(2, '0')} / Practice area`)}</span><div><h2 id="practice-area-${esc(area.id)}">${esc(area.title)}</h2>${!activeArea ? `<p>${esc(area.description)}</p>` : ''}</div>${!activeArea ? `<a class="practice-area-link" href="#/practice/${encodeURIComponent(area.id)}" aria-label="Explore ${esc(area.title)}">${arrow}</a>` : ''}</div>${selected.length ? `<div class="practice-card-grid">${selected.map(projectCard).join('')}</div>` : `<div class="practice-empty"><p class="practice-empty-title">A space for individual expression.</p><p>A considered selection of artworks and experiments is being gathered here. Each work will have room for its own materials, questions, and story.</p></div>`}</section>`;
  }).join('')}</div><a class="practice-universe-link" href="#/">Return to the spatial view ${arrow}</a></div>`;
  return () => {};
}

/** Source-backed project narrative. Native details keep the process usable without JS. */
function projectMedia(project) {
  const gallery=(project.gallery || []).filter(image=>localImage(image.src));
  if(!gallery.length)return '';
  return `<div class="practice-detail-media">${gallery.map((image,i)=>`<figure><a href="${localImage(image.src)}" target="_blank" rel="noopener" aria-label="Open project photograph ${i+1} at full size"><img src="${localImage(image.src)}" alt="${esc(image.alt)}" loading="lazy" decoding="async"></a><figcaption>${esc(image.caption)} <a href="https://story.open-vl.com/" target="_blank" rel="noopener noreferrer">Source ${arrow}</a></figcaption></figure>`).join('')}</div>`;
}

export function renderCuratedProject(container, project) {
  const area = areaFor(project.area);
  const sources = (project.sources || []).filter(source => externalUrl(source.url));
  const viewer = project.externalViewer && externalUrl(project.externalViewer.url);
  const blocks = [
    ['The context', project.context],
    ['Role & context', project.contribution],
    ['The approach', project.method],
    [project.kind === 'upcoming' ? 'The direction' : 'The encounter', project.result],
  ].filter(([, text]) => text);
  const steps = project.steps || [];
  const next = projects[(projects.findIndex(item => item.slug === project.slug) + 1) % projects.length];
  container.innerHTML = `<article class="practice-shell practice-detail"><a class="practice-back" href="#/work">← All work</a><header class="practice-detail-heading"><p class="practice-kicker">${esc(project.number)} / ${esc(area?.title || 'Selected project')} ${project.statusLabel ? `<span>${esc(project.statusLabel)}</span>` : ''}</p><h1>${esc(project.title)}</h1><p class="practice-detail-summary">${esc(project.summary)}</p><dl class="practice-facts">${project.location ? `<div><dt>Place</dt><dd>${esc(project.location)}</dd></div>` : ''}${project.dateLabel ? `<div><dt>Date / context</dt><dd>${esc(project.dateLabel)}</dd></div>` : ''}<div><dt>Practice</dt><dd>${esc(area?.shortTitle || area?.title || 'Digital documentation')}</dd></div></dl></header>${projectMedia(project)}<div class="practice-story">${blocks.map(([heading, text], index) => `<section class="practice-story-block"><span class="practice-small">${String(index + 1).padStart(2, '0')}</span><h2>${heading}</h2><p>${esc(text)}</p></section>`).join('')}</div>${steps.length ? `<section class="practice-process" aria-labelledby="practice-process-title"><div class="practice-section-heading"><p class="practice-small">Constructed work</p><h2 id="practice-process-title">From source to encounter.</h2><p>Follow the process, one layer at a time.</p></div><div class="practice-process-grid">${steps.map((step, index) => `<details class="practice-step"${index === 0 ? ' open' : ''}><summary><span class="practice-small">${String(index + 1).padStart(2, '0')}</span><span>${esc(step.title)}</span><span class="practice-step-toggle" aria-hidden="true">+</span></summary><p>${esc(step.text)}</p></details>`).join('')}</div></section>` : ''}${viewer ? `<section class="practice-viewer"><div><p class="practice-small">Continue the encounter</p><h2>Explore the digital record.</h2>${project.externalViewer.note ? `<p>${esc(project.externalViewer.note)}</p>` : ''}</div><a href="${viewer}" target="_blank" rel="noopener noreferrer">${esc(project.externalViewer.label || 'Open the viewer')} ${arrow}<span class="practice-sr-only"> (opens in a new tab)</span></a></section>` : ''}${creditsMarkup(project, sources)}${next && next !== project ? `<a class="practice-next" href="${projectHref(next)}"><span class="practice-small">Continue through the work</span><span>${esc(next.title)} ${arrow}</span></a>` : ''}</article>`;
  return () => {};
}
