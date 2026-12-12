// Synthesized sound effects — every noise is made with WebAudio oscillators
// and filtered noise in code; the game ships no audio files and loads nothing.

let ctx = null;
let muted = false;

function audioContext() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

export function setMuted(value) { muted = value; }
export function isMuted() { return muted; }

/** One enveloped oscillator blip. */
function tone(freq, { type = 'sine', dur = 0.15, gain = 0.16, slideTo = null, delay = 0 } = {}) {
  const ac = audioContext();
  if (!ac || muted) return;
  const t0 = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
  amp.gain.setValueAtTime(gain, t0);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(amp).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

/** A short burst of filtered noise (hits, fire, shuffles). */
function noise({ dur = 0.18, gain = 0.14, freq = 900, q = 0.8, delay = 0 } = {}) {
  const ac = audioContext();
  if (!ac || muted) return;
  const t0 = ac.currentTime + delay;
  const buffer = ac.createBuffer(1, Math.ceil(ac.sampleRate * dur), ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
  const src = ac.createBufferSource();
  src.buffer = buffer;
  const filter = ac.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = freq;
  filter.Q.value = q;
  const amp = ac.createGain();
  amp.gain.setValueAtTime(gain, t0);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(filter).connect(amp).connect(ac.destination);
  src.start(t0);
}

export const sfx = {
  click() { tone(660, { type: 'triangle', dur: 0.07, gain: 0.08 }); },
  cardPlay() { noise({ dur: 0.12, freq: 1600, gain: 0.1 }); tone(520, { type: 'triangle', dur: 0.1, gain: 0.07, slideTo: 780 }); },
  attack() { noise({ dur: 0.16, freq: 700, gain: 0.18 }); tone(180, { type: 'sawtooth', dur: 0.14, gain: 0.1, slideTo: 70 }); },
  block() { tone(240, { type: 'square', dur: 0.12, gain: 0.07 }); tone(360, { type: 'square', dur: 0.1, gain: 0.05, delay: 0.05 }); },
  hurt() { tone(140, { type: 'sawtooth', dur: 0.22, gain: 0.14, slideTo: 60 }); },
  poison() { tone(880, { dur: 0.2, gain: 0.07, slideTo: 440 }); },
  burn() { noise({ dur: 0.3, freq: 500, gain: 0.13 }); },
  kindle() { noise({ dur: 0.35, freq: 1100, gain: 0.12 }); tone(392, { type: 'triangle', dur: 0.25, gain: 0.09, slideTo: 784 }); },
  forgeReady() { [523, 659, 784].forEach((f, i) => tone(f, { type: 'triangle', dur: 0.22, gain: 0.11, delay: i * 0.09 })); },
  coin() { tone(1320, { dur: 0.09, gain: 0.09 }); tone(1760, { dur: 0.16, gain: 0.09, delay: 0.07 }); },
  heal() { [440, 554, 659].forEach((f, i) => tone(f, { dur: 0.3, gain: 0.08, delay: i * 0.1 })); },
  victory() { [392, 523, 659, 784].forEach((f, i) => tone(f, { type: 'triangle', dur: 0.4, gain: 0.13, delay: i * 0.14 })); },
  defeat() { [330, 262, 196, 131].forEach((f, i) => tone(f, { type: 'triangle', dur: 0.45, gain: 0.12, delay: i * 0.18 })); },
  turn() { tone(440, { type: 'triangle', dur: 0.09, gain: 0.06 }); },
};
