import type { Design } from './types';
import { clampDesign, cloneDesign } from './defaults';
import { presetById } from './presets';

const KEY = 'abyssal.yard.design.v1';
const HISTORY_LIMIT = 80;

function sameDesign(a: Design, b: Design): boolean {
  return a === b;
}

export interface StoreOptions {
  /** continuous change (a slider drag); one undo entry per gesture */
  transient?: boolean;
  /** do not write to localStorage yet (dive test et al) */
  silent?: boolean;
}

/**
 * A tiny immutable store. Every edit produces a new Design; every consumer
 * reads one object. Undo is a stack of whole designs, which is cheap because
 * edits share almost all of their structure.
 */
export class DesignStore {
  private _design: Design;
  private undoStack: Design[] = [];
  private redoStack: Design[] = [];
  private subs = new Set<(d: Design) => void>();
  private gestureBase: Design | null = null;
  private saveTimer = 0;
  private _saved = false;

  constructor(initial: Design) {
    this._design = clampDesign(initial);
    this._saved = true;
  }

  get design(): Design {
    return this._design;
  }

  get canUndo(): boolean {
    return this.undoStack.length > 0 || this.gestureBase !== null;
  }

  get canRedo(): boolean {
    return this.redoStack.length > 0;
  }

  subscribe(fn: (d: Design) => void): () => void {
    this.subs.add(fn);
    return () => this.subs.delete(fn);
  }

  private emit() {
    for (const fn of this.subs) fn(this._design);
    this.scheduleSave();
  }

  private scheduleSave() {
    window.clearTimeout(this.saveTimer);
    this.saveTimer = window.setTimeout(() => {
      try {
        localStorage.setItem(KEY, JSON.stringify(this._design));
        this._saved = true;
      } catch {
        /* private mode, quota: the design still works in memory */
      }
    }, 240);
  }

  set(fn: (d: Design) => Design, opts: StoreOptions = {}) {
    const next = clampDesign(fn(this._design));
    if (sameDesign(next, this._design)) return;
    if (opts.transient) {
      if (!this.gestureBase) {
        this.gestureBase = this._design;
        this.pushUndo(this._design);
      }
    } else {
      this.gestureBase = null;
      this.pushUndo(this._design);
      this.redoStack = [];
    }
    this._design = next;
    if (!opts.silent) this.emit();
  }

  /** finish a slider gesture */
  endGesture() {
    this.gestureBase = null;
  }

  private pushUndo(d: Design) {
    this.undoStack.push(d);
    if (this.undoStack.length > HISTORY_LIMIT) this.undoStack.shift();
  }

  replace(d: Design, opts: { record?: boolean } = {}) {
    const next = clampDesign(d);
    if (opts.record !== false) {
      this.pushUndo(this._design);
      this.redoStack = [];
    }
    this.gestureBase = null;
    this._design = next;
    this.emit();
  }

  undo() {
    if (this.gestureBase) {
      this._design = this.gestureBase;
      this.gestureBase = null;
      this.undoStack.pop();
      this.emit();
      return;
    }
    const prev = this.undoStack.pop();
    if (!prev) return;
    this.redoStack.push(this._design);
    this._design = prev;
    this.emit();
  }

  redo() {
    const next = this.redoStack.pop();
    if (!next) return;
    this.pushUndo(this._design);
    this._design = next;
    this.emit();
  }

  static load(): Design | null {
    try {
      const raw = localStorage.getItem(KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw) as Design;
      if (!parsed || parsed.v !== 1) return null;
      return clampDesign(parsed);
    } catch {
      return null;
    }
  }

  static clearSaved() {
    try {
      localStorage.removeItem(KEY);
    } catch {
      /* ignore */
    }
  }

  static fromPreset(id: string): Design | null {
    const d = presetById(id);
    return d ? cloneDesign(d) : null;
  }
}

export const STORAGE_KEY = KEY;
