import type { Band, GridPos, RelayNode } from './types.ts';

export type FungalMutationKind = 'symbiotic' | 'parasitic' | 'dormant-bulb' | 'volatile-spore';

export interface SporeAdvectionCell {
  x: number;
  z: number;
  density: number;
  vx: number;
  vz: number;
}

export interface EcologicalNodeState {
  relayId: string;
  mutation: FungalMutationKind;
  nutrientStore: number;
  bloomed: boolean;
  ruptured: boolean;
  drainedById: string | null;
}

export function createSporeAdvectionGrid(width: number, height: number, initialDensity = 0.2): SporeAdvectionCell[][] {
  return Array.from({ length: height }, (_, z) =>
    Array.from({ length: width }, (__, x) => ({
      x,
      z,
      density: Number(Math.max(0, Math.min(1, initialDensity)).toFixed(3)),
      vx: 0.12,
      vz: -0.05,
    })),
  );
}

export function stepSporeAdvectionGrid(
  grid: SporeAdvectionCell[][],
  shockwaveOrigin: GridPos | null,
  shockwaveRadius = 3,
): SporeAdvectionCell[][] {
  const height = grid.length;
  const width = grid[0]?.length ?? 0;
  return grid.map((row, z) =>
    row.map((cell, x) => {
      const left = grid[z]?.[Math.max(0, x - 1)]?.density ?? cell.density;
      const right = grid[z]?.[Math.min(width - 1, x + 1)]?.density ?? cell.density;
      const up = grid[Math.max(0, z - 1)]?.[x]?.density ?? cell.density;
      const down = grid[Math.min(height - 1, z + 1)]?.[x]?.density ?? cell.density;
      let nextDensity = cell.density * 0.6 + ((left + right + up + down) / 4) * 0.4;

      if (shockwaveOrigin) {
        const dist = Math.hypot(x - shockwaveOrigin.x, z - shockwaveOrigin.z);
        if (dist <= shockwaveRadius) {
          nextDensity *= Math.max(0.1, dist / Math.max(1, shockwaveRadius));
        }
      }

      return {
        ...cell,
        density: Number(Math.max(0, Math.min(1, nextDensity)).toFixed(3)),
      };
    }),
  );
}

export function computeSporeSoundAttenuation(cell: SporeAdvectionCell): number {
  return Number(Math.max(0.25, 1 - cell.density * 0.65).toFixed(3));
}

export function stepEcologicalNodes(
  nodes: EcologicalNodeState[],
  relays: RelayNode[],
  incomingPulses: Map<string, { band: Band; decibels: number }>,
): EcologicalNodeState[] {
  const relayById = new Map(relays.map((r) => [r.id, r]));
  const next = nodes.map((n) => ({ ...n }));

  for (const node of next) {
    const pulse = incomingPulses.get(node.relayId);
    if (pulse) {
      if (node.mutation === 'dormant-bulb' && pulse.band === 'low') {
        node.bloomed = true;
        node.nutrientStore = Math.min(100, node.nutrientStore + 25);
      } else if (node.mutation === 'volatile-spore' && pulse.decibels >= 85) {
        node.ruptured = true;
        node.nutrientStore = 0;
      } else {
        node.nutrientStore = Math.min(100, node.nutrientStore + pulse.decibels * 0.2);
      }
    } else {
      node.nutrientStore = Math.max(0, node.nutrientStore - 4);
    }

    // Parasitic nodes siphon nutrient energy from linked neighbors
    if (node.mutation === 'parasitic') {
      const relay = relayById.get(node.relayId);
      const targetId = relay?.links[0];
      if (targetId) {
        const victim = next.find((candidate) => candidate.relayId === targetId);
        if (victim && victim.nutrientStore > 10) {
          victim.nutrientStore = Number((victim.nutrientStore - 10).toFixed(2));
          node.nutrientStore = Number(Math.min(100, node.nutrientStore + 10).toFixed(2));
          victim.drainedById = node.relayId;
        }
      }
    }
  }

  return next;
}
