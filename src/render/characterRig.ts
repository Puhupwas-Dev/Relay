import * as THREE from 'three';
import type { Band, GameState, TileKind } from '../sim/types.ts';

export type CharacterAnimState =
  | 'idle'
  | 'walk'
  | 'run'
  | 'crouch'
  | 'turn'
  | 'interact'
  | 'vault'
  | 'hide'
  | 'startled'
  | 'recover';

export interface CharacterCustomization {
  cloakId: string;
  bodyBuild: 'slender' | 'standard' | 'sturdy';
  visorTint: number;
}

export interface CharacterRigHandle {
  root: THREE.Group;
  skeleton: THREE.Skeleton;
  bones: {
    hips: THREE.Bone;
    spine: THREE.Bone;
    head: THREE.Bone;
    leftArm: THREE.Bone;
    rightArm: THREE.Bone;
    leftLeg: THREE.Bone;
    rightLeg: THREE.Bone;
  };
  scarfMaterial: THREE.MeshStandardMaterial;
  cloakMaterial: THREE.MeshStandardMaterial;
  visorMaterial: THREE.MeshStandardMaterial;
}

const CLOAK_PALETTES: Record<string, { coat: number; hood: number; trim: number }> = {
  'cloak-default': { coat: 0x172625, hood: 0x101a1c, trim: 0x3b5954 },
  'cloak-amber': { coat: 0x5c3614, hood: 0x3d220a, trim: 0xd98a2b },
  'cloak-cobalt': { coat: 0x163254, hood: 0x0e2038, trim: 0x4aa3df },
};

const BAND_COLORS: Record<Band, number> = {
  low: 0x6dd3ff,
  mid: 0x3be8d0,
  high: 0xf4b350,
};

export function resolveAnimState(
  state: GameState,
  isMoving: boolean,
  isTurning: boolean,
  underTile: TileKind,
): CharacterAnimState {
  if (state.status === 'caught' || state.health <= 0) return 'startled';
  const lastAction = state.actions.at(-1);
  if (lastAction?.type === 'use-patch') return 'recover';
  if (lastAction?.type === 'pulse' || lastAction?.type === 'toss' || lastAction?.type === 'decoy') {
    return 'interact';
  }
  if (lastAction?.type === 'move' && lastAction.sprint && isMoving) return 'run';
  if (isMoving && (underTile === 'fragile' || underTile === 'water')) return 'vault';
  if (state.playerCrouched && underTile === 'moss') return 'hide';
  if (state.playerCrouched) return 'crouch';
  if (isMoving) return 'walk';
  if (isTurning) return 'turn';
  return 'idle';
}

function buildSkinnedTorsoGeometry(widthScale: number): THREE.BufferGeometry {
  const geo = new THREE.CylinderGeometry(0.21 * widthScale, 0.31 * widthScale, 0.78, 12, 6, false);
  geo.translate(0, 0.78, 0);
  const pos = geo.attributes.position;
  const skinIndices: number[] = [];
  const skinWeights: number[] = [];

  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i);
    const t = THREE.MathUtils.clamp((y - 0.39) / 0.78, 0, 1);
    skinIndices.push(0, 1, 0, 0);
    skinWeights.push(1 - t, t, 0, 0);
  }
  geo.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(skinIndices, 4));
  geo.setAttribute('skinWeight', new THREE.Float32BufferAttribute(skinWeights, 4));
  return geo;
}

