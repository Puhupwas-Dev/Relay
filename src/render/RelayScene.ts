import * as THREE from 'three';
import { pixelRatioForQuality } from './quality.ts';
import type { Band, EchoRing, GameState, GridPos } from '../sim/types.ts';
import type { TidePhase } from '../sim/tides.ts';

const BAND_COLORS: Record<Band, number> = {
  low: 0x6dd3ff,
  mid: 0x3be8d0,
  high: 0xf4b350,
};

export class RelayScene {
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private boardGroup = new THREE.Group();
  private dynamicGroup = new THREE.Group();
  private ringGroup = new THREE.Group();
  private raycaster = new THREE.Raycaster();
  private floorMeshes: THREE.Mesh[] = [];
  private waterMeshes: THREE.Mesh[] = [];
  private chunkGroups = new Map<string, THREE.Group>();
  private activeChunkSet = new Set<string>();
  private isWorldBoard = false;
  private boardChunkSize = 16;
  private keyLight?: THREE.DirectionalLight;
  private tidePhase: TidePhase = 'still';
  private rings: EchoRing[] = [];
  private nextRingId = 1;
  private focus = new THREE.Vector3(1, 0, 1);
  private desiredFocus = new THREE.Vector3(1, 0, 1);
  private yaw = 0;
  private desiredYaw = 0;
  private playerFacing = 0;
  private pitch = 0;
  private desiredPitch = 0;
  private lookSensitivity = 1;
  private chaseDistance = 2.7;
  private playerScale = 1;
  private wallMeshes: THREE.Mesh[] = [];
  private cameraTouch = new Map<number, THREE.Vector2>();
  private lastPinchDistance = 0;
  private pointerDragging = false;
  private draggedSinceDown = false;
  private lastPointerType: string = 'mouse';
  private particleCloud?: THREE.Points;
  private particleMaterial?: THREE.PointsMaterial;
  private elapsed = 0;
  private playerActor?: THREE.Group;
  private playerLimbs: THREE.Object3D[] = [];
  private playerVisualPosition = new THREE.Vector3();
  private playerCrouched = false;
  private playerTarget = new THREE.Vector3();
  private hasPlayerVisualPosition = false;
  private lookActivation = false;
  private sentinelActors: THREE.Object3D[] = [];
  private sentinelVisualPositions = new Map<string, THREE.Vector3>();
  private sentinelTargets = new Map<string, THREE.Vector3>();
  private relayActors: THREE.Object3D[] = [];
  private relicActors: THREE.Object3D[] = [];
  private relicGemGeometry = new THREE.IcosahedronGeometry(0.19, 1);
  private relicGemMaterial = new THREE.MeshStandardMaterial({
    color: 0xdbadff,
    emissive: 0x7540a8,
    emissiveIntensity: 1.15,
    roughness: 0.2,
    metalness: 0.35,
  });
  private relicHaloGeometry = new THREE.TorusGeometry(0.25, 0.022, 5, 20);
  private relicHaloMaterial = new THREE.MeshBasicMaterial({ color: 0xd9a9ff, transparent: true, opacity: 0.75 });
  private reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  constructor(private container: HTMLElement) {
    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.65));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.15;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.domElement.setAttribute('aria-label', 'Interactive 3D stealth puzzle board');
    this.renderer.domElement.setAttribute('role', 'application');
    this.renderer.domElement.tabIndex = 0;
    this.renderer.domElement.style.touchAction = 'none';
    this.renderer.setSize(container.clientWidth, container.clientHeight);
    this.renderer.setClearColor(0x0d141c, 1);
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.FogExp2(0x071019, 0.018);

    const aspect = container.clientWidth / Math.max(1, container.clientHeight);
    this.camera = new THREE.PerspectiveCamera(60, aspect, 0.08, 90);
    this.camera.rotation.order = 'YXZ';

    const hemi = new THREE.HemisphereLight(0x9ed8e8, 0x101a25, 1.25);
    this.scene.add(hemi);

    const key = new THREE.DirectionalLight(0xffddaa, 3.1);
    key.position.set(12, 22, 10);
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    key.shadow.camera.left = -24;
    key.shadow.camera.right = 24;
    key.shadow.camera.top = 24;
    key.shadow.camera.bottom = -24;
    key.shadow.bias = -0.00035;
    this.scene.add(key);
    this.scene.add(key.target);
    this.keyLight = key;

    const rim = new THREE.DirectionalLight(0x43c9e7, 1.1);
    rim.position.set(-14, 10, -12);
    this.scene.add(rim);

    this.scene.add(this.boardGroup, this.dynamicGroup, this.ringGroup);
    this.createAtmosphere();
    this.bindCameraControls();
  }

  private applyChaseView(): void {
    // Keep the look target above the low cave walls. Otherwise the collision
    // ray shortens the follow distance and pushes the avatar into the frame.
    const target = new THREE.Vector3(this.focus.x, 1.36, this.focus.z);
    const followDistance = Math.max(this.chaseDistance, this.playerScale >= 1.8 ? 4.6 : this.chaseDistance);
    const offset = new THREE.Vector3(
      Math.sin(this.yaw) * followDistance,
      1.15 - this.pitch * 1.1,
      Math.cos(this.yaw) * followDistance,
    );
    const destination = target.clone().add(offset);
    const delta = destination.clone().sub(target);
    const distance = delta.length();
    this.raycaster.set(target, delta.normalize());
    this.raycaster.far = distance;
    const wall = this.raycaster.intersectObjects(this.wallMeshes, false)[0];
    if (wall) destination.copy(target).addScaledVector(delta, Math.max(0.55, wall.distance - 0.18));
    this.camera.position.copy(destination);
    this.camera.lookAt(target);
  }

  private createAtmosphere(): void {
    const count = 340;
    const positions = new Float32Array(count * 3);
    const phases = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 38;
      positions[i * 3 + 1] = Math.random() * 10 + 0.5;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 38;
      phases[i] = Math.random() * Math.PI * 2;
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('phase', new THREE.BufferAttribute(phases, 1));
    this.particleMaterial = new THREE.PointsMaterial({
      color: 0x70f5d0,
      size: 0.045,
      transparent: true,
      opacity: 0.56,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      sizeAttenuation: true,
    });
    this.particleCloud = new THREE.Points(geometry, this.particleMaterial);
    this.particleCloud.frustumCulled = false;
    this.scene.add(this.particleCloud);
  }

  private bindCameraControls(): void {
    const canvas = this.renderer.domElement;
    canvas.addEventListener('click', () => {
      if (this.lastPointerType !== 'mouse' || this.draggedSinceDown || document.pointerLockElement === canvas || !canvas.requestPointerLock) return;
      this.lookActivation = true;
      try {
        void canvas.requestPointerLock().catch(() => undefined);
      } catch {
        // Drag-look remains available when the browser refuses pointer lock.
      }
    });
    canvas.addEventListener('pointerdown', (event) => {
      if (event.pointerType === 'mouse' && event.button !== 0 && event.button !== 2) return;
      this.lastPointerType = event.pointerType;
      canvas.setPointerCapture(event.pointerId);
      this.cameraTouch.set(event.pointerId, new THREE.Vector2(event.clientX, event.clientY));
      this.pointerDragging = true;
      this.draggedSinceDown = false;
      if (this.cameraTouch.size === 2) {
        const points = [...this.cameraTouch.values()];
        this.lastPinchDistance = points[0].distanceTo(points[1]);
      }
    });
    canvas.addEventListener('pointermove', (event) => {
      if (document.pointerLockElement === canvas) {
        this.desiredYaw -= event.movementX * 0.0025 * this.lookSensitivity;
        this.desiredPitch = THREE.MathUtils.clamp(this.desiredPitch - event.movementY * 0.002 * this.lookSensitivity, -0.75, 0.6);
        return;
      }
      const point = this.cameraTouch.get(event.pointerId);
      if (!point) return;
      const next = new THREE.Vector2(event.clientX, event.clientY);
      if (this.cameraTouch.size > 1) {
        point.copy(next);
        const points = [...this.cameraTouch.values()];
        const distance = points[0].distanceTo(points[1]);
        if (this.lastPinchDistance > 0) {
          const scale = this.lastPinchDistance / Math.max(1, distance);
          this.camera.fov = THREE.MathUtils.clamp(this.camera.fov * scale, 48, 92);
          this.camera.updateProjectionMatrix();
        }
        this.lastPinchDistance = distance;
        return;
      }
      const delta = next.clone().sub(point);
      if (this.pointerDragging && Math.abs(delta.x) + Math.abs(delta.y) > 1) {
        this.draggedSinceDown = true;
        this.desiredYaw -= delta.x * 0.004 * this.lookSensitivity;
        this.desiredPitch = THREE.MathUtils.clamp(this.desiredPitch - delta.y * 0.003 * this.lookSensitivity, -0.95, 0.72);
      }
      point.copy(next);
    });
    const release = (event: PointerEvent) => {
      this.cameraTouch.delete(event.pointerId);
      this.pointerDragging = this.cameraTouch.size > 0;
      this.lastPinchDistance = 0;
    };
    canvas.addEventListener('pointerup', release);
    canvas.addEventListener('pointercancel', release);
    canvas.addEventListener('wheel', (event) => {
      event.preventDefault();
      this.camera.fov = THREE.MathUtils.clamp(this.camera.fov + event.deltaY * 0.025, 52, 92);
      this.camera.updateProjectionMatrix();
    }, { passive: false });
    canvas.addEventListener('contextmenu', (event) => event.preventDefault());
  }

  public resize(): void {
    const w = this.container.clientWidth;
    const h = Math.max(1, this.container.clientHeight);
    const aspect = w / h;
    this.camera.aspect = aspect;
    this.camera.fov = w < 620 ? 68 : 58;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  }

  public configurePerformance(lowPower: boolean): void {
    this.renderer.setPixelRatio(pixelRatioForQuality(window.devicePixelRatio, lowPower));
    this.renderer.shadowMap.enabled = !lowPower;
    this.renderer.shadowMap.needsUpdate = true;
    this.resize();
  }

  public configureView(settings: { sensitivity?: number; distance?: number }): void {
    if (settings.sensitivity !== undefined) this.lookSensitivity = THREE.MathUtils.clamp(settings.sensitivity, 0.4, 2.2);
    if (settings.distance !== undefined) this.chaseDistance = THREE.MathUtils.clamp(settings.distance, 2.1, 5.2);
  }

  public consumeCameraGesture(): boolean {
    const dragged = this.draggedSinceDown;
    this.draggedSinceDown = false;
    return dragged;
  }

  public consumeLookActivation(): boolean {
    const activated = this.lookActivation;
    this.lookActivation = false;
    return activated;
  }

  public relativeMove(direction: 'forward' | 'back' | 'left' | 'right'): GridPos {
    const yaw = this.desiredYaw;
    let forwardX = -Math.sin(yaw);
    let forwardZ = -Math.cos(yaw);
    if (Math.abs(forwardX) > Math.abs(forwardZ)) {
      forwardX = Math.sign(forwardX);
      forwardZ = 0;
    } else {
      forwardX = 0;
      forwardZ = Math.sign(forwardZ);
    }
    const rightX = -forwardZ;
    const rightZ = forwardX;
    if (direction === 'forward') return { x: forwardX, z: forwardZ };
    if (direction === 'back') return { x: -forwardX, z: -forwardZ };
    if (direction === 'right') return { x: rightX, z: rightZ };
    return { x: -rightX, z: -rightZ };
  }

  public buildBoard(state: GameState): void {
    this.boardGroup.clear();
    this.floorMeshes = [];
    this.waterMeshes = [];
    this.wallMeshes = [];

    this.hasPlayerVisualPosition = false;
    this.focus.set(state.player.x, 0, state.player.z);
    this.desiredFocus.copy(this.focus);
    this.yaw = 0;
    this.desiredYaw = 0;
    this.pitch = 0;
    this.desiredPitch = 0;
    this.applyChaseView();
    this.resize();

    const tileGeo = new THREE.BoxGeometry(0.95, 0.22, 0.95);
    const wallHeight = state.wallHeight;
    this.playerScale = state.playerScale;
    const wallGeo = new THREE.BoxGeometry(0.96, wallHeight, 0.96);

    const floorMat = new THREE.MeshStandardMaterial({
      color: 0x1b2934,
      roughness: 0.62,
      metalness: 0.16,
    });
    const mossMat = new THREE.MeshStandardMaterial({
      color: 0x1f4b46,
      roughness: 0.95,
      metalness: 0.02,
    });
    const crystalMat = new THREE.MeshStandardMaterial({
      color: 0x385e88,
      emissive: 0x143354,
      roughness: 0.25,
      metalness: 0.45,
    });
    const waterMat = new THREE.MeshStandardMaterial({
      color: 0x155b71,
      emissive: 0x073847,
      emissiveIntensity: 0.65,
      roughness: 0.2,
      metalness: 0.52,
      transparent: true,
      opacity: 0.88,
    });
    const fragileMat = new THREE.MeshStandardMaterial({
      color: 0x9878a9,
      emissive: 0x311849,
      emissiveIntensity: 0.58,
      roughness: 0.3,
      metalness: 0.18,
    });
    const exitMat = new THREE.MeshStandardMaterial({
      color: 0x3be8d0,
      emissive: 0x146d64,
      roughness: 0.4,
    });
    const wallMat = new THREE.MeshStandardMaterial({
      color: state.architecture === 'manor' ? 0x347982 : 0x344958,
      emissive: state.architecture === 'manor' ? 0x0b2028 : 0x000000,
      emissiveIntensity: state.architecture === 'manor' ? 0.28 : 0,
      roughness: state.architecture === 'manor' ? 0.48 : 0.62,
      metalness: state.architecture === 'manor' ? 0.2 : 0.12,
    });
    const wallCapGeometry = state.architecture === 'manor'
      ? new THREE.BoxGeometry(0.99, 0.1, 0.99)
      : null;
    const wallCapMaterial = state.architecture === 'manor'
      ? new THREE.MeshStandardMaterial({ color: 0xc38a4b, emissive: 0x633b14, emissiveIntensity: 0.22, roughness: 0.4, metalness: 0.3 })
      : null;

    const roof = new THREE.Mesh(
      new THREE.BoxGeometry(state.width + 1, 0.32, state.height + 1),
      new THREE.MeshStandardMaterial({ color: state.architecture === 'manor' ? 0x3c3932 : 0x223337, roughness: 1, metalness: 0 }),
    );
    roof.position.set((state.width - 1) / 2, state.ceilingHeight, (state.height - 1) / 2);
    roof.receiveShadow = true;
    this.boardGroup.add(roof);
    if (state.architecture === 'manor') {
      const stone = new THREE.MeshStandardMaterial({ color: 0xd39a57, emissive: 0x673c12, emissiveIntensity: 0.25, roughness: 0.42, metalness: 0.26 });
      const entryPillarGeometry = new THREE.BoxGeometry(0.42, wallHeight + 0.25, 0.5);
      for (const x of [30, 34]) {
        const pillar = new THREE.Mesh(entryPillarGeometry, stone);
        pillar.position.set(x, wallHeight / 2 + 0.1, 1.1);
        pillar.castShadow = true;
        this.boardGroup.add(pillar);
      }
      const entryLintel = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.3, 0.58), stone);
      entryLintel.position.set(32, wallHeight + 0.1, 1.1);
      entryLintel.castShadow = true;
      this.boardGroup.add(entryLintel);
    }

    const dripGeo = new THREE.ConeGeometry(0.12, 0.52, 5);
    dripGeo.rotateX(Math.PI);
    const dripMat = new THREE.MeshStandardMaterial({ color: 0x24363a, roughness: 0.95 });
    const dripCount = state.architecture === 'manor' ? 0 : Math.floor(state.width * state.height / 7);
    for (let i = 0; i < dripCount; i++) {
      const drip = new THREE.Mesh(dripGeo, dripMat);
      drip.position.set(Math.random() * (state.width - 1), state.ceilingHeight - 0.15, Math.random() * (state.height - 1));
      this.boardGroup.add(drip);
    }

    const particlePositions = this.particleCloud?.geometry.getAttribute('position') as THREE.BufferAttribute | undefined;
    if (particlePositions) {
      for (let i = 0; i < particlePositions.count; i++) {
        particlePositions.setXYZ(i, Math.random() * state.width, Math.random() * Math.min(state.ceilingHeight - 0.8, 2.25) + 0.28, Math.random() * state.height);
      }
      particlePositions.needsUpdate = true;
    }

    this.chunkGroups.clear();
    this.activeChunkSet = new Set(state.activeChunkKeys);
    this.isWorldBoard = state.isWorld;
    this.boardChunkSize = state.chunkSize || 16;

    const getChunkGroup = (x: number, z: number): THREE.Group => {
      const cx = Math.floor(x / this.boardChunkSize);
      const cz = Math.floor(z / this.boardChunkSize);
      const key = `${cx},${cz}`;
      let group = this.chunkGroups.get(key);
      if (!group) {
        group = new THREE.Group();
        group.visible = !this.isWorldBoard || this.activeChunkSet.size === 0 || this.activeChunkSet.has(key);
        this.chunkGroups.set(key, group);
        this.boardGroup.add(group);
      }
      return group;
    };

    const doorCoords = new Set(state.doors.map((d) => `${d.x},${d.z}`));

    if (this.isWorldBoard) {
      // Group static walls per chunk into InstancedMesh for high FPS on 1,500+ tile worlds
      const wallsByChunk = new Map<string, { x: number; z: number }[]>();
      for (let z = 0; z < state.height; z++) {
        for (let x = 0; x < state.width; x++) {
          if (state.tiles[z][x] === 'wall' && !doorCoords.has(`${x},${z}`)) {
            const key = `${Math.floor(x / this.boardChunkSize)},${Math.floor(z / this.boardChunkSize)}`;
            const list = wallsByChunk.get(key);
            if (list) list.push({ x, z });
            else wallsByChunk.set(key, [{ x, z }]);
          }
        }
      }
      const dummy = new THREE.Object3D();
      for (const [key, positions] of wallsByChunk.entries()) {
        const [cx, cz] = key.split(',').map(Number);
        const group = getChunkGroup(cx * this.boardChunkSize, cz * this.boardChunkSize);
        const inst = new THREE.InstancedMesh(wallGeo, wallMat, positions.length);
        inst.castShadow = true;
        inst.receiveShadow = true;
        positions.forEach((pos, idx) => {
          dummy.position.set(pos.x, wallHeight / 2 - 0.02, pos.z);
          dummy.updateMatrix();
          inst.setMatrixAt(idx, dummy.matrix);
        });
        inst.instanceMatrix.needsUpdate = true;
        group.add(inst);
        this.wallMeshes.push(inst as unknown as THREE.Mesh);
        if (wallCapGeometry && wallCapMaterial) {
          const cap = new THREE.InstancedMesh(wallCapGeometry, wallCapMaterial, positions.length);
          positions.forEach((pos, idx) => {
            dummy.position.set(pos.x, wallHeight + 0.01, pos.z);
            dummy.updateMatrix();
            cap.setMatrixAt(idx, dummy.matrix);
          });
          cap.instanceMatrix.needsUpdate = true;
          group.add(cap);
          this.wallMeshes.push(cap as unknown as THREE.Mesh);
        }
      }
    }

    for (let z = 0; z < state.height; z++) {
      for (let x = 0; x < state.width; x++) {
        const kind = state.tiles[z][x];
        if (kind === 'void') continue;
        const group = getChunkGroup(x, z);

        if (kind === 'wall' && !doorCoords.has(`${x},${z}`)) {
          if (!this.isWorldBoard) {
            const wall = new THREE.Mesh(wallGeo, wallMat);
            wall.position.set(x, wallHeight / 2 - 0.02, z);
            wall.castShadow = true;
            wall.receiveShadow = true;
            group.add(wall);
            this.wallMeshes.push(wall);
          }
          continue;
        }

        const mat =
          kind === 'moss'
            ? mossMat
            : kind === 'crystal'
              ? crystalMat
              : kind === 'water'
                ? waterMat
                : kind === 'fragile'
                  ? fragileMat
              : kind === 'exit'
                ? exitMat
                : floorMat;
        const tile = new THREE.Mesh(tileGeo, mat);
        tile.position.set(x, -0.11, z);
        tile.receiveShadow = true;
        tile.userData = { gridX: x, gridZ: z, tileKind: kind, collapsing: false };
        group.add(tile);
        this.floorMeshes.push(tile);
        if (kind === 'water') this.waterMeshes.push(tile);
      }
    }
  }

  public syncState(state: GameState): void {
    this.tidePhase = state.tidePhase;
    this.playerCrouched = state.playerCrouched;
    if (this.isWorldBoard && state.activeChunkKeys.length > 0) {
      this.activeChunkSet = new Set(state.activeChunkKeys);
      for (const [key, group] of this.chunkGroups.entries()) {
        group.visible = this.activeChunkSet.has(key);
      }
    }
    for (const mesh of this.floorMeshes) {
      const { gridX, gridZ, tileKind } = mesh.userData as { gridX: number; gridZ: number; tileKind: string };
      if (tileKind !== 'fragile') continue;
      if (state.tiles[gridZ]?.[gridX] === 'void' && !mesh.userData.collapsing) {
        mesh.userData.collapsing = true;
        mesh.userData.collapseAt = this.elapsed;
      }
    }
    this.desiredFocus.set(state.player.x, 0, state.player.z);
    const lastAction = state.actions.at(-1);
    if (lastAction?.type === 'move' && (lastAction.dx !== 0 || lastAction.dz !== 0)) {
      this.playerFacing = Math.atan2(-lastAction.dx, -lastAction.dz);
      this.desiredYaw = this.playerFacing;
    }
    this.dynamicGroup.clear();
    this.playerActor = undefined;
    this.playerLimbs = [];
    this.sentinelActors = [];
    this.sentinelTargets.clear();
    this.relayActors = [];
    this.relicActors = [];

    for (const point of state.relics) {
      if (state.collectedRelics.includes(`${point.x},${point.z}`)) continue;
      const gem = new THREE.Mesh(this.relicGemGeometry, this.relicGemMaterial);
      gem.position.set(point.x, 0.34, point.z);
      gem.userData.baseY = 0.34;
      this.dynamicGroup.add(gem);
      this.relicActors.push(gem);

      const halo = new THREE.Mesh(this.relicHaloGeometry, this.relicHaloMaterial);
      halo.position.set(point.x, 0.08, point.z);
      halo.rotation.x = Math.PI / 2;
      this.dynamicGroup.add(halo);
      this.relicActors.push(halo);
    }

    if (state.activeDecoy) {
      const decoyMesh = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.18, 1),
        new THREE.MeshStandardMaterial({
          color: BAND_COLORS[state.activeDecoy.band],
          emissive: BAND_COLORS[state.activeDecoy.band],
          emissiveIntensity: 1.25,
          roughness: 0.25,
        }),
      );
      decoyMesh.position.set(state.activeDecoy.x, 0.26, state.activeDecoy.z);
      this.dynamicGroup.add(decoyMesh);
    }

    // Dynamic relay links (reflects growing network rewrites)
    const relayById = new Map(state.relays.map((r) => [r.id, r]));
    for (const relay of state.relays) {
      for (const linkId of relay.links) {
        const target = relayById.get(linkId);
        if (!target) continue;
        const pts = [
          new THREE.Vector3(relay.x, 0.05, relay.z),
          new THREE.Vector3(target.x, 0.05, target.z),
        ];
        const lineGeo = new THREE.BufferGeometry().setFromPoints(pts);
        const lineMat = new THREE.LineBasicMaterial({
          color: BAND_COLORS[relay.emits],
          transparent: true,
          opacity: 0.65,
        });
        this.dynamicGroup.add(new THREE.Line(lineGeo, lineMat));
      }
    }

    // Sound-powered doors
    const doorGeo = new THREE.BoxGeometry(0.9, 1.05, 0.9);
    for (const door of state.doors) {
      if (door.open) continue;
      const mesh = new THREE.Mesh(
        doorGeo,
        new THREE.MeshStandardMaterial({
          color: BAND_COLORS[door.band],
          emissive: BAND_COLORS[door.band],
          emissiveIntensity: 0.25,
          roughness: 0.4,
        }),
      );
      mesh.position.set(door.x, 0.52, door.z);
      this.dynamicGroup.add(mesh);
    }

    // Keep the whole playable character visible in a close follow camera.
    this.playerTarget.set(state.player.x, 0, state.player.z);
    if (!this.hasPlayerVisualPosition) {
      this.playerVisualPosition.copy(this.playerTarget);
      this.hasPlayerVisualPosition = true;
    }
    const player = new THREE.Group();
    const coat = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.34, 0.78, 9),
      new THREE.MeshStandardMaterial({ color: 0x172625, roughness: 0.78, metalness: 0.08 }),
    );
    coat.position.y = 0.78;
    coat.castShadow = true;
    const pack = new THREE.Mesh(
      new THREE.BoxGeometry(0.38, 0.52, 0.22),
      new THREE.MeshStandardMaterial({ color: 0x314541, roughness: 0.84 }),
    );
    pack.position.set(0, 0.78, 0.28);
    pack.castShadow = true;
    const head = new THREE.Mesh(
      new THREE.SphereGeometry(0.205, 14, 12),
      new THREE.MeshStandardMaterial({ color: 0x756c5b, roughness: 0.9 }),
    );
    head.position.y = 1.39;
    const hood = new THREE.Mesh(
      new THREE.SphereGeometry(0.235, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.58),
      new THREE.MeshStandardMaterial({ color: 0x101a1c, roughness: 0.92 }),
    );
    hood.position.y = 1.43;
    const scarf = new THREE.Mesh(
      new THREE.TorusGeometry(0.2, 0.045, 8, 16),
      new THREE.MeshStandardMaterial({ color: BAND_COLORS[state.selectedBand], emissive: BAND_COLORS[state.selectedBand], emissiveIntensity: 0.28 }),
    );
    scarf.position.y = 1.16;
    scarf.rotation.x = Math.PI / 2;
    player.add(coat, pack, head, hood, scarf);

    const armGeo = new THREE.CapsuleGeometry(0.105, 0.48, 4, 8);
    const legGeo = new THREE.CapsuleGeometry(0.12, 0.42, 4, 8);
    const limbMat = new THREE.MeshStandardMaterial({ color: 0x49605a, roughness: 0.86 });
    const bootMat = new THREE.MeshStandardMaterial({ color: 0x372f28, roughness: 0.94 });
    for (const side of [-1, 1]) {
      const arm = new THREE.Mesh(armGeo, limbMat);
      arm.position.set(side * 0.42, 0.77, 0.01);
      arm.rotation.z = side * -0.16;
      arm.castShadow = true;
      const leg = new THREE.Mesh(legGeo, limbMat);
      leg.position.set(side * 0.15, 0.24, 0.01);
      leg.castShadow = true;
      const boot = new THREE.Mesh(new THREE.BoxGeometry(0.23, 0.13, 0.34), bootMat);
      boot.position.set(side * 0.15, 0.07, -0.055);
      boot.castShadow = true;
      player.add(arm, leg, boot);
      this.playerLimbs.push(arm, leg);
    }
    player.position.copy(this.playerVisualPosition);
    player.scale.set(state.playerScale, state.playerScale, state.playerScale);
    player.userData.baseScale = state.playerScale;
    player.rotation.y = this.playerFacing;
    this.dynamicGroup.add(player);
    this.playerActor = player;

    // Fungal relay nodes
    const capGeo = new THREE.CylinderGeometry(0.24, 0.14, 0.16, 7);
    const stemGeo = new THREE.CylinderGeometry(0.06, 0.08, 0.18, 6);
    for (const relay of state.relays) {
      const lit = state.activeRelays.includes(relay.id);
      const overloaded = relay.overload >= 2;
      const color = overloaded ? 0x5c6773 : BAND_COLORS[relay.accepts];
      const cap = new THREE.Mesh(
        capGeo,
        new THREE.MeshStandardMaterial({
          color,
          emissive: color,
          emissiveIntensity: overloaded ? 0.08 : lit ? 1.15 : 0.45,
          roughness: 0.35,
        }),
      );
      cap.position.set(relay.x, 0.22, relay.z);
      const stem = new THREE.Mesh(
        stemGeo,
        new THREE.MeshStandardMaterial({ color: 0x9cb3c9, roughness: 0.8 }),
      );
      stem.position.set(relay.x, 0.09, relay.z);
      this.dynamicGroup.add(cap, stem);
      this.relayActors.push(cap);
    }

    // Sentinels + facing cones
    const bodyGeo = new THREE.OctahedronGeometry(0.3, 0);
    const coneGeo = new THREE.ConeGeometry(0.55, 1.6, 4, 1, true);
    coneGeo.rotateX(Math.PI / 2);

    for (const s of state.sentinels) {
      const savedPosition = this.sentinelVisualPositions.get(s.id);
      const targetPosition = new THREE.Vector3(s.x, 0.44, s.z);
      this.sentinelTargets.set(s.id, targetPosition);
      const color =
        s.mode === 'alert'
          ? 0xff5a5f
          : s.mode === 'investigate'
            ? 0xf4b350
            : s.archetype === 'warden'
              ? 0x62adff
              : s.archetype === 'blind'
                ? 0xb388ed
                : s.archetype === 'hunter'
                  ? 0x8bdca8
                  : 0xd8e2ec;
      const body = new THREE.Mesh(
        bodyGeo,
        new THREE.MeshStandardMaterial({
          color,
          emissive: color,
          emissiveIntensity: s.mode === 'patrol' ? 0.15 : 0.55,
          roughness: 0.35,
          metalness: 0.35,
        }),
      );
      body.position.copy(savedPosition ?? targetPosition);
      body.userData.sentinelId = s.id;
      this.dynamicGroup.add(body);
      this.sentinelActors.push(body);

      const cone = new THREE.Mesh(
        coneGeo,
        new THREE.MeshBasicMaterial({
          color: s.mode === 'alert' ? 0xff5a5f : 0xf4b350,
          transparent: true,
          opacity: 0.16,
          side: THREE.DoubleSide,
          depthWrite: false,
        }),
      );
      const yaw = Math.atan2(s.facing.x, s.facing.z);
      cone.rotation.y = yaw;
      cone.position.set(s.x + s.facing.x * 0.9, 0.18, s.z + s.facing.z * 0.9);
      this.dynamicGroup.add(cone);
    }

    for (const ev of state.lastEvents) {
      this.rings.push({
        id: this.nextRingId++,
        x: ev.arrival.x,
        z: ev.arrival.z,
        band: ev.band,
        radius: 0.25,
        maxRadius: Math.max(1.4, ev.intensity * 0.72),
        age: 0,
        duration: 1.05,
      });
    }
  }

  public pickTile(clientX: number, clientY: number): GridPos | null {
    const rect = this.renderer.domElement.getBoundingClientRect();
    const ndc = new THREE.Vector2(
      ((clientX - rect.left) / rect.width) * 2 - 1,
      -((clientY - rect.top) / rect.height) * 2 + 1,
    );
    this.raycaster.setFromCamera(ndc, this.camera);
    const hits = this.raycaster.intersectObjects(this.floorMeshes, false);
    if (hits.length === 0) return null;
    const { gridX, gridZ } = hits[0].object.userData as {
      gridX: number;
      gridZ: number;
    };
    return { x: gridX, z: gridZ };
  }

  public render(dt: number): void {
    this.elapsed += dt;
    const tideOffset = this.tidePhase === 'flood' ? 0.045 : this.tidePhase === 'slack' ? -0.025 : this.tidePhase === 'still' ? 0 : 0.012;
    this.waterMeshes.forEach((mesh, index) => {
      mesh.position.y = -0.11 + tideOffset + Math.sin(this.elapsed * 2.2 + index * 0.8) * 0.018;
      mesh.scale.y = 1 + (this.tidePhase === 'flood' ? 0.16 : 0);
    });
    this.relicActors.forEach((actor, index) => {
      actor.rotation.y += dt * (index % 2 === 0 ? 1.4 : -0.55);
      if (index % 2 === 0) actor.position.y = Number(actor.userData.baseY) + Math.sin(this.elapsed * 2.4 + index) * 0.075;
    });
    for (const mesh of this.floorMeshes) {
      if (!mesh.userData.collapsing || !mesh.visible) continue;
      const progress = Math.min(1, (this.elapsed - Number(mesh.userData.collapseAt)) / 0.36);
      mesh.scale.y = Math.max(0.01, 1 - progress);
      mesh.position.y = -0.11 - progress * 0.32;
      if (progress >= 1) mesh.visible = false;
    }
    const motion = this.reducedMotion ? 0.1 : 1;
    const ease = 1 - Math.exp(-dt * 5.5);
    this.focus.lerp(this.desiredFocus, ease);
    if (this.keyLight && this.isWorldBoard) {
      this.keyLight.position.set(this.focus.x + 12, 22, this.focus.z + 10);
      this.keyLight.target.position.set(this.focus.x, 0, this.focus.z);
      this.keyLight.target.updateMatrixWorld();
    }
    this.yaw += Math.atan2(Math.sin(this.desiredYaw - this.yaw), Math.cos(this.desiredYaw - this.yaw)) * ease;
    this.pitch = THREE.MathUtils.damp(this.pitch, this.desiredPitch, 7, dt);
    this.applyChaseView();
    if (this.playerActor) {
      this.playerActor.scale.y = THREE.MathUtils.damp(this.playerActor.scale.y, (this.playerCrouched ? 0.68 : 1) * Number(this.playerActor.userData.baseScale ?? 1), 9, dt);
      this.playerVisualPosition.lerp(this.playerTarget, 1 - Math.exp(-dt * 12));
      const moving = this.playerVisualPosition.distanceToSquared(this.playerTarget) > 0.002;
      const stride = moving ? 1 : 0.12;
      this.playerActor.position.set(
        this.playerVisualPosition.x,
        Math.sin(this.elapsed * 9) * 0.025 * stride * motion,
        this.playerVisualPosition.z,
      );
      this.playerActor.rotation.y = this.playerFacing;
      const gaitScale = this.playerCrouched ? 0.45 : 1;
      const gait = moving ? Math.sin(this.elapsed * 10) * 0.42 * motion * gaitScale : Math.sin(this.elapsed * 1.8) * 0.025 * motion;
      this.playerLimbs.forEach((limb, index) => {
        limb.rotation.x = index % 2 === 0 ? gait : -gait;
      });
    }
    for (let i = 0; i < this.sentinelActors.length; i++) {
      const actor = this.sentinelActors[i];
      const id = actor.userData.sentinelId as string | undefined;
      if (!id) continue;
      const target = this.sentinelTargets.get(id);
      if (!target) continue;
      const position = this.sentinelVisualPositions.get(id) ?? actor.position.clone();
      position.lerp(target, 1 - Math.exp(-dt * 9));
      this.sentinelVisualPositions.set(id, position);
      const phase = this.elapsed * 2.2 + i * 1.7;
      actor.position.set(position.x, position.y + Math.sin(phase) * 0.07 * motion, position.z);
      const heading = Math.atan2(target.x - position.x, target.z - position.z);
      actor.rotation.y += Math.atan2(Math.sin(heading - actor.rotation.y), Math.cos(heading - actor.rotation.y)) * (1 - Math.exp(-dt * 8));
    }
    for (let i = 0; i < this.relayActors.length; i++) {
      this.relayActors[i].position.y = 0.22 + Math.sin(this.elapsed * 1.8 + i) * 0.055 * motion;
    }
    const positions = this.particleCloud?.geometry.getAttribute('position') as THREE.BufferAttribute | undefined;
    const phases = this.particleCloud?.geometry.getAttribute('phase') as THREE.BufferAttribute | undefined;
    if (positions && phases) {
      for (let i = 0; i < positions.count; i++) {
        positions.setY(i, 0.28 + ((i * 17 + this.elapsed * (0.3 + (i % 5) * 0.08)) % 2.25));
        positions.setX(i, positions.getX(i) + Math.sin(this.elapsed * 0.2 + phases.getX(i)) * 0.0007 * motion);
      }
      positions.needsUpdate = true;
      if (this.particleMaterial) this.particleMaterial.opacity = 0.46 + Math.sin(this.elapsed * 0.65) * 0.08 * motion;
    }
    this.ringGroup.clear();
    const alive: EchoRing[] = [];

    for (const ring of this.rings) {
      ring.age += dt;
      if (ring.age >= ring.duration) continue;
      alive.push(ring);
      const t = ring.age / ring.duration;
      const r = ring.radius + (ring.maxRadius - ring.radius) * t;
      const mesh = new THREE.Mesh(
        new THREE.RingGeometry(Math.max(0.05, r - 0.09), r, 32),
        new THREE.MeshBasicMaterial({
          color: BAND_COLORS[ring.band],
          transparent: true,
          opacity: (1 - t) * 0.75,
          side: THREE.DoubleSide,
          depthWrite: false,
        }),
      );
      mesh.rotation.x = -Math.PI / 2;
      mesh.position.set(ring.x, 0.04, ring.z);
      this.ringGroup.add(mesh);
    }

    this.rings = alive;
    this.renderer.render(this.scene, this.camera);
  }

  public dispose(): void {
    if (this.particleCloud) this.scene.remove(this.particleCloud);
    this.particleCloud?.geometry.dispose();
    this.particleMaterial?.dispose();
    this.renderer.dispose();
    this.renderer.domElement.remove();
  }
}
