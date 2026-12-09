import * as THREE from 'three';
import type { GridPos } from '../sim/types.ts';
import type { SynthesizedTopologyEdge } from './graph-synthesizer.ts';

export interface ProceduralCapSpec {
  radius: number;
  height: number;
  gillCount: number;
}

export function buildProceduralFungalCapGeometry(spec: ProceduralCapSpec = { radius: 0.42, height: 0.34, gillCount: 16 }): THREE.BufferGeometry {
  const radialSegments = Math.max(8, spec.gillCount);
  const profile: THREE.Vector2[] = [
    new THREE.Vector2(0.02, 0.0),
    new THREE.Vector2(spec.radius * 0.35, spec.height * 0.22),
    new THREE.Vector2(spec.radius, spec.height * 0.45),
    new THREE.Vector2(spec.radius * 0.82, spec.height * 0.8),
    new THREE.Vector2(0.0, spec.height),
  ];
  const geo = new THREE.LatheGeometry(profile, radialSegments);
  geo.computeVertexNormals();
  return geo;
}

export function buildBranchingRootSplines(
  nodePositions: Map<string, GridPos>,
  edges: SynthesizedTopologyEdge[],
): THREE.TubeGeometry[] {
  const tubes: THREE.TubeGeometry[] = [];
  for (const edge of edges) {
    const a = nodePositions.get(edge.from);
    const b = nodePositions.get(edge.to);
    if (!a || !b) continue;
    const midX = (a.x + b.x) * 0.5;
    const midZ = (a.z + b.z) * 0.5;
    const offset = edge.isRedundantLoop ? 0.35 : 0.14;
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(a.x, 0.12, a.z),
      new THREE.Vector3(midX + offset, 0.24, midZ - offset),
      new THREE.Vector3(b.x, 0.12, b.z),
    ]);
    tubes.push(new THREE.TubeGeometry(curve, 16, edge.isRedundantLoop ? 0.035 : 0.055, 7, false));
  }
  return tubes;
}
