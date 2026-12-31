# Synapse '27: Beyond the Horizon (3D scroll site)

A scroll-driven 3D website: as you scroll, a pirate galleon sails past four islands, and each island carries one section of content. The design brief is in [task.md](docs/task.md). The 3D asset handoff notes are in [ASSETS.md](docs/ASSETS.md).

**Status:** the 3D models are done for now (first pass). The website code is a 3D-only base: the canvas, the models and the scroll-driven voyage with its camera. There's no UI yet: no nav, content cards, progress bar or loader. Those get added on top of this base.

---

## 1. What exists

### 3D models (Blender → GLB)

Everything is built in `3d-source/synapse27_scene.blend` and exported to `3d-source/assets/models/`.

| Model | Contents | Triangles | Draw calls | Size | Status |
| --- | --- | --- | --- | --- | --- |
| `hero_galleon.glb` | 3-mast galleon: smooth hull, carved stern with gallery windows, rudder, channels and deadeyes, ratlines, balustrades, figurehead, 4 sails (wind-animated), flags | 19.0k | 13 | 414 KB | Done (first pass) |
| `escort_sloop.glb` | Small sloop. Loaded once and shown twice | 2.8k | 5 | 189 KB | Done |
| `island1_origin.glb` | Tropical island: palms, white sand, weathered dock, lanterns | 14.2k | 9 | 712 KB | Done |
| `island2_trials.glb` | Rocky island with a 50 m sea arch the ship sails through, watchtower, sculpted cliffs | 24.8k | 5 | 783 KB | Done |
| `island3_lighthouse.glb` | Tall layered cliff, red-and-white lighthouse with a glowing lamp, dock | 24.4k | 8 | 879 KB | Done |
| `island4_allies.glb` | Harbor town: 44 pastel houses, quay, bunting, moored ships | 23.5k | 10 | 908 KB | Done |
| **Total** | **6 models** | | | **3.89 MB** | |

- **Look:** weathering, grime, baked ambient occlusion and paint colors live in vertex colors, multiplied with small tiling textures. That keeps it realistic and cheap.
- **On screen:** the worst case is the galleon, both escorts and one island: about 45–60k triangles and 25–35 draw calls. That's comfortable for low-end phones on paper, but **not yet tested on a real phone**.
- **Also exported:** `3d-source/assets/scene_layout.json` holds the sailing route (a point every 10 m), each island's position and route position, and the sun direction and color.
- **Not modeled on purpose:** the sea and sky are shaders in code. Distant scenery and gulls haven't been made.

Known model limits: up close, the figurehead and cliffs show their low-poly facets. They hold up at the site's camera distances, not in close-ups.

### Website (Next.js)

| Done | Not done |
| --- | --- |
| Full scroll voyage: ship follows the route, 2 escorts, bob/roll, sail wind | All UI: nav, content cards, route progress bar, island tags, loader |
| Chase camera with island framing, arch pass, finale into the sun, portrait-phone pull-back | Real copy, dates, venue, sponsor logos, schedule data |
| Gradient sky, animated sea, fog, golden-hour lights | Bloom post-processing on lanterns and windows |
| Lazy island loading (only islands ahead or alongside) | Mobile fallback for very weak devices (pre-rendered frames) |
| Smooth scroll (Lenis) + ScrollTrigger, `prefers-reduced-motion` respected | KTX2 texture compression, meshopt |
| Phone profile (lower pixel ratio, no MSAA, wider FOV) | Brand fonts, favicon, logo, SEO meta images |

---

## 2. Run it

You need Node 20 or newer.

```powershell
npm install
npm run dev
```

Then open <http://localhost:3000>.

```powershell
npm run build
```

`npm run build` makes the production build in `.next/`, and `npm start` serves it locally. Deploy to Vercel or any Node.js host. `3d-source/assets/` must be part of the deployment, because the build copies the models from it.

`npm run dev` and `npm run build` first run `scripts/sync-assets.mjs`. It copies `3d-source/assets/models/*.glb` into `public/models/` and `scene_layout.json` into `public/`. **Edit or re-export models in `3d-source/assets/`, never in `public/`:** the copies there are overwritten.

### Dev URL flags

| Flag | What it does |
| --- | --- |
| `?debug` | HUD (fps, draw calls, triangles, load times). Also enables `bench(120)` in the console: forced-render ms per frame |
| `?t=0.56` | Pin the voyage at a route position (0 = hero, 1 = end). Good for working on one stop |
| `?low` | Force the phone profile on desktop |
| `?all` | Load every island immediately |

Combine them, for example `/?t=0.37&debug`. Route positions: hero 0, Origin 0.19, Trials 0.38, Lighthouse 0.56, Allies 0.75, Horizon 0.97. The island values come from `route_t_closest` in `scene_layout.json`.

---

## 3. Libraries (bare minimum)

