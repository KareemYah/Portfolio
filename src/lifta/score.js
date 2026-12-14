// Lifta's synthesized wind and choral tones share the site's Web Audio context.
export function createLiftaInstrument(c) {
  const bus = c.createGain();
  const master = c.createGain();
  master.gain.value = 0;
  const sources = [];
  function source(node) {
    sources.push(node);
    return node;
  }
  const ceiling = c.createDynamicsCompressor();
  ceiling.threshold.value = -19; ceiling.knee.value = 20;
  ceiling.ratio.value = 3; ceiling.attack.value = .03; ceiling.release.value = .5;
  const softness = c.createBiquadFilter();
  softness.type = 'lowpass'; softness.frequency.value = 2400; softness.Q.value = .55;
  master.connect(softness); softness.connect(ceiling); ceiling.connect(c.destination);
  const dry = c.createGain(); dry.gain.value = .82;
  bus.connect(dry); dry.connect(master);

  function drift(parameter, rate, amount) {
    const oscillator = source(c.createOscillator()), depth = c.createGain();
    oscillator.frequency.value = rate; depth.gain.value = amount;
    oscillator.connect(depth); depth.connect(parameter);
    oscillator.start(c.currentTime + Math.random() * .8);
  }
  function spatial(node, position, rate) {
    if (!c.createStereoPanner) { node.connect(bus); return; }
    const pan = c.createStereoPanner(); pan.pan.value = position;
    node.connect(pan); pan.connect(bus); drift(pan.pan, rate, .11);
  }

  // Independently shaped stereo reflections: no samples or external resources.
  const room = c.createConvolver(), length = Math.floor(c.sampleRate * 3.8);
  const impulse = c.createBuffer(2, length, c.sampleRate);
  for (let channel = 0; channel < 2; channel++) {
    const tail = impulse.getChannelData(channel);
    let previous = 0;
    for (let i = 0; i < length; i++) {
      previous = .68 * previous + .32 * (Math.random() * 2 - 1);
      tail[i] = previous * Math.min(1, i / (c.sampleRate * .045)) * Math.pow(1 - i / length, 3.4);
    }
  }
  room.buffer = impulse;
  const wet = c.createGain(); wet.gain.value = .39;
  bus.connect(room); room.connect(wet); wet.connect(master);

  // A long, continuous colored-noise loop avoids a perceptible repeating gust.
  const air = c.createBuffer(2, Math.floor(c.sampleRate * 19.7), c.sampleRate);
  for (let side = 0; side < 2; side++) {
    const samples = air.getChannelData(side);
    let value = 0;
    for (let j = 0; j < samples.length; j++) {
      value = .972 * value + .06 * (Math.random() * 2 - 1);
      samples[j] = value;
    }
    const difference = samples[samples.length - 1] - samples[0];
    for (let k = 0; k < samples.length; k++) samples[k] -= difference * k / (samples.length - 1);
  }
  const wind = source(c.createBufferSource()); wind.buffer = air; wind.loop = true;
  const high = c.createBiquadFilter(); high.type = 'highpass'; high.frequency.value = 100; high.Q.value = .6;
  const low = c.createBiquadFilter(); low.type = 'lowpass'; low.frequency.value = 950; low.Q.value = .55;
  const breath = c.createGain(); breath.gain.value = .31;
  wind.connect(high); high.connect(low); low.connect(breath); spatial(breath, 0, .0063);
  drift(low.frequency, .0091, 240); drift(breath.gain, .0137, .065);
  wind.start();

  // A suspended, nearly still harmony. Soft formants suggest a distant choir
  // without recorded voices, intelligible speech, a melody or rhythmic pulse.
  const voices = [[110, .052, -.32], [146.8324, .032, .26], [164.8138, .021, -.08], [220, .016, .38]];
  voices.forEach(function (voice, index) {
    const real = new Float32Array(19), imaginary = new Float32Array(19);
    for (let harmonic = 1; harmonic < imaginary.length; harmonic++) {
      const frequency = harmonic * voice[0];
      imaginary[harmonic] = (.32 / harmonic + .48 * Math.exp(-Math.pow((frequency - 510) / 220, 2))
        + .16 * Math.exp(-Math.pow((frequency - 1130) / 310, 2))) / Math.sqrt(harmonic);
    }
    const tone = source(c.createOscillator()), swell = c.createGain();
    tone.setPeriodicWave(c.createPeriodicWave(real, imaginary));
    tone.frequency.value = voice[0]; tone.detune.value = index * 1.3 - 2;
    swell.gain.value = voice[1]; tone.connect(swell);
    spatial(swell, voice[2], .0049 + index * .0017);
    drift(tone.detune, .0113 + index * .0029, 2.2);
    drift(swell.gain, .0071 + index * .0033, voice[1] * .22);
    tone.start(c.currentTime + index * .13);
  });

  return {
    master,
    dispose() {
      for (const node of sources) node.stop();
      bus.disconnect();
      master.disconnect();
      ceiling.disconnect();
    },
  };
}
