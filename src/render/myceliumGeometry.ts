import * as THREE from 'three';
import type { Band, GridPos } from '../sim/types.ts';

export interface MyceliumNetworkVisual {
  group: THREE.Group;
  sporeMesh: THREE.InstancedMesh;
  update: (elapsed: number, activeBand: Band) => void;
  dispose: () => void;
}

export function buildFungalStalkGeometry(height = 0.85, baseRadius = 0.14): THREE.LatheGeometry {
  const points: THREE.Vector2[] = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(baseRadius * 1.15, 0.0),
    new THREE.Vector2(baseRadius * 0.75, height * 0.45),
    new THREE.Vector2(baseRadius * 0.55, height * 0.78),
    new THREE.Vector2(baseRadius * 1.55, height * 0.92),
    new THREE.Vector2(baseRadius * 1.1, height),
    new THREE.Vector2(0.0, height * 0.96),
  ];
  return new THREE.LatheGeometry(points, 12);
}

export function buildTendrilTubeGeometry(points: GridPos[], elevation = 0.22): THREE.TubeGeometry | null {
  if (points.length < 2) return null;
  const curvePts = points.map((p, i) => new THREE.Vector3(p.x, elevation + Math.sin(i * 0.8) * 0.08, p.z));
  const curve = new THREE.CatmullRomCurve3(curvePts);
  return new THREE.TubeGeometry(curve, Math.max(8, points.length * 6), 0.055, 8, false);
}

export function createMyceliumNetworkVisual(
  nodes: GridPos[],
  sporeCount = 96,
): MyceliumNetworkVisual {
  const group = new THREE.Group();
  const stalkGeo = buildFungalStalkGeometry(0.7, 0.11);
  const stalkMat = new THREE.MeshStandardMaterial({
    color: 0x2b6b62,
    emissive: 0x0e2f2b,
    roughness: 0.55,
  });

  for (const pt of nodes) {
    const stalk = new THREE.Mesh(stalkGeo, stalkMat);
    stalk.position.set(pt.x, 0, pt.z);
    group.add(stalk);
  }

  const tendrilGeo = buildTendrilTubeGeometry(nodes);
  const tendrilMat = new THREE.MeshStandardMaterial({
    color: 0x3be8d0,
    emissive: 0x134e47,
    roughness: 0.4,
  });
  if (tendrilGeo) {
    group.add(new THREE.Mesh(tendrilGeo, tendrilMat));
  }

  const sporeGeo = new THREE.SphereGeometry(0.045, 6, 6);
  const sporeMat = new THREE.MeshStandardMaterial({
    color: 0x8be9fd,
    emissive: 0x227a96,
    roughness: 0.3,
  });
  const count = Math.max(12, sporeCount);
  const sporeMesh = new THREE.InstancedMesh(sporeGeo, sporeMat, count);
  const dummy = new THREE.Object3D();
  const anchors = nodes.length > 0 ? nodes : [{ x: 0, z: 0 }];

  for (let i = 0; i < count; i++) {
    const a = anchors[i % anchors.length];
    dummy.position.set(
      a.x + Math.cos(i * 1.7) * 0.65,
      0.35 + (i % 5) * 0.14,
      a.z + Math.sin(i * 2.1) * 0.65,
    );
    dummy.updateMatrix();
    sporeMesh.setMatrixAt(i, dummy.matrix);
  }
  sporeMesh.instanceMatrix.needsUpdate = true;
  group.add(sporeMesh);

  const update = (elapsed: number, activeBand: Band) => {
    const freqScale = activeBand === 'high' ? 2.4 : activeBand === 'mid' ? 1.6 : 1.0;
    for (let i = 0; i < count; i++) {
      const a = anchors[i % anchors.length];
      const bob = Math.sin(elapsed * freqScale + i * 0.5) * 0.14;
      dummy.position.set(
        a.x + Math.cos(elapsed * 0.7 + i) * 0.55,
        0.4 + bob + (i % 4) * 0.12,
        a.z + Math.sin(elapsed * 0.7 + i) * 0.55,
      );
      const s = 0.8 + 0.35 * Math.sin(elapsed * 3.0 + i);
      dummy.scale.setScalar(s);
      dummy.updateMatrix();
      sporeMesh.setMatrixAt(i, dummy.matrix);
    }
    sporeMesh.instanceMatrix.needsUpdate = true;
  };

  const dispose = () => {
    stalkGeo.dispose();
    stalkMat.dispose();
    tendrilGeo?.dispose();
    tendrilMat.dispose();
    sporeGeo.dispose();
    sporeMat.dispose();
  };

  return { group, sporeMesh, update, dispose };
}
