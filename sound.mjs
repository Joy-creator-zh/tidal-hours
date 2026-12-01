const presets = {
  ocean: { filter: 460, highpass: 55, waveRate: .16, depth: .22, volume: .55 },
  wind: { filter: 290, highpass: 110, waveRate: .23, depth: .15, volume: .50 },
  rain: { filter: 4800, highpass: 480, waveRate: .27, depth: .018, volume: .33 },
};

function noiseBuffer(context) {
  const size = context.sampleRate * 7;
  const buffer = context.createBuffer(1, size, context.sampleRate);
  const samples = buffer.getChannelData(0);
  for (let i = 0; i < size; i++) samples[i] = Math.random() * 2 - 1;
  return buffer;
}

export function createSoundscape() {
  let context;
  let buffer;
  let playing;
  let current = 0;
  let level = .45;

  function release() {
    if (!playing) return;
    const { source, wave, waveGain, volume, low, high } = playing;
    const time = context.currentTime;
    volume.gain.setTargetAtTime(0, time, .032);
    source.stop(time + .17);
    wave.stop(time + .17);
    source.onended = () => {
      for (const node of [source, wave, waveGain, volume, low, high]) node.disconnect();
    };
    playing = undefined;
  }

  return {
    setVolume(next) {
      level = next;
      if (playing) playing.volume.gain.setTargetAtTime(next, context.currentTime, .04);
    },
    async select(preset) {
      const request = ++current;
      release();
      if (preset === 'silent') return;
      const Audio = globalThis.AudioContext ?? globalThis.webkitAudioContext;
      if (!Audio) throw new Error('Web Audio is unavailable.');
      context ??= new Audio();
      await context.resume();
      if (request !== current) return;
      buffer ??= noiseBuffer(context);
      const settings = presets[preset];
      const source = context.createBufferSource();
      source.buffer = buffer;
      source.loop = true;
      const high = context.createBiquadFilter();
      high.type = 'highpass';
      high.frequency.value = settings.highpass;
      const low = context.createBiquadFilter();
      low.type = 'lowpass';
      low.frequency.value = settings.filter;
      low.Q.value = .65;
      const texture = context.createGain();
      texture.gain.value = settings.volume;
      const volume = context.createGain();
      volume.gain.value = 0;
      const wave = context.createOscillator();
      wave.frequency.value = settings.waveRate;
      const waveGain = context.createGain();
      waveGain.gain.value = settings.depth;
      source.connect(high).connect(low).connect(texture).connect(volume).connect(context.destination);
      wave.connect(waveGain).connect(texture.gain);
      source.start();
      wave.start();
      volume.gain.setTargetAtTime(level, context.currentTime, .10);
      playing = { source, wave, waveGain, volume, low, high };
      source.addEventListener('ended', () => texture.disconnect(), { once: true });
    },
  };
}
