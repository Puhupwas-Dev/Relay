import type { Band, TurnAction } from '../types.ts';

export interface MacroStep {
  stepIndex: number;
  action: TurnAction;
  note?: string;
}

export interface MacroSequence {
  id: string;
  name: string;
  steps: MacroStep[];
}

export function createMoveMacro(
  id: string,
  name: string,
  directions: { dx: number; dz: number; sprint?: boolean }[],
): MacroSequence {
  return {
    id,
    name,
    steps: directions.map((d, idx) => ({
      stepIndex: idx,
      action: { type: 'move', dx: d.dx, dz: d.dz, sprint: Boolean(d.sprint) },
      note: `Move (${d.dx},${d.dz})`,
    })),
  };
}

export function createPulseSequenceMacro(id: string, name: string, bands: Band[]): MacroSequence {
  return {
    id,
    name,
    steps: bands.map((band, idx) => ({
      stepIndex: idx,
      action: { type: 'pulse', band },
      note: `Pulse ${band}`,
    })),
  };
}

export function validateMacroSequence(macro: MacroSequence): { valid: boolean; errors: string[] } {
  const errors: string[] = [];
  if (!macro.id.trim()) errors.push('Macro id is required');
  if (!macro.name.trim()) errors.push('Macro name is required');
  macro.steps.forEach((step, idx) => {
    if (step.stepIndex !== idx) {
      errors.push(`Step index mismatch at position ${idx}: got ${step.stepIndex}`);
    }
    if (step.action.type === 'move') {
      const mag = Math.abs((step.action.dx ?? 0)) + Math.abs((step.action.dz ?? 0));
      if (mag === 0 || mag > 2) {
        errors.push(`Invalid move magnitude at step ${idx}: ${mag}`);
      }
    }
  });
  return { valid: errors.length === 0, errors };
}
