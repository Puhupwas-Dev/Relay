import { AcousticPulse, DistrictId, Vec3 } from './types.js';
export class AcousticEngine {
  private pulses: AcousticPulse[] = [];
  emit(source: Vec3, amplitude: number, district: DistrictId, timestamp = Date.now()): AcousticPulse {
    const clampedAmp = Math.max(0, Math.min(1, amplitude));
    const pulse: AcousticPulse = { id: `pulse_${timestamp}_${Math.random().toString(36).slice(2, 7)}`, source: { ...source }, amplitude: clampedAmp, radius: 4 + clampedAmp * 26, district, timestamp };
    this.pulses.push(pulse);
    return pulse;
  }
  getAudibilityAt(listener: Vec3, pulse: AcousticPulse): number {
    if (!pulse.source) return 0;
    const dist = Math.hypot(listener.x - pulse.source.x, listener.y - pulse.source.y, listener.z - pulse.source.z);
    if (pulse.radius === undefined || dist >= pulse.radius) return 0;
    return Number(((pulse.amplitude ?? 0) * (1 - dist / pulse.radius)).toFixed(4));
  }
  prune(olderThanMs: number, now = Date.now()): number {
    const before = this.pulses.length;
    this.pulses = this.pulses.filter((p) => typeof p.timestamp === "number" && now - p.timestamp <= olderThanMs);
    return before - this.pulses.length;
  }
  activeCount(): number { return this.pulses.length; }
}
