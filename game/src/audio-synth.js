// audio-synth.js — every sound is synthesized with WebAudio: card snaps, harpoon
// hits, shield clangs, coins, and a slow wash of waves under it all. M mutes.

export function createAudioSynth() {
  let ctx = null;
  let master = null;
  let muted = false;
  let ambienceStarted = false;

  function ensureContext() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return ctx; }
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) return null;
    ctx = new AudioCtor();
    master = ctx.createGain();
    master.gain.value = muted ? 0 : 0.5;
    master.connect(ctx.destination);
    return ctx;
  }

  function tone(freq, duration, type = 'sine', volume = 0.2, slideTo = null, delay = 0) {
    if (!ensureContext() || muted) return;
    const t0 = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + duration);
    gain.gain.setValueAtTime(volume, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
    osc.connect(gain).connect(master);
    osc.start(t0);
    osc.stop(t0 + duration + 0.02);
  }

  function noiseBurst(duration, volume, filterFreq, delay = 0) {
    if (!ensureContext() || muted) return;
    const t0 = ctx.currentTime + delay;
    const buffer = ctx.createBuffer(1, ctx.sampleRate * duration, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = filterFreq;
    const gain = ctx.createGain();
    gain.gain.value = volume;
    source.connect(filter).connect(gain).connect(master);
    source.start(t0);
  }

  return {
    unlock() { ensureContext(); },
    toggleMute() {
      muted = !muted;
      if (master) master.gain.value = muted ? 0 : 0.5;
      return muted;
    },
    isMuted() { return muted; },
    cardSnap() { noiseBurst(0.09, 0.25, 2400); tone(660, 0.08, 'triangle', 0.08, 990); },
    cardDraw() { noiseBurst(0.07, 0.12, 1800); },
    hit(big = false) { noiseBurst(big ? 0.28 : 0.16, 0.4, 700); tone(big ? 90 : 140, 0.22, 'sawtooth', 0.18, 45); },
    blockClang() { tone(1180, 0.16, 'square', 0.07, 880); tone(1760, 0.12, 'sine', 0.1); },
    coin() { tone(1320, 0.09, 'square', 0.06); tone(1760, 0.16, 'square', 0.06, null, 0.07); },
    heal() { tone(523, 0.2, 'sine', 0.12); tone(784, 0.28, 'sine', 0.12, null, 0.1); },
    powerUp() { [392, 523, 659, 784].forEach((f, i) => tone(f, 0.22, 'triangle', 0.12, null, i * 0.07)); },
    enemyDeath() { tone(320, 0.5, 'sawtooth', 0.14, 40); noiseBurst(0.4, 0.2, 400); },
    turnBell() { tone(880, 0.35, 'sine', 0.14); tone(1320, 0.3, 'sine', 0.06); },
    error() { tone(160, 0.14, 'square', 0.08, 120); },
    victory() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.4, 'triangle', 0.16, null, i * 0.13)); },
    defeat() { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.5, 'triangle', 0.15, null, i * 0.18)); },
    startWaveAmbience() {
      if (ambienceStarted || !ensureContext()) return;
      ambienceStarted = true;
      const buffer = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      let last = 0;
      for (let i = 0; i < data.length; i++) {
        const white = Math.random() * 2 - 1;
        last = (last + 0.02 * white) / 1.02;
        data[i] = last * 3.2;
      }
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.loop = true;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 480;
      const gain = ctx.createGain();
      gain.gain.value = 0.05;
      const lfo = ctx.createOscillator();
      lfo.frequency.value = 0.09;
      const lfoGain = ctx.createGain();
      lfoGain.gain.value = 0.028;
      lfo.connect(lfoGain).connect(gain.gain);
      source.connect(filter).connect(gain).connect(master);
      source.start();
      lfo.start();
    },
  };
}
