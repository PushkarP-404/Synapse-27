// GLB loading and the sail wind shader.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader, DRACO_GLTF_CONFIG } from 'three/addons/loaders/DRACOLoader.js';
import { MODELS } from './config';

// The Draco decoder ships inside three.js and Next bundles it, so nothing loads from a CDN.
// DRACO_GLTF_CONFIG = the smaller glTF-only build of the decoder.
const draco = new DRACOLoader().setDecoderPath(DRACO_GLTF_CONFIG);
const loader = new GLTFLoader().setDRACOLoader(draco);

/** filled as models arrive. Shown in the ?debug HUD */
export const loadLog: string[] = [];

/** Load a GLB from public/models and return its root Object3D. */
export async function loadModel(file: string) {
  const t0 = performance.now();
  const gltf = await loader.loadAsync(MODELS + file);
  loadLog.push(`${file.padEnd(22)} ${(performance.now() - t0).toFixed(0).padStart(5)} ms`);
  return gltf.scene;
}

// ---- wind on sails and flags ----
// Each sail carries a 2nd UV set (TEXCOORD_1 -> `uv1`, 0..1 across the sail, v=0 at the foot).
// Weight sin(pi*u)*(1-v) keeps the edges pinned to the yards and billows the middle.
export const windUniforms = { uTime: { value: 0 } };

export function addWind(mesh: THREE.Mesh, amp: number) {
  const g = mesh.geometry;
  if (!g.attributes.uv1) return false;
  g.setAttribute('windUV', g.attributes.uv1);
  const m = (mesh.material as THREE.Material).clone();
  mesh.material = m;
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = windUniforms.uTime;
    sh.vertexShader = 'attribute vec2 windUV;\nuniform float uTime;\n' + sh.vertexShader.replace('#include <begin_vertex>', `
      #include <begin_vertex>
      float wgt = sin(3.14159*windUV.x) * (1.0 - windUV.y);
      float wv = sin(uTime*1.7 + position.y*0.35 + position.x*0.2)*0.6 + sin(uTime*2.9 + position.y*0.9)*0.25;
      transformed.z -= wgt * ${amp.toFixed(2)} * (0.75 + 0.25*wv);
      transformed.x += wgt * ${(amp * 0.25).toFixed(2)} * wv;`);
  };
  return true;
}

/** Apply wind to every sail/flag mesh under `root`. */
export function addWindToSails(root: THREE.Object3D, sailAmp: number, flagAmp = sailAmp) {
  root.traverse((o) => {
    if (o instanceof THREE.Mesh && /sail|flag/.test(o.name)) addWind(o, /flag/.test(o.name) ? flagAmp : sailAmp);
  });
}

/** Free the GPU memory of everything under `root`. */
export function disposeTree(root: THREE.Object3D) {
  root.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    o.geometry.dispose();
    for (const m of [o.material].flat() as THREE.Material[]) {
      for (const v of Object.values(m)) if (v instanceof THREE.Texture) v.dispose();
      m.dispose();
    }
  });
}
