export type GamepadCommand =
  | { type: 'move'; direction: 'forward' | 'back' | 'left' | 'right' }
  | { type: 'pulse' | 'crouch' | 'wait' | 'band'; band?: 'low' | 'high' };

export interface GamepadSnapshot {
  axes: readonly number[];
  buttons: readonly { pressed: boolean }[];
}

const DIRECTIONS = [
  { button: 12, direction: 'forward' },
  { button: 13, direction: 'back' },
  { button: 14, direction: 'left' },
  { button: 15, direction: 'right' },
] as const;

export class GamepadInput {
  private previousButtons = new Set<number>();
  private nextMoveAt = 0;

  poll(pad: GamepadSnapshot, now: number): GamepadCommand[] {
    const pressed = new Set(pad.buttons.flatMap((button, index) => button.pressed ? [index] : []));
    const commands: GamepadCommand[] = [];
    const justPressed = (index: number) => pressed.has(index) && !this.previousButtons.has(index);

    if (justPressed(0)) commands.push({ type: 'pulse' });
    else if (justPressed(1)) commands.push({ type: 'crouch' });
    else if (justPressed(2)) commands.push({ type: 'wait' });
    else if (justPressed(4)) commands.push({ type: 'band', band: 'low' });
    else if (justPressed(5)) commands.push({ type: 'band', band: 'high' });
    else if (justPressed(3)) commands.push({ type: 'band' });

    const dpadDirection = DIRECTIONS.find(({ button }) => pressed.has(button))?.direction;
    const x = pad.axes[0] ?? 0;
    const y = pad.axes[1] ?? 0;
    const stickDirection = Math.max(Math.abs(x), Math.abs(y)) >= 0.55
      ? Math.abs(x) > Math.abs(y) ? (x < 0 ? 'left' : 'right') : (y < 0 ? 'forward' : 'back')
      : undefined;
    const direction = dpadDirection ?? stickDirection;
    if (!commands.length && direction && now >= this.nextMoveAt) {
      commands.push({ type: 'move', direction });
      this.nextMoveAt = now + 175;
    }
    if (!direction) this.nextMoveAt = now;

    this.previousButtons = pressed;
    return commands;
  }
}
