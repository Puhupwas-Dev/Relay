import * as THREE from 'three';
import type { GridPos, RelayNode } from '../sim/types.ts';

export interface IsometricRigState {
  panX: number;
  panZ: number;
  zoom: number;
  yawRad: number;
  pitchRad: number;
  hoveredNodeId: string | null;
  snappedWorldPos: GridPos | null;
}

export class IsometricCameraController {
  public state: IsometricRigState = {
    panX: 0,
    panZ: 0,
    zoom: 12,
    yawRad: Math.PI / 4,
    pitchRad: Math.atan(1 / Math.SQRT2),
    hoveredNodeId: null,
    snappedWorldPos: null,
  };

  public panBy(dx: number, dz: number): void {
    this.state.panX = Number((this.state.panX + dx).toFixed(3));
    this.state.panZ = Number((this.state.panZ + dz).toFixed(3));
  }

  public zoomBy(delta: number): void {
    this.state.zoom = Number(Math.max(4, Math.min(36, this.state.zoom + delta)).toFixed(2));
  }

  public rotateYaw(deltaRad: number): void {
    this.state.yawRad = Number(((this.state.yawRad + deltaRad) % (Math.PI * 2)).toFixed(4));
  }

  public snapToRelayNode(worldX: number, worldZ: number, relays: RelayNode[], snapRadius = 0.65): GridPos {
    let bestRelay: RelayNode | null = null;
    let bestDist = snapRadius;

    for (const r of relays) {
      const d = Math.hypot(worldX - r.x, worldZ - r.z);
      if (d <= bestDist) {
        bestDist = d;
        bestRelay = r;
      }
    }

    if (bestRelay) {
      this.state.hoveredNodeId = bestRelay.id;
      const snapped = { x: bestRelay.x, z: bestRelay.z };
      this.state.snappedWorldPos = snapped;
      return snapped;
    }

    this.state.hoveredNodeId = null;
    const gridPos = { x: Math.round(worldX), z: Math.round(worldZ) };
    this.state.snappedWorldPos = gridPos;
    return gridPos;
  }

  public applyToCamera(camera: THREE.Camera, target: THREE.Vector3): void {
    const dist = this.state.zoom;
    const horiz = Math.cos(this.state.pitchRad) * dist;
    const vert = Math.sin(this.state.pitchRad) * dist;
    camera.position.set(
      target.x + this.state.panX + Math.sin(this.state.yawRad) * horiz,
      target.y + vert,
      target.z + this.state.panZ + Math.cos(this.state.yawRad) * horiz,
    );
    camera.lookAt(target.x + this.state.panX, target.y, target.z + this.state.panZ);
  }
}
