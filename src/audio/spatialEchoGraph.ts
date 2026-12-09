import type { Band, TileKind } from '../sim/types.ts';

export interface EchoBusParams {
  delaySeconds: number;
  feedbackGain: number;
  lowpassCutoffHz: number;
  wetMix: number;
}

export function computeEchoBusParams(
  distanceTiles: number,
  surface: TileKind,
  band: Band,
): EchoBusParams {
  const safeDist = Math.max(0, distanceTiles);
  const delaySeconds = Number(Math.min(0.95, 0.04 + safeDist * 0.055).toFixed(3));
  const surfaceDamp =
    surface === 'crystal' ? 0.62 : surface === 'moss' ? 0.16 : surface === 'wall' ? 0.42 : 0.32;
  const bandDamp = band === 'high' ? 0.82 : band === 'mid' ? 1.0 : 1.15;
  const feedbackGain = Number(Math.max(0.05, Math.min(0.78, surfaceDamp * bandDamp)).toFixed(3));
  const lowpassCutoffHz = Math.round(
    (surface === 'moss' ? 950 : surface === 'crystal' ? 4800 : 2400) *
      (band === 'high' ? 1.25 : band === 'mid' ? 1.0 : 0.72),
  );
  const wetMix = Number(Math.min(0.85, 0.18 + safeDist * 0.06).toFixed(3));

  return {
    delaySeconds,
    feedbackGain,
    lowpassCutoffHz,
    wetMix,
  };
}

export function connectSpatialEchoChain(
  ctx: AudioContext,
  sourceNode: AudioNode,
  destinationNode: AudioNode,
  params: EchoBusParams,
): { delay: DelayNode; filter: BiquadFilterNode; feedback: GainNode; wet: GainNode } {
  const delay = ctx.createDelay(1.5);
  delay.delayTime.value = params.delaySeconds;

  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = params.lowpassCutoffHz;

  const feedback = ctx.createGain();
  feedback.gain.value = params.feedbackGain;

  const wet = ctx.createGain();
  wet.gain.value = params.wetMix;

  sourceNode.connect(destinationNode);
  sourceNode.connect(delay);
  delay.connect(filter);
  filter.connect(feedback);
  feedback.connect(delay);
  filter.connect(wet);
  wet.connect(destinationNode);

  return { delay, filter, feedback, wet };
}
