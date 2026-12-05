import * as THREE from 'three';
import type { Band, EchoRing, GameState, GridPos } from '../sim/types.ts';

const BAND_COLORS: Record<Band, number> = {
  low: 0x6dd3ff,
  mid: 0x3be8d0,
  high: 0xf4b350,
};

export class RelayScene {
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.OrthographicCamera;
  private boardGroup = new THREE.Group();
  private dynamicGroup = new THREE.Group();
  private ringGroup = new THREE.Group();
  private raycaster = new THREE.Raycaster();
  private floorMeshes: THREE.Mesh[] = [];
  private rings: EchoRing[] = [];
  private nextRingId = 1;
  private center = new THREE.Vector3(5, 0, 4);
  private frustum = 11.5;

  constructor(private container: HTMLElement) {
    this.renderer = new THREE.WebGLRenderer({ antialias: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(container.clientWidth, container.clientHeight);
    this.renderer.setClearColor(0x0d141c, 1);
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.FogExp2(0x0d141c, 0.022);

    const aspect = container.clientWidth / Math.max(1, container.clientHeight);
    this.camera = new THREE.OrthographicCamera(
      (-this.frustum * aspect) / 2,
      (this.frustum * aspect) / 2,
      this.frustum / 2,
      -this.frustum / 2,
      0.1,
      100,
    );

    const hemi = new THREE.HemisphereLight(0x88b4d8, 0x16202b, 1.05);
    this.scene.add(hemi);

    const key = new THREE.DirectionalLight(0xffe1b8, 1.35);
    key.position.set(12, 22, 10);
    this.scene.add(key);

    const rim = new THREE.DirectionalLight(0x4fc3f7, 0.55);
    rim.position.set(-14, 10, -12);
    this.scene.add(rim);

    this.scene.add(this.boardGroup, this.dynamicGroup, this.ringGroup);
  }

  public resize(): void {
    const w = this.container.clientWidth;
    const h = Math.max(1, this.container.clientHeight);
    const aspect = w / h;
    this.camera.left = (-this.frustum * aspect) / 2;
    this.camera.right = (this.frustum * aspect) / 2;
    this.camera.top = this.frustum / 2;
    this.camera.bottom = -this.frustum / 2;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  }

  public buildBoard(state: GameState): void {
    this.boardGroup.clear();
    this.floorMeshes = [];

    this.center.set((state.width - 1) / 2, 0, (state.height - 1) / 2);
    this.frustum = Math.max(state.width, state.height) * 0.92 + 2.4;
    this.camera.position.set(this.center.x + 12, 13.5, this.center.z + 12);
    this.camera.lookAt(this.center.x, 0.2, this.center.z);
    this.resize();

    const tileGeo = new THREE.BoxGeometry(0.95, 0.22, 0.95);
    const wallGeo = new THREE.BoxGeometry(0.96, 1.18, 0.96);

    const floorMat = new THREE.MeshStandardMaterial({
      color: 0x26323f,
      roughness: 0.85,
      metalness: 0.08,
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
    const exitMat = new THREE.MeshStandardMaterial({
      color: 0x3be8d0,
      emissive: 0x146d64,
      roughness: 0.4,
    });
    const wallMat = new THREE.MeshStandardMaterial({
      color: 0x3b4958,
      roughness: 0.78,
      metalness: 0.05,
    });

    const doorCoords = new Set(state.doors.map((d) => `${d.x},${d.z}`));

    for (let z = 0; z < state.height; z++) {
      for (let x = 0; x < state.width; x++) {
        const kind = state.tiles[z][x];
        if (kind === 'void') continue;

        if (kind === 'wall' && !doorCoords.has(`${x},${z}`)) {
          const wall = new THREE.Mesh(wallGeo, wallMat);
          wall.position.set(x, 0.59, z);
          this.boardGroup.add(wall);
          continue;
        }

        const mat =
          kind === 'moss'
            ? mossMat
            : kind === 'crystal'
              ? crystalMat
              : kind === 'exit'
                ? exitMat
                : floorMat;
        const tile = new THREE.Mesh(tileGeo, mat);
        tile.position.set(x, -0.11, z);
        tile.userData = { gridX: x, gridZ: z };
        this.boardGroup.add(tile);
        this.floorMeshes.push(tile);
      }
    }
  }

  public syncState(state: GameState): void {
    this.dynamicGroup.clear();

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

    // Player silhouette
    const playerGroup = new THREE.Group();
    const cloak = new THREE.Mesh(
      new THREE.ConeGeometry(0.28, 0.72, 6),
      new THREE.MeshStandardMaterial({ color: 0x161c24, roughness: 0.7 }),
    );
    cloak.position.y = 0.36;
    const hood = new THREE.Mesh(
      new THREE.SphereGeometry(0.17, 8, 8),
      new THREE.MeshStandardMaterial({
        color: 0x222c38,
        emissive: BAND_COLORS[state.selectedBand],
        emissiveIntensity: 0.28,
      }),
    );
    hood.position.y = 0.72;
    playerGroup.add(cloak, hood);
    playerGroup.position.set(state.player.x, 0, state.player.z);
    this.dynamicGroup.add(playerGroup);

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
    }

    // Sentinels + facing cones
    const bodyGeo = new THREE.OctahedronGeometry(0.3, 0);
    const coneGeo = new THREE.ConeGeometry(0.55, 1.6, 4, 1, true);
    coneGeo.rotateX(Math.PI / 2);

    for (const s of state.sentinels) {
      const color =
        s.mode === 'alert'
          ? 0xff5a5f
          : s.mode === 'investigate'
            ? 0xf4b350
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
      body.position.set(s.x, 0.44, s.z);
      this.dynamicGroup.add(body);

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
    this.renderer.dispose();
    this.renderer.domElement.remove();
  }
}
