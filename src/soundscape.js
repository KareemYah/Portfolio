import './soundscape.css';
import { createLiftaInstrument } from './lifta/score.js';

const ENTRY_KEY = 'portfolio-entered';
const VOLUME_KEY = 'portfolio-sound-volume';
const DEFAULT_VOLUME = .3;
const OUTPUT_GAIN = .85;
const waveIcon = '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true" focusable="false"><path d="M3 10v4m4-7v10m5-14v18m5-14v10m4-7v4" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/></svg>';
const volumeIcon = '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true" focusable="false"><path d="M4 9v6h4l5 4V5L8 9H4Zm13-1a6 6 0 0 1 0 8m2-11a10 10 0 0 1 0 14" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const clamp = value => Math.max(0, Math.min(1, value));
function readSession(key) { try { return sessionStorage.getItem(key); } catch { return null; } }
function writeSession(key, value) { try { sessionStorage.setItem(key, value); } catch { /* Controls work without storage. */ } }

/** An original, entirely synthesized soundscape. No samples or network requests. */
function createInstrument(context) {
  const nodes = [];
  const sources = [];
  const own = node => { nodes.push(node); return node; };
  const source = node => { own(node); sources.push(node); return node; };
  const bus = own(context.createGain());
  const master = own(context.createGain());
  master.gain.value = 0;
  const compressor = own(context.createDynamicsCompressor());
  compressor.threshold.value = -20;
  compressor.knee.value = 24;
  compressor.ratio.value = 3;
  compressor.attack.value = .04;
  compressor.release.value = .8;
  master.connect(compressor).connect(context.destination);

  const dry = own(context.createGain());
  dry.gain.value = .78;
  bus.connect(dry).connect(master);

  // A generated impulse creates a long, dark room with no recorded audio.
  const reverb = own(context.createConvolver());
  const impulseLength = Math.floor(context.sampleRate * 4.8);
  const impulse = context.createBuffer(2, impulseLength, context.sampleRate);
  for (let channel = 0; channel < 2; channel++) {
    const samples = impulse.getChannelData(channel);
    let previous = 0;
    for (let i = 0; i < samples.length; i++) {
      previous = previous * .62 + (Math.random() * 2 - 1) * .38;
      const elapsed = i / context.sampleRate;
      samples[i] = previous * Math.min(1, elapsed / .025) * Math.pow(1 - i / samples.length, 3.2);
    }
  }
  reverb.buffer = impulse;
  const wet = own(context.createGain());
  wet.gain.value = .42;
  bus.connect(reverb).connect(wet).connect(master);

  const delay = own(context.createDelay(2));
  delay.delayTime.value = .83;
  const echoFilter = own(context.createBiquadFilter());
  echoFilter.type = 'lowpass';
  echoFilter.frequency.value = 1100;
  echoFilter.Q.value = .35;
  const feedback = own(context.createGain());
  feedback.gain.value = .21;
  const echoLevel = own(context.createGain());
  echoLevel.gain.value = .13;
  bus.connect(delay).connect(echoFilter);
  echoFilter.connect(feedback).connect(delay);
  echoFilter.connect(echoLevel).connect(master);

  function modulate(parameter, frequency, depth, phaseDelay = 0) {
    const oscillator = source(context.createOscillator());
    oscillator.type = 'sine';
    oscillator.frequency.value = frequency;
    const amount = own(context.createGain());
    amount.gain.value = depth;
    oscillator.connect(amount).connect(parameter);
    oscillator.start(context.currentTime + phaseDelay);
  }

  // A suspended minor harmony breathes at several unrelated, very slow rates.
  const voices = [
    { frequency: 55, level: .08, pan: -.12 },
    { frequency: 110, level: .074, pan: -.42 },
    { frequency: 130.8128, level: .046, pan: .4 },
    { frequency: 164.8138, level: .05, pan: -.22 },
    { frequency: 220, level: .031, pan: .48 },
    { frequency: 293.6648, level: .02, pan: .12 },
  ];
  voices.forEach((voice, index) => {
    const tone = own(context.createBiquadFilter());
    tone.type = 'lowpass';
    tone.frequency.value = 320 + index * 140;
    tone.Q.value = .35;
    const envelope = own(context.createGain());
    envelope.gain.value = voice.level;
    tone.connect(envelope);
    modulate(envelope.gain, .012 + index * .0031, voice.level * .32, index * .19);
    modulate(tone.frequency, .009 + index * .0019, 80 + index * 22);
    if (context.createStereoPanner) {
      const panner = own(context.createStereoPanner());
      panner.pan.value = voice.pan;
      envelope.connect(panner).connect(bus);
      modulate(panner.pan, .008 + index * .0013, .14);
    } else envelope.connect(bus);
    ['sine', 'triangle'].forEach((type, layer) => {
      const oscillator = source(context.createOscillator());
      oscillator.type = type;
      oscillator.frequency.value = voice.frequency;
      oscillator.detune.value = layer === 0 ? -3.7 : 4.2;
      const blend = own(context.createGain());
      blend.gain.value = layer === 0 ? .7 : .3;
      oscillator.connect(blend).connect(tone);
      modulate(oscillator.detune, .021 + index * .0023 + layer * .001, 2.4);
      oscillator.start();
    });
  });

  // Quiet filtered brown noise supplies air between the pitched layers.
  const airBuffer = context.createBuffer(2, context.sampleRate * 14, context.sampleRate);
  for (let channel = 0; channel < 2; channel++) {
    const samples = airBuffer.getChannelData(channel);
    let previous = 0;
    for (let i = 0; i < samples.length; i++) {
      const white = Math.random() * 2 - 1;
      previous = (previous + white * .02) / 1.02;
      const edge = Math.min(1, i / (context.sampleRate * .5), (samples.length - i - 1) / (context.sampleRate * .5));
      samples[i] = (previous * 3.5 + white * .018) * edge;
    }
  }
  const air = source(context.createBufferSource());
  air.buffer = airBuffer;
  air.loop = true;
  const airHighpass = own(context.createBiquadFilter());
  airHighpass.type = 'highpass';
  airHighpass.frequency.value = 230;
  airHighpass.Q.value = .35;
  const airLowpass = own(context.createBiquadFilter());
  airLowpass.type = 'lowpass';
  airLowpass.frequency.value = 1800;
  airLowpass.Q.value = .3;
  const airLevel = own(context.createGain());
  airLevel.gain.value = .055;
  air.connect(airHighpass).connect(airLowpass).connect(airLevel).connect(bus);
  modulate(airLowpass.frequency, .019, 650);
  modulate(airLevel.gain, .027, .015);
  air.start();

  return {
    master,
    dispose() {
      sources.forEach(node => { try { node.stop(); } catch { /* Already stopped. */ } });
      nodes.forEach(node => node.disconnect());
    },
  };
}

