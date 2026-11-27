// Synthesised sound effects with plain WebAudio: no audio files, no network.
// Every call is guarded, so a browser without audio (or a screenshot run) just
// stays silent instead of throwing.

let context = null;
let enabled = true;

function audioContext() {
  if (context !== null) return context;
  try {
    const AudioContextClass = window.AudioContext ?? window.webkitAudioContext;
    if (!AudioContextClass) return null;
    context = new AudioContextClass();
  } catch {
    return null;
  }
  return context;
}

/** Call from the first user gesture so later sounds are allowed to play. */
export function unlockAudio() {
  const ctx = audioContext();
  if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
}

export function setSoundEnabled(value) {
  enabled = value;
}

function tone({ frequency, endFrequency, duration, type, volume, delay = 0 }) {
  if (!enabled) return;
  const ctx = audioContext();
  if (ctx === null) return;
  try {
    const start = ctx.currentTime + delay;
    const oscillator = ctx.createOscillator();
    const gain = ctx.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, start);
    if (endFrequency !== undefined) oscillator.frequency.exponentialRampToValueAtTime(Math.max(1, endFrequency), start + duration);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(volume, start + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    oscillator.connect(gain);
    gain.connect(ctx.destination);
    oscillator.start(start);
    oscillator.stop(start + duration + 0.05);
  } catch {
    // Sound is garnish: never let it break the game.
  }
}

function noiseBurst({ duration, volume, delay = 0 }) {
  if (!enabled) return;
  const ctx = audioContext();
  if (ctx === null) return;
  try {
    const start = ctx.currentTime + delay;
    const length = Math.max(1, Math.floor(ctx.sampleRate * duration));
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let index = 0; index < length; index += 1) data[index] = (Math.random() * 2 - 1) * (1 - index / length);
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(volume, start);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    source.connect(gain);
    gain.connect(ctx.destination);
    source.start(start);
  } catch {
    // Sound is garnish: never let it break the game.
  }
}

/** Gobble's own two-note honk: low, then higher, like a turkey clearing its throat. */
export function gobbleSound() {
  tone({ frequency: 320, endFrequency: 180, duration: 0.1, type: 'square', volume: 0.08 });
  tone({ frequency: 420, endFrequency: 240, duration: 0.12, type: 'square', volume: 0.08, delay: 0.09 });
}

export function jumpSound() {
  tone({ frequency: 280, endFrequency: 620, duration: 0.16, type: 'sine', volume: 0.12 });
}

export function slideSound() {
  noiseBurst({ duration: 0.18, volume: 0.06 });
}

export function cornSound() {
  tone({ frequency: 880, duration: 0.07, type: 'sine', volume: 0.1 });
  tone({ frequency: 1318, duration: 0.09, type: 'sine', volume: 0.1, delay: 0.06 });
}

export function drumstickSound() {
  [523, 659, 784, 1046].forEach((frequency, index) => {
    tone({ frequency, duration: 0.12, type: 'triangle', volume: 0.11, delay: index * 0.07 });
  });
}

export function nearMissSound() {
  tone({ frequency: 1400, endFrequency: 1900, duration: 0.1, type: 'sine', volume: 0.07 });
}

export function hitSound() {
  noiseBurst({ duration: 0.22, volume: 0.16 });
  tone({ frequency: 220, endFrequency: 70, duration: 0.25, type: 'sawtooth', volume: 0.12 });
}

export function stageSound() {
  tone({ frequency: 392, duration: 0.12, type: 'triangle', volume: 0.1 });
  tone({ frequency: 523, duration: 0.14, type: 'triangle', volume: 0.1, delay: 0.1 });
  tone({ frequency: 659, duration: 0.2, type: 'triangle', volume: 0.1, delay: 0.2 });
}

export function fanfareSound() {
  [523, 659, 784, 1046, 1318].forEach((frequency, index) => {
    tone({ frequency, duration: 0.22, type: 'triangle', volume: 0.12, delay: index * 0.1 });
  });
}

export function caughtSound() {
  [392, 330, 262, 196].forEach((frequency, index) => {
    tone({ frequency, duration: 0.25, type: 'sawtooth', volume: 0.09, delay: index * 0.16 });
  });
}