export function createArticulatedSurveyorRig(
  band: Band,
  custom: CharacterCustomization = { cloakId: 'cloak-default', bodyBuild: 'standard', visorTint: 0x7dd3fc },
  lowPower = false,
): CharacterRigHandle {
  const root = new THREE.Group();
  const palette = CLOAK_PALETTES[custom.cloakId] ?? CLOAK_PALETTES['cloak-default'];
  const widthScale = custom.bodyBuild === 'slender' ? 0.9 : custom.bodyBuild === 'sturdy' ? 1.12 : 1.0;

  const hips = new THREE.Bone();
  hips.position.set(0, 0.45, 0);
  const spine = new THREE.Bone();
  spine.position.set(0, 0.34, 0);
  const head = new THREE.Bone();
  head.position.set(0, 0.56, 0);
  spine.add(head);

  const leftArm = new THREE.Bone();
  leftArm.position.set(-0.34 * widthScale, 0.44, 0);
  const rightArm = new THREE.Bone();
  rightArm.position.set(0.34 * widthScale, 0.44, 0);
  spine.add(leftArm, rightArm);

  const leftLeg = new THREE.Bone();
  leftLeg.position.set(-0.14 * widthScale, 0, 0);
  const rightLeg = new THREE.Bone();
  rightLeg.position.set(0.14 * widthScale, 0, 0);
  hips.add(spine, leftLeg, rightLeg);

  const bones = [hips, spine, head, leftArm, rightArm, leftLeg, rightLeg];
  const skeleton = new THREE.Skeleton(bones);

  const cloakMaterial = new THREE.MeshStandardMaterial({
    color: palette.coat,
    roughness: 0.76,
    metalness: 0.1,
  });
  const torsoGeo = buildSkinnedTorsoGeometry(widthScale);
  const torsoMesh = new THREE.SkinnedMesh(torsoGeo, cloakMaterial);
  torsoMesh.castShadow = !lowPower;
  torsoMesh.receiveShadow = !lowPower;
  torsoMesh.add(hips);
  torsoMesh.bind(skeleton);
  root.add(torsoMesh);

  const packMat = new THREE.MeshStandardMaterial({ color: palette.trim, roughness: 0.72 });
  const pack = new THREE.Mesh(new THREE.BoxGeometry(0.34 * widthScale, 0.46, 0.2), packMat);
  pack.position.set(0, 0.22, 0.24);
  pack.castShadow = !lowPower;
  spine.add(pack);

  const scarfMaterial = new THREE.MeshStandardMaterial({
    color: BAND_COLORS[band],
    emissive: BAND_COLORS[band],
    emissiveIntensity: 0.36,
    roughness: 0.4,
  });
  const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.19 * widthScale, 0.042, lowPower ? 6 : 8, lowPower ? 12 : 18), scarfMaterial);
  scarf.position.set(0, 0.46, 0);
  scarf.rotation.x = Math.PI / 2;
  spine.add(scarf);

  const headMesh = new THREE.Mesh(
    new THREE.SphereGeometry(0.19, lowPower ? 10 : 14, lowPower ? 8 : 12),
    new THREE.MeshStandardMaterial({ color: 0x7d7261, roughness: 0.88 }),
  );
  headMesh.position.set(0, 0.08, 0);
  const hoodMesh = new THREE.Mesh(
    new THREE.SphereGeometry(0.225, lowPower ? 10 : 14, lowPower ? 8 : 10, 0, Math.PI * 2, 0, Math.PI * 0.6),
    new THREE.MeshStandardMaterial({ color: palette.hood, roughness: 0.9 }),
  );
  hoodMesh.position.set(0, 0.11, 0);
  const visorMaterial = new THREE.MeshStandardMaterial({
    color: custom.visorTint,
    emissive: custom.visorTint,
    emissiveIntensity: 0.55,
    roughness: 0.25,
  });
  const visor = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.055, 0.06), visorMaterial);
  visor.position.set(0, 0.08, -0.175);
  head.add(headMesh, hoodMesh, visor);

  const armGeo = new THREE.CapsuleGeometry(0.088, 0.38, 4, lowPower ? 6 : 8);
  const legGeo = new THREE.CapsuleGeometry(0.105, 0.34, 4, lowPower ? 6 : 8);
  const limbMat = new THREE.MeshStandardMaterial({ color: 0x455c57, roughness: 0.84 });
  const bootMat = new THREE.MeshStandardMaterial({ color: 0x2f2822, roughness: 0.92 });

  for (const [side, armBone] of [[-1, leftArm], [1, rightArm]] as const) {
    const armMesh = new THREE.Mesh(armGeo, limbMat);
    armMesh.position.set(side * 0.05, -0.2, 0);
    armMesh.rotation.z = side * -0.14;
    armMesh.castShadow = !lowPower;
    armBone.add(armMesh);
  }

  for (const legBone of [leftLeg, rightLeg]) {
    const legMesh = new THREE.Mesh(legGeo, limbMat);
    legMesh.position.set(0, -0.21, 0);
    legMesh.castShadow = !lowPower;
    const bootMesh = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.12, 0.3), bootMat);
    bootMesh.position.set(0, -0.39, -0.05);
    bootMesh.castShadow = !lowPower;
    legBone.add(legMesh, bootMesh);
  }

  return {
    root,
    skeleton,
    bones: { hips, spine, head, leftArm, rightArm, leftLeg, rightLeg },
    scarfMaterial,
    cloakMaterial,
    visorMaterial,
  };
}