/** Mount once, outside the route renderer. Acknowledged entry never implies autoplay. */
export function mountSoundscape() {
  const AudioContext = window.AudioContext || window.webkitAudioContext;
  const supported = typeof AudioContext === 'function';
  const savedVolume = readSession(VOLUME_KEY);
  let volume = savedVolume !== null && Number.isFinite(Number(savedVolume)) ? clamp(Number(savedVolume)) : DEFAULT_VOLUME;
  let enabled = false;
  let disposed = false;
  let loading = false;
  let unavailable = !supported;
  let context = null;
  let instrument = null;
  let makeInstrument = createInstrument;
  let sceneGain = 1;
  let generation = 0;
  let suspendTimer = 0;
  const abort = new AbortController();
  const { signal } = abort;
  const root = document.createElement('div');
  root.className = 'soundscape-root';
  root.innerHTML = `
    <div class="soundscape-dock" aria-label="Ambient sound controls">
      <button class="soundscape-toggle" type="button" aria-pressed="false">${waveIcon}<span>Sound off</span></button>
      <button class="soundscape-volume-button" type="button" aria-label="Sound volume" aria-expanded="false" aria-controls="soundscape-volume-panel">${volumeIcon}</button>
      <div class="soundscape-volume-panel" id="soundscape-volume-panel" role="group" aria-label="Sound volume" hidden>
        <p class="soundscape-panel-title">A quiet atmosphere</p>
        <div class="soundscape-volume-label"><label for="soundscape-volume">Volume</label><output for="soundscape-volume">${Math.round(volume * 100)}%</output></div>
        <input id="soundscape-volume" type="range" min="0" max="100" step="1" value="${Math.round(volume * 100)}">
        <p class="soundscape-panel-note">An original ambient composition.</p>
      </div>
      <p class="soundscape-notice" role="status" hidden></p>
    </div>
    <dialog class="soundscape-entry" aria-labelledby="soundscape-entry-title" aria-describedby="soundscape-entry-description">
      <div class="soundscape-atmosphere" aria-hidden="true"><i></i><i></i><i></i><span></span></div>
      <div class="soundscape-entry-content">
        <p class="soundscape-entry-kicker">KARIM YEHIA / A SPATIAL PORTFOLIO</p>
        <h2 id="soundscape-entry-title">A world of<br><em>memory.</em></h2>
        <p class="soundscape-entry-description" id="soundscape-entry-description">An original ambient soundscape<br>accompanies this space.</p>
        <div class="soundscape-entry-actions"><button class="soundscape-enter-sound" type="button">${waveIcon}<span>Enter with sound</span></button><button class="soundscape-enter-quiet" type="button">Enter quietly<span aria-hidden="true">&rarr;</span></button></div>
        <p class="soundscape-entry-note">You can change this at any time.</p>
      </div>
      <span class="soundscape-entry-bottom" aria-hidden="true">PLACE / EVIDENCE / MEMORY</span>
    </dialog>`;
  document.body.append(root);
  const $ = selector => root.querySelector(selector);
  const dock = $('.soundscape-dock');
  const toggle = $('.soundscape-toggle');
  const volumeButton = $('.soundscape-volume-button');
  const volumePanel = $('.soundscape-volume-panel');
  const volumeInput = $('#soundscape-volume');
  const volumeOutput = $('output');
  const notice = $('.soundscape-notice');
  const entrance = $('.soundscape-entry');
  const enterSound = $('.soundscape-enter-sound');
  const enterQuiet = $('.soundscape-enter-quiet');

  function currentState() {
    if (unavailable) return 'unavailable';
    if (!enabled) return 'quiet';
    if (loading) return 'loading';
    return context?.state === 'running' && !document.hidden ? 'playing' : 'suspended';
  }
  function sync() {
    if (disposed) return;
    root.dataset.state = currentState();
    root.dataset.enabled = String(enabled);
    root.dataset.context = context?.state || 'uninitialized';
    toggle.setAttribute('aria-pressed', String(enabled));
    toggle.querySelector('span').textContent = enabled ? 'Sound on' : 'Sound off';
    toggle.disabled = !supported;
    enterSound.disabled = !supported;
    volumeButton.disabled = !supported;
    volumeInput.value = String(Math.round(volume * 100));
    volumeOutput.value = `${Math.round(volume * 100)}%`;
  }
  function announce(message) {
    notice.textContent = message;
    notice.hidden = !message;
  }
  function rampVolume(target, seconds = .12) {
    if (!context || !instrument || context.state === 'closed') return;
    const parameter = instrument.master.gain;
    const now = context.currentTime;
    if (parameter.cancelAndHoldAtTime) parameter.cancelAndHoldAtTime(now);
    else { parameter.cancelScheduledValues(now); parameter.setValueAtTime(parameter.value, now); }
    parameter.setTargetAtTime(target, now, seconds);
  }
  function audibleGain() { return sceneGain * OUTPUT_GAIN * Math.pow(volume, 1.2); }
  function setScene(scene) {
    const next = scene === 'portfolio' ? createInstrument : createLiftaInstrument;
    sceneGain = scene === 'village' ? .9 : scene === 'detail' ? .26 : 1;
    if (next !== makeInstrument) {
      makeInstrument = next;
      if (instrument) {
        const previous = instrument;
        rampVolume(0, .16);
        window.setTimeout(() => previous.dispose(), 1000);
        instrument = enabled ? makeInstrument(context) : null;
      }
    }
    if (enabled && !document.hidden) rampVolume(audibleGain(), .38);
  }
  async function resume(sequence) {
    await context.resume();
    if (disposed || sequence !== generation || !enabled) {
      if (!disposed && !enabled && context.state === 'running') await context.suspend();
      return false;
    }
    if (document.hidden) {
      rampVolume(0, .01);
      await context.suspend();
    } else rampVolume(audibleGain(), .85);
    loading = false;
    sync();
    return true;
  }
  async function enable() {
    if (disposed || !supported) return false;
    const sequence = ++generation;
    clearTimeout(suspendTimer);
    enabled = true;
    unavailable = false;
    loading = true;
    announce('');
    sync();
    try {
      // Both context creation and resume are reached inside the click gesture.
      if (!context || context.state === 'closed') {
        context = new AudioContext({ latencyHint: 'playback' });
        context.addEventListener('statechange', sync, { signal });
      }
      instrument ??= makeInstrument(context);
      return await resume(sequence);
    } catch {
      if (!disposed && sequence === generation) {
        instrument?.dispose();
        instrument = null;
        if (context && context.state !== 'closed') void context.close().catch(() => {});
        context = null;
        enabled = false;
        loading = false;
        announce('Sound could not start. You can try the sound control again.');
        sync();
      }
      return false;
    }
  }
  function disable() {
    if (disposed) return;
    ++generation;
    enabled = false;
    loading = false;
    clearTimeout(suspendTimer);
    rampVolume(0, .035);
    if (context?.state === 'running') {
      suspendTimer = window.setTimeout(() => {
        if (!disposed && !enabled && context?.state === 'running') void context.suspend().then(sync).catch(() => {});
      }, 180);
    }
    announce('');
    sync();
  }
  function setVolume(nextVolume) {
    if (!Number.isFinite(Number(nextVolume)) || disposed) return;
    volume = clamp(Number(nextVolume));
    writeSession(VOLUME_KEY, String(volume));
    if (enabled && !document.hidden) rampVolume(audibleGain());
    sync();
  }
  function closeVolume(restoreFocus = false) {
    volumePanel.hidden = true;
    volumeButton.setAttribute('aria-expanded', 'false');
    if (restoreFocus) volumeButton.focus();
  }
  function acknowledge(choice) {
    writeSession(ENTRY_KEY, choice);
    root.dataset.entered = 'true';
    if (entrance.open) entrance.close();
    dock.hidden = false;
    document.querySelector('main')?.focus({ preventScroll: true });
  }
  toggle.addEventListener('click', () => { if (enabled) disable(); else void enable(); }, { signal });
  enterSound.addEventListener('click', () => { void enable(); acknowledge('sound'); }, { signal });
  enterQuiet.addEventListener('click', () => { disable(); acknowledge('quiet'); }, { signal });
  entrance.addEventListener('cancel', event => { event.preventDefault(); disable(); acknowledge('quiet'); }, { signal });
  volumeButton.addEventListener('click', () => {
    const opening = volumePanel.hidden;
    volumePanel.hidden = !opening;
    volumeButton.setAttribute('aria-expanded', String(opening));
    if (opening) volumeInput.focus();
  }, { signal });
  volumeInput.addEventListener('input', () => setVolume(Number(volumeInput.value) / 100), { signal });
  document.addEventListener('pointerdown', event => { if (!dock.contains(event.target)) closeVolume(); }, { signal });
  document.addEventListener('keydown', event => { if (event.key === 'Escape' && !volumePanel.hidden) { event.preventDefault(); closeVolume(true); } }, { signal });
  document.addEventListener('visibilitychange', () => {
    if (!context || disposed || context.state === 'closed') return;
    clearTimeout(suspendTimer);
    const sequence = ++generation;
    loading = false;
    if (document.hidden) {
      rampVolume(0, .01);
      void context.suspend().then(sync).catch(() => {});
    } else if (enabled) {
      loading = true;
      void resume(sequence).catch(() => { loading = false; sync(); });
    }
    sync();
  }, { signal });

  const alreadyEntered = document.body.matches('.theme-models, .theme-lifta') || ['quiet', 'sound'].includes(readSession(ENTRY_KEY));
  root.dataset.entered = String(alreadyEntered);
  dock.hidden = !alreadyEntered;
  if (!supported) {
    $('.soundscape-entry-description').textContent = 'Enter quietly and explore at your own pace.';
    announce('Sound is unavailable in this browser. The portfolio remains fully accessible.');
  }
  sync();
  if (!alreadyEntered) entrance.showModal();

  return {
    enable, disable, setVolume, setScene,
    get enabled() { return enabled; },
    get volume() { return volume; },
    get state() { return currentState(); },
    dispose() {
      if (disposed) return;
      disposed = true;
      enabled = false;
      ++generation;
      abort.abort();
      clearTimeout(suspendTimer);
      if (entrance.open) entrance.close();
      instrument?.dispose();
      if (context && context.state !== 'closed') void context.close().catch(() => {});
      root.remove();
    },
  };
}
