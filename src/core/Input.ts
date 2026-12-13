export interface InputOptions {
  onLockChange?: (locked: boolean) => void;
}

/**
 * Keyboard / mouse / pointer-lock input. `down` is held state, `pressed` is
 * edge-triggered and cleared at the end of each frame.
 */
export class Input {
  private held = new Set<string>();
  private edges = new Set<string>();
  mouseDX = 0;
  mouseDY = 0;
  wheel = 0;
  locked = false;
  private el: HTMLElement;
  private opts: InputOptions;
  private enabled = true;
  private mouseSensitivity = 0.0022;

  constructor(el: HTMLElement, opts: InputOptions = {}) {
    this.el = el;
    this.opts = opts;
    window.addEventListener('keydown', this.onKeyDown, { passive: false });
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onBlur);
    this.el.addEventListener('mousedown', this.onMouseDown);
    document.addEventListener('mousemove', this.onMouseMove);
    this.el.addEventListener('wheel', this.onWheel, { passive: false });
    this.el.addEventListener('contextmenu', (e) => e.preventDefault());
    document.addEventListener('pointerlockchange', this.onPointerLockChange);
  }

  setEnabled(v: boolean) {
    this.enabled = v;
    if (!v) this.held.clear();
  }

  private onKeyDown = (e: KeyboardEvent) => {
    if (!this.enabled) return;
    const tag = (e.target as HTMLElement)?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab'].includes(e.code)) {
      e.preventDefault();
    }
    if (!this.held.has(e.code)) this.edges.add(e.code);
    this.held.add(e.code);
  };

  private onKeyUp = (e: KeyboardEvent) => {
    this.held.delete(e.code);
  };

  private onBlur = () => {
    this.held.clear();
    this.edges.clear();
  };

  private onMouseDown = () => {
    if (this.enabled && !this.locked) this.requestLock();
  };

  private onMouseMove = (e: MouseEvent) => {
    if (!this.locked) return;
    this.mouseDX += e.movementX * this.mouseSensitivity;
    this.mouseDY += e.movementY * this.mouseSensitivity;
  };

  private onWheel = (e: WheelEvent) => {
    if (!this.enabled) return;
    e.preventDefault();
    this.wheel += Math.sign(e.deltaY);
  };

  private onPointerLockChange = () => {
    this.locked = document.pointerLockElement === this.el;
    this.opts.onLockChange?.(this.locked);
  };

  requestLock() {
    if (!this.locked) void this.el.requestPointerLock?.();
  }

  releaseLock() {
    if (document.pointerLockElement) document.exitPointerLock();
  }

  down(code: string) {
    return this.held.has(code);
  }

  pressed(code: string) {
    return this.edges.has(code);
  }

  consumePressed(code: string) {
    const had = this.edges.has(code);
    this.edges.delete(code);
    return had;
  }

  key(code: string) {
    return this.held.has(code) ? 'down' : 'up';
  }

  endFrame() {
    this.edges.clear();
    this.mouseDX = 0;
    this.mouseDY = 0;
    this.wheel = 0;
  }

  dispose() {
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.onBlur);
    document.removeEventListener('mousemove', this.onMouseMove);
    document.removeEventListener('pointerlockchange', this.onPointerLockChange);
  }
}