| Package | Why |
| --- | --- |
| `next`, `react`, `react-dom` | Pages, routing, dev server and production build (same setup as the Synapse '26 site) |
| `tailwindcss` | Styling for the UI, as in '26 |
| `typescript`, `eslint` (dev) | Type checking and linting (`npm run lint`) |
| `three` | WebGL rendering, GLB loading. The Draco decoder ships inside it and Next.js bundles it, so nothing loads from a CDN |
| `gsap` (+ `ScrollTrigger`) | Maps scroll position to voyage progress. Use it for UI animations later too |
| `lenis` | Smooth, consistent wheel and touch scrolling. Turned off when the OS asks for reduced motion |

There's no UI yet. Load the brand fonts from the brief with `next/font/google`, which self-hosts them.

---

## 4. How the code is organised

```
Synapse_2027/
  app/
    layout.tsx          root layout, page title, theme colour
    page.tsx            home page: renders the voyage
    globals.css         Tailwind, canvas, scroll track, HUD
    about/ events/ ...  page folders from '26, empty until built
  components/
    VoyageScene.tsx     client component: canvas host + #voyage scroll track, starts the engine
  lib/voyage/
    engine.ts           renderer, scene, scroll, render loop, ?debug tools
    config.ts           device profile (LOW), URL flags, file paths, scene colours
    scroll.ts           Lenis + ScrollTrigger -> scroll.state.progress (0..1), scrollToProgress(t)
    environment.ts      sky shader, sea shader, fog, lights
    assets.ts           GLB loader (Draco) + wind vertex shader for sails/flags
    voyage.ts           route sampling, ship + escorts, island lazy-loading and fog culling
    chaseCamera.ts      camera behaviour per stop (open sea / island / arch / finale)
  types/scene.ts        shape of scene_layout.json
  hooks/ utils/ styles/ empty for now, same roles as in '26
  public/               fonts/, images_*/ (models/ and scene_layout.json are generated)
  scripts/sync-assets.mjs   copies 3d-source/assets into public/ before dev/build
  3d-source/            .blend, assets/ (GLB, textures, layout), previews/, web-test/
  docs/                 task.md (brief), ASSETS.md (3D handoff)
```

`lib/voyage/` is browser-only. Load it through `VoyageScene`, never from a server component.

### Data flow (every frame)

```
scroll (Lenis) ─► ScrollTrigger ─► progress 0..1 ─► eased "t"
                                                    ├─► voyage.update(t)     ship pose, escorts, load/hide islands
                                                    ├─► chase.update(t)      camera pose
                                                    └─► env.update(camera)   sea + sky follow the camera
renderer.render()
```

`t` is a position along the sailing route, not "section number". The camera reads each island's `t` from `scene_layout.json` (`route_t_closest`), so if an island moves in Blender, the site follows after a re-export.

### Coordinates

- three.js is Y-up and the ships face −Z.
- Blender is Z-up, and three.js `(x, y, z)` = Blender `(x, z, −y)`. The glTF exporter converts this for you.
- 1 unit = 1 metre. Islands sit 300–330 m apart along the route.

---

## 5. Common tasks

**Add UI on top of the scene (later)**
Pass it as children of `<VoyageScene>` in `app/page.tsx`, which places it over the canvas. Use fixed positioning and a `z-index` for the nav and progress bar. [AGENTS.md](AGENTS.md) has tested patterns for placing a section at a stop, animating it, reading the voyage progress and jumping to a stop. Keep content as real HTML, not text drawn in WebGL, so it stays readable, accessible and indexable (task.md section 5).

**Change scene colors**
Edit the sky, sea and fog colors in `COLORS` in `lib/voyage/config.ts`. The brief's full palette is in task.md, section 9.

**Change the voyage length (how much scrolling)**
Edit `.voyage { height: 900vh }` in `app/globals.css`.

**Tune the camera**
The `OFFSET`, `NEAR_ISLAND` and `ARCH` constants in `lib/voyage/chaseCamera.ts`. Use `?t=` to pin a stop while tuning. Keep the arch profile behind and high: a wide side swing puts the camera inside the rock.

**Add an animation on scroll**
Create a `ScrollTrigger` in `lib/voyage/scroll.ts`, or anywhere after `initScroll()`. GSAP is already registered.

**Update or re-export a model**
1. Change the model in `3d-source/synapse27_scene.blend`.
2. In Blender's Text Editor, run `synapse_export.py` (`export_all()`). It writes all six GLBs to `3d-source/assets/models/`.
3. Restart `npm run dev`, or run `npm run sync-assets`.

The paths inside the .blend are relative to the file, so keep it next to `assets/`.

Export vertex colors **by name** (`Col`). The "Active" option silently drops them. More in [ASSETS.md](docs/ASSETS.md).

**Add a new island**
1. Model it under a new `islandN_root` empty in Blender.
2. Add it to the export script and to `scene_layout.json` (position + `route_t_closest`). `voyage.ts` picks up every island in the layout automatically.

**Add bloom (next step)**
Use `EffectComposer` + `UnrealBloomPass` from `three/addons/postprocessing/`. The emissive materials (lanterns, windows, lighthouse lamp) are already in the models. Enable it on desktop only, or at half resolution when `LOW` is set.

---

## 6. Performance rules (the site must run on low-end phones)

- **Budget per frame:** at most about 60k triangles and about 40 draw calls on screen. Check with `?debug` and `bench()`.
- **Phone profile (`LOW`):** pixel ratio capped at 1.25, no MSAA, wider FOV. Keep any new effect off or cheaper there.
- **Keep islands merged:** each island is one mesh per material. Don't split them back into props.
- **Loading:** islands load only when the ship approaches (`PRELOAD_T` in `voyage.ts`), and islands deep in fog are hidden. Don't load everything up front.
- **Textures:** prefer vertex colors and tiny tiling textures over big unique ones. If textures grow, move to KTX2.
- **Cost of a change:** test new shaders and effects with `?low` in a narrow window, and look at the numbers, not just the picture.
- **Real-device check:** the numbers so far come from a laptop GPU (about 2–3 ms per frame). Test on an actual budget Android phone before launch.

---

## 7. Open items

These are from [task.md](docs/task.md), section 11, plus what's left in code:

- Event dates, venue, final section list, real copy and sponsor data.
- All UI: nav, content cards, route progress bar, island tags, loader. Designs are pending in Figma (task.md section 10).
- Logo file (transparent), favicon, social share image.
- Bloom.
- A mobile fallback decision: a simplified live scene, or pre-rendered frames.
- Real phone testing.

`3d-source/web-test/index.html` is the earlier single-file asset test page. It's kept for reference, and the Next.js site replaces it.
