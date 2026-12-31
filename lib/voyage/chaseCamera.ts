// Chase camera: behind and to the side of the ship, swinging side-on near islands,
// special-cased for the sea arch and the finale. Values were tuned in the browser test (see ASSETS.md).
import * as THREE from 'three';
import type { Voyage } from './voyage';

const OFFSET = { behind: 58, side: 16, up: 14 };      // open sea
const NEAR_ISLAND = { behind: 30, side: 46, up: 14 }; // alongside an island
const ARCH = { behind: 72, side: 6, up: 20 };         // through the arch: stay behind and high or the camera ends up inside the rock

export function createChaseCamera(camera: THREE.PerspectiveCamera, voyage: Voyage, sunDir: THREE.Vector3) {
  const pos = new THREE.Vector3(), look = new THREE.Vector3(), desired = new THREE.Vector3();
  const right = new THREE.Vector3(), tmp = new THREE.Vector3();
  const sunFlat = new THREE.Vector3(sunDir.x, 0, sunDir.z).normalize();
  let first = true;

  /** snap = jump straight to the target pose (first frame, ?t pinning) */
  function update(t: number, dt: number, snap = false) {
    const p = voyage.position, d = voyage.heading;
    const { island, near } = voyage.nearestIsland(t);
    const arch = island?.key === 'island2_trials';
    const goal = arch ? ARCH : NEAR_ISLAND;
    // portrait phones: pull back so ship and island both fit
    const portrait = THREE.MathUtils.clamp(1.25 / camera.aspect, 1, 2.1);

    const side = THREE.MathUtils.lerp(OFFSET.side, goal.side, near) * portrait;
    const behind = THREE.MathUtils.lerp(OFFSET.behind, goal.behind, near) * portrait;
    const up = THREE.MathUtils.lerp(OFFSET.up, goal.up, near);

    // swing out on the side away from the island so it stays in frame
    right.set(-d.z, 0, d.x);
    const islandSide = island ? Math.sign(tmp.copy(island.pos).sub(p).dot(right)) || 1 : 1;
    desired.copy(p).addScaledVector(d, -behind).addScaledVector(right, -islandSide * side);
    desired.y += up;

    const k = snap || first ? 1 : 1 - Math.exp(-dt * 2.5);
    pos.lerp(desired, k);

    look.copy(p).addScaledVector(d, 45);
    look.y += 12;
    if (island && !arch) look.lerp(tmp.copy(island.pos).setY(14), near * 0.55);

    // finale: pull back and up, look down the sun path so the ship sails into the sun
    const fin = THREE.MathUtils.smoothstep(t, 0.84, 0.97);
    if (fin > 0) {
      desired.copy(p).addScaledVector(sunFlat, -95); desired.y += 30;
      pos.lerp(desired, fin * (snap ? 1 : 1 - Math.exp(-dt * 2)));
      look.lerp(tmp.copy(p).addScaledVector(sunFlat, 260).setY(18), fin);
    }

    camera.position.copy(pos);
    camera.lookAt(look);
    first = false;
  }

  return { update };
}
