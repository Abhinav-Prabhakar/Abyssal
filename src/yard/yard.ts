import '../styles/yard.css';
import { analyze, type Analysis } from '../design/analysis';
import { DesignStore } from '../design/store';
import { presetById } from '../design/presets';
import { decodeDesign } from '../design/share';
import { cloneDesign, emptyDesign } from '../design/defaults';
import type { Design } from '../design/types';
import { YardScene } from './scene';
import { YardUI } from './ui';

/**
 * Route table:
 *   #/yard            saved design, or the Kelp Skiff the first time
 *   #/yard/{preset}   a fixture boat
 *   #/d/{payload}     a shared design, decoded from the URL
 */
async function resolveDesign(route: string): Promise<{ design: Design; note: string }> {
  if (route.startsWith('#/d/')) {
    const payload = route.slice(4).replace(/\/+$/, '');
    if (payload) {
      try {
        const shared = await decodeDesign(payload);
        if (shared) {
          const d = cloneDesign(shared);
          d.presetId = undefined;
          d.name = d.name || 'Shared boat';
          return { design: d, note: 'Shared design decoded from the link.' };
        }
      } catch {
        /* fall through to a fresh boat */
      }
    }
    return { design: emptyDesign(), note: 'That link could not be read; starting a fresh boat.' };
  }

  const presetMatch = /^#\/yard\/([a-z0-9-]+)/i.exec(route);
  if (presetMatch) {
    const preset = presetById(presetMatch[1]!);
    if (preset) return { design: preset, note: '' };
  }

  const saved = DesignStore.load();
  if (saved) return { design: saved, note: '' };
  return { design: presetById('kelp') ?? emptyDesign(), note: '' };
}

export async function startYard(route: string) {
  document.title = 'ABYSSAL — The Yard';
  document.body.classList.add('yard-mode');

  const boot = document.getElementById('boot');
  if (boot) {
    requestAnimationFrame(() => boot.classList.add('hide'));
    window.setTimeout(() => boot.remove(), 900);
  }

  const { design, note } = await resolveDesign(route);
  const store = new DesignStore(design);

  // The callbacks only fire after both objects exist; the UI builds its stage
  // element in the constructor, so the scene can measure it immediately after.
  let scene: YardScene;
  const ui = new YardUI(store, {
    onView: (v) => scene.setView(v),
    onDiveMode: (active) => scene.setDiveActive(active),
    onDiveDepth: (depth) => scene.setDiveDepth(depth),
    onPreset: (id) => {
      const preset = presetById(id);
      if (!preset) return;
      scene.setView('3d');
      store.replace(preset);
      try {
        history.replaceState(null, '', `#/yard/${id}`);
      } catch {
        /* file:// or a locked history still works without the rewrite */
      }
    },
  });
  scene = new YardScene(ui.stage3d);

  let frame = 0;
  let disposed = false;
  let shown: Analysis | null = null;

  const push = (a: Analysis) => {
    shown = a;
    ui.setAnalysis(a);
    scene.setAnalysis(a);
  };

  store.subscribe(() => {
    if (frame) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      if (!disposed) push(analyze(store.design));
    });
  });

  push(analyze(store.design));

  if (note) {
    const toast = document.createElement('div');
    toast.className = 'yard-toast';
    toast.textContent = note;
    document.querySelector('.yard')?.append(toast);
    window.setTimeout(() => toast.classList.add('out'), 5200);
    window.setTimeout(() => toast.remove(), 6000);
  }

  // A small handle so the tuned demo can be exercised from the console, and by
  // the smoke test, without putting debug controls in the interface.
  const debug = {
    store,
    scene,
    ui,
    get analysis() {
      return shown;
    },
    analyze: () => analyze(store.design),
  };
  (window as unknown as { yard?: typeof debug }).yard = debug;

  window.addEventListener('beforeunload', () => {
    disposed = true;
    cancelAnimationFrame(frame);
    scene.dispose();
  });
}
