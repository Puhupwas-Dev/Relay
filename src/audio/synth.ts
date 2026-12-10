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
