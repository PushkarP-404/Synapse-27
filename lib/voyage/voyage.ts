// The voyage: route sampling, hero ship + escorts, and lazy-loaded islands.
import * as THREE from 'three';
import type { SceneLayout } from '@/types/scene';
import { loadModel, addWindToSails, disposeTree } from './assets';
import { LOAD_ALL } from './config';

interface Island {
  key: string;
  file: string;
  pos: THREE.Vector3;
  /** route position (0..1) where the ship is closest */
  t: number;
  obj: THREE.Object3D | null;
  loading: boolean;
}

export type Voyage = Awaited<ReturnType<typeof createVoyage>>;

const UP = new THREE.Vector3(0, 1, 0);
// escort positions in ship space (+x = starboard/right, +z = astern)
const SLOOP_OFFSETS = [new THREE.Vector3(-26, 0, -60), new THREE.Vector3(30, 0, -95)];
// start loading an island this far (in route t) before the ship reaches it
const PRELOAD_T = 0.16;

export async function createVoyage(scene: THREE.Scene, layout: SceneLayout, signal: AbortSignal) {
  // ---- route: points every 10 m, exported from Blender's route curve ----
  const route = layout.route_threejs_xyz_every_10m.map((p) => new THREE.Vector3(...p));
  const last = route.length - 1;

  /** position + heading on the route for t in 0..1 */
  function routeAt(t: number, outP = new THREE.Vector3(), outD = new THREE.Vector3()) {
    const f = THREE.MathUtils.clamp(t, 0, 1) * last;
    const i = Math.min(Math.floor(f), last - 1);
    outP.copy(route[i]).lerp(route[i + 1], f - i);
    outD.copy(route[Math.min(i + 2, last)]).sub(route[Math.max(i - 1, 0)]).normalize();
    return { p: outP, d: outD };
  }

  // ---- ships (loaded up front: they are on screen from the first frame) ----
  const [ship, sloopSrc] = await Promise.all([loadModel('hero_galleon.glb'), loadModel('escort_sloop.glb')]);
  addWindToSails(ship, 0.5, 0.6);
  addWindToSails(sloopSrc, 0.35);
  const shipRig = new THREE.Group(); // follows the route; `ship` inside it bobs and rolls
  shipRig.add(ship);
  scene.add(shipRig);
  const sloops = [sloopSrc, sloopSrc.clone()]; // clone shares geometry and materials
  sloops.forEach((s) => scene.add(s));

  // ---- islands: positions known from the layout, models fetched when the ship gets close ----
  const islands: Island[] = Object.entries(layout.islands).map(([key, v]) => ({
    key, file: `${key}.glb`, pos: new THREE.Vector3(...v.threejs_pos), t: v.route_t_closest, obj: null, loading: false,
  }));

  function streamIslands(t: number) {
    for (const isl of islands) {
      // load when the ship is approaching or alongside; skip islands already passed
      // (a deep link to #allies shouldn't download the three islands behind it)
      const inWindow = t >= isl.t - PRELOAD_T && t <= isl.t + 0.1;
      if (isl.loading || (!LOAD_ALL && !inWindow)) continue;
      isl.loading = true;
      loadModel(isl.file).then((obj) => {
        if (signal.aborted) return disposeTree(obj); // page was left while loading
        obj.position.copy(isl.pos); isl.obj = obj; scene.add(obj);
      }).catch((err) => console.error(`Could not load ${isl.file}`, err));
    }
  }

  const p = new THREE.Vector3(), d = new THREE.Vector3(), tmp = new THREE.Vector3();

  /** advance everything to route position t. `time` in seconds drives ambient motion. */
  function update(t: number, time: number, camera: THREE.Camera, fogFar: number) {
    streamIslands(t);
    routeAt(t, p, d);

    shipRig.position.copy(p);
    shipRig.rotation.set(0, Math.atan2(-d.x, -d.z), 0); // models face -Z
    ship.position.y = Math.sin(time * 0.9) * 0.25;
    ship.rotation.z = Math.sin(time * 0.7) * 0.025;
    ship.rotation.x = Math.sin(time * 0.55 + 1) * 0.012;

    sloops.forEach((s, i) => {
      tmp.copy(SLOOP_OFFSETS[i]).applyAxisAngle(UP, shipRig.rotation.y);
      s.position.copy(p).add(tmp);
      s.position.y = Math.sin(time * 1.1 + i) * 0.2;
      s.rotation.set(Math.sin(time * 0.8 + i) * 0.015, shipRig.rotation.y, Math.sin(time * 0.9 + i * 2) * 0.03);
    });

    // Islands deep in the fog are invisible but still cost draw calls: skip them.
    // (Frustum culling already drops the ones behind the camera.)
    for (const isl of islands) {
      if (isl.obj) isl.obj.visible = isl.obj.position.distanceTo(camera.position) < fogFar - 100;
    }
  }

  /** the island whose route position is closest to t, and how close (0 far .. 1 alongside) */
  function nearestIsland(t: number, window = 0.07) {
    let best: Island | null = null, bd = Infinity;
    for (const isl of islands) { const dd = Math.abs(t - isl.t); if (dd < bd) { bd = dd; best = isl; } }
    const k = 1 - Math.min(bd / window, 1);
    return { island: best, near: k * k * (3 - 2 * k) };
  }

  return { routeAt, update, nearestIsland, islands, ship, shipRig, position: p, heading: d };
}
