/**
 * Web Audio API synthesizer for expressive, organic Wreathed Hornbill vocalizations
 * and soft tactile feather-rustle feedback when petting or scratching.
 */
class HornbillVoice {
  constructor() {
    this.ctx = null;
    this.enabled = true;
    this.pitchScale = 1.0;
    this.lastVoiceTime = 0;
    this.lastRustleTime = 0;
    this.noiseBuffer = null;
  }

  ensureContext() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      this.ctx = new AC();
      this.createNoiseBuffer();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  createNoiseBuffer() {
    if (!this.ctx) return;
    const sampleRate = this.ctx.sampleRate;
    const length = Math.floor(sampleRate * 0.4);
    const buffer = this.ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.08 * white) / 1.08;
      data[i] = last * 2.4;
    }
    this.noiseBuffer = buffer;
  }

  /**
   * Unlocks Web Audio on the first user gesture so sounds play reliably on all browsers.
   */
  unlock() {
    this.ensureContext();
  }

  setEnabled(enabled) {
    this.enabled = enabled;
  }

  setPitchScale(scale) {
    this.pitchScale = scale || 1.0;
  }

  /**
   * Soft tactile feather-rustle sound while rubbing across the bird.
   */
  playFeatherRustle() {
    if (!this.enabled) return;
    const now = performance.now();
    if (now - this.lastRustleTime < 140) return;
    this.lastRustleTime = now;

    const ctx = this.ensureContext();
    if (!ctx || !this.noiseBuffer) return;

    const t0 = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1900 + Math.random() * 600, t0);
    filter.Q.setValueAtTime(2.2, t0);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.linearRampToValueAtTime(0.055, t0 + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.11);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start(t0);
    src.stop(t0 + 0.12);
  }

  /**
   * Plays a single resonant avian syllable with harmonic formant + subtle vibrato.
   */
  playSyllable(ctx, startTime, {
    fStart,
    fPeak,
    fEnd,
    duration,
    volume = 0.22,
    vibRate = 18,
    vibDepth = 14,
    formantFreq = 1100,
    wave = 'triangle',
  }) {
    const t0 = startTime;
    const tPeak = t0 + duration * 0.36;
    const tEnd = t0 + duration;

    // Primary vocal tract oscillator
    const osc1 = ctx.createOscillator();
    osc1.type = wave;
    osc1.frequency.setValueAtTime(fStart, t0);
    osc1.frequency.exponentialRampToValueAtTime(fPeak, tPeak);
    osc1.frequency.exponentialRampToValueAtTime(fEnd, tEnd);

    // Second harmonic for woody hornbill resonance
    const osc2 = ctx.createOscillator();
    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(fStart * 2.02, t0);
    osc2.frequency.exponentialRampToValueAtTime(fPeak * 2.02, tPeak);
    osc2.frequency.exponentialRampToValueAtTime(fEnd * 1.98, tEnd);

    // Subtle organic vibrato (bird syrinx trill)
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.frequency.setValueAtTime(vibRate, t0);
    lfoGain.gain.setValueAtTime(vibDepth, t0);
    lfo.connect(lfoGain);
    lfoGain.connect(osc1.frequency);

    // Resonant bandpass formant filter (gives hollow casque/throat character)
    const formant = ctx.createBiquadFilter();
    formant.type = 'bandpass';
    formant.frequency.setValueAtTime(formantFreq, t0);
    formant.Q.setValueAtTime(1.6, t0);

    const osc2Gain = ctx.createGain();
    osc2Gain.gain.setValueAtTime(0.32, t0);

    const masterGain = ctx.createGain();
    masterGain.gain.setValueAtTime(0.0001, t0);
    masterGain.gain.linearRampToValueAtTime(volume, t0 + Math.min(0.035, duration * 0.2));
    masterGain.gain.exponentialRampToValueAtTime(volume * 0.65, t0 + duration * 0.68);
    masterGain.gain.exponentialRampToValueAtTime(0.0001, tEnd);

    osc1.connect(formant);
    osc2.connect(osc2Gain);
    osc2Gain.connect(formant);
    formant.connect(masterGain);
    masterGain.connect(ctx.destination);

    osc1.start(t0);
    osc2.start(t0);
    lfo.start(t0);

    osc1.stop(tEnd + 0.02);
    osc2.stop(tEnd + 0.02);
    lfo.stop(tEnd + 0.02);
  }

  /**
   * Triggers a distinct, clearly audible hornbill vocalization based on the scratched zone.
   */
  playZoneCall(zone) {
    if (!this.enabled) return;
    this.playFeatherRustle();

    const now = performance.now();
    if (now - this.lastVoiceTime < 620) return;
    this.lastVoiceTime = now;

    const ctx = this.ensureContext();
    if (!ctx) return;

    const t0 = ctx.currentTime + 0.01;
    // Slight natural pitch variation scaled by species body size
    const jitter = (0.96 + Math.random() * 0.08) * this.pitchScale;

    if (zone === 'head') {
      // Warm, blissful two-note affectionate coo ("kroo-kroo~")
      this.playSyllable(ctx, t0, {
        fStart: 380 * jitter,
        fPeak: 540 * jitter,
        fEnd: 420 * jitter,
        duration: 0.19,
        volume: 0.24,
        vibRate: 22,
        vibDepth: 16,
        formantFreq: 980,
      });
      this.playSyllable(ctx, t0 + 0.17, {
        fStart: 440 * jitter,
        fPeak: 610 * jitter,
        fEnd: 460 * jitter,
        duration: 0.23,
        volume: 0.22,
        vibRate: 20,
        vibDepth: 18,
        formantFreq: 1120,
      });
    } else if (zone === 'throat') {
      // Deep resonant throat-pouch purr-warble ("grooo~")
      this.playSyllable(ctx, t0, {
        fStart: 250 * jitter,
        fPeak: 355 * jitter,
        fEnd: 275 * jitter,
        duration: 0.32,
        volume: 0.27,
        vibRate: 26,
        vibDepth: 20,
        formantFreq: 720,
        wave: 'sawtooth',
      });
    } else if (zone === 'belly') {
      // Cheerful playful double-chirp ("kuk-kuk!")
      this.playSyllable(ctx, t0, {
        fStart: 460 * jitter,
        fPeak: 660 * jitter,
        fEnd: 510 * jitter,
        duration: 0.12,
        volume: 0.23,
        vibRate: 16,
        vibDepth: 10,
        formantFreq: 1250,
      });
      this.playSyllable(ctx, t0 + 0.13, {
        fStart: 520 * jitter,
        fPeak: 740 * jitter,
        fEnd: 560 * jitter,
        duration: 0.14,
        volume: 0.24,
        vibRate: 18,
        vibDepth: 12,
        formantFreq: 1350,
      });
    } else if (zone === 'tail') {
      // Playful surprised hornbill bark ("kwak!")
      this.playSyllable(ctx, t0, {
        fStart: 320 * jitter,
        fPeak: 690 * jitter,
        fEnd: 360 * jitter,
        duration: 0.18,
        volume: 0.26,
        vibRate: 30,
        vibDepth: 28,
        formantFreq: 1450,
        wave: 'sawtooth',
      });
    }
  }
}

export const hornbillVoice = new HornbillVoice();
