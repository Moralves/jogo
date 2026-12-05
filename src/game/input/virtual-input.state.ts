export type VirtualControlButton =
  | 'left'
  | 'right'
  | 'up'
  | 'down'
  | 'jump'
  | 'action'
  | 'secondary'
  | 'dash'
  | 'slot1'
  | 'slot2'
  | 'slot3';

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
  private secondaryQueued = false;
  private dashQueued = false;
  private slotQueued: 1 | 2 | 3 | null = null;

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
      case 'secondary':
        this.secondaryQueued = true;
        break;
      case 'dash':
        this.dashQueued = true;
        break;
      case 'slot1':
        this.slotQueued = 1;
        break;
      case 'slot2':
        this.slotQueued = 2;
        break;
      case 'slot3':
        this.slotQueued = 3;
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
      case 'secondary':
      case 'dash':
      case 'slot1':
      case 'slot2':
      case 'slot3':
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

  consumeSecondary(): boolean {
    if (!this.secondaryQueued) {
      return false;
    }
    this.secondaryQueued = false;
    return true;
  }

  consumeDash(): boolean {
    if (!this.dashQueued) {
      return false;
    }
    this.dashQueued = false;
    return true;
  }

  consumeSlot(): 1 | 2 | 3 | null {
    const slot = this.slotQueued;
    this.slotQueued = null;
    return slot;
  }

  reset(): void {
    this.left = false;
    this.right = false;
    this.up = false;
    this.down = false;
    this.actionHeld = false;
    this.jumpQueued = false;
    this.actionQueued = false;
    this.secondaryQueued = false;
    this.dashQueued = false;
    this.slotQueued = null;
  }
}

export const virtualInputState = new VirtualInputState();
