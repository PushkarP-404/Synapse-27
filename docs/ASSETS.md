# Synapse '27: 3D assets, first pass

Source file: `3d-source/synapse27_scene.blend` (Blender 5.2). Exports are in `3d-source/assets/`. Preview renders are in `3d-source/previews/`.

## Exported models (`3d-source/assets/models/`, GLB + Draco, WebP textures)

| File | Triangles | Draw calls | Size | Notes |
| --- | --- | --- | --- | --- |
| hero_galleon.glb | 19.0k | 13 | 414 KB | Separate nodes: `ship_hull`, `ship_details`, `ship_trim` (stern carvings, rudder, channels, balustrades, figurehead), `ship_masts`, `ship_rigging` (with ratlines), `ship_sail_fore/main/mizzen/jib`, `ship_flags` |
| escort_sloop.glb | 2.8k | 5 | 189 KB | Load once and place 2 instances |
| island1_origin.glb | 14.2k | 9 | 712 KB | One merged static mesh |
| island2_trials.glb | 24.8k | 5 | 783 KB | The arch is 50 m tall and clears the galleon's masts |
| island3_lighthouse.glb | 24.4k | 8 | 879 KB | |
| island4_allies.glb | 23.5k | 10 | 908 KB | 44 houses merged into the town |
| **Total** | | | **3.89 MB** | |

**Cliffs:** sculpted by `synapse_cliffs.py` in the .blend.
- `refine_vertical()` adds vertices only where steep faces are taller than 1.6 m.
- `sculpt_object()` then pushes rock in or out horizontally, in world space: ledges with undercuts every 3.4 m (so the layers line up across terrain, arch and boulders), vertical gullies, rough noise, and a wave-cut notch at the waterline.
- It also paints the rock colors: layer bands, dark crevices, sun-bleached ledges, guano and rust streaks, a wet dark band and algae at the waterline.
- The pre-sculpt terrain meshes are kept as fake-user `BAK_*` meshes.
- `tex_rock.png` is now a light, near-neutral grain so the vertex colors carry the hue. The old dark texture is kept as `tex_rock_old.png`.
- Every boulder is now its own mesh. This adds no draw calls, because each island is merged at export.

**Re-exporting:** in Blender's Text Editor, run `synapse_export.py` (`export_all()`). It writes all six GLBs and exports the vertex colors by name (`Col`).

**Pitfall:** the exporter's "Active" vertex-color option silently dropped the colors on meshes built with bmesh. Only the hull kept them. Export by name instead.

Worst case on screen (galleon, 2 escorts, one island) is about 50–60k triangles and about 35 draw calls. That is within reach of low-end phones.

## Conventions

- 1 unit = 1 m. Pivots: ships at the waterline center (z = 0), islands at the base center.
- Blender is Z-up, with the bow pointing +Y. In glTF/three.js the bow points **-Z**, and `three = (x, z, -y)`.
- The waterline is y = 0 in three.js. Island seabed shelves go down to about -6 m, so the water shader can show shallows.

## How the materials work (keep these when writing the scene code)

- **Weathering is in the vertex colors (`COLOR_0`).** They hold the paint, grime, algae at the waterline, sun-bleaching, and baked ambient occlusion. glTF multiplies them with the small 512 px tileable textures, and GLTFLoader turns this on by itself. Don't strip the vertex colors.
- **Sails and flags** have a second UV set, `UVWind` (`uv1` in three.js), normalized per sail: u runs across the sail, and v = 1 at the top edge. For a cheap wind vertex shader, use `sin(pi*u) * (1 - v)` as the sway weight, so the top edge stays fixed to the yard.
- **Emissive:** the material `M_lamp_emissive` covers lanterns, the lighthouse lamp and lit windows. Use it as the bloom source, or select it by name for bloom.
- Material count is kept low and shared: wood, canvas, rope, metal, rock, ground, plaster, roof, stone, foliage, emissive.

## Layout data (`3d-source/assets/scene_layout.json`)

- The ship route is 1.75 km, sampled every 10 m, in both Blender and three.js coordinates.
- It lists each island's world position, its section, and the closest scroll fraction: about 0.19, 0.38, 0.56 and 0.75, so roughly 18% per island as the brief says.
- It also has the sun direction and color, a suggested chase-camera offset, and sky and sea palette hints.
- The galleon passes through the island II arch at about route t = 0.38.

## Browser test (`3d-source/web-test/index.html`)

Run the local server (`python -m http.server 8080` in the project folder), then open `http://localhost:8080/3d-source/web-test/index.html`.

- `?t=0.37` jumps to a scroll position.
- `?all` loads every island at once.
- `?low` forces the phone profile.
- `bench()` in the console times forced frames.

It uses three.js r170 with Draco, a texture-free gradient sky and sea shader, fog, a wind shader on the sails, and bob and roll.

Results (Dec 31, 2026):

- **Loading:** all six GLBs load with no console errors. Decode time is 15–210 ms each.
- **Draw cost:** with fog culling (islands past the fog are hidden), any stop draws 17–38k triangles in 18–28 draw calls.
- **Arch:** the galleon visibly passes through the island II arch.
- **Timing:** forced-frame time is 1.9–3.1 ms. That figure is from an RTX 4050 laptop and says nothing about real phone speed. **Not yet tested on a real low-end phone.**
- **Camera lessons for the real build:**
  - At the arch, keep the camera behind and high. A wide side swing puts it inside the rock.
  - On portrait phones, pull the camera back by about `1.25 / aspect`.
  - Near the other islands, aim the camera partly at the island.
  - In the finale, look down the sun direction.
- **Lighting:** sterns and cliffs facing away from the low sun need a warm fill light from behind the camera, or they read muddy.

## Not in the GLBs (the website draws these)

Sea, sky, fog, distant haze, and ambient motion: bob and roll, sail wind, flags, gulls. Without fog the islands show from far away, as in `3d-source/previews/01_hero.png`. In the browser, use fog and load each island lazily.

## Status: what's done vs. what's still a first pass

Done:

- Golden-hour lighting preview
- Weathered galleon, with a stern gallery, gun decks, tattered and patched sails, and rigging
- Escort sloop
- Island kit with 15 pieces
- Four assembled islands
- Baked AO
- Route
- Compressed exports

Still a first pass, needing more work:

1. **Galleon detail.** It's convincing from mid-distance. Close up, the hull looks blocky: the stern windows need mullions, the stern needs carvings, the rudder is a plain slab, and there are no ratlines. A hero-quality galleon is still the part most likely to need a dedicated modeler or a licensed asset, as `task.md` warns.
2. **Cliff sculpting.** Island II and III cliffs are smooth noise terrain with rock instances on top. The lighthouse cliff should be taller and more vertical, with more green on top.
3. **Island I hut.** It's a plain plaster box and should become a weathered wooden shack.
4. **Texture compression.** Convert the WebP textures to KTX2 with `gltf-transform` to save GPU memory on phones. Not done yet.
5. **LODs and fallback.** No LODs or pre-rendered fallback frames yet.
6. **Flag emblem.** The flag emblem is blank, pending the decision on the logo skull and cutlasses.