export function updateCharacterRigAnimation(
  rig: CharacterRigHandle,
  animState: CharacterAnimState,
  elapsed: number,
  motionScale: number,
  selectedBand: Band,
): void {
  const { hips, spine, head, leftArm, rightArm, leftLeg, rightLeg } = rig.bones;
  const m = motionScale;
  rig.scarfMaterial.color.setHex(BAND_COLORS[selectedBand]);
  rig.scarfMaterial.emissive.setHex(BAND_COLORS[selectedBand]);

  hips.position.y = 0.45;
  spine.rotation.set(0, 0, 0);
  head.rotation.set(0, 0, 0);
  leftArm.rotation.set(0, 0, 0);
  rightArm.rotation.set(0, 0, 0);
  leftLeg.rotation.set(0, 0, 0);
  rightLeg.rotation.set(0, 0, 0);

  switch (animState) {
    case 'run': {
      const stride = Math.sin(elapsed * 15) * 0.72 * m;
      hips.position.y = 0.45 + Math.abs(Math.sin(elapsed * 15)) * 0.05 * m;
      spine.rotation.x = 0.22 * m;
      leftLeg.rotation.x = stride;
      rightLeg.rotation.x = -stride;
      leftArm.rotation.x = -stride * 0.85;
      rightArm.rotation.x = stride * 0.85;
      break;
    }
    case 'walk': {
      const stride = Math.sin(elapsed * 10) * 0.44 * m;
      hips.position.y = 0.45 + Math.abs(Math.sin(elapsed * 10)) * 0.025 * m;
      spine.rotation.x = 0.08 * m;
      leftLeg.rotation.x = stride;
      rightLeg.rotation.x = -stride;
      leftArm.rotation.x = -stride * 0.65;
      rightArm.rotation.x = stride * 0.65;
      break;
    }
    case 'crouch':
    case 'hide': {
      hips.position.y = 0.31;
      spine.rotation.x = animState === 'hide' ? 0.36 : 0.26;
      head.rotation.x = -0.22;
      leftLeg.rotation.x = -0.45;
      rightLeg.rotation.x = 0.35;
      leftArm.rotation.x = -0.3;
      rightArm.rotation.x = -0.3;
      break;
    }
    case 'vault': {
      const hop = Math.abs(Math.sin(elapsed * 12)) * 0.14 * m;
      hips.position.y = 0.48 + hop;
      spine.rotation.x = 0.28 * m;
      leftLeg.rotation.x = -0.55 * m;
      rightLeg.rotation.x = 0.45 * m;
      leftArm.rotation.x = -0.65 * m;
      rightArm.rotation.x = 0.5 * m;
      break;
    }
    case 'interact': {
      spine.rotation.x = 0.12 * m;
      rightArm.rotation.x = -0.85 * m;
      rightArm.rotation.z = -0.2 * m;
      head.rotation.y = Math.sin(elapsed * 6) * 0.12 * m;
      break;
    }
    case 'turn': {
      head.rotation.y = Math.sin(elapsed * 8) * 0.32 * m;
      spine.rotation.y = Math.sin(elapsed * 8) * 0.14 * m;
      break;
    }
    case 'startled': {
      hips.position.y = 0.36;
      spine.rotation.x = -0.25 * m;
      leftArm.rotation.z = 0.55 * m;
      rightArm.rotation.z = -0.55 * m;
      head.rotation.x = -0.2 * m;
      break;
    }
    case 'recover': {
      hips.position.y = 0.38 + Math.sin(elapsed * 5) * 0.02 * m;
      spine.rotation.x = 0.16 * m;
      leftArm.rotation.x = -0.45 * m;
      rightArm.rotation.x = -0.45 * m;
      break;
    }
    default: {
      const breath = Math.sin(elapsed * 2.1) * 0.015 * m;
      hips.position.y = 0.45 + breath;
      head.rotation.y = Math.sin(elapsed * 0.9) * 0.16 * m;
      leftArm.rotation.x = Math.sin(elapsed * 2.1) * 0.04 * m;
      rightArm.rotation.x = -Math.sin(elapsed * 2.1) * 0.04 * m;
      break;
    }
  }
}
