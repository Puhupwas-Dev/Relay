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
    cursorVisible: !prev.pointerLocked,
    pointerLocked: prev.pointerLocked,
    aimArrowAnchoredToPlayer: false,
    aimAngleRad: nextAngle,
  };
}

export function setPointerLockState(prev: PointerInputState, locked: boolean): PointerInputState {
  return {
    ...prev,
    cursorVisible: !locked,
    pointerLocked: locked,
    dragActive: locked ? false : prev.dragActive,
    aimArrowAnchoredToPlayer: false,
    activeControlId: locked ? null : prev.activeControlId,
  };
}

export function advanceVirtualCursor(
  x: number,
  y: number,
  movementX: number,
  movementY: number,
  viewportWidth: number,
  viewportHeight: number,
): { x: number; y: number } {
  const maxX = Math.max(0, viewportWidth - 1);
  const maxY = Math.max(0, viewportHeight - 1);
  return {
    x: Math.max(0, Math.min(maxX, x + (Number.isFinite(movementX) ? movementX : 0))),
    y: Math.max(0, Math.min(maxY, y + (Number.isFinite(movementY) ? movementY : 0))),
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
