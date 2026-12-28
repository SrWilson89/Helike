// =============================================================================
// Síntesis procedural de audio con Web Audio API (sin archivos externos)
// =============================================================================

let audioCtx: AudioContext | null = null;
let mutedState = false;

export function setAudioMuted(muted: boolean): void {
  mutedState = muted;
}

export function isAudioMuted(): boolean {
  return mutedState;
}

function getCtx(): AudioContext | null {
  if (mutedState) return null;
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const AudioCtor = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtor) return null;
    audioCtx = new AudioCtor();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function playTone(
  freq: number,
  duration: number,
  type: OscillatorType = 'triangle',
  volume = 0.08,
  freqEnd?: number
): void {
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  if (freqEnd !== undefined) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), now + duration);
  }
  gain.gain.setValueAtTime(volume, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + duration);
}

function playNoise(duration: number, volume = 0.08): void {
  const ctx = getCtx();
  if (!ctx) return;
  const bufferSize = Math.floor(ctx.sampleRate * duration);
  const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < bufferSize; i++) {
    data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
  }
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = 600;
  const gain = ctx.createGain();
  gain.gain.value = volume;
  source.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);
  source.start();
}

export function playSfx(
  kind: 'click' | 'move' | 'melee' | 'ranged' | 'fire' | 'panic' | 'kill' | 'rout' | 'rally' | 'coin' | 'victory' | 'defeat' | 'horn'
): void {
  if (mutedState) return;
  switch (kind) {
    case 'click':
      playTone(420, 0.06, 'sine', 0.04, 520);
      break;
    case 'move':
      playTone(170, 0.09, 'triangle', 0.05, 110);
      break;
    case 'melee':
      playNoise(0.11, 0.1);
      playTone(220, 0.12, 'sawtooth', 0.06, 95);
      break;
    case 'ranged':
      playTone(580, 0.1, 'triangle', 0.05, 220);
      break;
    case 'fire':
      playNoise(0.32, 0.13);
      playTone(160, 0.28, 'sawtooth', 0.07, 70);
      break;
    case 'panic':
      playTone(340, 0.16, 'sawtooth', 0.08, 620);
      setTimeout(() => playTone(560, 0.28, 'sawtooth', 0.07, 210), 140);
      break;
    case 'kill':
      playNoise(0.18, 0.11);
      playTone(150, 0.22, 'square', 0.05, 65);
      break;
    case 'rout':
      playTone(300, 0.18, 'triangle', 0.06, 170);
      setTimeout(() => playTone(220, 0.22, 'triangle', 0.06, 120), 150);
      break;
    case 'rally':
      playTone(330, 0.12, 'triangle', 0.06, 440);
      setTimeout(() => playTone(440, 0.18, 'triangle', 0.06, 550), 100);
      break;
    case 'coin':
      playTone(880, 0.09, 'sine', 0.06, 1180);
      setTimeout(() => playTone(1180, 0.16, 'sine', 0.06, 1320), 80);
      break;
    case 'horn':
      playTone(196, 0.35, 'sawtooth', 0.05, 261);
      break;
    case 'victory':
      playTone(262, 0.16, 'triangle', 0.07);
      setTimeout(() => playTone(330, 0.16, 'triangle', 0.07), 140);
      setTimeout(() => playTone(392, 0.18, 'triangle', 0.07), 280);
      setTimeout(() => playTone(523, 0.42, 'triangle', 0.08), 420);
      break;
    case 'defeat':
      playTone(247, 0.22, 'triangle', 0.07, 220);
      setTimeout(() => playTone(196, 0.26, 'triangle', 0.07, 174), 220);
      setTimeout(() => playTone(147, 0.48, 'triangle', 0.07, 120), 460);
      break;
  }
}
