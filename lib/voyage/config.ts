// Global switches. Everything device- or URL-dependent is decided here, once.
// Browser only: reads `location` on load, so only reach it through the dynamic import in VoyageScene.
const Q = new URLSearchParams(location.search);

/** Phone profile: lower pixel ratio, no MSAA, wider FOV. Forced with ?low */
export const LOW = Q.has('low') || matchMedia('(max-width: 768px)').matches;

/** Respect the OS setting: no smooth-scroll inertia (the scene still follows scroll). */
export const REDUCED_MOTION = matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Dev URL flags:  ?debug  HUD + window.bench()   ?t=0.37  pin the voyage   ?all  load every island now */
export const DEBUG = Q.has('debug');
export const PIN_T = Q.has('t') ? parseFloat(Q.get('t') ?? '') : null;
export const LOAD_ALL = Q.has('all');

/** Files synced into public/ by scripts/sync-assets.mjs */
export const MODELS = '/models/';
export const LAYOUT = '/scene_layout.json';

/** Brief palette (task.md section 9) used by the 3D scene. */
export const COLORS = {
  skyHorizon: '#fbd9ae', skyMid: '#f7c08f', skyUpper: '#c98aa0', skyTop: '#8e5470', sunGlow: '#f4a44a',
  fog: '#f6cfa4', seaDeep: '#163e4a', seaMid: '#24606e', sunSpec: '#ffd9a0',
};
