import { test } from 'node:test';
import {
  advanceVirtualCursor,
  createInitialPointerState,
  releasePointerCaptureState,
  selectMenuOption,
  setPointerLockState,
  shouldAllowDomControlClick,
  updatePointerMove,
} from '../src/sim/library/pointerAndMenuGuard.ts';

function assert(cond: boolean, msg: string): void {
  if (!cond) {
    throw new Error(`Assertion failed: ${msg}`);
  }
}

export function runPointerAndControlsChecks(): { passed: number; total: number } {
  const init = createInitialPointerState(1280, 720);
  assert(init.cursorVisible === true, 'initial cursor should be visible');
  assert(init.pointerLocked === false, 'initial pointer lock should be false');
  assert(init.aimArrowAnchoredToPlayer === false, 'initial aim arrow should not be stuck to player');

  const moved = updatePointerMove(init, 640, 360, 400, 360);
  assert(moved.cursorX === 640 && moved.cursorY === 360, 'pointer coordinates should update on move');
  assert(moved.cursorVisible === true, 'cursor should remain visible while moving');
  assert(moved.aimArrowAnchoredToPlayer === false, 'aim arrow should stay independent of player body');

  const locked = setPointerLockState(moved, true);
  const lockedMove = updatePointerMove(locked, 640, 360);
  assert(lockedMove.pointerLocked === true && lockedMove.cursorVisible === false, 'movement should not cancel pointer lock');
  const virtual = advanceVirtualCursor(640, 360, 18, -12, 1280, 720);
  assert(virtual.x === 658 && virtual.y === 348, 'look cursor should follow relative mouse movement');
  const clamped = advanceVirtualCursor(1275, 718, 20, 20, 1280, 720);
  assert(clamped.x === 1279 && clamped.y === 719, 'look cursor should stay inside the viewport');

  const released = releasePointerCaptureState(moved);
  assert(released.pointerLocked === false && released.dragActive === false, 'pointer capture should release cleanly');

  const menu = selectMenuOption(
    [
      { id: 'lvl-1', label: 'Level 1', enabled: true, selected: true },
      { id: 'lvl-2', label: 'Level 2', enabled: true, selected: false },
      { id: 'lvl-locked', label: 'Locked', enabled: false, selected: false },
    ],
    'lvl-2',
  );
  assert(menu.selectedOption?.id === 'lvl-2', 'level-2 option should be selectable');
  assert(menu.options[0].selected === false, 'previous level option should be deselected');

  const lockedAttempt = selectMenuOption(menu.options, 'lvl-locked');
  assert(lockedAttempt.selectedOption === null, 'disabled option should not select');

  assert(shouldAllowDomControlClick('BUTTON', true) === true, 'button clicks should remain allowed');
  assert(shouldAllowDomControlClick('SELECT', true) === true, 'select dropdowns should remain allowed');

  return { passed: 10, total: 10 };
}

test('mouse look keeps a visible movable cursor and releases cleanly for menus', () => {
  const result = runPointerAndControlsChecks();
  assert(result.passed === result.total, 'all pointer and menu checks should pass');
});
