// Renderer, scene and scroll wired into one render loop. Started by components/VoyageScene.tsx.
import * as THREE from 'three';
import type { SceneLayout } from '@/types/scene';
import { LOW, DEBUG, PIN_T, LAYOUT } from './config';
import { createEnvironment } from './environment';
import { createVoyage } from './voyage';
import { createChaseCamera } from './chaseCamera';
import { windUniforms, loadLog, disposeTree } from './assets';
import { initScroll } from './scroll';

interface VoyageOptions {
  /** the canvas is added here */
  host: HTMLElement;
  /** scroll track: its height is the length of the voyage */
  track: HTMLElement;
  /** ?debug HUD */
  hud: HTMLElement;
  /** abort to stop the loop and free everything */
  signal: AbortSignal;
}

declare global {
  interface Window {
    bench?: (n?: number) => { msPerFrame: number; calls: number; tris: number };
  }
}

export async function startVoyage({ host, track, hud, signal }: VoyageOptions) {
  const res = await fetch(LAYOUT, { signal });
  if (!res.ok) throw new Error(`${LAYOUT}: HTTP ${res.status}`);
  const layout: SceneLayout = await res.json();
  if (signal.aborted) return;

  // ---- renderer ----
  const renderer = new THREE.WebGLRenderer({ antialias: !LOW, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, LOW ? 1.25 : 2));
  renderer.setSize(innerWidth, innerHeight);
  renderer.toneMapping = THREE.AgXToneMapping;
  renderer.toneMappingExposure = 1.15;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.domElement.className = 'webgl';
  host.append(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(LOW ? 55 : 45, innerWidth / innerHeight, 0.5, 4000);

  let raf = 0;
  signal.addEventListener('abort', () => {
    cancelAnimationFrame(raf);
    disposeTree(scene);
    renderer.dispose();
    renderer.domElement.remove();
  }, { once: true });

  // ---- scene ----
  const env = createEnvironment(scene, layout);
  const voyage = await createVoyage(scene, layout, signal);
  if (signal.aborted) return disposeTree(scene); // page was left while the ships loaded
  const chase = createChaseCamera(camera, voyage, env.sunDir);
  const fogFar = (scene.fog as THREE.Fog).far;

  // ---- scroll ----
  const scroll = initScroll(track);
  signal.addEventListener('abort', scroll.dispose, { once: true });
  if (PIN_T !== null) scroll.scrollToProgress(PIN_T, true);

  // ---- loop ----
  let shown = 0;          // eased voyage progress actually rendered
  let last = performance.now();

  function frame(now: number) {
    const dt = Math.min((now - last) / 1000, 0.1);
    last = now;
    const time = now / 1000;

    const target = PIN_T ?? scroll.state.progress;
    shown = PIN_T !== null ? PIN_T : shown + (target - shown) * (1 - Math.exp(-dt * 3));

    voyage.update(shown, time, camera, fogFar);
    chase.update(shown, dt, PIN_T !== null);
    env.update(camera, time);
    windUniforms.uTime.value = time;

    renderer.render(scene, camera);
    if (DEBUG) drawHud(dt);
    raf = requestAnimationFrame(frame);
  }

  addEventListener('resize', () => {
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(innerWidth, innerHeight);
  }, { signal });

  // ---- ?debug: HUD + window.bench(n) ----
  let fpsAcc = 0, fpsN = 0, fps = 0;
  function drawHud(dt: number) {
    fpsAcc += dt; fpsN++;
    if (fpsAcc > 0.5) { fps = fpsN / fpsAcc; fpsAcc = 0; fpsN = 0; }
    const r = renderer.info.render;
    hud.textContent = `${LOW ? 'LOW (phone)' : 'desktop'}  dpr ${renderer.getPixelRatio().toFixed(2)}\n`
      + `fps ${fps.toFixed(0)}  calls ${r.calls}  tris ${(r.triangles / 1000).toFixed(1)}k\n`
      + `t ${shown.toFixed(3)}\n${loadLog.join('\n')}`;
  }
  if (DEBUG) {
    hud.hidden = false;
    // forced-render timing, independent of requestAnimationFrame throttling
    window.bench = (n = 120) => {
      const gl = renderer.getContext(), px = new Uint8Array(4);
      gl.finish();
      const s = performance.now();
      for (let i = 0; i < n; i++) { renderer.render(scene, camera); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); }
      const r = renderer.info.render;
      return { msPerFrame: +((performance.now() - s) / n).toFixed(2), calls: r.calls, tris: r.triangles };
    };
    signal.addEventListener('abort', () => { delete window.bench; }, { once: true });
  }

  raf = requestAnimationFrame(frame);
}
