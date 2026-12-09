import * as THREE from 'three';

export interface PostPipelineConfig {
  bloomStrength: number;
  bloomThreshold: number;
  dofFocusDistance: number;
  chromaticAberration: number;
  alertActive: boolean;
}

export class AcousticPostPipeline {
  public config: PostPipelineConfig = {
    bloomStrength: 0.65,
    bloomThreshold: 0.72,
    dofFocusDistance: 10.0,
    chromaticAberration: 0.0,
    alertActive: false,
  };

  public updateAlertState(alertActive: boolean, intensity = 0.5): void {
    this.config.alertActive = alertActive;
    this.config.chromaticAberration = alertActive
      ? Number(Math.min(0.025, 0.006 + intensity * 0.015).toFixed(4))
      : 0;
    this.config.bloomStrength = alertActive ? 1.05 : 0.65;
  }

  public renderFrame(
    renderer: THREE.WebGLRenderer,
    scene: THREE.Scene,
    camera: THREE.Camera,
  ): void {
    renderer.render(scene, camera);
  }
}
