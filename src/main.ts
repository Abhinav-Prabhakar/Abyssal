import '@fontsource-variable/instrument-sans';
import '@fontsource/instrument-serif/400.css';
import '@fontsource-variable/jetbrains-mono';
import './styles/main.css';

/**
 * Two modes, one entry.
 *   #/            the expedition (Phase 1)
 *   #/yard        the design lab (Phase 2)
 *   #/yard/{id}   the design lab with a preset
 *   #/d/{payload} the design lab with a shared design
 *
 * Each mode owns its own WebGL context and scene. A route change reloads so
 * neither mode has to tear down the other's terrain, interior or audio graph.
 */
const route = location.hash || '#/';
const isYard = route.startsWith('#/yard') || route.startsWith('#/d/');

if (isYard) {
  const boot = document.getElementById('boot');
  if (boot) boot.classList.add('hide');
  void import('./yard/yard').then(({ startYard }) => startYard(route));
} else {
  void import('./app/expedition');
}

let current = route;
window.addEventListener('hashchange', () => {
  if (location.hash === current) return;
  current = location.hash;
  location.reload();
});

export {};
