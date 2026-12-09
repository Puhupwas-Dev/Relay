import type { Band } from '../sim/types.ts';
import { clampAudioVolume } from './volume.ts';

const BAND_HZ: Record<Band, number> = {
  low: 155,
  mid: 310,
  high: 560,
};

export class AcousticSynth {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private musicBus: GainNode | null = null;
  private musicVoices: OscillatorNode[] = [];
  private musicTimer: number | null = null;
  private musicBeat = 0;
  public muted = false;
  public volume = 0.7;

  private ensureContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.master = this.ctx.createGain();
      this.master.gain.value = clampAudioVolume(this.volume);
      this.master.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  public setVolume(value: number): void {
    this.volume = clampAudioVolume(value);
    if (this.master && this.ctx) this.master.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.025);
  }

  public setMuted(value: boolean): void {
    this.muted = value;
    if (this.muted) this.stopMusic();
  }

  public startMusic(): void {
    const ctx = this.ensureContext();
    if (!ctx || this.musicVoices.length > 0) return;

    this.musicBus = ctx.createGain();
    this.musicBus.gain.setValueAtTime(0.001, ctx.currentTime);
    this.musicBus.gain.setTargetAtTime(0.075, ctx.currentTime + 0.2, 1.2);
    this.musicBus.connect(this.master ?? ctx.destination);

    const droneNotes = [55, 82.41, 110];
    const voiceLevels = [0.31, 0.22, 0.11];
    droneNotes.forEach((frequency, index) => {
      const oscillator = ctx.createOscillator();
      const voice = ctx.createGain();
      oscillator.type = index === 1 ? 'sine' : 'triangle';
      oscillator.frequency.setValueAtTime(frequency, ctx.currentTime);
      voice.gain.value = voiceLevels[index];
      oscillator.connect(voice);
      voice.connect(this.musicBus!);
      oscillator.start();
      this.musicVoices.push(oscillator);
    });

    this.musicBeat = 0;
    const phrase = [220, 261.63, 329.63, 261.63, 196, 246.94, 293.66, 246.94];
    this.musicTimer = window.setInterval(() => {
      if (!this.ctx || !this.musicBus || this.muted) return;
      const beat = this.musicBeat++ % phrase.length;
      this.playMusicNote(phrase[beat], beat % 4 === 0 ? 0.035 : 0.021);
      if (beat === phrase.length - 1) {
        const root = [55, 65.41, 73.42, 82.41][Math.floor(this.musicBeat / phrase.length) % 4];
        this.musicVoices[0]?.frequency.setTargetAtTime(root, this.ctx.currentTime, 0.8);
        this.musicVoices[1]?.frequency.setTargetAtTime(root * 1.5, this.ctx.currentTime, 0.8);
        this.musicVoices[2]?.frequency.setTargetAtTime(root * 2, this.ctx.currentTime, 0.8);
      }
    }, 620);
  }

  public stopMusic(): void {
    if (this.musicTimer !== null && typeof window !== 'undefined') {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
    const ctx = this.ctx;
    if (ctx && this.musicBus) {
      const bus = this.musicBus;
      bus.gain.cancelScheduledValues(ctx.currentTime);
      bus.gain.setTargetAtTime(0.001, ctx.currentTime, 0.18);
      const voices = [...this.musicVoices];
      window.setTimeout(() => {
        for (const voice of voices) {
          try { voice.stop(); } catch { /* already stopped */ }
          voice.disconnect();
        }
        bus.disconnect();
      }, 750);
    }
    this.musicVoices = [];
    this.musicBus = null;
  }

  private playMusicNote(frequency: number, loudness: number): void {
    const ctx = this.ctx;
    const bus = this.musicBus;
    if (!ctx || !bus || this.muted) return;
    const now = ctx.currentTime;
    const oscillator = ctx.createOscillator();
    const envelope = ctx.createGain();
    oscillator.type = 'sine';
    oscillator.frequency.setValueAtTime(frequency, now);
    oscillator.frequency.exponentialRampToValueAtTime(frequency * 0.997, now + 0.42);
    envelope.gain.setValueAtTime(0.0001, now);
    envelope.gain.exponentialRampToValueAtTime(loudness, now + 0.035);
    envelope.gain.exponentialRampToValueAtTime(0.0001, now + 0.48);
    oscillator.connect(envelope);
    envelope.connect(bus);
    oscillator.start(now);
    oscillator.stop(now + 0.5);
  }

  public playBlocked(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const oscillator = ctx.createOscillator();
    const envelope = ctx.createGain();
    oscillator.type = 'triangle';
    oscillator.frequency.setValueAtTime(132, now);
    oscillator.frequency.exponentialRampToValueAtTime(78, now + 0.11);
    envelope.gain.setValueAtTime(0.001, now);
    envelope.gain.exponentialRampToValueAtTime(0.14, now + 0.012);
    envelope.gain.exponentialRampToValueAtTime(0.0008, now + 0.17);
    oscillator.connect(envelope);
    envelope.connect(this.master ?? ctx.destination);
    oscillator.start(now);
    oscillator.stop(now + 0.19);
  }

  public playBand(band: Band, relayHop = false, hopDepth = 0): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime + Math.min(0.24, hopDepth * 0.055);
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = relayHop ? 'triangle' : 'sine';
    const harmonic = relayHop ? 1.25 + Math.min(0.35, hopDepth * 0.08) : 1;
    const base = BAND_HZ[band] * harmonic;
    osc.frequency.setValueAtTime(base, now);
    osc.frequency.exponentialRampToValueAtTime(base * 0.72, now + 0.28);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(relayHop ? 0.08 : 0.11, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.32);

    osc.connect(gain);
    gain.connect(this.master ?? ctx.destination);
    osc.start(now);
    osc.stop(now + 0.34);
  }

  public playBeacon(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    [392, 523.25, 659.25].forEach((hz, idx) => {
      const now = ctx.currentTime + idx * 0.07;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(hz, now);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.exponentialRampToValueAtTime(0.075, now + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.35);
      osc.connect(gain);
      gain.connect(this.master ?? ctx.destination);
      osc.start(now);
      osc.stop(now + 0.37);
    });
  }

  public playDiscovery(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    [261.63, 329.63].forEach((hz, idx) => {
      const now = ctx.currentTime + idx * 0.08;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(hz, now);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.exponentialRampToValueAtTime(0.06, now + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.3);
      osc.connect(gain);
      gain.connect(this.master ?? ctx.destination);
      osc.start(now);
      osc.stop(now + 0.32);
    });
  }

  public playOutcome(kind: 'won' | 'caught'): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const notes = kind === 'won' ? [330, 440, 554] : [220, 165];
    notes.forEach((hz, idx) => {
      const now = ctx.currentTime + idx * 0.09;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(hz, now);
      gain.gain.setValueAtTime(0.09, now);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.26);
      osc.connect(gain);
      gain.connect(this.master ?? ctx.destination);
      osc.start(now);
      osc.stop(now + 0.28);
    });
  }
}
