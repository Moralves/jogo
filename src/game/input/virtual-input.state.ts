export type VirtualControlButton =
  | 'left'
  | 'right'
  | 'up'
  | 'down'
  | 'jump'
  | 'action'
  | 'dash';

/**
 * Lightweight mutable touch input state shared between the Angular TouchControls overlay
 * and Phaser scenes without triggering Angular change detection on every frame.
 */
class VirtualInputState {
  left = false;
  right = false;
  up = false;
  down = false;
  actionHeld = false;

  private jumpQueued = false;
  private actionQueued = false;
  private dashQueued = false;

  press(button: VirtualControlButton): void {
    switch (button) {
      case 'left':
        this.left = true;
        break;
      case 'right':
        this.right = true;
        break;
      case 'up':
        this.up = true;
        break;
      case 'down':
        this.down = true;
        break;
      case 'jump':
        this.jumpQueued = true;
        break;
      case 'action':
        this.actionHeld = true;
        this.actionQueued = true;
        break;
      case 'dash':
        this.dashQueued = true;
        break;
    }
  }

  release(button: VirtualControlButton): void {
    switch (button) {
      case 'left':
        this.left = false;
        break;
      case 'right':
        this.right = false;
        break;
      case 'up':
        this.up = false;
        break;
      case 'down':
        this.down = false;
        break;
      case 'action':
        this.actionHeld = false;
        break;
      case 'jump':
      case 'dash':
        break;
    }
  }

  consumeJump(): boolean {
    if (!this.jumpQueued) {
      return false;
    }
    this.jumpQueued = false;
    return true;
  }

  consumeAction(): boolean {
    if (!this.actionQueued) {
      return false;
    }
    this.actionQueued = false;
    return true;
  }

  consumeDash(): boolean {
    if (!this.dashQueued) {
      return false;
    }
    this.dashQueued = false;
    return true;
  }

  reset(): void {
    this.left = false;
    this.right = false;
    this.up = false;
    this.down = false;
    this.actionHeld = false;
    this.jumpQueued = false;
    this.actionQueued = false;
    this.dashQueued = false;
  }
}

export const virtualInputState = new VirtualInputState();
