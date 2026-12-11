import './memory.css';

const mediaRoot = `${import.meta.env.BASE_URL}media/memory/`;
const diagonalArrow = '<svg class="memory-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true" focusable="false"><path d="M5 19 19 5M5 5h14v14" stroke="currentColor" stroke-width="1.5"/></svg>';
const backArrow = '<svg class="memory-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true" focusable="false"><path d="M20 12H4m7-7-7 7 7 7" stroke="currentColor" stroke-width="1.5"/></svg>';
const reference = 'https://2and3dmagazine.rijksmuseum.nl/2026/2and3d-photography-2026#Karim-Yehia';

/** Mount an original film study without implying a scan or inventing testimony. */
export function mountMemory(container) {
  container.innerHTML = `
    <article class="memory-page">
      <div class="memory-wrap">
        <div class="memory-breadcrumb"><a href="#/">${backArrow} The constellation</a><span>FORENSIC RECONSTRUCTION / STUDY 01</span></div>
        <header class="memory-heading">
          <div><p class="memory-kicker"><span></span> FORENSIC RECONSTRUCTION</p><h1>Reconstructing<br><em>absence.</em></h1></div>
          <div class="memory-introduction"><span class="memory-index">[ ARCHIVE / SPACE ]</span><p>From photographs.<br> Toward a spatial reconstruction.</p><p class="memory-description">Reading archival images for the structure of a building. Reconstructing a place we can look at again.</p></div>
        </header>

        <section class="memory-viewer" aria-label="Constructed Work: forensic reconstruction film study">
          <div class="memory-viewer-bar"><span class="memory-mini-label">CONSTRUCTED WORK / FILM STUDY</span><div class="memory-mode-switch" role="group" aria-label="Visual treatment"><button type="button" data-memory-mode="film" aria-pressed="true">Film</button><button type="button" data-memory-mode="particles" aria-pressed="false" disabled>Particles</button></div></div>
          <div class="memory-screen">
            <video class="memory-video" controls playsinline preload="metadata" poster="${mediaRoot}recreation-poster.webp" aria-label="Four-second silent film of a building reconstructed from archival imagery"><source src="${mediaRoot}recreation-study.mp4" type="video/mp4">Your browser does not support this video. <a href="${mediaRoot}recreation-study.mp4">Open the source film</a>.</video>
            <div class="memory-particle-view" hidden><canvas class="memory-particle-canvas" role="img" aria-label="Artistic particle treatment sampled from a frame of the supplied film"></canvas><span class="memory-particle-label" aria-hidden="true">FRAGMENT / REFORM</span></div>
            <div class="memory-viewer-error" id="memory-viewer-status" role="status" hidden></div>
          </div>
          <div class="memory-film-controls">
            <div class="memory-control-heading"><label for="memory-time">Explore the sequence</label><output for="memory-time" id="memory-time-readout">0.00 / 4.00 s</output></div>
            <input id="memory-time" type="range" min="0" max="4" step="0.01" value="0" disabled aria-describedby="memory-film-note">
            <div class="memory-control-caption"><span>BEGINNING</span><span>END</span></div>
          </div>
          <div class="memory-particle-controls" hidden>
            <div class="memory-control-heading"><label for="memory-materialisation">Materialisation</label><output for="memory-materialisation" id="memory-materialisation-readout">35%</output></div>
            <input id="memory-materialisation" type="range" min="0" max="100" step="1" value="35" aria-describedby="memory-particle-note">
            <div class="memory-control-caption"><span>DISPERSE</span><span>RECOGNISE</span></div>
            <button class="memory-pause" type="button" aria-pressed="false">Pause particle motion</button>
          </div>
          <div class="memory-source-caption"><p id="memory-film-note"><span class="memory-source-dot"></span> SOURCE FILM <span class="memory-caption-divider">/</span> take-1.mp4 <span class="memory-caption-divider">/</span> 4 seconds, silent</p><p id="memory-particle-note">One frame resolves from particles into an image. This is an artistic image treatment, not a navigable 3D scan.</p></div>
        </section>

        <section class="memory-reading" aria-labelledby="memory-reading-title">
          <div class="memory-section-heading"><p class="memory-kicker">READING THE LAYERS</p><h2 id="memory-reading-title">An image becomes<br>a spatial question.</h2><p class="memory-evidence-note">The film offers a glimpse of the reconstructed building. Its archival source photographs and source model are not displayed here.</p></div>
          <div class="memory-layers">
            <article><span class="memory-layer-number">01</span><div><h3>Archival traces</h3><p>We collected archival images to begin reading the building: what survives in a photograph, and what it can tell us about a place that has changed or disappeared.</p><span class="memory-layer-status">INPUT / ARCHIVAL IMAGERY</span></div></article>
            <article><span class="memory-layer-number">02</span><div><h3>Spatial inference</h3><p>We studied those images to understand the building’s three-dimensional structure. Reconstruction becomes an interpretation grounded in the available visual evidence.</p><span class="memory-layer-status">METHOD / FORENSIC RECONSTRUCTION</span></div></article>
            <article><span class="memory-layer-number">03</span><div><h3>A reconstructed place</h3><p>We used digital technologies to create a 3D model from the old imagery. This film is a fragment of that work, part of a wider effort to reconstruct depopulated and demolished villages.</p><span class="memory-layer-status is-present">OUTPUT / RECONSTRUCTION FILM</span></div></article>
          </div>
        </section>

        <section class="memory-frames" aria-labelledby="memory-frames-title">
          <div class="memory-section-topline"><div><p class="memory-kicker">LOOKING CLOSER</p><h2 id="memory-frames-title">Three fragments,<br>one sequence.</h2></div><p>Three views from the reconstruction film.<br>Each still is derived from the same sequence.</p></div>
          <div class="memory-frame-grid">${['01','02','03'].map(number => `<figure><a href="${mediaRoot}frame-${number}.webp" target="_blank" rel="noopener" aria-label="Open frame study ${number} at full size"><img src="${mediaRoot}frame-${number}.webp" alt="Frame study ${number} of the building in the supplied architectural sequence" loading="lazy"></a><figcaption><span>FRAME STUDY ${number}</span><span>take-1.mp4</span></figcaption></figure>`).join('')}</div>
        </section>

        <aside class="memory-reference" aria-labelledby="memory-reference-title"><div><p class="memory-kicker">THE WIDER PRACTICE</p><h2 id="memory-reference-title">Preserving memory<br>through access.</h2></div><div class="memory-reference-copy"><blockquote>“We are trying to build an infrastructure that allows memory to survive”</blockquote><p>From my interview with the Rijksmuseum for <cite>2and3D Photography 2026</cite> — Karim Yehia. The wider philosophy behind my work: documentation as a foundation for memory, research, and public access.</p><a href="${reference}" target="_blank" rel="noopener noreferrer">Read the interview ${diagonalArrow}</a></div></aside>
        <div class="memory-outro"><span>MEMORY / MATERIAL / INTERPRETATION</span><a href="#/">Return to the constellation ${diagonalArrow}</a></div>
      </div>
    </article>`;

  const $ = selector => container.querySelector(selector);
  const video = $('.memory-video');
  const timeInput = $('#memory-time');
  const timeReadout = $('#memory-time-readout');
  const particleView = $('.memory-particle-view');
  const filmControls = $('.memory-film-controls');
  const particleControls = $('.memory-particle-controls');
  const materialInput = $('#memory-materialisation');
  const materialReadout = $('#memory-materialisation-readout');
  const pauseButton = $('.memory-pause');
  const particleButton = $('[data-memory-mode="particles"]');
  const canvas = $('.memory-particle-canvas');
  const ctx = canvas.getContext('2d');
  const error = $('.memory-viewer-error');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const abort = new AbortController();
  const { signal } = abort;
  let duration = 0;
  let mode = 'film';
  let paused = reducedMotion.matches;
  let disposed = false;
  let intersects = true;
  let frame = 0;
  let time = 0;
  let previousFrame = 0;
  let width = 1;
  let height = 1;
  let samples = [];
  let materialisation = .35;
  let imageReady = false;

  const showError = message => { error.textContent = message; error.hidden = false; };
  const disableParticles = message => {
    particleButton.disabled = true;
    particleButton.setAttribute('aria-describedby', 'memory-viewer-status');
    materialInput.disabled = true;
    pauseButton.disabled = true;
    showError(message);
  };
  function syncTime() {
    const current = Number.isFinite(video.currentTime) ? video.currentTime : 0;
    timeInput.value = Math.min(current, duration || 4).toFixed(2);
    timeReadout.value = `${current.toFixed(2)} / ${(duration || 4).toFixed(2)} s`;
  }
  function metadata() {
    if (Number.isFinite(video.duration) && video.duration > 0) {
      duration = video.duration;
      timeInput.max = duration.toFixed(2);
      timeInput.disabled = false;
      syncTime();
    }
  }
  video.addEventListener('loadedmetadata', metadata, { signal });
  video.addEventListener('durationchange', metadata, { signal });
  video.addEventListener('timeupdate', syncTime, { signal });
  video.addEventListener('seeked', syncTime, { signal });
  video.addEventListener('error', () => showError('The film could not load. The frame studies below remain available.'), { signal });
  timeInput.addEventListener('input', () => {
    if (!(duration > 0)) return;
    const requested = Number(timeInput.value);
    if (!Number.isFinite(requested)) return;
    video.pause();
    video.currentTime = Math.min(Math.max(requested, 0), Math.max(0, duration - .01));
    syncTime();
  }, { signal });

  const image = new Image();
  image.decoding = 'async';
  function buildSamples() {
    if (disposed || !ctx) return;
    const sampler = document.createElement('canvas');
    sampler.width = 256;
    sampler.height = 192;
    const samplerCtx = sampler.getContext('2d', { willReadFrequently: true });
    if (!samplerCtx) { disableParticles('The particle treatment is unavailable in this browser. The film remains available.'); return; }
    samplerCtx.drawImage(image, 0, 0, sampler.width, sampler.height);
    try {
      const pixels = samplerCtx.getImageData(0, 0, sampler.width, sampler.height).data;
      samples = [];
      const luminanceAt = (x, y) => {
        const offset = (Math.max(0, Math.min(sampler.height - 1, y)) * sampler.width + Math.max(0, Math.min(sampler.width - 1, x))) * 4;
        return (pixels[offset] * .2126 + pixels[offset + 1] * .7152 + pixels[offset + 2] * .0722) / 255;
      };
      for (let y = 1; y < sampler.height; y += 2) {
        for (let x = 1; x < sampler.width; x += 2) {
          const i = (y * sampler.width + x) * 4;
          const luminosity = luminanceAt(x, y);
          const edge = Math.max(Math.abs(luminanceAt(x - 2, y) - luminanceAt(x + 2, y)), Math.abs(luminanceAt(x, y - 2) - luminanceAt(x, y + 2)));
          // The source has a pale sky. Weight architectural shadows and edges,
          // rather than lighting every background pixel equally.
          const detail = Math.min(1, Math.pow(Math.max(0, 1 - luminosity - .06), 1.15) + edge * 1.2);
          if (detail < .035) continue;
          const seed = x * 49.61 + y * 17.131;
          samples.push({ x: x / sampler.width, y: y / sampler.height, brightness: luminosity, detail, r: pixels[i], g: pixels[i + 1], b: pixels[i + 2], dx: Math.sin(seed) * .6, dy: Math.cos(seed * .71) * .4, phase: seed % (Math.PI * 2) });
        }
      }
      imageReady = true;
      particleButton.disabled = false;
      canvas.dataset.ready = 'true';
      canvas.dataset.samples = String(samples.length);
      renderParticles();
    } catch {
      disableParticles('The particle treatment is unavailable for this image. The original film and frame studies remain available.');
    }
  }
  image.onload = buildSamples;
  image.onerror = () => { if (!disposed) disableParticles('The frame image could not load. Please use the film view.'); };
  image.src = `${mediaRoot}recreation-poster.webp`;

  function renderParticles() {
    if (!ctx || disposed) return;
    ctx.clearRect(0, 0, width, height);
    ctx.fillStyle = '#080d12';
    ctx.fillRect(0, 0, width, height);
    if (!imageReady) return;
    const scale = Math.min(width / image.width, height / image.height);
    const drawWidth = image.width * scale, drawHeight = image.height * scale;
    const left = (width - drawWidth) / 2, top = (height - drawHeight) / 2;
    const originalOpacity = Math.max(0, (materialisation - .88) / .12);
    if (originalOpacity > 0) {
      ctx.globalAlpha = originalOpacity;
      ctx.drawImage(image, left, top, drawWidth, drawHeight);
      ctx.globalAlpha = 1;
    }
    const dispersion = (1 - materialisation) ** 5;
    const pointOpacity = Math.min(1, (1 - originalOpacity) * 1.6);
    const pointSize = Math.max(.65, drawWidth / 420);
    samples.forEach(p => {
      const breath = paused ? 0 : Math.sin(time * .25 + p.phase) * 3 * (1 - materialisation);
      const x = left + (p.x + p.dx * dispersion) * drawWidth + breath;
      const y = top + (p.y + p.dy * dispersion) * drawHeight + breath * .6;
      const alpha = pointOpacity * Math.min(.95, p.detail * 1.65);
      ctx.fillStyle = `rgba(174,205,220,${alpha})`;
      ctx.beginPath();
      ctx.arc(x, y, pointSize * (.45 + p.detail * .7), 0, Math.PI * 2);
      ctx.fill();
    });
  }
  function resize() {
    const bounds = $('.memory-screen').getBoundingClientRect();
    width = bounds.width;
    height = bounds.height;
    const dpr = Math.min(devicePixelRatio || 1, 1.5);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx?.setTransform(dpr, 0, 0, dpr, 0, 0);
    renderParticles();
  }
  function stopAnimation() {
    cancelAnimationFrame(frame);
    frame = 0;
    previousFrame = 0;
  }
  function animate(timestamp) {
    frame = 0;
    if (disposed || paused || mode !== 'particles' || document.hidden || !intersects) return;
    time += Math.min((timestamp - (previousFrame || timestamp)) / 1000, .05);
    previousFrame = timestamp;
    renderParticles();
    frame = requestAnimationFrame(animate);
  }
  function updateAnimation() {
    stopAnimation();
    renderParticles();
    if (!disposed && !paused && mode === 'particles' && !document.hidden && intersects) frame = requestAnimationFrame(animate);
  }
  function syncPause() {
    pauseButton.setAttribute('aria-pressed', String(paused));
    pauseButton.textContent = paused ? 'Resume particle motion' : 'Pause particle motion';
    updateAnimation();
  }
  container.querySelectorAll('[data-memory-mode]').forEach(button => button.addEventListener('click', () => {
    if (button.dataset.memoryMode === 'particles' && (!ctx || !imageReady || button.disabled)) return;
    mode = button.dataset.memoryMode;
    container.querySelectorAll('[data-memory-mode]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.memoryMode === mode)));
    const isFilm = mode === 'film';
    video.hidden = !isFilm;
    filmControls.hidden = !isFilm;
    particleView.hidden = isFilm;
    particleControls.hidden = isFilm;
    if (!isFilm) video.pause();
    resize();
    updateAnimation();
  }, { signal }));
  materialInput.addEventListener('input', () => {
    materialisation = Math.max(0, Math.min(1, Number(materialInput.value) / 100));
    materialReadout.value = `${Math.round(materialisation * 100)}%`;
    renderParticles();
  }, { signal });
  pauseButton.addEventListener('click', () => { paused = !paused; syncPause(); }, { signal });
  const onReducedMotion = () => { paused = reducedMotion.matches; syncPause(); };
  reducedMotion.addEventListener('change', onReducedMotion);
  document.addEventListener('visibilitychange', updateAnimation, { signal });
  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe($('.memory-screen'));
  const intersectionObserver = new IntersectionObserver(entries => { intersects = entries[0].isIntersecting; updateAnimation(); }, { threshold: .05 });
  intersectionObserver.observe($('.memory-screen'));
  if (!ctx) disableParticles('This browser cannot draw the particle treatment. The film remains available.');
  metadata();
  resize();
  syncPause();

  return () => {
    disposed = true;
    stopAnimation();
    abort.abort();
    reducedMotion.removeEventListener('change', onReducedMotion);
    resizeObserver.disconnect();
    intersectionObserver.disconnect();
    image.onload = null;
    image.onerror = null;
    video.pause();
    samples = [];
  };
}
