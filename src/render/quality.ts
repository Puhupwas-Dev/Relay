export function pixelRatioForQuality(devicePixelRatio: number, lowPower: boolean): number {
  const ratio = Number.isFinite(devicePixelRatio) && devicePixelRatio > 0 ? devicePixelRatio : 1;
  return Math.min(Math.max(ratio, 0.75), lowPower ? 1 : 1.65);
}
