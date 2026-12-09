export interface PointerInputState {
  cursorX: number;
  cursorY: number;
  cursorVisible: boolean;
  pointerLocked: boolean;
  dragActive: boolean;
  aimArrowAnchoredToPlayer: boolean;
  aimAngleRad: number;
  activeControlId: string | null;
}

export interface MenuOptionEntry {
  id: string;
  label: string;
  enabled: boolean;
  selected: boolean;
}

export function createInitialPointerState(viewportWidth = 1280, viewportHeight = 720): PointerInputState {
  return {
    cursorX: Math.round(viewportWidth / 2),
    cursorY: Math.round(viewportHeight / 2),
    cursorVisible: true,
    pointerLocked: false,
    dragActive: false,
    aimArrowAnchoredToPlayer: false,
    aimAngleRad: 0,
    activeControlId: null,
  };
}

export function updatePointerMove(
  prev: PointerInputState,
  clientX: number,
  clientY: number,
  playerScreenX?: number,
  playerScreenY?: number,
): PointerInputState {
  const safeX = Number.isFinite(clientX) ? clientX : prev.cursorX;
  const safeY = Number.isFinite(clientY) ? clientY : prev.cursorY;

  let nextAngle = prev.aimAngleRad;
  if (typeof playerScreenX === 'number' && typeof playerScreenY === 'number') {
    nextAngle = Math.atan2(safeY - playerScreenY, safeX - playerScreenX);
  }

  return {
    ...prev,
    cursorX: safeX,
    cursorY: safeY,
    cursorVisible: true,
    pointerLocked: false,
    aimArrowAnchoredToPlayer: false,
    aimAngleRad: nextAngle,
  };
}

export function releasePointerCaptureState(prev: PointerInputState): PointerInputState {
  return {
    ...prev,
    cursorVisible: true,
    pointerLocked: false,
    dragActive: false,
    aimArrowAnchoredToPlayer: false,
    activeControlId: null,
  };
}

export function selectMenuOption(
  options: MenuOptionEntry[],
  optionId: string,
): { options: MenuOptionEntry[]; selectedOption: MenuOptionEntry | null } {
  let selectedOption: MenuOptionEntry | null = null;
  const nextOptions = options.map((opt) => {
    if (opt.id === optionId && opt.enabled) {
      const chosen = { ...opt, selected: true };
      selectedOption = chosen;
      return chosen;
    }
    return { ...opt, selected: false };
  });
  return { options: nextOptions, selectedOption };
}

export function shouldAllowDomControlClick(
  targetTag: string | null | undefined,
  pointerLocked: boolean,
): boolean {
  if (!targetTag) return false;
  const normalized = targetTag.toUpperCase();
  const interactiveTags = new Set(['BUTTON', 'SELECT', 'INPUT', 'A', 'LABEL', 'OPTION']);
  if (interactiveTags.has(normalized)) {
    return true;
  }
  return !pointerLocked;
}
