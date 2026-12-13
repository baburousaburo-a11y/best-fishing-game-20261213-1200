// Lantern Tide — procedural sound, no audio files.
//
// A tiny WebAudio synth: filtered noise for splashes and the cast whoosh,
// sine blips for nibbles and bites, a ratchet for the reel, and little
// pentatonic chimes when a fish lands. The context is created lazily on the
// first user gesture (browser policy) and everything routes through one
// master gain so M can mute the whole lake.

export function createAudio() {
  let ctx = null;
  let master = null;
  let muted = false;
  let ambientStarted = false;

  function ensure() {
    if (ctx) {
      if (ctx.state === 'suspended') ctx.resume();
      return true;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = muted ? 0 : 0.85;
    master.connect(ctx.destination);
    startAmbient();
    return true;
  }

  function noiseBuffer(seconds) {
    const buffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * seconds), ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i += 1) data[i] = Math.random() * 2 - 1;
    return buffer;
  }

  // Gentle water lapping under everything, plus the odd distant bird.
  function startAmbient() {
    if (ambientStarted || !ctx) return;
    ambientStarted = true;
    const source = ctx.createBufferSource();
    source.buffer = noiseBuffer(3);
    source.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 420;
    const gain = ctx.createGain();
    gain.gain.value = 0.035;
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 0.14;
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = 0.02;
    lfo.connect(lfoGain);
    lfoGain.connect(gain.gain);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    source.start();
    lfo.start();
    const chirp = () => {
      if (!muted && ctx.state === 'running' && Math.random() < 0.75) {
        tone(1900 + Math.random() * 700, 0.09, 'sine', 0.018, 2600);
        setTimeout(() => tone(2200 + Math.random() * 600, 0.08, 'sine', 0.014, 1800), 130);
      }
      setTimeout(chirp, 5000 + Math.random() * 9000);
    };
    setTimeout(chirp, 2600);
  }

  function tone(freq, seconds, type = 'sine', volume = 0.12, slideTo = null, delay = 0) {
    if (!ctx) return;
    const t0 = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + seconds);
    gain.gain.setValueAtTime(0, t0);
    gain.gain.linearRampToValueAtTime(volume, t0 + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + seconds);
    osc.connect(gain);
    gain.connect(master);
    osc.start(t0);
    osc.stop(t0 + seconds + 0.05);
  }

  function noise(seconds, filterFreq, volume, type = 'bandpass', slideTo = null) {
    if (!ctx) return;
    const source = ctx.createBufferSource();
    source.buffer = noiseBuffer(seconds);
    const filter = ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.setValueAtTime(filterFreq, ctx.currentTime);
    if (slideTo) filter.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + seconds);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(volume, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + seconds);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    source.start();
  }

  const CUES = {
    charge: () => tone(220, 0.25, 'triangle', 0.03, 330),
    cast: () => noise(0.5, 500, 0.14, 'bandpass', 2400),
    splash: () => { noise(0.4, 900, 0.2, 'lowpass', 300); tone(320, 0.18, 'sine', 0.05, 140); },
    nibble: () => tone(880, 0.07, 'sine', 0.045, 660),
    bite: () => { tone(1180, 0.12, 'sine', 0.14, 760); tone(1560, 0.16, 'sine', 0.1, 980, 0.07); noise(0.22, 1100, 0.12, 'lowpass', 400); },
    hook: () => { tone(520, 0.14, 'triangle', 0.14, 880); noise(0.3, 800, 0.14, 'lowpass', 300); },
    perfect: () => { tone(880, 0.12, 'triangle', 0.14); tone(1318, 0.2, 'triangle', 0.14, null, 0.08); },
    reel: () => tone(2400, 0.03, 'square', 0.016),
    run: () => noise(0.35, 1600, 0.05, 'bandpass', 700),
    escape: () => { tone(620, 0.4, 'sine', 0.11, 210); noise(0.4, 700, 0.14, 'lowpass', 240); },
    spook: () => noise(0.3, 1000, 0.1, 'lowpass', 320),
    catch: () => { [523, 659, 784].forEach((f, i) => tone(f, 0.22, 'triangle', 0.13, null, i * 0.09)); noise(0.35, 900, 0.12, 'lowpass', 300); },
    fanfare: () => { [523, 659, 784, 1046, 1318].forEach((f, i) => tone(f, 0.34, 'triangle', 0.15, null, i * 0.11)); },
    keep: () => tone(740, 0.14, 'triangle', 0.1, 990),
    release: () => { tone(660, 0.2, 'sine', 0.09, 440); noise(0.3, 800, 0.1, 'lowpass', 300); },
    sell: () => { tone(1320, 0.09, 'square', 0.05); tone(1760, 0.16, 'square', 0.05, null, 0.07); },
    buy: () => { tone(988, 0.1, 'triangle', 0.11); tone(1318, 0.18, 'triangle', 0.11, null, 0.08); },
    deny: () => tone(196, 0.18, 'triangle', 0.1, 164),
    bait: () => tone(1046, 0.08, 'sine', 0.06, 1318),
    dawn: () => { [392, 523, 659].forEach((f, i) => tone(f, 0.4, 'sine', 0.09, null, i * 0.14)); },
  };

  return {
    unlock: ensure,
    play(name) {
      if (!ctx || muted) return;
      const cue = CUES[name];
      if (cue) cue();
    },
    toggleMute() {
      muted = !muted;
      if (master) master.gain.value = muted ? 0 : 0.85;
      return muted;
    },
    get muted() { return muted; },
  };
}
