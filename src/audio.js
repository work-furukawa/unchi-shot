// 効果音はすべてその場で合成する。
const MAX_VOICES = 12;

export function createAudio(AudioContextClass) {
  let ctx = null;
  let out = null;
  let noise = null;
  let enabled = true;
  let voices = 0;

  // ブラウザは操作の前に音を出せないため、最初のタップやボタンで呼ぶ
  function unlock() {
    if (!AudioContextClass) return;
    if (!ctx) {
      try {
        ctx = new AudioContextClass();
      } catch {
        return; // 音声機器がない環境。音なしで続ける
      }
      out = ctx.createDynamicsCompressor();
      const volume = ctx.createGain();
      volume.gain.value = 0.7;
      out.connect(volume).connect(ctx.destination);
      noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const data = noise.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    }
    if (ctx.state !== 'running') ctx.resume().catch(() => {});
  }

  // 立ち上がり、半分まで保ち、消える音量の変化
  function envelope(at, duration, volume) {
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, at);
    gain.gain.exponentialRampToValueAtTime(volume, at + 0.008);
    gain.gain.setValueAtTime(volume, at + Math.max(0.008, duration * 0.5));
    gain.gain.exponentialRampToValueAtTime(0.0001, at + duration);
    gain.connect(out);
    return gain;
  }

  function start(source, at, duration) {
    voices++;
    source.onended = () => { voices--; };
    source.start(at);
    source.stop(at + duration);
  }

  function tone(type, from, to, duration, volume, delay = 0) {
    const at = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(from, at);
    osc.frequency.exponentialRampToValueAtTime(to, at + duration);
    osc.connect(envelope(at, duration, volume));
    start(osc, at, duration);
  }

  function hiss(filterType, frequency, duration, volume) {
    const at = ctx.currentTime;
    const source = ctx.createBufferSource();
    source.buffer = noise;
    const filter = ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.value = frequency;
    source.connect(filter).connect(envelope(at, duration, volume));
    start(source, at, duration);
  }

  // 「ブリッ」。のこぎり波の音量を細かく震わせる
  function fart(from, to, duration, volume, delay = 0) {
    const at = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(from, at);
    osc.frequency.exponentialRampToValueAtTime(to, at + duration);

    const flutter = ctx.createGain();
    flutter.gain.value = 0.5;
    const lfo = ctx.createOscillator();
    lfo.type = 'square';
    lfo.frequency.value = 25 + Math.random() * 10;
    const depth = ctx.createGain();
    depth.gain.value = 0.5;
    lfo.connect(depth).connect(flutter.gain);
    lfo.start(at);
    lfo.stop(at + duration);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 900;
    filter.Q.value = 4;
    osc.connect(flutter).connect(filter).connect(envelope(at, duration, volume));
    start(osc, at, duration);
  }

  const vary = () => 0.8 + Math.random() * 0.4;

  const SOUNDS = {
    shot: () => tone('sine', 500, 180, 0.08, 0.4),
    count: () => tone('square', 440, 440, 0.1, 0.2),
    start: () => fart(190, 130, 0.35, 1.3),
    hit: () => hiss('bandpass', 1400, 0.05, 1.5),
    kill() {
      const v = vary();
      fart(140 * v, 90 * v, 0.22, 1.3);
    },
    damage() {
      const v = vary();
      hiss('lowpass', 700, 0.35, 1.6);
      tone('triangle', 260 * v, 55 * v, 0.35, 1);
    },
    gameover: () => fart(150, 45, 0.9, 0.9),
    record() {
      [523, 659, 784, 1047].forEach((f, i) => tone('square', f, f, 0.12, 0.2, 0.9 + i * 0.1));
      fart(160, 110, 0.3, 0.7, 1.35);
    },
  };

  return {
    unlock,
    setEnabled(on) { enabled = on; },
    play(name) {
      if (!ctx || !enabled || voices >= MAX_VOICES) return;
      SOUNDS[name]();
    },
  };
}
