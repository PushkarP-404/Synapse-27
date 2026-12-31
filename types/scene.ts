export type Vec3 = [number, number, number];

/** The parts of public/scene_layout.json (exported from Blender) that the site reads. */
export interface SceneLayout {
  sun_direction_threejs: Vec3;
  sun_color_linear: Vec3;
  route_threejs_xyz_every_10m: Vec3[];
  islands: Record<string, { threejs_pos: Vec3; route_t_closest: number }>;
}
